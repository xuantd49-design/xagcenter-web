import Link from "next/link";
import { and, asc, desc, eq, gt, ilike, isNull, lte, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { licenses, plans, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { dateVN } from "@/lib/format";
import { PER, like, listParams, pager, type SP } from "@/lib/list";
import { boundDevices } from "@/lib/licensing";
import FilterBar from "@/components/admin/FilterBar";
import LicenseActions, { CreateLicense } from "@/components/LicenseActions";
import { Badge, LIC, PageHeader, Pagination, Table, licState } from "@/components/admin/ui";

export default async function AdminLicenses({ searchParams: sp }: { searchParams: SP }) {
  await requireAdmin();
  const pl = await db.select({ id: plans.id, n: plans.nameVi }).from(plans).orderBy(asc(plans.order)), planOpts = pl.map((p) => [p.id, p.n] as [string, string]);
  const { q, page, f } = listParams(sp, { status: Object.keys(LIC), machine: ["yes", "no"], plan: pl.map((p) => p.id), sort: ["exp"] });
  const s = like(q), now = new Date();
  const st = f.status === "ACTIVE" ? and(eq(licenses.status, "ACTIVE"), gt(licenses.expiresAt, now))
    : f.status === "EXPIRED" ? or(eq(licenses.status, "EXPIRED"), and(eq(licenses.status, "ACTIVE"), or(isNull(licenses.expiresAt), lte(licenses.expiresAt, now))))
    : f.status ? eq(licenses.status, f.status as "REVOKED") : undefined;
  const has = sql`exists (select 1 from license_devices d where d.license_id = "licenses"."id")`;
  const where = and(st, f.plan ? eq(licenses.planId, f.plan) : undefined, f.machine ? (f.machine === "yes" ? has : sql`not ${has}`) : undefined,
    q ? or(ilike(licenses.key, s), sql`exists (select 1 from license_devices d where d.license_id = "licenses"."id" and d.machine_id ilike ${s})`, ilike(users.email, s), ilike(users.name, s)) : undefined);
  const [{ c }] = await db.select({ c: sql<number>`count(*)::int` }).from(licenses).leftJoin(users, eq(users.id, licenses.userId)).where(where);
  const pg = pager("/admin/licenses", sp, c, page);
  const rows = await db.select({ l: licenses, email: users.email, name: users.name, plan: plans.nameVi }).from(licenses).leftJoin(plans, eq(plans.id, licenses.planId)).leftJoin(users, eq(users.id, licenses.userId)).where(where).orderBy(f.sort ? asc(licenses.expiresAt) : desc(licenses.createdAt), desc(licenses.id)).limit(PER).offset(pg.offset);
  const bound = await boundDevices(rows.map((r) => r.l.id));
  return (
    <>
      <PageHeader title="Bản quyền" count={c}><CreateLicense plans={planOpts} /></PageHeader>
      <FilterBar placeholder="Tìm mã key, Machine ID, khách hàng" tabs={{ name: "status", options: Object.entries(LIC).map(([k, v]) => [k, v.text]) }} selects={[{ name: "machine", label: "Gắn máy", options: [["yes", "Đã gắn máy"], ["no", "Chưa gắn"]] }, { name: "plan", label: "Gói", options: planOpts }, { name: "sort", label: "Sắp xếp", first: "Mới cấp trước", options: [["exp", "Sắp hết hạn trước"]] }]} />
      <Table pin cols={["Mã key", "Trạng thái", "Khách hàng", "Gói", "Hết hạn", "Máy đang gắn", "Thao tác"]} empty={q || f.status || f.machine || f.plan ? "Không có License nào khớp bộ lọc." : "Chưa có License nào."}>
        {rows.map(({ l, email, name, plan }) => { const v = LIC[licState(l)], ms = (bound.get(l.id) ?? []).map((d) => d.machineId); return (
          <tr key={l.id}>
            <td><Link href={`/admin/licenses/${l.id}`} className="font-mono text-xs text-sky whitespace-nowrap hover:underline">{l.key}</Link></td><td><Badge tone={v.tone}>{v.text}</Badge></td>
            <td><Link href={`/admin/users/${l.userId}`} className="font-semibold hover:text-sky">{name || "—"}</Link><div className="text-mut text-xs">{email}</div></td>
            <td className="whitespace-nowrap">{plan ?? "—"}</td><td className="whitespace-nowrap tabular-nums">{dateVN(l.expiresAt)}</td>
            <td title={ms.join("\n")}><div className="tabular-nums">{ms.length}/{l.maxDevices} máy</div>{ms[0] && <div className="font-mono text-xs text-mut max-w-[130px] truncate">{ms[0]}</div>}</td>
            
            <td><LicenseActions id={l.id} licKey={l.key} status={l.status} machines={ms} max={l.maxDevices} /></td>
          </tr>); })}
      </Table>
      <Pagination {...pg} />
    </>
  );
}
