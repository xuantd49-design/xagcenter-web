import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

/** Khách báo đã chuyển khoản: chỉ đổi sang "chờ xác nhận", không cấp License. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401 });
  const b = (await req.json().catch(() => null)) as { ref?: string; txnCode?: string } | null;
  const [p] = await db.update(payments).set({ status: "AWAITING", claimedAt: new Date(), txnCode: String(b?.txnCode ?? "").trim().slice(0, 60) || null })
    .where(and(eq(payments.ref, String(b?.ref ?? "")), eq(payments.userId, user.id), eq(payments.status, "PENDING"))).returning({ id: payments.id });
  return p ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Đơn này đã được gửi hoặc đã xử lý." }, { status: 409 });
}
