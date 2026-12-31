import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { plans } from "@/db/schema";
import { getAdmin } from "@/lib/admin";
import { createPlan, planImpact, savePlan } from "@/lib/plans";
import { isSuper } from "@/lib/roles";

const int = (label: string, min: number, max: number) => z.coerce.number(`${label} không hợp lệ.`).int(`${label} phải là số nguyên.`).min(min, `${label} tối thiểu ${min}.`).max(max, `${label} tối đa ${max}.`);
const input = z.object({
  nameVi: z.string().trim().min(1, "Nhập tên sản phẩm.").max(80), nameEn: z.string().trim().min(1, "Nhập tên tiếng Anh.").max(80),
  price: int("Giá", 0, 1_000_000_000), days: int("Thời hạn", 1, 3660), maxDevices: int("Giới hạn thiết bị", 1, 100), order: int("Thứ tự", 0, 999),
  perks: z.string().max(1000), active: z.boolean(), applyDevices: z.boolean(),
});

export async function POST(req: Request) {
  const admin = await getAdmin();
  if (!admin || !isSuper(admin)) return NextResponse.json({ error: "Chỉ Super Admin được thay đổi gói và giá." }, { status: 403 });
  const raw = (await req.json().catch(() => null)) as { mode?: string; id?: string; code?: string; plan?: unknown } | null;
  const p = input.safeParse(raw?.plan);
  if (!raw || !p.success) return NextResponse.json({ error: p.error?.issues[0]?.message ?? "Dữ liệu không hợp lệ." }, { status: 400 });

  if (raw.mode === "preview") {
    const old = (await db.select().from(plans).where(eq(plans.id, String(raw.id))).limit(1))[0];
    if (!old) return NextResponse.json({ error: "Không tìm thấy gói." }, { status: 404 });
    return NextResponse.json({ ok: true, changes: await planImpact(old, p.data) });
  }
  const code = String(raw.code ?? "").trim().toLowerCase();
  if (raw.mode === "create" && !/^[a-z0-9][a-z0-9-]{1,29}$/.test(code)) return NextResponse.json({ error: "Mã sản phẩm gồm 2 đến 30 ký tự: chữ thường không dấu, số, dấu gạch ngang." }, { status: 400 });
  const r = raw.mode === "create" ? await createPlan(admin, code, p.data) : raw.mode === "save" ? await savePlan(admin, String(raw.id), p.data) : { ok: false as const, reason: "Yêu cầu không hợp lệ." };
  return r.ok ? NextResponse.json({ ok: true, message: r.message }) : NextResponse.json({ error: r.reason }, { status: 409 });
}
