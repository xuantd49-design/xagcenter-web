import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, licenses, payments, plans, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { dateTimeVN, dateVN, num, vnd } from "@/lib/format";
import type { SP } from "@/lib/list";
import { RANGES, getAdminStats, type Bucket, type Period, type Range } from "@/lib/stats";
import BarChart from "@/components/admin/BarChart";
import History from "@/components/admin/History";
import { Badge, Card, LIC, PAY, PageHeader, licState } from "@/components/admin/ui";

const more = (href: string) => <Link href={href} className="text-sm text-sky hover:underline whitespace-nowrap">Xem tất cả</Link>;
const LIST = "divide-y divide-line/60 -my-3 text-sm";

function delta(p: Period) {
  if (!p.prev) return p.now ? "Kỳ trước chưa có" : "Kỳ trước cũng chưa có";
  const d = Math.round(((p.now - p.prev) / p.prev) * 100);
  return d === 0 ? "Bằng kỳ trước" : `${d > 0 ? "Tăng" : "Giảm"} ${Math.abs(d).toLocaleString("vi-VN")}% so với kỳ trước`;
}

export default async function AdminOverview({ searchParams: sp }: { searchParams: SP }) {
  await requireAdmin();
  const range: Range = typeof sp.range === "string" && sp.range in RANGES ? (sp.range as Range) : "30";
  const s = await getAdminStats(range);
  const pays = await db.select({ p: payments, plan: plans.nameVi, email: users.email, name: users.name }).from(payments).leftJoin(plans, eq(plans.id, payments.planId)).leftJoin(users, eq(users.id, payments.userId)).orderBy(desc(payments.createdAt)).limit(6);
  const newUsers = await db.select({ id: users.id, name: users.name, email: users.email, at: users.createdAt }).from(users).orderBy(desc(users.createdAt)).limit(6);
  const newLics = await db.select({ l: licenses, plan: plans.nameVi, email: users.email }).from(licenses).leftJoin(plans, eq(plans.id, licenses.planId)).leftJoin(users, eq(users.id, licenses.userId)).orderBy(desc(licenses.createdAt)).limit(6);
  const logs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(6);

  const dm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
  const bar = (k: "revenue" | "users") => s.series.map((b: Bucket) => ({ value: b[k], label: s.unit === "month" ? `T${Number(b.from.slice(5, 7))}` : dm(b.from), full: s.unit === "day" ? `${dm(b.from)}/${b.from.slice(0, 4)}` : `${dm(b.from)} đến ${dm(b.to)}/${b.to.slice(0, 4)}` }));
  const per = { day: "theo ngày", week: "theo tuần", month: "theo tháng" }[s.unit];
  const flow: [string, string, Period, string][] = [
    ["Doanh thu đã xác nhận", vnd(s.revenue.now), s.revenue, vnd(s.revenue.all)], ["Người dùng mới", num(s.users.now), s.users, num(s.users.all)],
    ["Lượt truy cập website", num(s.visits.now), s.visits, num(s.visits.all)], ["Lượt tải plugin", num(s.downloads.now), s.downloads, num(s.downloads.all)],
  ];
  const stock: [string, number, string][] = [["Tổng License", s.lic.total, "/admin/licenses"], ["License đang hoạt động", s.lic.active, "/admin/licenses?status=ACTIVE"], ["Hết hạn trong 7 ngày tới", s.lic.expiring, "/admin/licenses?status=ACTIVE&sort=exp"], ["Đơn chờ xử lý", s.lic.waiting, "/admin/payments"]];
  const states: [string, number][] = [["ACTIVE", s.lic.active], ["EXPIRED", s.lic.expired], ["LOCKED", s.lic.locked], ["REVOKED", s.lic.revoked], ["INACTIVE", s.lic.inactive]];
  const big = Math.max(1, ...states.map((x) => x[1]));

  return (
    <>
      <PageHeader title="Tổng quan">
        <nav aria-label="Khoảng thời gian" className="flex rounded-lg border border-line overflow-hidden text-sm">{(Object.entries(RANGES) as [Range, string][]).map(([k, l]) => <Link key={k} href={k === "30" ? "/admin" : `/admin?range=${k}`} aria-current={k === range ? "true" : undefined} className={`px-3.5 h-10 inline-flex items-center ${k === range ? "bg-sky text-ink font-bold" : "text-mut hover:text-white"}`}>{l}</Link>)}</nav>
      </PageHeader>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-px bg-line border border-line rounded-xl overflow-hidden mb-5">
        {flow.map(([l, v, p, all]) => <div key={l} className="bg-card p-5"><div className="text-mut text-sm">{l}</div><div className="text-3xl font-extrabold mt-1 tabular-nums">{v}</div><div className="text-xs text-mut mt-2">{delta(p)}</div><div className="text-xs text-mut mt-1">Từ trước đến nay: <span className="text-white tabular-nums">{all}</span></div></div>)}
      </div>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-x-6 gap-y-3 mb-6 px-1">
        {stock.map(([l, v, h]) => <Link key={l} href={h} className="flex items-baseline justify-between gap-3 border-b border-line pb-2 text-sm group"><span className="text-mut group-hover:text-white">{l}</span><b className="tabular-nums text-lg">{num(v)}</b></Link>)}
      </div>
      <div className="grid xl:grid-cols-5 gap-5 items-start mb-5">
        <Card title={`Doanh thu ${per}`} className="xl:col-span-3"><BarChart bars={bar("revenue")} unit="đ" money name="Doanh thu" /></Card>
        <Card title="License theo trạng thái" className="xl:col-span-2">
          <ul className="space-y-4 text-sm">{states.map(([k, v]) => <li key={k}><Link href={`/admin/licenses?status=${k}`} className="group block"><span className="flex justify-between mb-1.5"><span className="group-hover:text-sky">{LIC[k].text}</span><b className="tabular-nums">{num(v)}</b></span><span className="block h-2 rounded bg-white/5"><span className="block h-2 rounded bg-sky" style={{ width: `${(v / big) * 100}%` }} /></span></Link></li>)}</ul>
        </Card>
        <Card title={`Người dùng mới ${per}`} className="xl:col-span-3"><BarChart bars={bar("users")} unit="người" name="Người dùng mới" /></Card>
        <Card title="Hoạt động quản trị" action={more("/admin/audit")} className="xl:col-span-2"><History logs={logs} target empty="Chưa có hoạt động nào được ghi." /></Card>
      </div>
      <div className="grid xl:grid-cols-3 gap-5 items-start">
        <Card title="Giao dịch mới nhất" action={more("/admin/payments")}>{pays.length === 0 ? <p className="text-mut text-sm">Chưa có giao dịch nào.</p> : <ul className={LIST}>{pays.map(({ p, plan, email, name }) => <li key={p.id}><Link href={`/admin/payments/${p.id}`} className="flex justify-between gap-3 py-3 group"><span className="min-w-0"><b className="group-hover:text-sky block truncate">{name || email}</b><span className="text-mut">{plan}, {vnd(p.amount)}</span></span><span className="text-right shrink-0"><Badge tone={PAY[p.status].tone}>{PAY[p.status].text}</Badge><span className="block text-mut text-xs mt-1 tabular-nums">{dateTimeVN(p.createdAt)}</span></span></Link></li>)}</ul>}</Card>
        <Card title="Người dùng mới nhất" action={more("/admin/users")}><ul className={LIST}>{newUsers.map((u) => <li key={u.id}><Link href={`/admin/users/${u.id}`} className="flex justify-between gap-3 py-3 group"><span className="min-w-0"><b className="block truncate group-hover:text-sky">{u.name || u.email}</b><span className="text-mut block truncate">{u.email}</span></span><span className="text-mut text-xs shrink-0 tabular-nums">{dateTimeVN(u.at)}</span></Link></li>)}</ul></Card>
        <Card title="License mới cấp" action={more("/admin/licenses")}>{newLics.length === 0 ? <p className="text-mut text-sm">Chưa cấp License nào.</p> : <ul className={LIST}>{newLics.map(({ l, plan, email }) => { const v = LIC[licState(l)]; return <li key={l.id}><Link href={`/admin/licenses/${l.id}`} className="flex justify-between gap-3 py-3 group"><span className="min-w-0"><span className="font-mono text-xs text-sky group-hover:underline block">{l.key}</span><span className="text-mut block truncate">{email}</span></span><span className="text-right shrink-0"><Badge tone={v.tone}>{v.text}</Badge><span className="block text-mut text-xs mt-1">{plan ?? "—"}, đến {dateVN(l.expiresAt)}</span></span></Link></li>; })}</ul>}</Card>
      </div>
    </>
  );
}
