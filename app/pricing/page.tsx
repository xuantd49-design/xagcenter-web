import Link from "next/link";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { plans } from "@/db/schema";
import OrderButton from "@/components/OrderButton";
import { TRIAL_DAYS, featureMode } from "@/lib/features";

export const dynamic = "force-dynamic";

function vnd(n: number) {
  return n === 0 ? "Miễn phí" : new Intl.NumberFormat("vi-VN").format(n) + "đ";
}
const PERIOD: Record<string, string> = { trial: `${TRIAL_DAYS} ngày`, monthly: "/ tháng", yearly: "/ năm" };
const BASIC = ["Thư viện cửa mẫu", "Ghi kích thước, khung bản vẽ, lấy lỗ mở"];
function perks(code: string): string[] {
  const mode = featureMode();
  const paid = mode === "admin" ? BASIC : ["Toàn bộ tính năng"];
  if (code === "trial") return [`Dùng trong ${TRIAL_DAYS} ngày`, ...(mode === "all" ? ["Toàn bộ tính năng"] : BASIC), "Không cần thẻ"];
  if (code === "monthly") return [...paid, "Cập nhật liên tục", "Hỗ trợ ưu tiên", "1 máy / tài khoản"];
  if (code === "yearly") return ["Tiết kiệm 2 tháng", ...paid, "Hỗ trợ ưu tiên", "1 máy / tài khoản"];
  return [];
}

export default async function Pricing() {
  const all = await db.select().from(plans).orderBy(asc(plans.order));

  return (
    <div className="min-h-screen">
      <header className="h-16 border-b border-line bg-ink/80 backdrop-blur sticky top-0 z-30 flex items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky to-sky2 grid place-items-center text-ink font-black">X</span>
          XAG<span className="text-sky">Center</span>
        </Link>
        <Link href="/dashboard" className="text-sm text-mut hover:text-white transition">Tài khoản</Link>
      </header>

      <main className="max-w-5xl mx-auto px-5 py-12">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight">Chọn gói thuê bao</h1>
          <p className="mt-3 text-mut text-lg">Thanh toán qua chuyển khoản, kích hoạt trong ngày. Huỷ bất cứ lúc nào.</p>
        </div>

        {featureMode() === "admin" && (
          <p className="text-center text-sm text-mut border border-line rounded-xl bg-card px-4 py-3 mb-8">
            Hiện plugin mở phần thư viện cửa. Đánh số, danh mục, xuất PDF, bảng thống kê và rải vít đang tạm khoá.
          </p>
        )}

        <div className="grid md:grid-cols-3 gap-5">
          {all.map((p) => {
            const hot = p.code === "monthly";
            return (
              <div key={p.id} className={`relative rounded-2xl p-7 border ${hot ? "border-sky bg-gradient-to-b from-sky/10 to-card ring1" : "border-line bg-card"}`}>
                {hot && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-sky text-ink text-xs font-bold px-3 py-1 rounded-full">Phổ biến</div>}
                <div className="font-bold text-lg">{p.nameVi}</div>
                <div className="mt-3 flex items-end gap-1">
                  <span className="text-4xl font-extrabold">{vnd(p.price)}</span>
                  {p.price > 0 && <span className="text-mut text-sm mb-1.5">{PERIOD[p.code] ?? ""}</span>}
                </div>
                <ul className="mt-6 space-y-2.5 text-sm">
                  {perks(p.code).map((x) => (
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
        <p className="text-center text-mut text-sm mt-8">* Mỗi tài khoản gắn với một máy qua mã bản quyền. Cần kết nối mạng để kiểm tra khi mở plugin.</p>
      </main>
    </div>
  );
}
