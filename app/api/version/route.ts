import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { releases } from "@/db/schema";

export const dynamic = "force-dynamic";

/** Plugin hỏi khi mở AutoCAD. Chữ thuần: dòng 1 là phiên bản, dòng 2 là nội dung mới. */
export async function GET() {
  const r = (await db.select({ v: releases.version, n: releases.notesVi }).from(releases).where(and(eq(releases.isLatest, true), eq(releases.withdrawn, false))).orderBy(desc(releases.createdAt)).limit(1))[0];
  const text = r ? `${r.v.replace(/^v/i, "")}\n${(r.n ?? "").replace(/\s+/g, " ").trim().slice(0, 300)}` : "";
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
