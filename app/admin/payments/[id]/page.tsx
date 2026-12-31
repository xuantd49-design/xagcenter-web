import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { auditLogs, licenses, payments, plans, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { dateTimeVN, dateVN, vnd } from "@/lib/format";
import { payableLicenses } from "@/lib/licensing";
import History from "@/components/admin/History";
import PaymentActions from "@/components/PaymentActions";
import { Badge, Card, Facts, LIC, METHOD, PAY, PageHeader, licState } from "@/components/admin/ui";

export default async function PaymentDetail({ params }: { params: { id: string } }) {
  await requireAdmin();
  const by = alias(users, "by_user");
  const r = (await db.select({ p: payments, plan: plans, u: { name: users.name, email: users.email }, lic: licenses, by: by.email })
    .from(payments).leftJoin(plans, eq(plans.id, payments.planId)).leftJoin(users, eq(users.id, payments.userId)).leftJoin(licenses, eq(licenses.id, payments.licenseId)).leftJoin(by, eq(by.id, payments.processedBy))
    .where(eq(payments.id, params.id)).limit(1))[0];
  if (!r) notFound();
  const { p, plan, u, lic } = r;
  const logs = await db.select().from(auditLogs).where(and(eq(auditLogs.targetType, "payment"), eq(auditLogs.targetId, p.id))).orderBy(desc(auditLogs.createdAt)).limit(50);
  const lics = await payableLicenses([p.userId]);
  const st = PAY[p.status], ls = lic ? LIC[licState(lic)] : null;

  return (
    <>
      <PageHeader title={`Đơn ${p.ref}`} sub={<Badge tone={st.tone}>{st.text}</Badge>}>
        <PaymentActions size="md" p={{ id: p.id, refCode: p.ref, amount: p.amount, status: p.status, customer: u?.name || u?.email || "", plan: plan?.nameVi ?? "", txnCode: p.txnCode, days: p.grantedDays ?? p.orderDays ?? plan?.days ?? 0, lics: lics.get(p.userId) }} />
      </PageHeader>
      <div className="grid xl:grid-cols-2 gap-5 items-start">
        <Card title="Thông tin đơn">
          <Facts rows={[
            ["Số tiền", <span key="a" className="text-lg font-bold">{vnd(p.amount)}</span>], ["Gói", plan && `${plan.nameVi} (${p.grantedDays ?? p.orderDays ?? plan.days} ngày)`], ["Phương thức", METHOD[p.method] ?? p.method],
            ["Mã giao dịch", p.txnCode && <span key="t" className="font-mono">{p.txnCode}</span>], ["Ngày tạo", dateTimeVN(p.createdAt)], ["Khách báo đã chuyển", dateTimeVN(p.claimedAt)],
            ["Ngày thanh toán", dateTimeVN(p.approvedAt)], ["Người xử lý", r.by], ["Xử lý lúc", dateTimeVN(p.processedAt)], ["Ghi chú", p.note],
          ]} />
        </Card>
        <div className="grid gap-5">
          <Card title="Khách hàng"><Facts rows={[["Tên", u?.name], ["Email", u?.email && <Link key="e" href={`/admin/users/${p.userId}`} className="text-sky hover:underline">{u.email}</Link>]]} /></Card>
          <Card title="License liên kết">
            {lic && ls ? <Facts rows={[["Mã key", <Link key="k" href={`/admin/licenses/${lic.id}`} className="font-mono text-sky hover:underline">{lic.key}</Link>], ["Trạng thái", <Badge key="s" tone={ls.tone}>{ls.text}</Badge>], ["Hết hạn", dateVN(lic.expiresAt)]]} />
              : <p className="text-mut text-sm">{p.status === "APPROVED" ? "Đơn này được duyệt trước khi hệ thống lưu liên kết License." : "License chỉ được cấp hoặc gia hạn sau khi xác nhận thanh toán."}</p>}
          </Card>
        </div>
        <Card title="Lịch sử xử lý" className="xl:col-span-2"><History logs={logs} empty="Chưa có thao tác nào trên đơn này." /></Card>
      </div>
    </>
  );
}
