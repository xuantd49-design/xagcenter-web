import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { releases } from "@/db/schema";
import { Stop, runAction } from "@/lib/action";
import { getAdmin } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { isSuper } from "@/lib/roles";

/** Kiểm tra file trên web: đúng là bộ cài Windows, và mọi file thư viện trong danh sách đều tải được, đúng dung lượng. */
async function checkFiles(base: string, file: string): Promise<{ size: number } | { error: string }> {
  const u = (p: string) => new URL(`/downloads/${p}`, base);
  const get = (p: string, init?: RequestInit) => fetch(u(p), { cache: "no-store", ...init, headers: { "accept-encoding": "identity", ...init?.headers } }).catch(() => null);
  const miss = (p: string) => ({ error: `Chưa thấy file ${p} trên web. Up lên GitHub, đợi Vercel deploy xong rồi thử lại.` });

  const exe = await get(file);
  if (!exe?.ok) return miss(file);
  const bin = new Uint8Array(await exe.arrayBuffer());
  if (bin.length < 50_000 || bin[0] !== 0x4d || bin[1] !== 0x5a) return { error: `${file} không phải bộ cài Windows hợp lệ. Up lại file từ thư mục PHAT HANH.` };

  const mf = await get("lib/manifest.txt");
  if (!mf?.ok) return miss("lib/manifest.txt");
  const list = (await mf.text()).split(/\r?\n/).filter(Boolean).map((l) => l.split("|"));
  if (!list.length || list.some((x) => x.length !== 3 || !/^[\w.\- ]+$/.test(x[0]) || !/^\d+$/.test(x[1]) || !/^[0-9A-F]{64}$/i.test(x[2]))) return { error: "Danh sách thư viện (manifest.txt) bị lỗi. Chạy lại phathanh.ps1." };
  for (const [n, size] of list) {
    const r = await get(`lib/${encodeURIComponent(n)}`, { method: "HEAD" });
    if (!r?.ok) return miss(`lib/${n}`);
    const len = r.headers.get("content-length");
    if (len && !r.headers.get("content-encoding") && len !== size) return { error: `File lib/${n} trên web không khớp danh sách. Up lại đủ thư mục lib.` };
  }
  return { size: bin.length };
}

export async function POST(req: Request) {
  const admin = await getAdmin();
  if (!admin || !isSuper(admin)) return NextResponse.json({ error: "Chỉ Super Admin được quản lý phiên bản." }, { status: 403 });
  const b = (await req.json().catch(() => ({}))) as { action?: string; id?: string; version?: string; notes?: string };
  const id = String(b.id ?? ""), notes = String(b.notes ?? "").trim().slice(0, 2000) || null;
  const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
  let r;

  if (b.action === "publish") {
    const num = String(b.version ?? "").trim().replace(/^v/i, "");
    if (!/^\d+\.\d+\.\d+$/.test(num)) return bad("Phiên bản phải có dạng 1.5.0.");
    const version = `v${num}`, file = `XAGCenter-Setup-${version}.exe`;
    const c = await checkFiles(req.url, file);
    r = await runAction(admin, "release.publish", { type: "release", label: version }, async (tx) => {
      if ("error" in c) throw new Stop(c.error);
      const values = { notesVi: notes, fileUrl: file, fileSize: c.size, isLatest: true, withdrawn: false };
      await tx.update(releases).set({ isLatest: false });
      const [x] = await tx.insert(releases).values({ version, ...values }).onConflictDoUpdate({ target: releases.version, set: values }).returning({ id: releases.id });
      await audit(admin, "release.publish", { type: "release", id: x.id, label: version, detail: file }, tx);
      return `Đã phát hành ${version}. Khách tải về sẽ nhận bản này.`;
    });
  } else if (["latest", "update", "withdraw", "restore"].includes(b.action ?? "")) {
    const act = `release.${b.action}`;
    r = await runAction(admin, act, { type: "release", id }, async (tx) => {
      const x = (await tx.select().from(releases).where(eq(releases.id, id)).for("update"))[0];
      if (!x) throw new Stop("Không tìm thấy phiên bản.");
      const set = (v: Partial<typeof releases.$inferInsert>) => tx.update(releases).set(v).where(eq(releases.id, id));
      let msg = "";
      if (b.action === "latest") {
        if (x.withdrawn) throw new Stop("Bản này đã thu hồi. Khôi phục trước khi cho khách tải.");
        await tx.update(releases).set({ isLatest: false }); await set({ isLatest: true }); msg = `Khách tải về sẽ nhận bản ${x.version}.`;
      } else if (b.action === "update") { await set({ notesVi: notes }); msg = `Đã lưu nội dung ${x.version}.`; }
      else if (b.action === "withdraw") {
        if (x.isLatest) throw new Stop("Đây là bản khách đang tải. Chọn bản khác làm bản phát hành trước.");
        await set({ withdrawn: true }); msg = `Đã thu hồi ${x.version}.`;
      } else { await set({ withdrawn: false }); msg = `Đã khôi phục ${x.version}.`; }
      await audit(admin, act, { type: "release", id, label: x.version, detail: b.action === "update" ? notes ?? "(trống)" : undefined }, tx);
      return msg;
    });
  } else return bad("Yêu cầu không hợp lệ.");
  return r.ok ? NextResponse.json({ ok: true, message: r.message }) : NextResponse.json({ error: r.reason }, { status: 409 });
}
