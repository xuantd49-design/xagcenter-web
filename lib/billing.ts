import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments, plans, subscriptions, licenses } from "@/db/schema";
import { createLicenseKey } from "@/db/id";

/** Approve a pending bank-transfer payment: extend subscription + license, mark approved. */
export async function approvePayment(paymentId: string) {
  const pay = (await db.select().from(payments).where(eq(payments.id, paymentId)).limit(1))[0];
  if (!pay || pay.status !== "PENDING") return { ok: false as const, reason: "not_pending" };
  const plan = (await db.select().from(plans).where(eq(plans.id, pay.planId)).limit(1))[0];
  if (!plan) return { ok: false as const, reason: "no_plan" };

  const now = new Date();
  const curSub = (await db.select().from(subscriptions).where(eq(subscriptions.userId, pay.userId)).orderBy(desc(subscriptions.createdAt)).limit(1))[0];
  const base = curSub?.expiresAt && curSub.expiresAt > now ? curSub.expiresAt : now; // stack time if still valid
  const expiresAt = new Date(base.getTime() + plan.days * 864e5);

  const [sub] = await db.insert(subscriptions).values({ userId: pay.userId, planId: plan.id, status: "ACTIVE", startedAt: now, expiresAt }).returning();

  const lic = (await db.select().from(licenses).where(eq(licenses.userId, pay.userId)).orderBy(desc(licenses.createdAt)).limit(1))[0];
  if (lic) await db.update(licenses).set({ status: "ACTIVE", expiresAt }).where(eq(licenses.id, lic.id));
  else await db.insert(licenses).values({ userId: pay.userId, key: createLicenseKey(), status: "ACTIVE", expiresAt });

  await db.update(payments).set({ status: "APPROVED", approvedAt: now, subscriptionId: sub.id }).where(eq(payments.id, pay.id));
  return { ok: true as const, expiresAt };
}

export async function rejectPayment(paymentId: string) {
  await db.update(payments).set({ status: "REJECTED" }).where(and(eq(payments.id, paymentId), eq(payments.status, "PENDING")));
  return { ok: true as const };
}
