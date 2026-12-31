import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdmin } from "@/lib/admin";
import { flushMail } from "@/lib/mail";
import { approvePayment, refundPayment, rejectPayment } from "@/lib/billing";

export const maxDuration = 30;
const reason = z.string().trim().min(3, "Nhập lý do (ít nhất 3 ký tự).").max(500);
const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve"), id: z.string().min(1), amount: z.coerce.number().int("Số tiền không hợp lệ.").positive("Số tiền không hợp lệ."), txnCode: z.string().trim().max(60).optional(), licenseId: z.string().max(60).optional(), note: z.string().trim().max(500).optional() }),
  z.object({ action: z.literal("reject"), id: z.string().min(1), reason }),
  z.object({ action: z.literal("refund"), id: z.string().min(1), reason }),
]);

export async function POST(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Bạn không có quyền." }, { status: 403 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." }, { status: 400 });
  const d = p.data;
  const r = d.action === "approve" ? await approvePayment(d.id, admin, d) : d.action === "reject" ? await rejectPayment(d.id, admin, d.reason) : await refundPayment(d.id, admin, d.reason);
  if (r.ok) await flushMail();
  return r.ok ? NextResponse.json({ ok: true, message: r.message }) : NextResponse.json({ error: r.reason }, { status: 409 });
}
