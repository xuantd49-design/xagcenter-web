import Link from "next/link";
import { and, desc, eq, gte, ilike, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { licenses, payments, plans, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { dateTimeVN, vnd } from "@/lib/format";
import { payableLicenses } from "@/lib/licensing";
import { PER, day, dayEnd, dayStart, like, listParams, pager, type SP } from "@/lib/list";
import FilterBar from "@/components/admin/FilterBar";
import PaymentActions from "@/components/PaymentActions";
import { Badge, METHOD, PAY, PageHeader, Pagination, Table } from "@/components/admin/ui";

export default async function AdminPayments({ searchParams: sp }: { searchParams: SP }) {
  await requireAdmin();
  const { q, page, f } = listParams(sp, { status: Object.keys(PAY) });
  const from = day(sp, "from"), to = day(sp, "to"), s = like(q);
  const where = and(
    f.status ? eq(payments.status, f.status as "PENDING") : undefined,
    from ? gte(payments.createdAt, dayStart(from)) : undefined,
    to ? lt(payments.createdAt, dayEnd(to)) : undefined,
    q ? or(ilike(payments.ref, s), ilike(payments.txnCode, s), ilike(users.email, s), ilike(users.name, s), ilike(licenses.key, s)) : undefined,
  );
  const [{ c }] = await db.select({ c: sql<number>`count(*)::int` }).from(payments).leftJoin(users, eq(users.id, payments.userId)).leftJoin(licenses, eq(licenses.id, payments.licenseId)).where(where);
  const pg = pager("/admin/payments", sp, c, page);
  const rows = await db.select({ p: payments, plan: plans.nameVi, days: plans.days, email: users.email, name: users.name })
    .from(payments).leftJoin(plans, eq(plans.id, payments.planId)).leftJoin(users, eq(users.id, payments.userId)).leftJoin(licenses, eq(licenses.id, payments.licenseId))
    .where(where).orderBy(desc(payments.createdAt), desc(payments.id)).limit(PER).offset(pg.offset);

  const lics = await payableLicenses(rows.filter((r) => r.p.status === "PENDING" || r.p.status === "AWAITING").map((r) => r.p.userId));
  return (
    <>
      <PageHeader title="Thanh toán" count={c} />
      <FilterBar placeholder="Tìm mã đơn, mã giao dịch, khách hàng, License" tabs={{ name: "status", options: Object.entries(PAY).map(([k, v]) => [k, v.text]) }} dates />
      <Table pin cols={["Mã đơn", "Trạng thái", "Khách hàng", "Gói", { label: "Số tiền", right: true }, "Phương thức, mã giao dịch", "Ngày tạo", "Ngày thanh toán", "Thao tác"]}
        empty={q || f.status || from || to ? "Không có đơn nào khớp bộ lọc." : "Chưa có đơn thanh toán nào. Đơn xuất hiện khi khách chọn gói ở trang giá."}>
        {rows.map(({ p, plan, days, email, name }) => (
          <tr key={p.id}>
            <td><Link href={`/admin/payments/${p.id}`} className="font-mono text-xs text-sky hover:underline">{p.ref}</Link></td>
            <td><Badge tone={PAY[p.status].tone}>{PAY[p.status].text}</Badge></td>
            <td><Link href={`/admin/users/${p.userId}`} className="font-semibold hover:text-sky">{name || "—"}</Link><div className="text-mut text-xs">{email}</div></td>
            <td className="whitespace-nowrap">{plan}</td>
            <td className="text-right font-semibold tabular-nums whitespace-nowrap">{vnd(p.amount)}</td>
            <td className="whitespace-nowrap"><div className="text-mut">{METHOD[p.method] ?? p.method}</div>{p.txnCode && <div className="font-mono text-xs">{p.txnCode}</div>}</td>
            <td className="text-mut whitespace-nowrap tabular-nums">{dateTimeVN(p.createdAt)}</td>
            <td className="text-mut whitespace-nowrap tabular-nums">{dateTimeVN(p.approvedAt)}</td>
            <td>{p.status === "PENDING" || p.status === "AWAITING"
              ? <PaymentActions p={{ id: p.id, refCode: p.ref, amount: p.amount, status: p.status, customer: name || email || "", plan: plan ?? "", txnCode: p.txnCode, days: p.orderDays ?? days ?? 0, lics: lics.get(p.userId) }} />
              : <Link href={`/admin/payments/${p.id}`} className="text-xs text-mut hover:text-white whitespace-nowrap">Xem chi tiết</Link>}</td>
          </tr>
        ))}
      </Table>
      <Pagination {...pg} />
    </>
  );
}
