import ZaloGroup from "@/components/ZaloGroup";
import { Brand } from "@/components/Logo";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { getAccount } from "@/lib/subscription";
import { db } from "@/db";
import { releases } from "@/db/schema";
import { isAdmin } from "@/lib/roles";
import { dateVN, dateTimeVN } from "@/lib/format";
import { notifications } from "@/db/schema";
import MyDevices from "@/components/MyDevices";
import { boundDevices, unbindQuota } from "@/lib/licensing";
import CopyButton from "@/components/CopyButton";

function StatusBadge({ ok, text }: { ok: boolean; text: string }) {
  return (
    <span className="text-xs font-semibold px-2.5 py-1 rounded-full border" style={{ borderColor: ok ? "#34d39955" : "#f8717155", background: ok ? "#34d39915" : "#f8717115", color: ok ? "#34d399" : "#f87171" }}>
      {text}
    </span>
  );
}

export default async function Dashboard() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const acc = await getAccount(user.id);
  const latest = (await db.select().from(releases).where(eq(releases.isLatest, true)).orderBy(desc(releases.createdAt)).limit(1))[0]
    ?? (await db.select().from(releases).where(eq(releases.withdrawn, false)).orderBy(desc(releases.createdAt)).limit(1))[0]
    ?? null;

  const ids = acc.lics.map((l) => l.id), bound = await boundDevices(ids), quota = await unbindQuota(ids);
  const notes = await db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(5);
  const planName = acc.plan?.nameVi ?? "—";

  return (
    <div className="min-h-screen">
      <header className="h-16 border-b border-line bg-ink/80 backdrop-blur sticky top-0 z-30 flex items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold">
          <Brand className="h-5 text-xl" />
        </Link>
        <div className="flex items-center gap-3">
          {isAdmin(user) && (
            <Link href="/admin" className="text-sm font-semibold text-sky hover:underline">Quản trị</Link>
          )}
          <span className="text-sm text-mut hidden sm:inline">{user.name || user.email}</span>
          <form action="/api/auth/logout" method="post">
            <button className="text-sm border border-line hover:border-sky/50 rounded-lg px-3 py-1.5 transition">Đăng xuất</button>
          </form>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-5 py-8">
        <h1 className="text-2xl font-extrabold mb-1">Xin chào, {user.name || user.email}</h1>
        <p className="text-mut mb-7">Quản lý thuê bao, bản quyền và tải plugin. <Link href="/account/password" className="text-sky hover:underline whitespace-nowrap">Đổi mật khẩu</Link></p>

        {notes.length > 0 && (
          <section className="bg-card border border-line rounded-2xl p-5 mb-5">
            <h2 className="font-bold mb-3">Thông báo</h2>
            <ul className="space-y-3 text-sm">
              {notes.map((n) => (
                <li key={n.id}>
                  <div className="flex justify-between gap-3"><b className={n.kind === "ok" ? "text-ok" : n.kind === "bad" ? "text-bad" : ""}>{n.title}</b><span className="text-mut text-xs whitespace-nowrap">{dateTimeVN(n.createdAt)}</span></div>
                  {n.body && <p className="text-mut mt-0.5">{n.body}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="grid md:grid-cols-2 gap-5">
          {/* Subscription */}
          <section className="bg-card border border-line rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold">Thuê bao</h2>
              <StatusBadge ok={acc.active} text={acc.active ? "Đang hoạt động" : "Hết hạn / Chưa kích hoạt"} />
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between"><span className="text-mut">Gói</span><span className="font-semibold">{planName}</span></div>
              <div className="flex justify-between"><span className="text-mut">Còn lại</span><span className="font-semibold">{acc.daysLeft} ngày</span></div>
              <div className="flex justify-between"><span className="text-mut">Hết hạn</span><span className="font-semibold">{dateVN(acc.sub?.expiresAt)}</span></div>
            </div>
            <Link href="/pricing" className="mt-5 block text-center bg-sky hover:bg-sky2 text-ink font-bold rounded-lg py-2.5 transition text-sm">
              {acc.active ? "Gia hạn / Nâng cấp" : "Mua gói"}
            </Link>
          </section>

          {/* License */}
          <section className="bg-card border border-line rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold">Mã bản quyền</h2>
              <span className="text-mut text-sm">{acc.lics.length > 1 && `${acc.lics.length} mã`}</span>
            </div>
            {acc.lic ? (
              <>
                {acc.lics.map((l) => { const live = l.status === "ACTIVE" && !!l.expiresAt && l.expiresAt > new Date(); return (
                  <div key={l.id} className="mb-5 last-of-type:mb-0">
                    <div className="flex items-center gap-2 bg-panel border border-line rounded-lg px-3 py-2.5 mb-3">
                      <code className="font-mono text-sky text-sm flex-1 truncate">{l.key}</code>
                      <CopyButton value={l.key} />
                    </div>
                    <div className="space-y-2.5 text-sm">
                      <div className="flex justify-between"><span className="text-mut">Trạng thái</span><StatusBadge ok={live} text={live ? "Hợp lệ" : l.status === "REVOKED" ? "Đã thu hồi" : l.status === "LOCKED" ? "Tạm khoá" : "Hết hạn"} /></div>
                      <div className="flex justify-between"><span className="text-mut">Máy đã gắn</span><span className="font-semibold">{acc.devices(l.id) ? `${acc.devices(l.id)}/${l.maxDevices} máy` : "Chưa gắn (gắn khi mở plugin)"}</span></div>
                      <div className="flex justify-between"><span className="text-mut">Hết hạn</span><span className="font-semibold">{dateVN(l.expiresAt)}</span></div>
                    </div>
                    <div className="mt-3"><MyDevices licenseId={l.id} limit={quota.limit} left={quota.of(l.id).left} next={quota.of(l.id).next ? dateVN(quota.of(l.id).next) : null} frozen={l.status === "REVOKED" || l.status === "LOCKED"} machines={(bound.get(l.id) ?? []).map((m) => ({ id: m.machineId, name: m.name ?? `Máy ${m.machineId.slice(0, 8)}`, bound: m.boundAt ? dateVN(m.boundAt) : "từ trước", seen: m.lastCheck ? dateTimeVN(m.lastCheck) : "chưa ghi nhận" }))} /></div>
                  </div>); })}
                <p className="text-mut text-xs mt-3">Nhập mã này vào plugin lần đầu để kích hoạt theo máy. <Link href="/huong-dan#kich-hoat" className="text-sky hover:underline whitespace-nowrap">Cách nhập mã</Link></p>
              </>
            ) : (
              <p className="text-mut text-sm">Chưa có mã bản quyền.</p>
            )}
          </section>
        </div>

        {/* Download */}
        <section className="bg-card border border-line rounded-2xl p-6 mt-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-bold mb-1">Tải plugin XAGCenter</h2>
              {latest ? (
                <p className="text-mut text-sm">Phiên bản mới nhất: <b className="text-white">{latest.version}</b>{latest.notesVi ? ` — ${latest.notesVi}` : ""}</p>
              ) : (
                <p className="text-mut text-sm">Chưa có bản phát hành.</p>
              )}
            </div>
            {latest && (
              <a href="/api/download" className="bg-sky hover:bg-sky2 text-ink font-bold rounded-lg px-6 py-3 transition text-sm whitespace-nowrap text-center">
                Tải về ({latest.version})
              </a>
            )}
          </div>
          <p className="text-sm mt-4"><Link href="/huong-dan" className="text-sky hover:underline">Xem hướng dẫn cài và sử dụng</Link></p>
          <p className="text-mut text-xs mt-3">Cần AutoCAD 2021 đến 2024 bản đầy đủ, không chạy trên AutoCAD LT. Khi cài cần có mạng để tải thư viện cửa (khoảng 30 MB). Nếu Windows hiện cảnh báo SmartScreen, bấm “Thông tin thêm” rồi “Vẫn chạy”.</p>
        </section>

        <section className="bg-card border border-line rounded-2xl p-6 mt-5"><ZaloGroup /></section>
      </main>
    </div>
  );
}
