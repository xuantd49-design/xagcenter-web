import { and, desc, eq, gte, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { licenses, notifications, payments, plans, subscriptions, users } from "@/db/schema";
import { createLicenseKey } from "@/db/id";
import { Stop, runAction } from "@/lib/action";
import { audit, type Actor } from "@/lib/audit";
import { dateVN, vnd } from "@/lib/format";
import { queueMail, type Letter } from "@/lib/mail";

const DAY = 864e5;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
/** Thư cho khách về một đơn; nằm trong giao dịch nên đơn bị huỷ thao tác thì thư cũng không gửi. */
async function mailUser(tx: Tx, pay: { id: string; userId: string }, kind: string, subject: string, letter: Letter) {
  const [u] = await tx.select({ email: users.email, name: users.name }).from(users).where(eq(users.id, pay.userId));
  await queueMail(tx, { key: `${kind}:${pay.id}`, kind, to: u.email, userId: pay.userId, subject, letter: { ...letter, lines: [`Chào ${u.name || u.email},`, ...letter.lines] } });
}
const run = (actor: Actor, action: string, id: string, fn: Parameters<typeof runAction>[3]) => runAction(actor, action, async () => {
  const p = (await db.select({ ref: payments.ref }).from(payments).where(eq(payments.id, id)).limit(1))[0];
  return { type: "payment", id, label: p?.ref };
}, fn, { pay_txn_approved_uq: "Mã giao dịch ngân hàng này đã dùng để duyệt một đơn khác." });

/**
 * Xác nhận thanh toán. Khoá dòng đơn hàng và khách hàng trong một giao dịch database,
 * nên bấm hai lần hoặc hai admin cùng bấm thì chỉ một lần có hiệu lực.
 */
export function approvePayment(id: string, actor: Actor, input: { amount: number; txnCode?: string; note?: string; licenseId?: string }) {
  return run(actor, "payment.approve", id, async (tx) => {
    const pay = (await tx.select().from(payments).where(eq(payments.id, id)).for("update"))[0];
    if (!pay) throw new Stop("Không tìm thấy đơn hàng.");
    if (pay.status !== "PENDING" && pay.status !== "AWAITING") throw new Stop("Đơn này đã được xử lý trước đó.");
    if (input.amount !== pay.amount) throw new Stop(`Số tiền nhận được (${vnd(input.amount)}) không khớp với đơn (${vnd(pay.amount)}).`);
    const plan = (await tx.select().from(plans).where(eq(plans.id, pay.planId)))[0];
    if (!plan) throw new Stop("Không tìm thấy gói của đơn này.");
    await tx.select({ id: users.id }).from(users).where(eq(users.id, pay.userId)).for("update");

    const now = new Date();
    const all = await tx.select().from(licenses).where(eq(licenses.userId, pay.userId)).orderBy(desc(licenses.createdAt)).for("update");
    const usable = all.filter((l) => l.status !== "REVOKED");
    if (all.length && !usable.length) throw new Stop("License của khách đang bị thu hồi. Khôi phục License trước rồi mới xác nhận đơn.");
    if (usable.length > 1 && !input.licenseId) throw new Stop(`Khách có ${usable.length} License. Chọn License được gia hạn.`);
    const lic = input.licenseId ? usable.find((l) => l.id === input.licenseId) : usable[0];
    if (input.licenseId && !lic) throw new Stop("License đã chọn không dùng được.");
    if (lic?.status === "LOCKED") throw new Stop("License của khách đang tạm khoá. Mở khoá trước rồi mới xác nhận đơn.");

    const days = pay.orderDays ?? plan.days, max = pay.orderDevices ?? plan.maxDevices; // theo lúc khách đặt
    // còn hạn thì cộng nối tiếp, hết hạn thì tính từ bây giờ
    const base = Math.max(now.getTime(), lic?.expiresAt?.getTime() ?? 0);
    const expiresAt = new Date(base + days * DAY);
    let licId = lic?.id, key = lic?.key;
    if (lic) await tx.update(licenses).set({ status: "ACTIVE", expiresAt, planId: plan.id,
      maxDevices: lic.planId === plan.id ? Math.max(lic.maxDevices, max) : max }).where(eq(licenses.id, lic.id));
    else {
      const [n] = await tx.insert(licenses).values({ userId: pay.userId, key: createLicenseKey(), status: "ACTIVE", expiresAt, planId: plan.id, maxDevices: max }).returning();
      licId = n.id; key = n.key;
    }
    const [s2] = await tx.insert(subscriptions).values({ userId: pay.userId, planId: plan.id, licenseId: licId, status: "ACTIVE", startedAt: now, expiresAt }).returning({ id: subscriptions.id });
    await tx.update(payments).set({
      status: "APPROVED", approvedAt: now, processedAt: now, processedBy: actor.id, subscriptionId: s2.id, licenseId: licId, grantedDays: days,
      txnCode: input.txnCode || pay.txnCode, note: input.note || pay.note,
    }).where(eq(payments.id, id));

    await tx.insert(notifications).values({ userId: pay.userId, kind: "ok", title: "Đã xác nhận thanh toán", body: `Đơn ${pay.ref}, gói ${plan.nameVi}. Bản quyền dùng đến ${dateVN(expiresAt)}.` });
    await mailUser(tx, pay, "approved", `Đã xác nhận thanh toán đơn ${pay.ref}`, { title: "Đã nhận được thanh toán", lines: ["Cảm ơn bạn. Bản quyền XAGCenter đã sẵn sàng. Nhập mã bên dưới vào plugin, hoặc gõ lệnh XAGKEY trong AutoCAD."],
      facts: [["Mã bản quyền", key!], ["Gói", plan.nameVi], ["Dùng đến", dateVN(expiresAt)], ["Số tiền", vnd(pay.amount)], ["Mã đơn", pay.ref]], button: ["Vào trang tài khoản", "/dashboard"] });
    const done = `${lic ? "Gia hạn" : "Cấp mới"} License ${key} đến ${dateVN(expiresAt)}`;
    await audit(actor, "payment.approve", { type: "payment", id, label: pay.ref, detail: `${vnd(pay.amount)}, ${plan.nameVi}. ${done}.` }, tx);
    await audit(actor, lic ? "license.extend" : "license.create", { type: "license", id: licId, label: key, detail: `Theo đơn ${pay.ref}, +${days} ngày, đến ${dateVN(expiresAt)}.` }, tx);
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
    await mailUser(tx, pay, "rejected", `Đơn ${pay.ref} chưa được xác nhận`, { title: "Đơn chưa được xác nhận", lines: ["Đơn thanh toán của bạn chưa xác nhận được.", `Lý do: ${reason}`], facts: [["Mã đơn", pay.ref], ["Số tiền", vnd(pay.amount)]], foot: "Nếu bạn đã chuyển khoản, gọi hoặc nhắn Zalo 0348 510 597 kèm ảnh giao dịch." });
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
        .where(and(eq(subscriptions.userId, pay.userId), gte(subscriptions.createdAt, own.createdAt), ne(subscriptions.id, own.id), ne(subscriptions.status, "CANCELLED"),
          own.licenseId ? or(isNull(subscriptions.licenseId), eq(subscriptions.licenseId, own.licenseId)) : undefined));
    }
    const lic = (await tx.select().from(licenses).where(pay.licenseId ? eq(licenses.id, pay.licenseId) : eq(licenses.userId, pay.userId)).orderBy(desc(licenses.createdAt)).limit(1).for("update"))[0];
    let text = "Không có License liên quan.";
    if (lic?.expiresAt) {
      const exp = new Date(Math.min(lic.expiresAt.getTime(), Math.max(now.getTime(), lic.expiresAt.getTime() - days * DAY)));
      // trả License về gói còn hiệu lực trước đơn này
      const prev = (await tx.select({ planId: subscriptions.planId, max: plans.maxDevices }).from(subscriptions).innerJoin(plans, eq(plans.id, subscriptions.planId)).where(and(eq(subscriptions.userId, pay.userId), ne(subscriptions.status, "CANCELLED"), or(isNull(subscriptions.licenseId), eq(subscriptions.licenseId, lic.id)))).orderBy(desc(subscriptions.createdAt)).limit(1))[0];
      await tx.update(licenses).set({ expiresAt: exp, planId: prev?.planId ?? lic.planId, ...(prev && prev.planId !== lic.planId ? { maxDevices: prev.max } : {}) }).where(eq(licenses.id, lic.id));
      text = `License ${lic.key} lùi ${days} ngày, còn đến ${dateVN(exp)}.`;
    }
    await tx.update(payments).set({ status: "REFUNDED", processedAt: now, processedBy: actor.id, note: reason }).where(eq(payments.id, id));
    await tx.insert(notifications).values({ userId: pay.userId, kind: "info", title: "Đơn đã được hoàn tiền", body: `Đơn ${pay.ref}, ${vnd(pay.amount)}. Lý do: ${reason}` });
    await mailUser(tx, pay, "refunded", `Đơn ${pay.ref} đã được hoàn tiền`, { title: "Đơn đã được hoàn tiền", lines: [`Lý do: ${reason}`], facts: [["Mã đơn", pay.ref], ["Số tiền", vnd(pay.amount)]] });
    await audit(actor, "payment.refund", { type: "payment", id, label: pay.ref, detail: `${vnd(pay.amount)}. ${reason}. ${text}` }, tx);
    return `Đã ghi nhận hoàn tiền đơn ${pay.ref}. ${text}`;
  });
}
