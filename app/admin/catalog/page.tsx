import { asc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { brands } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { PER, like, listParams, pager, type SP } from "@/lib/list";
import FilterBar from "@/components/admin/FilterBar";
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
      <PageHeader title="Hãng nhôm" count={c} sub="Danh sách hãng và catalogue" />
      <FilterBar placeholder="Tìm tên hãng, hệ nhôm" />
      <Table cols={["Hãng", "Hệ / loại", "File catalogue", "Điện thoại", "Địa chỉ", "Hiển thị"]} empty="Không có hãng nào khớp.">
        {rows.map((b) => (
          <tr key={b.id}><td className="font-semibold">{b.name}</td><td className="text-mut">{b.system || "—"}</td><td className="text-mut text-xs break-all">{b.catalogUrl || "Chưa có"}</td><td className="text-mut">{b.phone || "—"}</td><td className="text-mut">{b.address || "—"}</td><td><Badge tone={b.active ? "ok" : "mut"}>{b.active ? "Đang hiện" : "Đang ẩn"}</Badge></td></tr>
        ))}
      </Table>
      <Pagination {...pg} />
    </>
  );
}
