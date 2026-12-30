import { NextResponse } from "next/server";
import { db } from "@/db";
import { visits } from "@/db/schema";

export async function POST(req: Request) {
  try {
    const { path } = (await req.json().catch(() => ({}))) as { path?: string };
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    const referer = req.headers.get("referer") ?? null;
    await db.insert(visits).values({ path: (path || "/").slice(0, 300), ip, referer });
  } catch {
    /* non-blocking */
  }
  return NextResponse.json({ ok: true });
}
