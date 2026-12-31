import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, sessions } from "@/db/schema";
import { createId } from "@/db/id";

const COOKIE = "session";
const DAYS = 30;

export function hashPassword(p: string) { return bcrypt.hash(p, 10); }
export function verifyPassword(p: string, h: string) { return bcrypt.compare(p, h); }

export async function createSession(userId: string) {
  const token = createId() + createId();
  const expiresAt = new Date(Date.now() + DAYS * 864e5);
  await db.insert(sessions).values({ userId, token, expiresAt });
  cookies().set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", expires: expiresAt,
  });
}

export async function destroySession() {
  const token = cookies().get(COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.token, token));
  cookies().delete(COOKIE);
}

export async function getCurrentUser() {
  const token = cookies().get(COOKIE)?.value;
  if (!token) return null;
  const s = (await db.select().from(sessions).where(eq(sessions.token, token)).limit(1))[0];
  if (!s || s.expiresAt < new Date()) return null;
  const u = (await db.select().from(users).where(eq(users.id, s.userId)).limit(1))[0];
  if (!u || u.status === "LOCKED") return null;
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}
