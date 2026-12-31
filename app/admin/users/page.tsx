import { and, desc, eq, ilike, isNotNull, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { dateTimeVN, dateVN } from "@/lib/format";
import { PER, like, listParams, pager, type SP } from "@/lib/list";
import { ROLE_LABEL } from "@/lib/roles";
import FilterBar from "@/components/admin/FilterBar";
import { Badge, PageHeader, Pagination, Table } from "@/components/admin/ui";

export default async function AdminUsers({ searchParams: sp }: { searchParams: SP }) {
  await requireAdmin();
  const { q, page, f } = listParams(sp, { role: Object.keys(ROLE_LABEL), status: ["ACTIVE", "LOCKED"], verified: ["yes", "no"] });
  const s = like(q);
  const where = and(
    f.role ? eq(users.role, f.role as "USER") : undefined, f.status ? eq(users.status, f.status) : undefined,
    f.verified === "yes" ? isNotNull(users.emailVerified) : f.verified === "no" ? isNull(users.emailVerified) : undefined,
    q ? or(ilike(users.name, s), ilike(users.email, s), eq(users.id, q)) : undefined,
  );
  const [{ c }] = await db.select({ c: sql<number>`count(*)::int` }).from(users).where(where);
  const pg = pager("/admin/users", sp, c, page);
  // chỉ lấy cột cần hiển thị, không đọc mật khẩu băm
  const rows = await db.select({ id: users.id, name: users.name, email: users.email, role: users.role, ev: users.emailVerified, status: users.status, at: users.createdAt, last: users.lastLoginAt,
    lic: sql<number>`(select count(*)::int from licenses l where l.user_id = "users"."id")` }).from(users).where(where).orderBy(desc(users.createdAt), desc(users.id)).limit(PER).offset(pg.offset);
  return (
    <>
      <PageHeader title="Người dùng" count={c} />
      <FilterBar placeholder="Tìm theo tên, email hoặc User ID" selects={[
        { name: "role", label: "Vai trò", options: Object.entries(ROLE_LABEL) }, { name: "status", label: "Trạng thái", options: [["ACTIVE", "Hoạt động"], ["LOCKED", "Đang khoá"]] },
        { name: "verified", label: "Xác thực email", options: [["yes", "Đã xác thực"], ["no", "Chưa xác thực"]] }]} />
      <Table cols={["Người dùng", "Email", "Vai trò", "Xác thực email", "Trạng thái", { label: "License", right: true }, "Ngày đăng ký", "Đăng nhập gần nhất"]} empty="Không có người dùng nào khớp bộ lọc.">
        {rows.map((u) => (
          <tr key={u.id}>
            <td className="font-semibold">{u.name || "—"}</td><td className="text-mut">{u.email}</td>
            <td><Badge tone={u.role === "USER" ? "mut" : "info"}>{ROLE_LABEL[u.role]}</Badge></td>
            <td className={u.ev ? "text-ok" : "text-mut"}>{u.ev ? "Đã xác thực" : "Chưa"}</td>
            <td><Badge tone={u.status === "LOCKED" ? "bad" : "ok"}>{u.status === "LOCKED" ? "Đang khoá" : "Hoạt động"}</Badge></td>
            <td className="text-right tabular-nums">{u.lic}</td><td className="text-mut whitespace-nowrap tabular-nums">{dateVN(u.at)}</td>
            <td className="text-mut whitespace-nowrap tabular-nums">{u.last ? dateTimeVN(u.last) : "Chưa ghi nhận"}</td>
          </tr>
        ))}
      </Table>
      <Pagination {...pg} />
    </>
  );
}
