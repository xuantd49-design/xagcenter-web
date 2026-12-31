import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { emails } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { dateTimeVN } from "@/lib/format";
import { KINDS, mailFrom, mailReady } from "@/lib/mail";
import { PER, like, listParams, pager, type SP } from "@/lib/list";
import FilterBar from "@/components/admin/FilterBar";
import { Badge, Card, PageHeader, Pagination, Table, type Tone } from "@/components/admin/ui";
import { RetryMail, TestMail } from "@/components/EmailActions";

const ST: Record<string, [string, Tone]> = { SENT: ["Đã gửi", "ok"], FAILED: ["Lỗi", "bad"], PENDING: ["Đang chờ", "warn"], SENDING: ["Đang gửi", "warn"] };

export default async function EmailsPage({ searchParams: sp }: { searchParams: SP }) {
  const me = await requireAdmin(), ready = mailReady();
  const { q, page, f } = listParams(sp, { status: Object.keys(ST), kind: Object.keys(KINDS) });
  const where = and(f.status ? eq(emails.status, f.status) : undefined, f.kind ? eq(emails.kind, f.kind) : undefined, q ? or(ilike(emails.toEmail, like(q)), ilike(emails.subject, like(q))) : undefined);
  const [{ c }] = await db.select({ c: sql<number>`count(*)::int` }).from(emails).where(where);
  const pg = pager("/admin/emails", sp, c, page);
  const rows = await db.select().from(emails).where(where).orderBy(desc(emails.createdAt), desc(emails.id)).limit(PER).offset(pg.offset);
  return (
    <>
      <PageHeader title="Email" count={c} sub={ready ? `Gửi từ ${mailFrom()}` : "Chưa cài hộp thư gửi"}>{ready && <TestMail to={me.email} />}</PageHeader>
      {!ready && (
        <Card title="Cài hộp thư gửi" className="mb-5 max-w-3xl">
          <ol className="list-decimal pl-5 space-y-2 text-sm text-mut">
            <li>Chọn một Gmail để gửi thư, bật xác minh 2 bước cho Gmail đó.</li>
            <li>Mở <a className="text-sky hover:underline" href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">trang Mật khẩu ứng dụng của Google</a>, tạo một mật khẩu tên XAGCenter và chép 16 ký tự.</li>
            <li>Trên Vercel, vào Settings, Environment Variables, thêm <code className="text-white">MAIL_USER</code> là địa chỉ Gmail và <code className="text-white">MAIL_PASS</code> là 16 ký tự vừa chép.</li>
            <li>Bấm Redeploy, quay lại trang này rồi gửi thư thử.</li>
          </ol>
          <p className="text-sm text-mut mt-4">Trong lúc chưa cài, khách quên mật khẩu vẫn xử lý được: mở trang chi tiết của khách và bấm “Cấp link mật khẩu”.</p>
        </Card>
      )}
      <FilterBar placeholder="Tìm người nhận, tiêu đề" tabs={{ name: "status", options: [["SENT", "Đã gửi"], ["FAILED", "Lỗi"], ["PENDING", "Đang chờ"]] }} selects={[{ name: "kind", label: "Loại thư", options: Object.entries(KINDS) }]} />
      <Table cols={["Thời gian", "Người nhận", "Loại thư", "Tiêu đề", "Trạng thái", "Thao tác"]} empty={Object.keys(sp).length ? "Không có thư nào khớp bộ lọc." : "Chưa gửi thư nào."}>
        {rows.map((m) => (
          <tr key={m.id}><td className="text-mut whitespace-nowrap tabular-nums">{dateTimeVN(m.sentAt ?? m.createdAt)}</td><td>{m.toEmail}</td><td className="whitespace-nowrap">{KINDS[m.kind] ?? m.kind}</td><td className="text-mut min-w-[200px]">{m.subject}{m.error && <p className="text-bad text-xs mt-1">{m.error}</p>}</td><td><Badge tone={ST[m.status]?.[1] ?? "mut"}>{ST[m.status]?.[0] ?? m.status}</Badge></td><td>{m.status === "FAILED" && m.body ? <RetryMail id={m.id} to={m.toEmail} /> : <span className="text-mut">—</span>}</td></tr>
        ))}
      </Table>
      <Pagination {...pg} />
    </>
  );
}
