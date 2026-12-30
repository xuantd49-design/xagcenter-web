import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin";
import { approvePayment, rejectPayment } from "@/lib/billing";

export async function POST(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { id, action } = (await req.json().catch(() => ({}))) as { id?: string; action?: string };
  if (!id || !action) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const r = action === "approve" ? await approvePayment(id) : action === "reject" ? await rejectPayment(id) : null;
  if (!r) return NextResponse.json({ error: "invalid_action" }, { status: 400 });
  if (!r.ok) return NextResponse.json({ error: r.reason }, { status: 400 });
  return NextResponse.json({ ok: true });
}
