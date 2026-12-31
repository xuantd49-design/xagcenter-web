import { Brand } from "@/components/Logo";
import { autopayOn } from "@/lib/autopay";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { plans } from "@/db/schema";
import OrderButton from "@/components/OrderButton";
import { perksOf, period } from "@/lib/plans";
import { featureMode } from "@/lib/features";

export const dynamic = "force-dynamic";

function vnd(n: number) {
  return n === 0 ? "Miễn phí" : new Intl.NumberFormat("vi-VN").format(n) + "đ";
}
export default async function Pricing() {
  const all = await db.select().from(plans).where(eq(plans.active, true)).orderBy(asc(plans.order));
  const monthly = all.find((p) => p.code === "monthly");

  return (
    <div className="min-h-screen">
      <header className="h-16 border-b border-line bg-ink/80 backdrop-blur sticky top-0 z-30 flex items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold">
          <Brand className="h-5 text-xl" />
        </Link>
        <Link href="/dashboard" className="text-sm text-mut hover:text-white transition">Tài khoản</Link>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-12">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight">Chọn gói thuê bao</h1>
          <p className="mt-3 text-mut text-lg">{autopayOn() ? "Thanh toán qua chuyển khoản, kích hoạt ngay khi tiền vào." : "Thanh toán qua chuyển khoản, kích hoạt trong ngày."}</p>
        </div>

        {featureMode() === "admin" && (
          <p className="text-center text-sm text-mut border border-line rounded-xl bg-card px-4 py-3 mb-8">
            Hiện plugin mở phần thư viện cửa. Đánh số, danh mục, xuất PDF, bảng thống kê và rải vít đang tạm khoá.
          </p>
        )}

        <div className={`grid gap-5 ${all.length === 4 ? "md:grid-cols-2 xl:grid-cols-4" : "md:grid-cols-3"}`}>
          {all.map((p) => {
            const hot = p.code === "monthly";
            return (
              <div key={p.id} className={`relative rounded-2xl p-7 border ${hot ? "border-sky bg-gradient-to-b from-sky/10 to-card ring1" : "border-line bg-card"}`}>
                {hot && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-sky text-ink text-xs font-bold px-3 py-1 rounded-full">Phổ biến</div>}
                <div className="font-bold text-lg">{p.nameVi}</div>
                <div className="mt-3 flex flex-wrap items-baseline gap-x-1.5">
                  <span className={`font-extrabold ${all.length === 4 ? "text-3xl" : "text-4xl"}`}>{vnd(p.price)}</span>
                  {p.price > 0 && <span className="text-mut text-sm whitespace-nowrap">{period(p.days)}</span>}
                </div>
                <ul className="mt-6 space-y-2.5 text-sm">
                  {perksOf(p, monthly).map((x) => (
                    <li key={x} className="flex items-center gap-2 text-mut">
                      <span className="text-sky">✓</span>{x}
                    </li>
                  ))}
                </ul>
                {p.code === "trial" ? (
                  <Link href="/register" className="mt-7 block text-center font-bold rounded-xl py-3 border border-line hover:border-sky/50 text-white transition">
                    Dùng thử
                  </Link>
                ) : (
                  <OrderButton planCode={p.code} label="Đăng ký" highlight={hot} />
                )}
              </div>
            );
          })}
        </div>
        <p className="text-center text-mut text-sm mt-8">* Mã bản quyền gắn với máy khi kích hoạt lần đầu. Cần kết nối mạng để kiểm tra khi mở plugin.</p>
      </main>
    </div>
  );
}
