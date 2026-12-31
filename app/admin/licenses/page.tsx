import { and, desc, eq, gt, ilike, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { licenses, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { dateTimeVN, dateVN, num } from "@/lib/format";
import { PER, like, listParams, pager, type SP } from "@/lib/list";
import FilterBar from "@/components/admin/FilterBar";
import LicenseActions from "@/components/LicenseActions";
import { Badge, LIC, PageHeader, Pagination, Table, licState } from "@/components/admin/ui";

export default async function AdminLicenses({ searchParams: sp }: { searchParams: SP }) {
  await requireAdmin();
  const { q, page, f } = listParams(sp, { status: Object.keys(LIC), machine: ["yes", "no"] });
  const s = like(q), now = new Date();
  const st = f.status === "ACTIVE" ? and(eq(licenses.status, "ACTIVE"), gt(licenses.expiresAt, now))
    : f.status === "EXPIRED" ? or(eq(licenses.status, "EXPIRED"), and(eq(licenses.status, "ACTIVE"), or(isNull(licenses.expiresAt), lte(licenses.expiresAt, now))))
    : f.status ? eq(licenses.status, f.status as "REVOKED") : undefined;
  const where = and(st, f.machine === "yes" ? isNotNull(licenses.machineId) : f.machine === "no" ? isNull(licenses.machineId) : undefined,
    q ? or(ilike(licenses.key, s), ilike(licenses.machineId, s), ilike(users.email, s), ilike(users.name, s)) : undefined);
  const [{ c }] = await db.select({ c: sql<number>`count(*)::int` }).from(licenses).leftJoin(users, eq(users.id, licenses.userId)).where(where);
  const pg = pager("/admin/licenses", sp, c, page);
  const rows = await db.select({ l: licenses, email: users.email, name: users.name }).from(licenses).leftJoin(users, eq(users.id, licenses.userId)).where(where).orderBy(desc(licenses.createdAt), desc(licenses.id)).limit(PER).offset(pg.offset);
  return (
    <>
      <PageHeader title="Bản quyền" count={c} />
      <FilterBar placeholder="Tìm mã key, Machine ID, khách hàng" tabs={{ name: "status", options: Object.entries(LIC).map(([k, v]) => [k, v.text]) }} selects={[{ name: "machine", label: "Gắn máy", options: [["yes", "Đã gắn máy"], ["no", "Chưa gắn"]] }]} />
      <Table pin cols={["Mã key", "Khách hàng", "Machine ID", { label: "Lượt kiểm tra", right: true }, "Kiểm tra gần nhất", "Hết hạn", "Trạng thái", "Thao tác"]} empty={q || f.status || f.machine ? "Không có License nào khớp bộ lọc." : "Chưa có License nào."}>
        {rows.map(({ l, email, name }) => { const v = LIC[licState(l)]; return (
          <tr key={l.id}>
            <td className="font-mono text-xs text-sky whitespace-nowrap">{l.key}</td>
            <td><div className="font-semibold">{name || "—"}</div><div className="text-mut text-xs">{email}</div></td>
            <td className="font-mono text-xs text-mut">{l.machineId ? <span title={l.machineId} className="block max-w-[180px] truncate">{l.machineId}</span> : "Chưa gắn"}</td>
            <td className="text-right tabular-nums">{num(l.checks)}</td><td className="text-mut whitespace-nowrap tabular-nums">{dateTimeVN(l.lastCheck)}</td>
            <td className="whitespace-nowrap tabular-nums">{dateVN(l.expiresAt)}</td><td><Badge tone={v.tone}>{v.text}</Badge></td>
            <td><LicenseActions id={l.id} licKey={l.key} status={l.status} hasMachine={!!l.machineId} /></td>
          </tr>); })}
      </Table>
      <Pagination {...pg} />
    </>
  );
}
