import { NextResponse } from "next/server";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { deviceEvents, licenses, users } from "@/db/schema";
import { clientIp } from "@/lib/audit";
import { hasFullFeatures } from "@/lib/subscription";

/**
 * Plugin calls this at launch.
 * Body: { key: string, machineId: string }
 * Returns: { valid: boolean, full?, reason?, expiresAt?, name? }  (full = mọi chức năng; false = chỉ nhóm thư viện cửa)
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const key: string = (body?.key ?? "").toString().trim().toUpperCase();
  const machineId: string = (body?.machineId ?? "").toString().trim();
  if (!key) return NextResponse.json({ valid: false, reason: "missing_key" }, { status: 400 });

  const lic = (await db.select().from(licenses).where(eq(licenses.key, key)).limit(1))[0];
  if (!lic) return NextResponse.json({ valid: false, reason: "not_found" }, { status: 404 });

  // always record the check
  await db.update(licenses).set({ lastCheck: new Date(), checks: sql`${licenses.checks} + 1` }).where(eq(licenses.id, lic.id));

  if (lic.status === "REVOKED") return NextResponse.json({ valid: false, reason: "revoked" });

  const now = new Date();
  if (!lic.expiresAt || lic.expiresAt < now) {
    if (lic.status !== "EXPIRED") await db.update(licenses).set({ status: "EXPIRED" }).where(eq(licenses.id, lic.id));
    return NextResponse.json({ valid: false, reason: "expired", expiresAt: lic.expiresAt });
  }

  // machine binding: bind on first use, reject if different machine
  if (!lic.machineId) {
    if (machineId) {
      // hai máy cùng kích hoạt một lúc: chỉ máy đầu tiên được gắn
      const [b] = await db.update(licenses).set({ machineId }).where(and(eq(licenses.id, lic.id), isNull(licenses.machineId))).returning({ id: licenses.id });
      if (!b) return NextResponse.json({ valid: false, reason: "machine_mismatch" });
      await db.insert(deviceEvents).values({ licenseId: lic.id, machineId: machineId.slice(0, 120), event: "BIND", ip: clientIp() });
    }
  } else if (machineId && lic.machineId !== machineId) {
    await db.insert(deviceEvents).values({ licenseId: lic.id, machineId: machineId.slice(0, 120), event: "MISMATCH", ip: clientIp() });
    return NextResponse.json({ valid: false, reason: "machine_mismatch" });
  }

  if (lic.status !== "ACTIVE") await db.update(licenses).set({ status: "ACTIVE" }).where(eq(licenses.id, lic.id));

  const u = (await db.select({ name: users.name, email: users.email, role: users.role }).from(users).where(eq(users.id, lic.userId)).limit(1))[0];
  return NextResponse.json({
    valid: true,
    full: u ? await hasFullFeatures({ id: lic.userId, role: u.role }) : false,
    expiresAt: lic.expiresAt,
    daysLeft: Math.max(0, Math.ceil((lic.expiresAt.getTime() - now.getTime()) / 864e5)),
    name: u?.name ?? u?.email ?? null,
  });
}
