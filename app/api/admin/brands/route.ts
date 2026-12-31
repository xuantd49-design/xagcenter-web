import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { brands } from "@/db/schema";
import { Stop, runAction } from "@/lib/action";
import { getAdmin } from "@/lib/admin";
import { audit } from "@/lib/audit";

const t = (max: number) => z.string().trim().max(max).transform((v) => v || null);
const data = z.object({
  name: z.string().trim().min(1, "Nhập tên hãng.").max(120), system: t(120), phone: t(40), address: t(300),
  email: z.string().trim().max(200).refine((v) => !v || z.string().email().safeParse(v).success, "Email không hợp lệ.").transform((v) => v || null),
  catalogUrl: z.string().trim().max(1000).refine((v) => { if (!v) return true; try { return ["http:", "https:"].includes(new URL(v).protocol); } catch { return false; } }, "Link catalogue phải bắt đầu bằng https://").transform((v) => v || null),
  order: z.coerce.number().int().min(0).max(999), active: z.enum(["1", "0"]).transform((v) => v === "1"),
});

export async function POST(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Bạn không có quyền." }, { status: 403 });
  const raw = (await req.json().catch(() => null)) as { action?: string; id?: string } | null;
  const id = String(raw?.id ?? "");
  let r;
  if (raw?.action === "delete") {
    r = await runAction(admin, "brand.delete", { type: "brand", id }, async (tx) => {
      const [b] = await tx.delete(brands).where(eq(brands.id, id)).returning();
      if (!b) throw new Stop("Không tìm thấy hãng này.");
      await audit(admin, "brand.delete", { type: "brand", id, label: b.name }, tx);
      return `Đã xoá ${b.name}.`;
    });
  } else {
    const p = data.safeParse(raw);
    if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." }, { status: 400 });
    const act = raw?.action === "create" ? "brand.create" : "brand.update";
    r = await runAction(admin, act, { type: "brand", id: id || undefined, label: p.data.name }, async (tx) => {
      const [b] = act === "brand.create" ? await tx.insert(brands).values(p.data).returning() : await tx.update(brands).set(p.data).where(eq(brands.id, id)).returning();
      if (!b) throw new Stop("Không tìm thấy hãng này.");
      await audit(admin, act, { type: "brand", id: b.id, label: b.name, detail: [b.system, b.phone, b.catalogUrl, b.active ? "Đang hiện" : "Đang ẩn"].filter(Boolean).join(", ") }, tx);
      return act === "brand.create" ? `Đã thêm ${b.name}.` : `Đã lưu ${b.name}.`;
    });
  }
  return r.ok ? NextResponse.json({ ok: true, message: r.message }) : NextResponse.json({ error: r.reason }, { status: 409 });
}
