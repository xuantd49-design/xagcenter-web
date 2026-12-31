import { NextResponse } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { verifyPassword, createSession } from "@/lib/auth";
import { audit, clientIp } from "@/lib/audit";
import { beginLogin } from "@/lib/throttle";
import { isAdmin } from "@/lib/roles";
import { loginSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "invalid", issues: parsed.error.flatten() }, { status: 400 });
  const { email, password } = parsed.data;

  // ghi lượt thử trước rồi mới so mật khẩu, nên gửi dồn nhiều yêu cầu cùng lúc cũng không lách được giới hạn
  const attempt = await beginLogin(email);
  if (!attempt) return NextResponse.json({ error: "too_many" }, { status: 429 });

  const u = (await db.select().from(users).where(eq(users.email, email)).limit(1))[0];
  const adm = !!u && isAdmin(u);
  if (adm) {
    // chống dò mật khẩu admin: tối đa 8 lần sai trong 15 phút từ một địa chỉ
    const ip = clientIp();
    const [f] = await db.select({ c: sql<number>`count(*)::int` }).from(auditLogs).where(and(
      eq(auditLogs.action, "admin.login"), eq(auditLogs.ok, false), eq(auditLogs.targetId, u.id), gt(auditLogs.createdAt, new Date(Date.now() - 15 * 60e3)),
      ip ? eq(auditLogs.ip, ip) : sql`${auditLogs.ip} is null`));
    if (f.c >= 8) return NextResponse.json({ error: "too_many" }, { status: 429 });
  }
  if (!u || !(await verifyPassword(password, u.passwordHash))) {
    if (adm) await audit(null, "admin.login", { type: "user", id: u.id, label: u.email, email: u.email, ok: false, detail: "Sai mật khẩu" });
    return NextResponse.json({ error: "bad_credentials" }, { status: 401 });
  }
  await attempt.clear();
  if (u.status === "LOCKED") {
    if (adm) await audit(null, "admin.login", { type: "user", id: u.id, label: u.email, email: u.email, ok: false, detail: "Tài khoản đang khoá" });
    return NextResponse.json({ error: "locked" }, { status: 403 });
  }
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, u.id));
  if (adm) await audit(u, "admin.login", { type: "user", id: u.id, label: u.email });

  await createSession(u.id);
  return NextResponse.json({ ok: true, user: { id: u.id, email: u.email, name: u.name, role: u.role } });
}
