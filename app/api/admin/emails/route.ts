import { NextResponse } from "next/server";
import { and, eq, gt, isNotNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { emails } from "@/db/schema";
import { getAdmin } from "@/lib/admin";
import { flushMail, mailReady, sendNow } from "@/lib/mail";

export const maxDuration = 30;
const body = z.discriminatedUnion("action", [z.object({ action: z.literal("test"), to: z.string().trim().toLowerCase().email("Email không hợp lệ.").max(200) }), z.object({ action: z.literal("retry"), id: z.string().min(1) })]);
const bad = (error: string, status = 409) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const admin = await getAdmin();
  if (!admin) return bad("Bạn không có quyền.", 403);
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return bad(p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.", 400);
  if (!mailReady()) return bad("Chưa cài hộp thư gửi. Thêm MAIL_USER và MAIL_PASS trên Vercel rồi deploy lại.");
  const d = p.data;
  if (d.action === "test") {
    const [n] = await db.select({ c: sql<number>`count(*)::int` }).from(emails).where(and(eq(emails.kind, "test"), gt(emails.createdAt, new Date(Date.now() - 3600e3))));
    if (n.c >= 10) return bad("Đã gửi thử 10 lần trong 1 giờ. Thử lại sau.");
    const err = await sendNow({ kind: "test", to: d.to, userId: admin.id, subject: "Thư thử từ XAGCenter", letter: { title: "Web đã gửi được email", lines: ["Đây là thư thử từ trang quản trị XAGCenter. Bạn nhận được thư này nghĩa là phần gửi email đã chạy đúng."] } });
    return err ? bad(err) : NextResponse.json({ ok: true, message: `Đã gửi thư thử tới ${d.to}. Không thấy thì xem mục Spam.` });
  }
  const [m] = await db.update(emails).set({ status: "PENDING", attempts: 0, triedAt: null }).where(and(eq(emails.id, d.id), eq(emails.status, "FAILED"), isNotNull(emails.body))).returning({ to: emails.toEmail });
  if (!m) return bad("Thư này không gửi lại được.");
  await flushMail({ limit: 1, ids: [d.id] });
  const [r] = await db.select({ s: emails.status, e: emails.error }).from(emails).where(eq(emails.id, d.id));
  return r.s === "SENT" ? NextResponse.json({ ok: true, message: `Đã gửi lại tới ${m.to}.` }) : bad(r.e ?? "Thư đang được gửi, tải lại trang sau ít phút.");
}
