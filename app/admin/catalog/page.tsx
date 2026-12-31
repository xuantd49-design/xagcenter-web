import { asc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { brands } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { PER, like, listParams, pager, type SP } from "@/lib/list";
import FilterBar from "@/components/admin/FilterBar";
import { AddBrand, BrandActions } from "@/components/BrandActions";
import { Badge, PageHeader, Pagination, Table } from "@/components/admin/ui";

export default async function AdminCatalog({ searchParams: sp }: { searchParams: SP }) {
  await requireAdmin();
  const { q, page } = listParams(sp), s = like(q);
  const where = q ? or(ilike(brands.name, s), ilike(brands.system, s), eq(brands.id, q)) : undefined;
  const [{ c }] = await db.select({ c: sql<number>`count(*)::int` }).from(brands).where(where);
  const pg = pager("/admin/catalog", sp, c, page);
  const rows = await db.select().from(brands).where(where).orderBy(asc(brands.order), asc(brands.name)).limit(PER).offset(pg.offset);
  return (
    <>
      <PageHeader title="Hãng nhôm" count={c} sub="Hiện ở trang Catalogue trên web">
        <AddBrand />
      </PageHeader>
      <FilterBar placeholder="Tìm tên hãng, hệ nhôm" />
      <Table pin cols={["Hãng", "Hệ / loại", "Catalogue", "Liên hệ", "Địa chỉ", "Hiển thị", "Thao tác"]} empty="Không có hãng nào khớp.">
        {rows.map((b) => (
          <tr key={b.id}><td className="font-semibold">{b.name}</td><td className="text-mut">{b.system || "—"}</td><td>{b.catalogUrl ? <a href={b.catalogUrl} target="_blank" rel="noopener noreferrer" className="text-sky hover:underline whitespace-nowrap">Mở file</a> : <span className="text-mut">Chưa có</span>}</td><td className="text-mut"><div>{b.phone || "—"}</div>{b.email && <div className="text-xs">{b.email}</div>}</td><td className="text-mut">{b.address || "—"}</td><td><Badge tone={b.active ? "ok" : "mut"}>{b.active ? "Đang hiện" : "Đang ẩn"}</Badge></td><td><BrandActions b={b} /></td></tr>
        ))}
      </Table>
      <Pagination {...pg} />
    </>
  );
}
