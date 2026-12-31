import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { releases, downloads } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/login", req.url), 303);

  const rel =
    (await db.select().from(releases).where(eq(releases.isLatest, true)).orderBy(desc(releases.createdAt)).limit(1))[0] ??
    (await db.select().from(releases).where(eq(releases.withdrawn, false)).orderBy(desc(releases.createdAt)).limit(1))[0];
  if (!rel) return NextResponse.json({ error: "no_release" }, { status: 404 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  await db.insert(downloads).values({ userId: user.id, releaseId: rel.id, ip });

  // installer served from /public/downloads
  return NextResponse.redirect(new URL(`/downloads/${rel.fileUrl}`, req.url), 303);
}
