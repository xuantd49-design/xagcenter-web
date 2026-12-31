import { and, desc, eq, gt, inArray, isNull, ne, or } from "drizzle-orm";
import { db } from "@/db";
import { deviceEvents, licenseDevices, licenses, notifications, plans, subscriptions, users } from "@/db/schema";
import { createLicenseKey } from "@/db/id";
import { Stop, runAction } from "@/lib/action";
import { audit, clientIp, type Actor } from "@/lib/audit";
import { selfUnbindLimit } from "@/lib/features";
import { dateVN } from "@/lib/format";

const DAY = 864e5;

/** License còn dùng được của từng khách, để admin chọn khi duyệt đơn. */
export async function payableLicenses(userIds: string[]) {
  const m = new Map<string, [string, string][]>();
  if (!userIds.length) return m;
  const rows = await db.select().from(licenses).where(and(inArray(licenses.userId, userIds), ne(licenses.status, "REVOKED"))).orderBy(desc(licenses.createdAt));
  for (const l of rows) m.set(l.userId, [...(m.get(l.userId) ?? []), [l.id, `${l.key}, hết hạn ${dateVN(l.expiresAt)}`]]);
  return m;
}

export type LicenseOp = "unbind" | "revoke" | "restore" | "lock" | "unlock" | "extend" | "limit";

export function licenseAction(actor: Actor, id: string, op: LicenseOp, o: { reason?: string; days?: number; machineId?: string; maxDevices?: number } = {}) {
  const target = async () => ({ type: "license", id, label: (await db.select({ k: licenses.key }).from(licenses).where(eq(licenses.id, id)).limit(1))[0]?.k });
  return runAction(actor, `license.${op}`, target, async (tx) => {
    const l = (await tx.select().from(licenses).where(eq(licenses.id, id)).for("update"))[0];
    if (!l) throw new Stop("Không tìm thấy License.");
    const now = new Date(), alive = l.expiresAt && l.expiresAt > now ? "ACTIVE" as const : "EXPIRED" as const;
    const log = (detail?: string) => audit(actor, `license.${op}`, { type: "license", id, label: l.key, detail }, tx);
    const tell = (kind: string, title: string, body: string) => tx.insert(notifications).values({ userId: l.userId, kind, title, body });
    const set = (v: Partial<typeof licenses.$inferInsert>) => tx.update(licenses).set(v).where(eq(licenses.id, id));

    switch (op) {
      case "unbind": {
        const on = await tx.select().from(licenseDevices).where(eq(licenseDevices.licenseId, id));
        if (!on.length) throw new Stop("License này chưa gắn máy nào.");
        if (on.length > 1 && !o.machineId) throw new Stop("License này gắn nhiều máy. Chọn máy cần gỡ.");
        const m = o.machineId ? on.find((x) => x.machineId === o.machineId)?.machineId : on[0].machineId;
        if (!m) throw new Stop("Máy này không còn gắn với License.");
        await tx.delete(licenseDevices).where(and(eq(licenseDevices.licenseId, id), eq(licenseDevices.machineId, m)));
        await set({ machineId: on.find((x) => x.machineId !== m)?.machineId ?? null });
        await tx.insert(deviceEvents).values({ licenseId: id, machineId: m, event: "UNBIND", ip: clientIp() });
        await log(`Máy ${m}`);
        return `Đã gỡ máy khỏi ${l.key}. Khách kích hoạt lại được trên máy khác.`;
      }
      case "limit": {
        const n = o.maxDevices ?? 1;
        if (n === l.maxDevices) throw new Stop(`License này đang cho dùng đúng ${n} máy.`);
        await set({ maxDevices: n }); await log(`Từ ${l.maxDevices} thành ${n} máy. ${o.reason}`);
        return `${l.key} giờ dùng được trên ${n} máy.`;
      }
      case "revoke":
        if (l.status === "REVOKED") throw new Stop("License này đã bị thu hồi rồi.");
        await set({ status: "REVOKED", note: o.reason || null }); await log(o.reason);
        await tell("bad", "License bị thu hồi", `${l.key}.${o.reason ? ` Lý do: ${o.reason}` : ""}`);
        return `Đã thu hồi ${l.key}.`;
      case "restore":
        if (l.status !== "REVOKED") throw new Stop("License này không bị thu hồi.");
        await set({ status: alive, note: null }); await log(); await tell("ok", "License được khôi phục", l.key);
        return `Đã khôi phục ${l.key}.`;
      case "lock":
        if (l.status === "LOCKED" || l.status === "REVOKED") throw new Stop("License này đang bị khoá hoặc đã thu hồi.");
        await set({ status: "LOCKED", note: o.reason || null }); await log(o.reason);
        await tell("bad", "License tạm khoá", `${l.key}.${o.reason ? ` Lý do: ${o.reason}` : ""}`);
        return `Đã tạm khoá ${l.key}.`;
      case "unlock":
        if (l.status !== "LOCKED") throw new Stop("License này không bị khoá.");
        await set({ status: alive, note: null }); await log(); await tell("ok", "License đã mở khoá", l.key);
        return `Đã mở khoá ${l.key}.`;
      case "extend": {
        if (l.status === "REVOKED" || l.status === "LOCKED") throw new Stop("License đang bị khoá hoặc thu hồi. Mở lại trước khi gia hạn.");
        const days = o.days ?? 0;
        const expiresAt = new Date(Math.max(now.getTime(), l.expiresAt?.getTime() ?? 0) + days * DAY);
        await set({ expiresAt, status: "ACTIVE" });
        const sub = (await tx.select({ id: subscriptions.id }).from(subscriptions).where(and(eq(subscriptions.userId, l.userId), ne(subscriptions.status, "CANCELLED"), or(isNull(subscriptions.licenseId), eq(subscriptions.licenseId, id)))).orderBy(desc(subscriptions.createdAt)).limit(1))[0];
        if (sub) await tx.update(subscriptions).set({ expiresAt, status: "ACTIVE" }).where(eq(subscriptions.id, sub.id));
        await log(`+${days} ngày, đến ${dateVN(expiresAt)}. ${o.reason}`);
        await tell("ok", "License được gia hạn", `${l.key} thêm ${days} ngày, dùng đến ${dateVN(expiresAt)}.`);
        return `Đã gia hạn ${l.key} thêm ${days} ngày, đến ${dateVN(expiresAt)}.`;
      }
    }
  });
}

