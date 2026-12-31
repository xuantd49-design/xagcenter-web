import Link from "next/link";
import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { plans } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { num, vnd } from "@/lib/format";
import { isSuper } from "@/lib/roles";
import { BTN, Badge, PageHeader, Table } from "@/components/admin/ui";

export default async function Plans() {
  const me = await requireAdmin();
  const rows = await db.select({ p: plans, live: sql<number>`(select count(*)::int from licenses l where l.plan_id = "plans"."id" and l.status = 'ACTIVE' and l.expires_at > now())`, wait: sql<number>`(select count(*)::int from payments y where y.plan_id = "plans"."id" and y.status in ('PENDING','AWAITING'))` }).from(plans).orderBy(asc(plans.order));
  return (
    <>
      <PageHeader title="Gói sản phẩm" count={rows.length} sub={isSuper(me) ? undefined : "Chỉ Super Admin được sửa gói và giá."}>{isSuper(me) && <Link href="/admin/plans/new" className={`${BTN.base} ${BTN.md} ${BTN.primary}`}>Thêm gói</Link>}</PageHeader>
      <Table cols={["Tên sản phẩm", "Mã", { label: "Giá", right: true }, { label: "Thời hạn", right: true }, { label: "Giới hạn thiết bị", right: true }, { label: "License còn hạn", right: true }, { label: "Đơn đang chờ", right: true }, "Trạng thái", "Thao tác"]} empty="Chưa có gói nào.">
        {rows.map(({ p, live, wait }) => (
          <tr key={p.id}><td className="font-semibold">{p.nameVi}</td><td className="font-mono text-xs text-mut">{p.code}</td><td className="text-right tabular-nums font-semibold whitespace-nowrap">{p.price ? vnd(p.price) : "Miễn phí"}</td><td className="text-right tabular-nums">{p.days} ngày</td><td className="text-right tabular-nums">{p.maxDevices} máy</td>
            <td className="text-right tabular-nums"><Link className="hover:text-sky" href={`/admin/licenses?plan=${p.id}`}>{num(live)}</Link></td><td className="text-right tabular-nums">{num(wait)}</td><td><Badge tone={p.active ? "ok" : "mut"}>{p.active ? "Đang bán" : "Ngừng bán"}</Badge></td>
            <td><Link href={`/admin/plans/${p.id}`} className="text-sky text-xs hover:underline">{isSuper(me) ? "Sửa" : "Xem"}</Link></td></tr>
        ))}
      </Table>
    </>
  );
}
