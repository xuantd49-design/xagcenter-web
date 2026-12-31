import { Brand } from "@/components/Logo";
import Link from "next/link";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments, plans } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import ClaimForm from "@/components/ClaimForm";
import CopyButton from "@/components/CopyButton";

function vnd(n: number) {
  return new Intl.NumberFormat("vi-VN").format(n) + "đ";
}

const STATUS: Record<string, { text: string; ok: boolean }> = {
  PENDING: { text: "Chờ duyệt", ok: false },
  APPROVED: { text: "Đã kích hoạt", ok: true },
  REJECTED: { text: "Bị từ chối", ok: false },
  AWAITING: { text: "Chờ xác nhận", ok: false },
  REFUNDED: { text: "Đã hoàn tiền", ok: false },
};

export default async function Checkout({ searchParams }: { searchParams: { ref?: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const ref = searchParams.ref;
  if (!ref) redirect("/pricing");

  const pay = (await db.select().from(payments).where(and(eq(payments.ref, ref), eq(payments.userId, user.id))).limit(1))[0];
  if (!pay) redirect("/pricing");
  const plan = (await db.select().from(plans).where(eq(plans.id, pay.planId)).limit(1))[0];

  const bank = {
    name: process.env.BANK_NAME ?? "Vietcombank",
    account: process.env.BANK_ACCOUNT ?? "0123456789",
    holder: process.env.BANK_HOLDER ?? "XUANTONG",
  };
  const st = STATUS[pay.status] ?? STATUS.PENDING;

  return (
    <div className="min-h-screen">
      <header className="h-16 border-b border-line bg-ink/80 backdrop-blur flex items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold">
          <Brand className="h-5 text-xl" />
        </Link>
        <Link href="/dashboard" className="text-sm text-mut hover:text-white transition">Tài khoản</Link>
      </header>

      <main className="max-w-lg mx-auto px-5 py-12">
        <h1 className="text-2xl font-extrabold mb-1">Thanh toán chuyển khoản</h1>
        <p className="text-mut mb-6">Gói <b className="text-white">{plan?.nameVi}</b> · Trạng thái:{" "}
          <span className={st.ok ? "text-ok" : "text-warn"}>{st.text}</span>
        </p>

        <div className="bg-card border border-line rounded-2xl p-6 space-y-4">
          <Row label="Ngân hàng" value={bank.name} />
          <Row label="Số tài khoản" value={bank.account} copy />
          <Row label="Chủ tài khoản" value={bank.holder} />
          <Row label="Số tiền" value={vnd(pay.amount)} copy copyValue={String(pay.amount)} />
          <div className="border-t border-line pt-4">
            <div className="text-mut text-sm mb-1">Nội dung chuyển khoản (bắt buộc)</div>
            <div className="flex items-center gap-2 bg-panel border border-sky/40 rounded-lg px-3 py-3">
              <code className="font-mono text-sky text-lg flex-1 tracking-wide">{pay.ref}</code>
              <CopyButton value={pay.ref} />
            </div>
            <p className="text-mut text-xs mt-2">Ghi đúng nội dung này để hệ thống đối soát và kích hoạt nhanh.</p>
          </div>
        </div>

        {pay.status === "PENDING" && <ClaimForm payRef={pay.ref} />}
        {pay.status === "REJECTED" && (
          <div className="mt-5 bg-bad/10 border border-bad/30 rounded-xl p-4 text-sm"><b className="text-bad">Đơn bị từ chối.</b> <span className="text-mut">{pay.note}</span></div>
        )}
        {pay.status === "AWAITING" && (
          <div className="mt-5 bg-warn/10 border border-warn/30 rounded-xl p-4 text-sm">
            <b className="text-warn">Đang chờ xác nhận.</b>{" "}
            <span className="text-mut">Quản trị viên sẽ đối chiếu khoản tiền rồi kích hoạt bản quyền. Kết quả hiện ở mục Thông báo trong trang Tài khoản.</span>
          </div>
        )}
        {pay.status === "APPROVED" && (
          <div className="mt-5 bg-ok/10 border border-ok/30 rounded-xl p-4 text-sm">
            <b className="text-ok">Đã kích hoạt!</b> <Link href="/dashboard" className="text-sky underline">Về trang tài khoản</Link> để lấy mã bản quyền và tải plugin.
          </div>
        )}

        <p className="mt-6 text-center text-sm text-mut">Cần hỗ trợ? <a href="/nhom-zalo" target="_blank" rel="noreferrer" className="text-sky font-semibold hover:underline">Vào nhóm Zalo</a> hoặc gọi <a href="tel:0348510597" className="text-sky font-semibold hover:underline whitespace-nowrap">0348 510 597</a></p>
        <Link href="/dashboard" className="mt-6 block text-center text-sm text-mut hover:text-white transition">← Về trang tài khoản</Link>
      </main>
    </div>
  );
}

function Row({ label, value, copy, copyValue }: { label: string; value: string; copy?: boolean; copyValue?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-mut text-sm">{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-semibold">{value}</span>
        {copy && <CopyButton value={copyValue ?? value} />}
      </span>
    </div>
  );
}