/** Admin cấp tay (tặng, đổi trả, máy thứ hai...). Bắt buộc có lý do và luôn vào nhật ký. */
export function createLicense(actor: Actor, o: { email: string; planId: string; days: number; reason: string }) {
  return runAction(actor, "license.create", { type: "license", label: o.email }, async (tx) => {
    const u = (await tx.select().from(users).where(eq(users.email, o.email)).for("update"))[0];
    if (!u) throw new Stop("Không có tài khoản nào dùng email này. Khách cần đăng ký trước.");
    if (u.status === "LOCKED") throw new Stop("Tài khoản này đang bị khoá.");
    const plan = (await tx.select().from(plans).where(eq(plans.id, o.planId)))[0];
    if (!plan) throw new Stop("Không tìm thấy gói đã chọn.");
    const now = new Date(), expiresAt = new Date(now.getTime() + o.days * DAY);
    const [l] = await tx.insert(licenses).values({ userId: u.id, key: createLicenseKey(), status: "ACTIVE", expiresAt, planId: plan.id, maxDevices: plan.maxDevices }).returning();
    await tx.insert(subscriptions).values({ userId: u.id, planId: plan.id, licenseId: l.id, status: "ACTIVE", startedAt: now, expiresAt });
    await tx.insert(notifications).values({ userId: u.id, kind: "ok", title: "Bạn có License mới", body: `${l.key}, dùng đến ${dateVN(expiresAt)}.` });
    await audit(actor, "license.create", { type: "license", id: l.id, label: l.key, detail: `Cấp tay cho ${u.email}, ${plan.nameVi}, ${o.days} ngày. ${o.reason}` }, tx);
    return `Đã cấp ${l.key} cho ${u.email}, dùng đến ${dateVN(expiresAt)}.`;
  });
}

