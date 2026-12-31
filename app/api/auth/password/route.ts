import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { and, eq, gt, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { auditLogs, sessions, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { newPassword } from "@/lib/validation";

/** Đổi mật khẩu khi đang đăng nhập. Các máy khác bị đăng xuất, máy đang dùng thì không. */
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401 });
  const p = z.object({ current: z.string().min(1, "Nhập mật khẩu hiện tại.").max(100), password: newPassword }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." }, { status: 400 });
  const log = { type: "user", id: me.id, label: me.email };
  const [f] = await db.select({ c: sql<number>`count(*)::int` }).from(auditLogs).where(and(eq(auditLogs.action, "user.password"), eq(auditLogs.ok, false), eq(auditLogs.targetId, me.id), gt(auditLogs.createdAt, new Date(Date.now() - 15 * 60e3))));
  if (f.c >= 8) return NextResponse.json({ error: "Nhập sai quá nhiều lần. Thử lại sau 15 phút." }, { status: 429 });
  const [u] = await db.select({ h: users.passwordHash }).from(users).where(eq(users.id, me.id));
  if (!(await verifyPassword(p.data.current, u.h))) {
    await audit(me, "user.password", { ...log, ok: false, detail: "Sai mật khẩu hiện tại" });
    return NextResponse.json({ error: "Mật khẩu hiện tại không đúng." }, { status: 400 });
  }
  const passwordHash = await hashPassword(p.data.password);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash, resetToken: null, resetExpires: null }).where(eq(users.id, me.id));
    await tx.delete(sessions).where(and(eq(sessions.userId, me.id), ne(sessions.token, cookies().get("session")?.value ?? "")));
    await audit(me, "user.password", { ...log, detail: "Tự đổi khi đang đăng nhập" }, tx);
  });
  return NextResponse.json({ ok: true });
}
