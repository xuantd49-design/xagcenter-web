import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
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

  const plan = (await db.select().from(plans).where(and(eq(plans.code, code), eq(plans.active, true))).limit(1))[0];
  if (!plan) return NextResponse.json({ error: "invalid_plan" }, { status: 400 });

  // đơn cùng gói, cùng giá còn chưa trả tiền thì dùng lại, không đẻ thêm đơn
  const open = (await db.select({ ref: payments.ref }).from(payments)
    .where(and(eq(payments.userId, user.id), eq(payments.planId, plan.id), eq(payments.amount, plan.price), eq(payments.orderDays, plan.days), eq(payments.orderDevices, plan.maxDevices), eq(payments.status, "PENDING")))
    .orderBy(desc(payments.createdAt)).limit(1))[0];
  if (open) return NextResponse.json({ ok: true, ref: open.ref });

  for (let i = 0; i < 5; i++) {
    const [p] = await db.insert(payments).values({ userId: user.id, planId: plan.id, amount: plan.price, orderDays: plan.days, orderDevices: plan.maxDevices, ref: createPaymentRef(), status: "PENDING" })
      .onConflictDoNothing({ target: payments.ref }).returning({ ref: payments.ref });
    if (p) return NextResponse.json({ ok: true, ref: p.ref });
  }
  return NextResponse.json({ error: "try_again" }, { status: 503 });
}
