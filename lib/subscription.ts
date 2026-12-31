import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { licenseDevices, plans, subscriptions, licenses } from "@/db/schema";
import { createLicenseKey } from "@/db/id";
import { isAdmin } from "@/lib/roles";
import { featureMode } from "@/lib/features";

export async function getPlanByCode(code: string) {
  return (await db.select().from(plans).where(eq(plans.code, code)).limit(1))[0] ?? null;
}

/** New user: give a trial subscription + an active license. */
export async function issueTrial(userId: string) {
  const trial = await getPlanByCode("trial");
  if (!trial || !trial.active) return; // tắt gói dùng thử thì tài khoản mới không có License
  const now = new Date();
  const expiresAt = new Date(now.getTime() + trial.days * 864e5);
  const [l] = await db.insert(licenses).values({ userId, key: createLicenseKey(), status: "ACTIVE", expiresAt, planId: trial.id, maxDevices: trial.maxDevices }).returning({ id: licenses.id });
  await db.insert(subscriptions).values({ userId, planId: trial.id, licenseId: l.id, status: "ACTIVE", startedAt: now, expiresAt });
}

/** Whether a license's plugin gets every feature, or only the door library group. */
export async function hasFullFeatures(user: { id: string; role: string }, planId: string | null) {
  const mode = featureMode();
  if (isAdmin(user) || mode === "all") return true;
  if (mode !== "paid") return false;
  // License chưa rõ gói thì dựa vào thuê bao hiện tại của khách
  const plan = planId ? (await db.select().from(plans).where(eq(plans.id, planId)).limit(1))[0] : (await getAccount(user.id)).plan;
  return !!plan && plan.code !== "trial";
}

export async function getAccount(userId: string) {
  const sub = (await db.select().from(subscriptions).where(and(eq(subscriptions.userId, userId), ne(subscriptions.status, "CANCELLED"))).orderBy(desc(subscriptions.createdAt)).limit(1))[0] ?? null;
  const plan = sub ? (await db.select().from(plans).where(eq(plans.id, sub.planId)).limit(1))[0] ?? null : null;
  const lic = (await db.select().from(licenses).where(eq(licenses.userId, userId)).orderBy(desc(licenses.createdAt)).limit(1))[0] ?? null;
  const now = new Date();
  const active = !!sub && sub.status === "ACTIVE" && !!sub.expiresAt && sub.expiresAt > now;
  const daysLeft = sub?.expiresAt ? Math.max(0, Math.ceil((sub.expiresAt.getTime() - now.getTime()) / 864e5)) : 0;
  const lics = await db.select().from(licenses).where(eq(licenses.userId, userId)).orderBy(desc(licenses.createdAt));
  const used = await db.select().from(licenseDevices).innerJoin(licenses, eq(licenses.id, licenseDevices.licenseId)).where(eq(licenses.userId, userId));
  const devices = (id: string) => used.filter((x) => x.license_devices.licenseId === id).length;
  return { sub, plan, lic, lics, devices, active, daysLeft };
}
