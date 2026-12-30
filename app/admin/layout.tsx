import Link from "next/link";
import { requireAdmin } from "@/lib/admin";

const NAV = [
  { href: "/admin", label: "Tổng quan" },
  { href: "/admin/payments", label: "Thanh toán" },
  { href: "/admin/users", label: "Người dùng" },
  { href: "/admin/licenses", label: "Bản quyền" },
  { href: "/admin/catalog", label: "Catalogue" },
  { href: "/admin/releases", label: "Phiên bản" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 bg-panel border-r border-line hidden md:flex flex-col">
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-line font-extrabold">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky to-sky2 grid place-items-center text-ink font-black">X</span>
          XAG<span className="text-sky">Center</span>
        </div>
        <nav className="flex-1 p-3 space-y-1 text-sm">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="block px-3 py-2.5 rounded-lg text-mut hover:text-white hover:bg-white/5 transition">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-line text-xs text-mut">
          <div className="px-2">{admin.name || admin.email}</div>
          <div className="px-2 text-sky">Admin</div>
        </div>
      </aside>
      <div className="flex-1 min-w-0">
        <header className="h-16 border-b border-line bg-ink/80 backdrop-blur sticky top-0 z-30 flex items-center justify-between px-5">
          <div className="font-bold">Quản trị XAGCenter</div>
          <div className="flex items-center gap-3">
            <Link href="/" className="text-sm text-mut hover:text-white transition">Xem web</Link>
            <form action="/api/auth/logout" method="post">
              <button className="text-sm border border-line hover:border-sky/50 rounded-lg px-3 py-1.5 transition">Đăng xuất</button>
            </form>
          </div>
        </header>
        <main className="p-5 lg:p-7 max-w-[1300px]">{children}</main>
      </div>
    </div>
  );
}
