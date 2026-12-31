import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, deviceEvents, licenses, payments, plans, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { dateTimeVN, dateVN, num, vnd } from "@/lib/format";
import { boundDevices } from "@/lib/licensing";
import { UnbindButton } from "@/components/admin/UnbindButton";
import DeviceEvents from "@/components/admin/DeviceEvents";
import History from "@/components/admin/History";
import LicenseActions from "@/components/LicenseActions";
import { Badge, Card, Facts, LIC, PAY, PageHeader, licState } from "@/components/admin/ui";

export default async function LicenseDetail({ params }: { params: { id: string } }) {
  await requireAdmin();
  const r = (await db.select({ l: licenses, plan: plans.nameVi, name: users.name, email: users.email, us: users.status }).from(licenses).leftJoin(plans, eq(plans.id, licenses.planId)).leftJoin(users, eq(users.id, licenses.userId)).where(eq(licenses.id, params.id)).limit(1))[0];
  if (!r) notFound();
  const { l } = r, s = LIC[licState(l)];
  const left = l.expiresAt ? Math.ceil((l.expiresAt.getTime() - Date.now()) / 864e5) : 0;
  const ms = (await boundDevices([l.id])).get(l.id) ?? [];
  const pays = await db.select().from(payments).where(eq(payments.licenseId, l.id)).orderBy(desc(payments.createdAt)).limit(20);
  const dev = await db.select().from(deviceEvents).where(eq(deviceEvents.licenseId, l.id)).orderBy(desc(deviceEvents.createdAt)).limit(50);
  const logs = await db.select().from(auditLogs).where(and(eq(auditLogs.targetType, "license"), eq(auditLogs.targetId, l.id))).orderBy(desc(auditLogs.createdAt)).limit(50);
  return (
    <>
      <PageHeader title={l.key} sub={<span className="flex gap-2 mt-1"><Badge tone={s.tone}>{s.text}</Badge>{r.us === "LOCKED" && <Badge tone="bad">Tài khoản khách đang khoá</Badge>}</span>}><LicenseActions full id={l.id} licKey={l.key} status={l.status} machines={ms.map((m) => m.machineId)} max={l.maxDevices} /></PageHeader>
      <div className="grid xl:grid-cols-2 gap-5 items-start">
        <Card title="Thông tin License"><Facts rows={[["Khách hàng", <Link key="u" href={`/admin/users/${l.userId}`} className="text-sky hover:underline">{r.name || r.email}</Link>], ["Gói", r.plan], ["Ngày cấp", dateTimeVN(l.createdAt)], ["Hết hạn", l.expiresAt && `${dateVN(l.expiresAt)}${left > 0 ? `, còn ${left} ngày` : ""}`], ...(l.note ? [["Lý do khoá, thu hồi", l.note] as [string, string]] : [])]} /></Card>
        <Card title={`Máy đang gắn: ${ms.length}/${l.maxDevices}`}>
          {ms.length === 0 ? <p className="text-mut text-sm mb-4">Chưa gắn máy nào. Máy đầu tiên nhập key sẽ được gắn.</p> : <ul className="divide-y divide-line/60 -mt-3 mb-2 text-sm">{ms.map((m) => <li key={m.machineId} className="py-3 flex items-center justify-between gap-3"><span className="min-w-0"><Link href={`/admin/devices/${encodeURIComponent(m.machineId)}`} className="font-mono text-xs text-sky hover:underline break-all">{m.machineId}</Link><span className="block text-mut text-xs mt-1">{m.name && <b className="text-white font-semibold">{m.name}, </b>}Kích hoạt {m.boundAt ? dateTimeVN(m.boundAt) : "chưa ghi nhận"}, kiểm tra gần nhất {dateTimeVN(m.lastCheck)}</span></span><UnbindButton id={l.id} licKey={l.key} machineId={m.machineId} /></li>)}</ul>}
          <Facts rows={[["Số lượt kiểm tra", num(l.checks)]]} />
        </Card>
        <Card title="Đơn hàng liên kết">{pays.length ? <ul className="divide-y divide-line/60 -my-3 text-sm">{pays.map((p) => <li key={p.id} className="py-3 flex justify-between gap-3"><Link href={`/admin/payments/${p.id}`} className="font-mono text-xs text-sky hover:underline">{p.ref}</Link><span className="tabular-nums">{vnd(p.amount)}</span><Badge tone={PAY[p.status].tone}>{PAY[p.status].text}</Badge></li>)}</ul> : <p className="text-mut text-sm">Chưa có đơn nào gắn với License này.</p>}</Card>
        <Card title="Lịch sử thiết bị"><DeviceEvents rows={dev.map((e) => ({ ...e, label: e.machineId }))} /></Card>
        <Card title="Lịch sử thao tác" className="xl:col-span-2"><History logs={logs} empty="Chưa có thao tác nào trên License này." /></Card>
      </div>
    </>
  );
}
