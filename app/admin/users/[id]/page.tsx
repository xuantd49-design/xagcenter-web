import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, deviceEvents, downloads, licenses, payments, plans, releases, sessions, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { actionLabel } from "@/lib/audit";
import { dateTimeVN, dateVN, vnd } from "@/lib/format";
import { ROLE_LABEL, isSuper } from "@/lib/roles";
import { boundDevices } from "@/lib/licensing";
import { CreateLicense } from "@/components/LicenseActions";
import UserActions from "@/components/UserActions";
import { Badge, Card, DEV, Facts, LIC, PAY, PageHeader, Table, licState } from "@/components/admin/ui";

export default async function UserDetail({ params }: { params: { id: string } }) {
  const me = await requireAdmin();
  const u = (await db.select({ id: users.id, name: users.name, email: users.email, role: users.role, status: users.status, lockReason: users.lockReason, ev: users.emailVerified, at: users.createdAt, last: users.lastLoginAt }).from(users).where(eq(users.id, params.id)).limit(1))[0];
  if (!u) notFound();
  const lics = await db.select({ l: licenses, plan: plans.nameVi }).from(licenses).leftJoin(plans, eq(plans.id, licenses.planId)).where(eq(licenses.userId, u.id)).orderBy(desc(licenses.createdAt));
  const bound = await boundDevices(lics.map((x) => x.l.id));
  const pays = await db.select({ p: payments, plan: plans.nameVi }).from(payments).leftJoin(plans, eq(plans.id, payments.planId)).where(eq(payments.userId, u.id)).orderBy(desc(payments.createdAt)).limit(50);
  const dl = await db.select({ at: downloads.createdAt, v: releases.version }).from(downloads).leftJoin(releases, eq(releases.id, downloads.releaseId)).where(eq(downloads.userId, u.id)).orderBy(desc(downloads.createdAt)).limit(20);
  const dev = await db.select({ e: deviceEvents, key: licenses.key }).from(deviceEvents).innerJoin(licenses, eq(licenses.id, deviceEvents.licenseId)).where(eq(licenses.userId, u.id)).orderBy(desc(deviceEvents.createdAt)).limit(20);
  const logs = await db.select().from(auditLogs).where(and(eq(auditLogs.targetType, "user"), eq(auditLogs.targetId, u.id))).orderBy(desc(auditLogs.createdAt)).limit(20);
  const [ses] = await db.select({ c: sql<number>`count(*)::int` }).from(sessions).where(and(eq(sessions.userId, u.id), gt(sessions.expiresAt, new Date())));
  const planOpts = (await db.select({ id: plans.id, n: plans.nameVi }).from(plans).orderBy(asc(plans.order))).map((p) => [p.id, p.n] as [string, string]);

  const events = [
    { at: u.at, t: "Đăng ký tài khoản", d: "" },
    ...pays.map(({ p, plan }) => ({ at: p.createdAt, t: "Tạo đơn hàng", d: `${p.ref}, ${plan}, ${vnd(p.amount)}` })),
    ...dl.map((x) => ({ at: x.at, t: "Tải plugin", d: x.v ?? "" })),
    ...dev.map(({ e, key }) => ({ at: e.createdAt, t: DEV[e.event]?.text ?? e.event, d: `${key}, máy ${e.machineId}` })),
    ...logs.map((l) => ({ at: l.createdAt, t: actionLabel(l.action) + (l.ok ? "" : " (không thành công)"), d: [l.actorEmail && l.actorEmail !== u.email ? `Bởi ${l.actorEmail}` : "", l.detail].filter(Boolean).join(": ") })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 40);

  const self = me.id === u.id, below = u.role === "USER" || (u.role === "ADMIN" && isSuper(me));
  return (
    <>
      <PageHeader title={u.name || u.email} sub={<span className="flex gap-2 mt-1"><Badge tone={u.status === "LOCKED" ? "bad" : "ok"}>{u.status === "LOCKED" ? "Đang khoá" : "Hoạt động"}</Badge><Badge tone={u.role === "USER" ? "mut" : "info"}>{ROLE_LABEL[u.role]}</Badge></span>}>
        <UserActions u={u} canEdit={self || below} canBlock={!self && below} canRole={!self && isSuper(me) && u.role !== "SUPER_ADMIN"} />
      </PageHeader>
      <div className="grid xl:grid-cols-2 gap-5 items-start mb-6">
        <Card title="Thông tin cá nhân"><Facts rows={[["Họ tên", u.name], ["Email", u.email], ["Xác thực email", u.ev ? dateTimeVN(u.ev) : "Chưa xác thực"], ["User ID", <span key="i" className="font-mono text-xs">{u.id}</span>]]} /></Card>
        <Card title="Đăng ký và đăng nhập"><Facts rows={[["Ngày đăng ký", dateTimeVN(u.at)], ["Đăng nhập gần nhất", u.last ? dateTimeVN(u.last) : "Chưa ghi nhận"], ["Phiên đang mở", String(ses.c)], ...(u.status === "LOCKED" ? [["Lý do khoá", u.lockReason] as [string, string | null]] : [])]} /></Card>
      </div>
      <section className="mb-6"><div className="flex items-center justify-between mb-3"><h2 className="font-bold text-lg">License</h2>{u.status !== "LOCKED" && <CreateLicense plans={planOpts} email={u.email} />}</div>
        <Table cols={["Mã key", "Gói", "Trạng thái", "Hết hạn", "Máy đang gắn", "Kiểm tra gần nhất"]} empty="Tài khoản này chưa có License.">
          {lics.map(({ l, plan }) => { const s = LIC[licState(l)]; return <tr key={l.id}><td><Link href={`/admin/licenses/${l.id}`} className="font-mono text-xs text-sky hover:underline">{l.key}</Link></td><td>{plan ?? "—"}</td><td><Badge tone={s.tone}>{s.text}</Badge></td><td className="tabular-nums">{dateVN(l.expiresAt)}</td><td className="tabular-nums">{bound.get(l.id)?.length ?? 0}/{l.maxDevices} máy</td><td className="text-mut tabular-nums whitespace-nowrap">{dateTimeVN(l.lastCheck)}</td></tr>; })}
        </Table></section>
      <section className="mb-6"><h2 className="font-bold text-lg mb-3">Giao dịch</h2>
        <Table cols={["Mã đơn", "Gói", { label: "Số tiền", right: true }, "Ngày tạo", "Trạng thái"]} empty="Chưa có giao dịch nào.">
          {pays.map(({ p, plan }) => <tr key={p.id}><td><Link href={`/admin/payments/${p.id}`} className="font-mono text-xs text-sky hover:underline">{p.ref}</Link></td><td>{plan}</td><td className="text-right font-semibold tabular-nums">{vnd(p.amount)}</td><td className="text-mut tabular-nums whitespace-nowrap">{dateTimeVN(p.createdAt)}</td><td><Badge tone={PAY[p.status].tone}>{PAY[p.status].text}</Badge></td></tr>)}
        </Table></section>
      <Card title="Lịch sử hoạt động">
        <ol className="divide-y divide-line/60 -my-3 text-sm">{events.map((e, i) => <li key={i} className="py-3 flex flex-wrap gap-x-4 justify-between"><span className="min-w-0 break-words"><b>{e.t}</b>{e.d && <span className="text-mut">{" · "}{e.d}</span>}</span><span className="text-mut text-xs tabular-nums">{dateTimeVN(e.at)}</span></li>)}</ol>
      </Card>
    </>
  );
}
