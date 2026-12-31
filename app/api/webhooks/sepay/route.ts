import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { autopayOn, reconcile } from "@/lib/autopay";
import { flushMail } from "@/lib/mail";

export const maxDuration = 30;
const h = (s: string) => createHash("sha256").update(s).digest();
const text = z.string().max(2000).nullish();
const body = z.object({ id: z.union([z.number().int(), z.string().min(1).max(60)]), gateway: text, transactionDate: text, accountNumber: text, content: text, description: text, code: text, referenceCode: text, transferType: z.string(), transferAmount: z.coerce.number().int().nonnegative() });

/** SePay gọi mỗi khi tài khoản có giao dịch. Chỉ nhận khi đúng khoá bí mật; trả success để SePay thôi gửi lại. */
export async function POST(req: Request) {
  if (!autopayOn()) return NextResponse.json({ success: false, error: "not_configured" }, { status: 503 });
  const got = (req.headers.get("authorization") ?? "").replace(/^apikey\s+/i, "").trim();
  if (!timingSafeEqual(h(got), h(process.env.SEPAY_API_KEY!.trim()))) return NextResponse.json({ success: false, error: "unauthorized" }, { status: 401 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ success: false, error: "bad_payload" }, { status: 400 });
  const d = p.data;
  if (d.transferType !== "in" || !d.transferAmount) return NextResponse.json({ success: true });
  const at = d.transactionDate && /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(d.transactionDate) ? new Date(d.transactionDate.replace(" ", "T") + "+07:00") : null;
  // mã đơn có thể nằm ở nội dung, phần mô tả đầy đủ hoặc ô mã thanh toán SePay đã tách sẵn
  const content = [d.content, d.description, d.code].map((x) => (x ?? "").trim()).filter((x, i, a) => x && !a.slice(0, i).some((y) => y.includes(x))).join(" | ");
  try {
    await reconcile({ id: String(d.id), gateway: d.gateway ?? null, account: d.accountNumber ?? null, amount: d.transferAmount, content, refCode: d.referenceCode?.trim() || null, txAt: at && !isNaN(+at) ? at : null });
  } catch (e) { console.error("sepay", e); return NextResponse.json({ success: false, error: "retry" }, { status: 500 }); }
  await flushMail();
  return NextResponse.json({ success: true });
}
