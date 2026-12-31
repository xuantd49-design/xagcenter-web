import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { bankTransactions, payments } from "@/db/schema";
import { approvePayment } from "@/lib/billing";
import { vnd } from "@/lib/format";
import { queueOwners } from "@/lib/mail";

export const autopayOn = () => (process.env.SEPAY_API_KEY ?? "").trim().length >= 16;
export const BOT = { id: null, email: "Tự động (SePay)" };
export type Incoming = { id: string; gateway: string | null; account: string | null; amount: number; content: string; refCode: string | null; txAt: Date | null };

/** Tìm mã đơn trong nội dung chuyển khoản. Nhiều ngân hàng tự chèn dấu cách hay ký tự lạ nên bỏ hết trước khi tìm. */
export const refsIn = (s: string) => Array.from(new Set(s.toUpperCase().replace(/[^A-Z0-9]/g, "").match(/FT\d{2}XAG\d{6}/g) ?? []));

/** Đối soát một khoản tiền vào. Gọi lại nhiều lần với cùng một giao dịch vẫn cho cùng một kết quả. */
export async function reconcile(t: Incoming): Promise<"ignored" | "matched" | "review"> {
  const refs = refsIn(t.content);
  if (!refs.length) {
    // tiền riêng của chủ tài khoản thì không lưu; chỉ giữ lại khoản trùng số tiền với một đơn đang chờ
    const like = await db.select({ ref: payments.ref }).from(payments).where(and(eq(payments.amount, t.amount), inArray(payments.status, ["PENDING", "AWAITING"]))).limit(3);
    if (!like.length) return "ignored";
    await db.insert(bankTransactions).values(t).onConflictDoNothing();
    return review(t, null, `Nội dung không có mã đơn. Trùng số tiền với đơn ${like.map((x) => x.ref).join(", ")}.`);
  }
  await db.insert(bankTransactions).values(t).onConflictDoNothing();
  const [row] = await db.select({ s: bankTransactions.status }).from(bankTransactions).where(eq(bankTransactions.id, t.id));
  if (row.s !== "NEW") return row.s === "MATCHED" ? "matched" : "review";

  if (refs.length > 1) return review(t, null, `Nội dung có nhiều mã đơn: ${refs.join(", ")}.`);
  const [pay] = await db.select().from(payments).where(eq(payments.ref, refs[0]));
  if (!pay) return review(t, null, `Không có đơn nào mang mã ${refs[0]}.`);

  const code = t.refCode || `SEPAY-${t.id}`;
  if (pay.status === "PENDING" || pay.status === "AWAITING") {
    const r = await approvePayment(pay.id, BOT, { amount: t.amount, txnCode: code });
    if (r.ok) return matched(t, pay.id);
    const [now] = await db.select().from(payments).where(eq(payments.id, pay.id));
    if (now.status === "APPROVED" && now.txnCode === code) return matched(t, pay.id); // lần báo lại chạy song song đã duyệt xong
    // tiền đã vào mà chưa duyệt được: đưa đơn lên hàng chờ của admin
    await db.update(payments).set({ status: "AWAITING", claimedAt: sql`coalesce(${payments.claimedAt}, now())`, txnCode: code }).where(and(eq(payments.id, pay.id), inArray(payments.status, ["PENDING", "AWAITING"])));
    return review(t, pay.id, r.reason);
  }
  if (pay.status === "APPROVED" && pay.txnCode === code) return matched(t, pay.id);
  return review(t, pay.id, pay.status === "APPROVED" ? "Đơn này đã được xác nhận trước đó. Có thể khách chuyển hai lần." : pay.status === "REJECTED" ? "Đơn này đã bị từ chối nhưng tiền vẫn vào." : "Đơn này đã hoàn tiền nhưng có thêm tiền vào.");
}

async function matched(t: Incoming, paymentId: string) {
  await db.update(bankTransactions).set({ status: "MATCHED", paymentId }).where(and(eq(bankTransactions.id, t.id), eq(bankTransactions.status, "NEW")));
  return "matched" as const;
}
async function review(t: Incoming, paymentId: string | null, reason: string) {
  await db.transaction(async (tx) => {
    const [x] = await tx.update(bankTransactions).set({ status: "REVIEW", reason, paymentId }).where(and(eq(bankTransactions.id, t.id), eq(bankTransactions.status, "NEW"))).returning({ id: bankTransactions.id });
    if (x) await queueOwners(tx, { key: `banktx:${t.id}`, kind: "bank", subject: `Cần xem lại khoản tiền vào ${vnd(t.amount)}`, letter: { title: "Có tiền vào nhưng web chưa tự xác nhận được", lines: [reason], facts: [["Số tiền", vnd(t.amount)], ["Nội dung", t.content.slice(0, 200) || "(trống)"], ["Mã giao dịch", t.refCode ?? "—"]], button: paymentId ? ["Mở đơn hàng", `/admin/payments/${paymentId}`] : ["Xem tiền vào", "/admin/transactions"], foot: "Web chưa cấp bản quyền cho khoản này." } });
  });
  return "review" as const;
}
