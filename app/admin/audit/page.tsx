import { and, desc, eq, gte, ilike, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { ACTIONS, actionLabel } from "@/lib/audit";
import { dateTimeVN } from "@/lib/format";
import { PER, day, dayEnd, dayStart, like, listParams, pager, type SP } from "@/lib/list";
import FilterBar from "@/components/admin/FilterBar";
import { Badge, PageHeader, Pagination, Table } from "@/components/admin/ui";

export default async function AuditPage({ searchParams: sp }: { searchParams: SP }) {
  await requireAdmin();
  const { q, page, f } = listParams(sp, { action: Object.keys(ACTIONS), result: ["ok", "fail"] });
  const from = day(sp, "from"), to = day(sp, "to"), s = like(q);
  const where = and(
    f.action ? eq(auditLogs.action, f.action) : undefined, f.result ? eq(auditLogs.ok, f.result === "ok") : undefined,
    from ? gte(auditLogs.createdAt, dayStart(from)) : undefined, to ? lt(auditLogs.createdAt, dayEnd(to)) : undefined,
    q ? or(ilike(auditLogs.actorEmail, s), ilike(auditLogs.targetLabel, s), ilike(auditLogs.detail, s)) : undefined,
  );
  const [{ c }] = await db.select({ c: sql<number>`count(*)::int` }).from(auditLogs).where(where);
  const pg = pager("/admin/audit", sp, c, page);
  const rows = await db.select().from(auditLogs).where(where).orderBy(desc(auditLogs.createdAt), desc(auditLogs.id)).limit(PER).offset(pg.offset);
  return (
    <>
      <PageHeader title="Nhật ký" count={c} sub="Mọi thao tác quản trị, không sửa hay xoá được từ trang này" />
      <FilterBar placeholder="Tìm người thực hiện, đối tượng, nội dung" selects={[{ name: "action", label: "Hoạt động", options: Object.entries(ACTIONS) }, { name: "result", label: "Kết quả", options: [["ok", "Thành công"], ["fail", "Không thành công"]] }]} dates />
      <Table cols={["Thời gian", "Người thực hiện", "Hoạt động", "Đối tượng", "Nội dung", "Kết quả", "IP"]} empty={Object.keys(sp).length ? "Không có hoạt động nào khớp bộ lọc." : "Chưa có hoạt động nào. Nhật ký bắt đầu ghi từ bản cập nhật này."}>
        {rows.map((l) => (
          <tr key={l.id}><td className="text-mut whitespace-nowrap tabular-nums">{dateTimeVN(l.createdAt)}</td><td>{l.actorEmail ?? "—"}</td><td className="font-semibold whitespace-nowrap">{actionLabel(l.action)}</td><td className="font-mono text-xs">{l.targetLabel ?? "—"}</td><td className="text-mut min-w-[220px] max-w-lg break-words">{l.detail || "—"}</td><td><Badge tone={l.ok ? "ok" : "bad"}>{l.ok ? "Thành công" : "Không thành công"}</Badge></td><td className="text-mut text-xs">{l.ip ?? "—"}</td></tr>
        ))}
      </Table>
      <Pagination {...pg} />
    </>
  );
}
