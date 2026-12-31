import { notFound } from "next/navigation";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, licenses, plans } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { vnd } from "@/lib/format";
import { perksOf } from "@/lib/plans";
import { isSuper } from "@/lib/roles";
import History from "@/components/admin/History";
import PlanForm from "@/components/admin/PlanForm";
import { Card, Facts, PageHeader } from "@/components/admin/ui";

export default async function PlanDetail({ params }: { params: { id: string } }) {
  const me = await requireAdmin();
  const p = (await db.select().from(plans).where(eq(plans.id, params.id)).limit(1))[0];
  if (!p) notFound();
  const [u] = await db.select({ c: sql<number>`count(*)::int` }).from(licenses).where(and(eq(licenses.planId, p.id), eq(licenses.status, "ACTIVE"), sql`${licenses.expiresAt} > now()`));
  const logs = await db.select().from(auditLogs).where(and(eq(auditLogs.targetType, "plan"), eq(auditLogs.targetId, p.id))).orderBy(desc(auditLogs.createdAt)).limit(30);
  return (
    <>
      <PageHeader title={p.nameVi} sub={`${u.c} License còn hạn đang dùng gói này`} />
      <div className="grid gap-5">
        {isSuper(me) ? <PlanForm id={p.id} code={p.code} using={u.c} init={{ nameVi: p.nameVi, nameEn: p.nameEn, price: p.price, days: p.days, maxDevices: p.maxDevices, perks: p.perks ?? "", order: p.order, active: p.active, applyDevices: false }} />
          : <Card className="max-w-3xl"><Facts rows={[["Mã", p.code], ["Giá", vnd(p.price)], ["Thời hạn", `${p.days} ngày`], ["Giới hạn thiết bị", `${p.maxDevices} máy`], ["Quyền lợi", perksOf(p).join(", ")]]} /></Card>}
        <Card title="Lịch sử thay đổi" className="max-w-3xl"><History logs={logs} empty="Chưa có thay đổi nào." /></Card>
      </div>
    </>
  );
}
