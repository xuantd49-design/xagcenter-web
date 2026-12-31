import { NextResponse } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { deviceEvents, licenseDevices, licenses, plans, users } from "@/db/schema";
import { clientIp } from "@/lib/audit";
import { trialGuard } from "@/lib/features";
import { isAdmin } from "@/lib/roles";
import { hasFullFeatures } from "@/lib/subscription";

/** Câu báo cho khách. Plugin đời mới hiện thẳng câu này, plugin cũ tự dịch theo reason. */
const MSG: Record<string, string> = {
  not_found: "Mã bản quyền không đúng.", revoked: "Mã bản quyền đã bị thu hồi.", locked: "License đang tạm khoá. Liên hệ XAGCenter để được hỗ trợ.",
  account_locked: "Tài khoản đang bị khoá. Liên hệ XAGCenter để được hỗ trợ.", expired: "Đã hết hạn sử dụng. Gia hạn tại xagcenter-web.vercel.app",
  machine_mismatch: "Mã này đã dùng đủ số máy cho phép. Gỡ máy cũ ở trang Tài khoản trên web.", trial_used: "Máy này đã dùng thử ở một tài khoản khác. Hãy mua gói để dùng tiếp.",
};
const no = (reason: string, extra: object = {}, status = 200) => NextResponse.json({ valid: false, reason, message: MSG[reason], ...extra }, { status });

/**
 * Plugin calls this at launch.
 * Body: { key: string, machineId: string, machineName?: string }
 * Returns: { valid: boolean, full?, reason?, message?, expiresAt?, name? }  (full = mọi chức năng; false = chỉ nhóm thư viện cửa)
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const key: string = (body?.key ?? "").toString().trim().toUpperCase();
  const machine: string = (body?.machineId ?? "").toString().trim().slice(0, 120);
  const name = (body?.machineName ?? "").toString().trim().slice(0, 60) || null;
  if (!key) return no("missing_key", {}, 400);

  const lic = (await db.select().from(licenses).where(eq(licenses.key, key)).limit(1))[0];
  if (!lic) return no("not_found", {}, 404);
  await db.update(licenses).set({ checks: sql`${licenses.checks} + 1` }).where(eq(licenses.id, lic.id));

  if (lic.status === "REVOKED") return no("revoked");
  if (lic.status === "LOCKED") return no("locked");
  const u = (await db.select({ name: users.name, email: users.email, role: users.role, status: users.status }).from(users).where(eq(users.id, lic.userId)).limit(1))[0];
  if (u?.status === "LOCKED") return no("account_locked");

  const now = new Date();
  if (!lic.expiresAt || lic.expiresAt < now) {
    if (lic.status !== "EXPIRED") await db.update(licenses).set({ status: "EXPIRED" }).where(eq(licenses.id, lic.id));
    return no("expired", { expiresAt: lic.expiresAt });
  }

  if (machine) {
    const denied = await db.transaction(async (tx) => {
      // khoá dòng License: nhiều máy kích hoạt cùng lúc cũng không vượt số máy cho phép
      const [cur] = await tx.select({ max: licenses.maxDevices, first: licenses.machineId, plan: plans.code }).from(licenses).leftJoin(plans, eq(plans.id, licenses.planId)).where(eq(licenses.id, lic.id)).for("update", { of: licenses });
      const on = await tx.select().from(licenseDevices).where(eq(licenseDevices.licenseId, lic.id));
      if (on.some((d) => d.machineId === machine)) {
        await tx.update(licenseDevices).set({ lastCheck: now, ...(name ? { name } : {}) }).where(and(eq(licenseDevices.licenseId, lic.id), eq(licenseDevices.machineId, machine)));
        return null;
      }
      if (on.length >= cur.max) return ["MISMATCH", "machine_mismatch"] as const;
      if (trialGuard() && cur.plan === "trial" && !(u && isAdmin(u))) {
        const other = await tx.execute(sql`select 1 from licenses l join users x on x.id = l.user_id where l.user_id <> ${lic.userId} and x.role = 'USER' and (
          exists (select 1 from license_devices d where d.license_id = l.id and d.machine_id = ${machine}) or
          exists (select 1 from device_events e where e.license_id = l.id and e.machine_id = ${machine} and e.event = 'BIND')) limit 1`);
        if (other.length) return ["TRIAL_DENIED", "trial_used"] as const;
      }
      await tx.insert(licenseDevices).values({ licenseId: lic.id, machineId: machine, name, boundAt: now, lastCheck: now });
      if (!cur.first) await tx.update(licenses).set({ machineId: machine }).where(eq(licenses.id, lic.id));
      await tx.insert(deviceEvents).values({ licenseId: lic.id, machineId: machine, event: "BIND", ip: clientIp() });
      return null;
    });
    if (denied) {
      // máy lạ thử nhiều lần liên tiếp chỉ ghi một dòng mỗi giờ
      const seen = await db.select({ id: deviceEvents.id }).from(deviceEvents).where(and(eq(deviceEvents.licenseId, lic.id), eq(deviceEvents.machineId, machine), eq(deviceEvents.event, denied[0]), gt(deviceEvents.createdAt, new Date(now.getTime() - 36e5)))).limit(1);
      if (!seen.length) await db.insert(deviceEvents).values({ licenseId: lic.id, machineId: machine, event: denied[0], ip: clientIp() });
      return no(denied[1]);
    }
  }
  // chỉ máy hợp lệ mới tính là "kiểm tra gần nhất"
  await db.update(licenses).set({ lastCheck: now, ...(lic.status !== "ACTIVE" ? { status: "ACTIVE" as const } : {}) }).where(eq(licenses.id, lic.id));

  return NextResponse.json({
    valid: true,
    full: u ? await hasFullFeatures({ id: lic.userId, role: u.role }, lic.planId) : false,
    expiresAt: lic.expiresAt,
    daysLeft: Math.max(0, Math.ceil((lic.expiresAt.getTime() - now.getTime()) / 864e5)),
    name: u?.name ?? u?.email ?? null,
  });
}
