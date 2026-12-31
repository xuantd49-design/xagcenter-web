import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { audit } from "@/lib/audit";
import { getAdmin } from "@/lib/admin";
import { db } from "@/db";
import { releases } from "@/db/schema";

/** Admin: phát hành bản mới, hoặc chọn lại bản khách đang tải. */
export async function POST(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Bạn không có quyền." }, { status: 403 });
  const b = (await req.json().catch(() => ({}))) as { action?: string; id?: string; version?: string; notes?: string };

  if (b.action === "latest" && b.id) {
    const id = b.id;
    const ok = await db.transaction(async (tx) => {
      const r = (await tx.select({ id: releases.id, version: releases.version }).from(releases).where(eq(releases.id, id)).limit(1))[0];
      if (!r) return false;
      await tx.update(releases).set({ isLatest: false });
      await tx.update(releases).set({ isLatest: true }).where(eq(releases.id, id));
      await audit(admin, "release.latest", { type: "release", id, label: r.version }, tx);
      return r.version;
    });
    return ok ? NextResponse.json({ ok: true, message: `Khách tải về sẽ nhận bản ${ok}.` }) : NextResponse.json({ error: "Không tìm thấy phiên bản." }, { status: 404 });
  }

  if (b.action === "publish") {
    const num = (b.version ?? "").trim().replace(/^v/i, "");
    if (!/^\d+\.\d+\.\d+$/.test(num)) return NextResponse.json({ error: "Phiên bản phải có dạng 1.5.0." }, { status: 400 });
    const version = `v${num}`;
    const file = `XAGCenter-Setup-${version}.exe`;

    // chỉ phát hành khi bộ cài và danh sách thư viện đã có trên web
    const sizes: number[] = [];
    for (const p of [file, "lib/manifest.txt"]) {
      const r = await fetch(new URL(`/downloads/${p}`, req.url), { method: "HEAD", cache: "no-store" }).catch(() => null);
      if (!r?.ok) return NextResponse.json({ error: `Chưa thấy file ${p} trên web. Up lên GitHub, đợi Vercel deploy xong rồi thử lại.` }, { status: 400 });
      sizes.push(Number(r.headers.get("content-length")) || 0);
    }
    const values = { notesVi: (b.notes ?? "").trim().slice(0, 500) || null, fileUrl: file, fileSize: sizes[0] || null, isLatest: true };
    await db.transaction(async (tx) => {
      await tx.update(releases).set({ isLatest: false });
      const [r] = await tx.insert(releases).values({ version, ...values }).onConflictDoUpdate({ target: releases.version, set: values }).returning({ id: releases.id });
      await audit(admin, "release.publish", { type: "release", id: r.id, label: version, detail: file }, tx);
    });
    return NextResponse.json({ ok: true, message: `Đã phát hành ${version}. Khách tải về sẽ nhận bản này.` });
  }
  return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
}
