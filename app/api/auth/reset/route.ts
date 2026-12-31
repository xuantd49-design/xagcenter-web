import { NextResponse } from "next/server";
import { and, eq, gt, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { audit } from "@/lib/audit";
import { hashPassword } from "@/lib/auth";
import { hashToken } from "@/lib/reset";
import { newPassword } from "@/lib/validation";

export async function POST(req: Request) {
  const p = z.object({ token: z.string().regex(/^[am][0-9a-f]{64}$/, "Link không hợp lệ hoặc đã hết hạn."), password: newPassword }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." }, { status: 400 });
  const { token, password } = p.data, passwordHash = await hashPassword(password);
  const ok = await db.transaction(async (tx) => {
    // điều kiện nằm ngay trong lệnh cập nhật nên link chỉ dùng được đúng một lần
    const [u] = await tx.update(users).set({ passwordHash, resetToken: null, resetExpires: null, ...(token[0] === "m" ? { emailVerified: new Date() } : {}) })
      .where(and(eq(users.resetToken, hashToken(token)), gt(users.resetExpires, new Date()), ne(users.status, "LOCKED"))).returning({ id: users.id, email: users.email });
    if (!u) return false;
    await tx.delete(sessions).where(eq(sessions.userId, u.id));
    await audit(null, "user.password", { type: "user", id: u.id, label: u.email, email: u.email, detail: token[0] === "m" ? "Qua link trong email" : "Qua link admin cấp" }, tx);
    return true;
  });
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Link không hợp lệ hoặc đã hết hạn." }, { status: 400 });
}
