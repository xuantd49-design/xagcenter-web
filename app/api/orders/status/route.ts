import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const u = await getCurrentUser();
  if (!u) return NextResponse.json({ status: null }, { status: 401 });
  const [p] = await db.select({ status: payments.status }).from(payments).where(and(eq(payments.ref, new URL(req.url).searchParams.get("ref") ?? ""), eq(payments.userId, u.id)));
  return NextResponse.json({ status: p?.status ?? null }, { headers: { "cache-control": "no-store" } });
}
