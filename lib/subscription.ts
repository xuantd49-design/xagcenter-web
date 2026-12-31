import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { plans, subscriptions, licenses } from "@/db/schema";
import { createLicenseKey } from "@/db/id";
import { isAdmin } from "@/lib/roles";
import { TRIAL_DAYS, featureMode } from "@/lib/features";

export async function getPlanByCode(code: string) {
  return (await db.select().from(plans).where(eq(plans.code, code)).limit(1))[0] ?? null;
}

/** New user: give a trial subscription + an active license. */
export async function issueTrial(userId: string) {
  const trial = await getPlanByCode("trial");
  if (!trial) return;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + TRIAL_DAYS * 864e5);
  await db.insert(subscriptions).values({ userId, planId: trial.id, status: "ACTIVE", startedAt: now, expiresAt });
  await db.insert(licenses).values({ userId, key: createLicenseKey(), status: "ACTIVE", expiresAt });
}

/** Whether this user's plugin gets every feature, or only the door library group. */
export async function hasFullFeatures(user: { id: string; role: string }) {
  const mode = featureMode();
  if (isAdmin(user) || mode === "all") return true;
  if (mode !== "paid") return false;
  const { active, plan } = await getAccount(user.id);
  return active && !!plan && plan.code !== "trial";
}

export async function getAccount(userId: string) {
  const sub = (await db.select().from(subscriptions).where(and(eq(subscriptions.userId, userId), ne(subscriptions.status, "CANCELLED"))).orderBy(desc(subscriptions.createdAt)).limit(1))[0] ?? null;
  const plan = sub ? (await db.select().from(plans).where(eq(plans.id, sub.planId)).limit(1))[0] ?? null : null;
  const lic = (await db.select().from(licenses).where(eq(licenses.userId, userId)).orderBy(desc(licenses.createdAt)).limit(1))[0] ?? null;
  const now = new Date();
  const active = !!sub && sub.status === "ACTIVE" && !!sub.expiresAt && sub.expiresAt > now;
  const daysLeft = sub?.expiresAt ? Math.max(0, Math.ceil((sub.expiresAt.getTime() - now.getTime()) / 864e5)) : 0;
  return { sub, plan, lic, active, daysLeft };
}
