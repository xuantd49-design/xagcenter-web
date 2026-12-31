import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { bankTransactions } from "@/db/schema";
import { Stop, runAction } from "@/lib/action";
import { getAdmin } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { vnd } from "@/lib/format";

const body = z.object({ action: z.literal("done"), id: z.string().min(1), note: z.string().trim().min(3, "Ghi cách bạn đã xử lý (ít nhất 3 ký tự).").max(500) });
export async function POST(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Bạn không có quyền." }, { status: 403 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." }, { status: 400 });
  const { id, note } = p.data;
  const r = await runAction(admin, "bank.done", { type: "bank", id, label: id }, async (tx) => {
    const [t] = await tx.update(bankTransactions).set({ status: "DONE", reason: note }).where(and(eq(bankTransactions.id, id), eq(bankTransactions.status, "REVIEW"))).returning();
    if (!t) throw new Stop("Khoản này đã được xử lý rồi.");
    await audit(admin, "bank.done", { type: "bank", id, label: t.refCode ?? id, detail: `${vnd(t.amount)}. ${note}` }, tx);
    return "Đã đánh dấu xử lý xong.";
  });
  return r.ok ? NextResponse.json({ ok: true, message: r.message }) : NextResponse.json({ error: r.reason }, { status: 409 });
}
