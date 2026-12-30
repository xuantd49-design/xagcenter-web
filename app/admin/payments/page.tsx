import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments, plans, users } from "@/db/schema";
import { vnd, dateTimeVN } from "@/lib/format";
import PaymentActions from "@/components/PaymentActions";

export const dynamic = "force-dynamic";

const BADGE: Record<string, string> = {
  PENDING: "text-warn bg-warn/10 border-warn/30",
  APPROVED: "text-ok bg-ok/10 border-ok/30",
  REJECTED: "text-bad bg-bad/10 border-bad/30",
};
const LABEL: Record<string, string> = { PENDING: "Chờ", APPROVED: "Đã duyệt", REJECTED: "Từ chối" };

export default async function AdminPayments() {
  const rows = await db
    .select({ id: payments.id, ref: payments.ref, amount: payments.amount, status: payments.status, createdAt: payments.createdAt, planVi: plans.nameVi, email: users.email, name: users.name })
    .from(payments)
    .leftJoin(plans, eq(plans.id, payments.planId))
    .leftJoin(users, eq(users.id, payments.userId))
    .orderBy(desc(payments.createdAt));

  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-5">Thanh toán</h1>
      <div className="bg-card border border-line rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-mut text-left border-b border-line">
                {["Người dùng", "Gói", "Số tiền", "Mã CK", "Thời gian", "Trạng thái", "Thao tác"].map((h) => (
                  <th key={h} className="font-medium py-3 px-4 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-b border-line/50">
                  <td className="py-3 px-4"><b>{p.name || p.email}</b><div className="text-mut text-xs">{p.email}</div></td>
                  <td className="py-3 px-4">{p.planVi}</td>
                  <td className="py-3 px-4 font-semibold">{vnd(p.amount)}</td>
                  <td className="py-3 px-4 font-mono text-xs text-sky">{p.ref}</td>
                  <td className="py-3 px-4 text-mut whitespace-nowrap">{dateTimeVN(p.createdAt)}</td>
                  <td className="py-3 px-4"><span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${BADGE[p.status]}`}>{LABEL[p.status]}</span></td>
                  <td className="py-3 px-4">{p.status === "PENDING" ? <PaymentActions id={p.id} /> : <span className="text-mut text-xs">—</span>}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-mut">Chưa có thanh toán nào.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
