import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, payments, plans, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { dateTimeVN, num, vnd } from "@/lib/format";
import { getAdminStats } from "@/lib/stats";
import History from "@/components/admin/History";
import { Badge, Card, PAY, PageHeader } from "@/components/admin/ui";

const more = (href: string) => <Link href={href} className="text-sm text-sky hover:underline whitespace-nowrap">Xem tất cả</Link>;

export default async function AdminOverview() {
  await requireAdmin();
  const s = await getAdminStats();
  const wait = await db.select({ id: payments.id, ref: payments.ref, amount: payments.amount, status: payments.status, at: payments.createdAt, plan: plans.nameVi, email: users.email, name: users.name })
    .from(payments).leftJoin(plans, eq(plans.id, payments.planId)).leftJoin(users, eq(users.id, payments.userId)).where(inArray(payments.status, ["PENDING", "AWAITING"])).orderBy(desc(payments.status), desc(payments.createdAt)).limit(6);
  const recent = await db.select({ id: users.id, name: users.name, email: users.email, at: users.createdAt }).from(users).orderBy(desc(users.createdAt)).limit(6);
  const logs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(8);
  const kpis: [string, string, string?][] = [
    ["Doanh thu đã xác nhận", vnd(s.revenue), "/admin/payments?status=APPROVED"], ["Đơn chờ xử lý", num(s.waiting), "/admin/payments"], ["License đang hoạt động", num(s.active), "/admin/licenses?status=ACTIVE"], ["License hết hạn trong 7 ngày", num(s.expiring)],
    ["Người dùng", num(s.users), "/admin/users"], ["Tổng License", num(s.licenses), "/admin/licenses"], ["Lượt tải plugin", num(s.downloads), "/admin/releases"], ["Lượt truy cập website", num(s.visits)],
  ];
  return (
    <>
      <PageHeader title="Tổng quan" />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-px bg-line border border-line rounded-xl overflow-hidden mb-5">
        {kpis.map(([l, v, h]) => { const b = <><div className="text-mut text-sm">{l}</div><div className="text-2xl font-extrabold mt-1 tabular-nums">{v}</div></>; const c = "bg-card p-4 lg:p-5"; return h ? <Link key={l} href={h} className={`${c} hover:bg-raise transition`}>{b}</Link> : <div key={l} className={c}>{b}</div>; })}
      </div>
      <div className="grid xl:grid-cols-3 gap-5 items-start">
        <Card title="Đơn chờ xử lý" action={more("/admin/payments")}>
          {wait.length === 0 ? <p className="text-mut text-sm">Không có đơn nào đang chờ.</p> : (
            <ul className="divide-y divide-line/60 -my-3 text-sm">{wait.map((p) => (
              <li key={p.id}><Link href={`/admin/payments/${p.id}`} className="flex justify-between gap-3 py-3 group"><span className="min-w-0"><b className="group-hover:text-sky block truncate">{p.name || p.email}</b><span className="text-mut">{p.plan}, {vnd(p.amount)}</span></span><span className="text-right shrink-0"><Badge tone={PAY[p.status].tone}>{PAY[p.status].text}</Badge><span className="block text-mut text-xs mt-1 tabular-nums">{dateTimeVN(p.at)}</span></span></Link></li>))}</ul>)}
        </Card>
        <Card title="Người dùng mới" action={more("/admin/users")}>
          <ul className="divide-y divide-line/60 -my-3 text-sm">{recent.map((u) => <li key={u.id} className="flex justify-between gap-3 py-3"><span className="min-w-0"><b className="block truncate">{u.name || u.email}</b><span className="text-mut block truncate">{u.email}</span></span><span className="text-mut text-xs shrink-0 tabular-nums">{dateTimeVN(u.at)}</span></li>)}</ul>
        </Card>
        <Card title="Hoạt động gần đây" action={more("/admin/audit")}><History logs={logs} target empty="Chưa có hoạt động nào được ghi." /></Card>
      </div>
    </>
  );
}
