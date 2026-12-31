import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { vnd } from "@/lib/format";
import { flushMail, queueOwners } from "@/lib/mail";

export const maxDuration = 30;

/** Khách báo đã chuyển khoản: chỉ đổi sang "chờ xác nhận", không cấp License. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401 });
  const b = (await req.json().catch(() => null)) as { ref?: string; txnCode?: string } | null;
  const [p] = await db.update(payments).set({ status: "AWAITING", claimedAt: new Date(), txnCode: String(b?.txnCode ?? "").trim().slice(0, 60) || null })
    .where(and(eq(payments.ref, String(b?.ref ?? "")), eq(payments.userId, user.id), eq(payments.status, "PENDING"))).returning();
  if (p) try {
    await queueOwners(db, { key: `claim:${p.id}`, kind: "claim", subject: `Đơn ${p.ref} chờ xác nhận, ${vnd(p.amount)}`, letter: { title: "Khách báo đã chuyển khoản", lines: ["Kiểm tra tài khoản ngân hàng rồi xác nhận đơn trong trang quản trị."],
      facts: [["Khách", user.email], ["Mã đơn", p.ref], ["Số tiền", vnd(p.amount)], ["Mã giao dịch", p.txnCode ?? "Khách không ghi"]], button: ["Mở đơn hàng", `/admin/payments/${p.id}`], foot: "Web chưa cấp bản quyền cho đơn này." } });
    await flushMail();
  } catch (e) { console.error("claim mail", e); }
  return p ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Đơn này đã được gửi hoặc đã xử lý." }, { status: 409 });
}
