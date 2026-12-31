import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdmin } from "@/lib/admin";
import { createLicense, licenseAction } from "@/lib/licensing";

const id = z.string().min(1);
const must = z.string().trim().min(3, "Nhập lý do (ít nhất 3 ký tự).").max(500);
const days = z.coerce.number().int("Số ngày không hợp lệ.").min(1, "Số ngày phải từ 1 trở lên.").max(3660, "Tối đa 3660 ngày mỗi lần.");
const body = z.discriminatedUnion("action", [
  z.object({ action: z.enum(["restore", "unlock"]), id }),
  z.object({ action: z.literal("unbind"), id, machineId: z.string().max(200).optional() }),
  z.object({ action: z.literal("limit"), id, maxDevices: z.coerce.number().int().min(1, "Ít nhất 1 máy.").max(100, "Tối đa 100 máy."), reason: must }),
  z.object({ action: z.literal("revoke"), id, reason: z.string().trim().max(500).optional() }),
  z.object({ action: z.literal("lock"), id, reason: must }),
  z.object({ action: z.literal("extend"), id, days, reason: must }),
  z.object({ action: z.literal("create"), email: z.string().trim().toLowerCase().email("Email không hợp lệ."), planId: z.string().min(1, "Chọn gói."), days, reason: must }),
]);

export async function POST(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Bạn không có quyền." }, { status: 403 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." }, { status: 400 });
  const d = p.data;
  const r = d.action === "create" ? await createLicense(admin, d) : await licenseAction(admin, d.id, d.action, { reason: "reason" in d ? d.reason : undefined, days: "days" in d ? d.days : undefined, machineId: "machineId" in d ? d.machineId : undefined, maxDevices: "maxDevices" in d ? d.maxDevices : undefined });
  return r.ok ? NextResponse.json({ ok: true, message: r.message }) : NextResponse.json({ error: r.reason }, { status: 409 });
}
