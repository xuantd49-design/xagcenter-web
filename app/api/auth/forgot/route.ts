import { NextResponse } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { emails, users } from "@/db/schema";
import { clientIp } from "@/lib/audit";
import { mailReady, sendNow } from "@/lib/mail";
import { newResetPath } from "@/lib/reset";

export const maxDuration = 30;
const MIN = 30;

export async function POST(req: Request) {
  const p = z.object({ email: z.string().trim().toLowerCase().email().max(200) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Email không hợp lệ." }, { status: 400 });
  if (!mailReady()) return NextResponse.json({ error: "Web chưa gửi được email. Gọi hoặc nhắn Zalo 0348 510 597 để được cấp link đặt lại mật khẩu." }, { status: 503 });

  const ip = clientIp(), hour = new Date(Date.now() - 3600e3);
  const count = async (w: ReturnType<typeof eq>) => (await db.select({ c: sql<number>`count(*)::int` }).from(emails).where(and(eq(emails.kind, "reset"), gt(emails.createdAt, hour), w)))[0].c;
  if (ip && (await count(eq(emails.ip, ip))) >= 10) return NextResponse.json({ error: "Bạn yêu cầu quá nhiều lần. Thử lại sau 1 giờ." }, { status: 429 });

  // luôn trả lời giống nhau, không cho biết email nào có tài khoản
  const u = (await db.select().from(users).where(eq(users.email, p.data.email)).limit(1))[0];
  const justSent = !!u && (await count(and(eq(emails.userId, u.id), gt(emails.createdAt, new Date(Date.now() - 60e3)))!)) > 0;
  if (u && u.status !== "LOCKED" && !justSent && (await count(eq(emails.userId, u.id))) < 4) {
    const path = await newResetPath(db, u.id, "mail", MIN);
    const err = await sendNow({ kind: "reset", to: u.email, userId: u.id, ip, subject: "Đặt lại mật khẩu XAGCenter", letter: {
      title: "Đặt lại mật khẩu", lines: [`Có yêu cầu đặt lại mật khẩu cho tài khoản ${u.email}.`, `Bấm nút bên dưới để tạo mật khẩu mới. Link dùng được một lần, trong ${MIN} phút.`], button: ["Tạo mật khẩu mới", path],
      foot: "Nếu không phải bạn yêu cầu, hãy bỏ qua thư này. Mật khẩu cũ vẫn giữ nguyên." } });
    if (err) console.error("reset mail", err);
  }
  return NextResponse.json({ ok: true });
}
