import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments, users, plans } from "@/db/schema";
import { getAdminStats } from "@/lib/stats";
import { num, vnd, dateTimeVN } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  const s = await getAdminStats();

  const pend = await db
    .select({ id: payments.id, ref: payments.ref, amount: payments.amount, createdAt: payments.createdAt, planVi: plans.nameVi, email: users.email, name: users.name })
    .from(payments)
    .leftJoin(plans, eq(plans.id, payments.planId))
    .leftJoin(users, eq(users.id, payments.userId))
    .where(eq(payments.status, "PENDING"))
    .orderBy(desc(payments.createdAt))
    .limit(5);

  const recent = await db.select({ name: users.name, email: users.email, createdAt: users.createdAt }).from(users).orderBy(desc(users.createdAt)).limit(6);

  const kpis = [
    ["Lượt tải plugin", num(s.downloads)],
    ["Lượt truy cập", num(s.visits)],
    ["Người dùng", num(s.users)],
    ["Doanh thu (đã duyệt)", vnd(s.revenue)],
  ];

  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-5">Tổng quan</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {kpis.map((k, i) => (
          <div key={i} className="bg-card border border-line rounded-2xl p-5">
            <div className="text-mut text-sm">{k[0]}</div>
            <div className="text-3xl font-extrabold mt-1">{k[1]}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <section className="bg-card border border-line rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold">Thanh toán chờ duyệt ({s.pending})</h2>
            <Link href="/admin/payments" className="text-xs text-sky hover:underline">Xem tất cả</Link>
          </div>
          {pend.length === 0 ? (
            <p className="text-mut text-sm">Không có đơn chờ.</p>
          ) : (
            <div className="space-y-2.5">
              {pend.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm border-b border-line/60 pb-2.5 last:border-0">
                  <div>
                    <b>{p.name || p.email}</b> · <span className="text-mut">{p.planVi} · {vnd(p.amount)}</span>
                    <div className="text-mut text-xs font-mono">{p.ref} · {dateTimeVN(p.createdAt)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-card border border-line rounded-2xl p-5">
          <h2 className="font-bold mb-4">Người dùng mới</h2>
          <div className="space-y-2.5">
            {recent.map((u, i) => (
              <div key={i} className="flex items-center gap-3 text-sm border-b border-line/60 pb-2.5 last:border-0">
                <div className="w-8 h-8 rounded-full bg-sky/15 text-sky grid place-items-center text-xs font-bold">{(u.name || u.email)[0]?.toUpperCase()}</div>
                <div className="min-w-0 flex-1"><b className="truncate">{u.name || u.email}</b><div className="text-mut text-xs">{dateTimeVN(u.createdAt)}</div></div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-6 grid sm:grid-cols-2 gap-4">
        <div className="bg-card border border-line rounded-2xl p-5"><div className="text-mut text-sm">Bản quyền đang hoạt động</div><div className="text-2xl font-extrabold mt-1">{num(s.activeLicenses)}</div></div>
        <div className="bg-card border border-line rounded-2xl p-5"><div className="text-mut text-sm">Đơn chờ duyệt</div><div className="text-2xl font-extrabold mt-1 text-warn">{num(s.pending)}</div></div>
      </div>
    </div>
  );
}