export type Bound = typeof licenseDevices.$inferSelect;
/** Máy đang gắn của từng License. */
export async function boundDevices(ids: string[]) {
  const m = new Map<string, Bound[]>();
  if (ids.length) for (const d of await db.select().from(licenseDevices).where(inArray(licenseDevices.licenseId, ids)).orderBy(licenseDevices.boundAt)) m.set(d.licenseId, [...(m.get(d.licenseId) ?? []), d]);
  return m;
}

const WINDOW = 30 * DAY;
/** Khách tự gỡ máy. Khoá dòng License nên bấm nhiều lần cùng lúc cũng không vượt số lần. Trả về câu lỗi, hoặc null nếu xong. */
export async function selfUnbind(userId: string, licenseId: string, machineId: string): Promise<string | null> {
  const limit = selfUnbindLimit();
  if (!limit) return "Chức năng tự gỡ máy đang tắt. Nhắn nhóm Zalo để được hỗ trợ.";
  return db.transaction(async (tx) => {
    const l = (await tx.select().from(licenses).where(and(eq(licenses.id, licenseId), eq(licenses.userId, userId))).for("update"))[0];
    if (!l) return "Không tìm thấy mã bản quyền này trong tài khoản của bạn.";
    if (l.status === "REVOKED" || l.status === "LOCKED") return "Mã này đang bị khoá hoặc đã thu hồi nên không tự gỡ máy được.";
    const on = await tx.select().from(licenseDevices).where(eq(licenseDevices.licenseId, l.id));
    if (!on.some((d) => d.machineId === machineId)) return "Máy này không còn gắn với mã. Tải lại trang để xem danh sách mới.";
    const used = await tx.select({ id: deviceEvents.id }).from(deviceEvents).where(and(eq(deviceEvents.licenseId, l.id), eq(deviceEvents.event, "SELF_UNBIND"), gt(deviceEvents.createdAt, new Date(Date.now() - WINDOW))));
    if (used.length >= limit) return `Mỗi mã chỉ tự gỡ được ${limit} lần trong 30 ngày. Nhắn nhóm Zalo nếu cần gấp.`;
    await tx.delete(licenseDevices).where(and(eq(licenseDevices.licenseId, l.id), eq(licenseDevices.machineId, machineId)));
    await tx.update(licenses).set({ machineId: on.find((d) => d.machineId !== machineId)?.machineId ?? null }).where(eq(licenses.id, l.id));
    await tx.insert(deviceEvents).values({ licenseId: l.id, machineId, event: "SELF_UNBIND", ip: clientIp() });
    return null;
  });
}

/** Số lần tự gỡ còn lại của từng License, và ngày được gỡ tiếp nếu đã hết. */
export async function unbindQuota(ids: string[]) {
  const limit = selfUnbindLimit(), m = new Map<string, Date[]>();
  if (ids.length) for (const e of await db.select({ l: deviceEvents.licenseId, at: deviceEvents.createdAt }).from(deviceEvents).where(and(inArray(deviceEvents.licenseId, ids), eq(deviceEvents.event, "SELF_UNBIND"), gt(deviceEvents.createdAt, new Date(Date.now() - WINDOW)))).orderBy(desc(deviceEvents.createdAt))) m.set(e.l, [...(m.get(e.l) ?? []), e.at]);
  return { limit, of: (id: string) => { const u = m.get(id) ?? [], left = Math.max(0, limit - u.length); return { left, next: left || !limit ? null : new Date(u[limit - 1].getTime() + WINDOW) }; } };
}
