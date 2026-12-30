import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { verifyPassword, createSession } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "invalid", issues: parsed.error.flatten() }, { status: 400 });
  const { email, password } = parsed.data;

  const u = (await db.select().from(users).where(eq(users.email, email)).limit(1))[0];
  if (!u || !(await verifyPassword(password, u.passwordHash)))
    return NextResponse.json({ error: "bad_credentials" }, { status: 401 });

  await createSession(u.id);
  return NextResponse.json({ ok: true, user: { id: u.id, email: u.email, name: u.name, role: u.role } });
}
