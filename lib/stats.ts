import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users, downloads, visits, payments, licenses } from "@/db/schema";

export async function getAdminStats() {
  const n = async (q: Promise<{ c: number }[]>) => Number((await q)[0]?.c ?? 0);
  const users_ = await n(db.select({ c: sql<number>`count(*)` }).from(users));
  const downloads_ = await n(db.select({ c: sql<number>`count(*)` }).from(downloads));
  const visits_ = await n(db.select({ c: sql<number>`count(*)` }).from(visits));
  const pending_ = await n(db.select({ c: sql<number>`count(*)` }).from(payments).where(eq(payments.status, "PENDING")));
  const activeLic_ = await n(db.select({ c: sql<number>`count(*)` }).from(licenses).where(eq(licenses.status, "ACTIVE")));
  const revenue_ = Number(
    (await db.select({ c: sql<number>`coalesce(sum(${payments.amount}),0)` }).from(payments).where(eq(payments.status, "APPROVED")))[0]?.c ?? 0
  );
  return { users: users_, downloads: downloads_, visits: visits_, pending: pending_, activeLicenses: activeLic_, revenue: revenue_ };
}
