import Link from "next/link";
import { and, desc, eq, ilike, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { bankTransactions as bt, payments } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { autopayOn } from "@/lib/autopay";
import { dateTimeVN, vnd } from "@/lib/format";
import { PER, like, listParams, pager, type SP } from "@/lib/list";
import { SITE } from "@/lib/mail";
import BankTxDone from "@/components/BankTxDone";
import CopyButton from "@/components/CopyButton";
import FilterBar from "@/components/admin/FilterBar";
import { Badge, Card, PageHeader, Pagination, Table, type Tone } from "@/components/admin/ui";

const ST: Record<string, [string, Tone]> = { MATCHED: ["Tự xác nhận", "ok"], REVIEW: ["Cần xem lại", "warn"], DONE: ["Đã xử lý", "mut"], NEW: ["Đang xử lý", "info"] };

export default async function BankPage({ searchParams: sp }: { searchParams: SP }) {
  await requireAdmin();
  const on = autopayOn(), { q, page, f } = listParams(sp, { status: ["MATCHED", "REVIEW", "DONE"] }), s = like(q);
  const where = and(f.status ? eq(bt.status, f.status) : ne(bt.status, ""), q ? or(ilike(bt.content, s), ilike(bt.refCode, s), ilike(payments.ref, s)) : undefined);
  const [{ c }] = await db.select({ c: sql<number>`count(*)::int` }).from(bt).leftJoin(payments, eq(payments.id, bt.paymentId)).where(where);
  const pg = pager("/admin/transactions", sp, c, page);
  const rows = await db.select({ t: bt, ref: payments.ref }).from(bt).leftJoin(payments, eq(payments.id, bt.paymentId)).where(where).orderBy(desc(bt.createdAt), desc(bt.id)).limit(PER).offset(pg.offset);
  const url = `${SITE}/api/webhooks/sepay`;
  return (
    <>
      <PageHeader title="Tiền vào" count={c} sub={on ? "Đang tự xác nhận chuyển khoản qua SePay" : "Chưa bật tự xác nhận chuyển khoản"} />
      {!on && (
        <Card title="Bật tự xác nhận chuyển khoản" className="mb-5 max-w-3xl">
          <ol className="list-decimal pl-5 space-y-2.5 text-sm text-mut">
            <li>Đăng ký ở <a href="https://my.sepay.vn" target="_blank" rel="noreferrer" className="text-sky hover:underline">my.sepay.vn</a> và liên kết đúng tài khoản ngân hàng đang hiện ở trang thanh toán.</li>
            <li>Trên Vercel thêm biến <code className="text-white">SEPAY_API_KEY</code>, giá trị là một chuỗi bí mật từ 16 ký tự do bạn tự đặt, rồi Redeploy.</li>
            <li>Trong SePay, vào Tích hợp Webhooks, thêm webhook với địa chỉ <span className="inline-flex items-center gap-2"><code className="text-white break-all">{url}</code><CopyButton value={url} /></span></li>
            <li>Chọn sự kiện có tiền vào, kiểu chứng thực API Key, dán đúng chuỗi ở bước 2. Kiểu dữ liệu để application/json.</li>
          </ol>
          <p className="text-sm text-mut mt-4">Trong lúc chưa bật, đơn hàng vẫn xác nhận bằng tay ở mục Thanh toán như trước.</p>
        </Card>
      )}
      <FilterBar placeholder="Tìm nội dung, mã giao dịch, mã đơn" tabs={{ name: "status", options: [["REVIEW", "Cần xem lại"], ["MATCHED", "Tự xác nhận"], ["DONE", "Đã xử lý"]] }} />
      <Table pin cols={["Thời gian", { label: "Số tiền", right: true }, "Nội dung chuyển khoản", "Mã giao dịch", "Đơn hàng", "Trạng thái", "Thao tác"]} empty={Object.keys(sp).length ? "Không có khoản nào khớp bộ lọc." : "Chưa có khoản tiền nào. Web chỉ lưu khoản có mã đơn hoặc trùng số tiền với đơn đang chờ."}>
        {rows.map(({ t, ref }) => { const v = ST[t.status] ?? ST.NEW; return (
          <tr key={t.id}><td className="text-mut whitespace-nowrap tabular-nums">{dateTimeVN(t.txAt ?? t.createdAt)}</td><td className="text-right font-semibold tabular-nums whitespace-nowrap">{vnd(t.amount)}</td><td className="min-w-[220px] max-w-md break-words"><span className="text-mut">{t.content || "(trống)"}</span>{t.reason && <p className={`text-xs mt-1 ${t.status === "REVIEW" ? "text-warn" : "text-mut"}`}>{t.reason}</p>}</td><td className="font-mono text-xs">{t.refCode ?? "—"}</td><td>{ref ? <Link href={`/admin/payments/${t.paymentId}`} className="font-mono text-xs text-sky hover:underline">{ref}</Link> : "—"}</td><td><Badge tone={v[1]}>{v[0]}</Badge></td><td>{t.status === "REVIEW" ? <BankTxDone id={t.id} amount={vnd(t.amount)} /> : <span className="text-mut">—</span>}</td></tr>); })}
      </Table>
      <Pagination {...pg} />
    </>
  );
}
