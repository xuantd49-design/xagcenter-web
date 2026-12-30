import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { plans, payments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { createPaymentRef } from "@/db/id";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const code: string | undefined = body?.planCode;
  if (!code || code === "trial") return NextResponse.json({ error: "invalid_plan" }, { status: 400 });

  const plan = (await db.select().from(plans).where(eq(plans.code, code)).limit(1))[0];
  if (!plan) return NextResponse.json({ error: "invalid_plan" }, { status: 400 });

  const cnt = Number((await db.select({ c: sql<number>`count(*)` }).from(payments))[0]?.c ?? 0);
  const ref = createPaymentRef(cnt + 1);
  const [p] = await db.insert(payments).values({
    userId: user.id, planId: plan.id, amount: plan.price, ref, status: "PENDING",
  }).returning();

  return NextResponse.json({ ok: true, ref: p.ref });
}
