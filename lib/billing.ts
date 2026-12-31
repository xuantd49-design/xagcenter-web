import { and, desc, eq, gte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { licenses, notifications, payments, plans, subscriptions, users } from "@/db/schema";
import { createLicenseKey } from "@/db/id";
import { audit, type Actor } from "@/lib/audit";
import { dateVN, vnd } from "@/lib/format";

const DAY = 864e5;
export type Result = { ok: true; message: string } | { ok: false; reason: string };

/** Lỗi nghiệp vụ: huỷ cả giao dịch database và báo lại cho admin. */
class Stop extends Error {}

async function run(actor: Actor, action: string, id: string, fn: Parameters<typeof db.transaction>[0]): Promise<Result> {
  try {
    return { ok: true, message: String(await db.transaction(fn)) };
  } catch (e) {
    let reason: string;
    if (e instanceof Stop) reason = e.message;
    else if (String((e as { cause?: unknown }).cause ?? e).includes("pay_txn_approved_uq")) reason = "Mã giao dịch ngân hàng này đã dùng để duyệt một đơn khác.";
    else { console.error(action, e); reason = "Lỗi hệ thống, chưa có gì thay đổi. Thử lại sau."; }
    const p = (await db.select({ ref: payments.ref }).from(payments).where(eq(payments.id, id)).limit(1))[0];
    await audit(actor, action, { type: "payment", id, label: p?.ref, ok: false, detail: reason }).catch(() => {});
    return { ok: false, reason };
  }
}

/**
 * Xác nhận thanh toán. Khoá dòng đơn hàng và khách hàng trong một giao dịch database,
 * nên bấm hai lần hoặc hai admin cùng bấm thì chỉ một lần có hiệu lực.
 */
export function approvePayment(id: string, actor: Actor, input: { amount: number; txnCode?: string; note?: string }) {
  return run(actor, "payment.approve", id, async (tx) => {
    const pay = (await tx.select().from(payments).where(eq(payments.id, id)).for("update"))[0];
    if (!pay) throw new Stop("Không tìm thấy đơn hàng.");
    if (pay.status !== "PENDING" && pay.status !== "AWAITING") throw new Stop("Đơn này đã được xử lý trước đó.");
    if (input.amount !== pay.amount) throw new Stop(`Số tiền nhận được (${vnd(input.amount)}) không khớp với đơn (${vnd(pay.amount)}).`);
    const plan = (await tx.select().from(plans).where(eq(plans.id, pay.planId)))[0];
    if (!plan) throw new Stop("Không tìm thấy gói của đơn này.");
    await tx.select({ id: users.id }).from(users).where(eq(users.id, pay.userId)).for("update");

    const now = new Date();
    const lic = (await tx.select().from(licenses).where(eq(licenses.userId, pay.userId)).orderBy(desc(licenses.createdAt)).limit(1).for("update"))[0];
    if (lic?.status === "REVOKED") throw new Stop("License của khách đang bị thu hồi. Khôi phục License trước rồi mới xác nhận đơn.");
    const sub = (await tx.select().from(subscriptions).where(and(eq(subscriptions.userId, pay.userId), ne(subscriptions.status, "CANCELLED"))).orderBy(desc(subscriptions.createdAt)).limit(1))[0];

    // còn hạn thì cộng nối tiếp, hết hạn thì tính từ bây giờ
    const base = Math.max(now.getTime(), lic?.expiresAt?.getTime() ?? 0, sub?.expiresAt?.getTime() ?? 0);
    const expiresAt = new Date(base + plan.days * DAY);
    const [s2] = await tx.insert(subscriptions).values({ userId: pay.userId, planId: plan.id, status: "ACTIVE", startedAt: now, expiresAt }).returning({ id: subscriptions.id });

    let licId = lic?.id, key = lic?.key;
    if (lic) await tx.update(licenses).set({ status: "ACTIVE", expiresAt }).where(eq(licenses.id, lic.id));
    else {
      const [n] = await tx.insert(licenses).values({ userId: pay.userId, key: createLicenseKey(), status: "ACTIVE", expiresAt }).returning();
      licId = n.id; key = n.key;
    }
    await tx.update(payments).set({
      status: "APPROVED", approvedAt: now, processedAt: now, processedBy: actor.id, subscriptionId: s2.id, licenseId: licId, grantedDays: plan.days,
      txnCode: input.txnCode || pay.txnCode, note: input.note || pay.note,
    }).where(eq(payments.id, id));

    await tx.insert(notifications).values({ userId: pay.userId, kind: "ok", title: "Đã xác nhận thanh toán", body: `Đơn ${pay.ref}, gói ${plan.nameVi}. Bản quyền dùng đến ${dateVN(expiresAt)}.` });
    const done = `${lic ? "Gia hạn" : "Cấp mới"} License ${key} đến ${dateVN(expiresAt)}`;
    await audit(actor, "payment.approve", { type: "payment", id, label: pay.ref, detail: `${vnd(pay.amount)}, ${plan.nameVi}. ${done}.` }, tx);
    await audit(actor, lic ? "license.extend" : "license.create", { type: "license", id: licId, label: key, detail: `Theo đơn ${pay.ref}, +${plan.days} ngày, đến ${dateVN(expiresAt)}.` }, tx);
    return `Đã xác nhận đơn ${pay.ref}. ${done}.`;
  });
}

export function rejectPayment(id: string, actor: Actor, reason: string) {
  return run(actor, "payment.reject", id, async (tx) => {
    const pay = (await tx.select().from(payments).where(eq(payments.id, id)).for("update"))[0];
    if (!pay) throw new Stop("Không tìm thấy đơn hàng.");
    if (pay.status !== "PENDING" && pay.status !== "AWAITING") throw new Stop("Đơn này đã được xử lý trước đó.");
    await tx.update(payments).set({ status: "REJECTED", processedAt: new Date(), processedBy: actor.id, note: reason }).where(eq(payments.id, id));
    await tx.insert(notifications).values({ userId: pay.userId, kind: "bad", title: "Đơn thanh toán bị từ chối", body: `Đơn ${pay.ref}. Lý do: ${reason}` });
    await audit(actor, "payment.reject", { type: "payment", id, label: pay.ref, detail: reason }, tx);
    return `Đã từ chối đơn ${pay.ref}.`;
  });
}

/** Đánh dấu đã hoàn tiền và trừ lại đúng số ngày đơn này đã cộng. Tiền do admin tự chuyển trả ngoài hệ thống. */
export function refundPayment(id: string, actor: Actor, reason: string) {
  return run(actor, "payment.refund", id, async (tx) => {
    const pay = (await tx.select().from(payments).where(eq(payments.id, id)).for("update"))[0];
    if (!pay) throw new Stop("Không tìm thấy đơn hàng.");
    if (pay.status !== "APPROVED") throw new Stop("Chỉ hoàn tiền được cho đơn đã xác nhận thành công.");
    await tx.select({ id: users.id }).from(users).where(eq(users.id, pay.userId)).for("update");
    const plan = (await tx.select().from(plans).where(eq(plans.id, pay.planId)))[0];
    const days = pay.grantedDays ?? plan?.days ?? 0;
    const now = new Date();

    const own = pay.subscriptionId ? (await tx.select().from(subscriptions).where(eq(subscriptions.id, pay.subscriptionId)))[0] : undefined;
    if (own) {
      await tx.update(subscriptions).set({ status: "CANCELLED" }).where(eq(subscriptions.id, own.id));
      // các gói mua sau được cộng nối tiếp trên đơn này nên cũng lùi lại
      await tx.update(subscriptions).set({ expiresAt: sql`${subscriptions.expiresAt} - make_interval(days => ${days})` })
        .where(and(eq(subscriptions.userId, pay.userId), gte(subscriptions.createdAt, own.createdAt), ne(subscriptions.id, own.id), ne(subscriptions.status, "CANCELLED")));
    }
    const lic = (await tx.select().from(licenses).where(pay.licenseId ? eq(licenses.id, pay.licenseId) : eq(licenses.userId, pay.userId)).orderBy(desc(licenses.createdAt)).limit(1).for("update"))[0];
    let text = "Không có License liên quan.";
    if (lic?.expiresAt) {
      const exp = new Date(Math.min(lic.expiresAt.getTime(), Math.max(now.getTime(), lic.expiresAt.getTime() - days * DAY)));
      await tx.update(licenses).set({ expiresAt: exp }).where(eq(licenses.id, lic.id));
      text = `License ${lic.key} lùi ${days} ngày, còn đến ${dateVN(exp)}.`;
    }
    await tx.update(payments).set({ status: "REFUNDED", processedAt: now, processedBy: actor.id, note: reason }).where(eq(payments.id, id));
    await tx.insert(notifications).values({ userId: pay.userId, kind: "info", title: "Đơn đã được hoàn tiền", body: `Đơn ${pay.ref}, ${vnd(pay.amount)}. Lý do: ${reason}` });
    await audit(actor, "payment.refund", { type: "payment", id, label: pay.ref, detail: `${vnd(pay.amount)}. ${reason}. ${text}` }, tx);
    return `Đã ghi nhận hoàn tiền đơn ${pay.ref}. ${text}`;
  });
}
