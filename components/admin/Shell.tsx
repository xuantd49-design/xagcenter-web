"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ActionProvider from "./ActionProvider";
import { Brand, Mark } from "../Logo";

const NAV: [href: string, label: string, icon: string][] = [
  ["/admin", "Tổng quan", "M3 12l9-8 9 8M5 10v10h14V10"],
  ["/admin/payments", "Thanh toán", "M3 6h18v12H3zM3 10h18M7 15h4"],
  ["/admin/transactions", "Tiền vào", "M12 3v12m0 0l-4-4m4 4l4-4M3 17v4h18v-4"],
  ["/admin/users", "Người dùng", "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 4a4 4 0 010 7M18 14a7 7 0 014 7"],
  ["/admin/licenses", "Bản quyền", "M15 9a5 5 0 11-4.6-5M11 11l10 10M17 17l3-3"],
  ["/admin/devices", "Thiết bị", "M3 5h18v11H3zM8 20h8M12 16v4"],
  ["/admin/plans", "Gói sản phẩm", "M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10"],
  ["/admin/catalog", "Hãng nhôm", "M4 4h6v16H4zM14 4h6v16h-6z"],
  ["/admin/releases", "Phiên bản", "M12 3v12m0 0l-4-4m4 4l4-4M4 21h16"],
  ["/admin/emails", "Email", "M3 5h18v14H3zM3 7l9 7 9-7"],
  ["/admin/audit", "Nhật ký", "M5 3h14v18H5zM9 8h6M9 12h6M9 16h4"],
];
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;

export default function Shell({ admin, awaiting, bank, slim0, children }: { admin: { name: string; email: string; role: string }; awaiting: number; bank: boolean; slim0: boolean; children: React.ReactNode }) {
  const path = usePathname();
  const [slim, setSlim] = useState(slim0);
  const [open, setOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const on = (h: string) => (h === "/admin" ? path === h : path === h || path.startsWith(h + "/"));
  const cur = NAV.find(([h]) => on(h));
  const detail = cur && path !== cur[0];
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); menuBtn.current?.focus(); } };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [open]);
  function toggle() { const v = !slim; setSlim(v); document.cookie = `adm_slim=${v ? 1 : 0};path=/admin;max-age=31536000;samesite=lax`; }

  const nav = (mini: boolean) => (
    <nav aria-label="Quản trị" className="flex-1 p-3 space-y-1 text-sm overflow-y-auto">
      {NAV.filter(([h]) => bank || h !== "/admin/transactions").map(([h, l, d]) => (
        <Link key={h} href={h} title={mini ? l : undefined} aria-label={l} aria-current={on(h) ? "page" : undefined}
          className={`relative flex items-center gap-3 h-11 rounded-lg transition ${mini ? "justify-center" : "px-3"} ${on(h) ? "bg-sky/15 text-sky font-semibold" : "text-mut hover:text-white hover:bg-white/5"}`}>
          <Icon d={d} />{!mini && <span className="flex-1">{l}</span>}
          {h === "/admin/payments" && awaiting > 0 && (mini ? <span className="absolute top-2 right-3 w-2 h-2 rounded-full bg-warn" /> : <span className="text-xs font-bold bg-warn text-ink rounded-md px-1.5 py-0.5 tabular-nums" title="Đơn chờ xác nhận">{awaiting}</span>)}
        </Link>
      ))}
    </nav>
  );
  const brand = (mini: boolean) => (
    <Link href="/admin" className={`h-16 shrink-0 flex items-center gap-2.5 border-b border-line font-extrabold ${mini ? "justify-center" : "px-5"}`}>
      {mini ? <Mark /> : <Brand className="h-5 text-xl" />}
    </Link>
  );

  return (
    <ActionProvider>
      <div className="min-h-screen lg:flex">
        <aside className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-panel border-r border-line ${slim ? "w-[72px]" : "w-60"}`}>
          {brand(slim)}{nav(slim)}
          <button onClick={toggle} aria-expanded={!slim} aria-label={slim ? "Mở rộng menu" : "Thu gọn menu"} className="h-12 border-t border-line text-mut hover:text-white text-sm flex items-center justify-center gap-2"><span aria-hidden>{slim ? "»" : "«"}</span>{!slim && "Thu gọn"}</button>
        </aside>
        {open && (
          <div className="lg:hidden fixed inset-0 z-40 flex">
            <div className="w-64 max-w-[80vw] bg-panel border-r border-line flex flex-col">{brand(false)}{nav(false)}</div>
            <button aria-label="Đóng menu" className="flex-1 bg-black/60" onClick={() => setOpen(false)} />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <header className="h-16 sticky top-0 z-30 bg-ink border-b border-line flex items-center justify-between gap-3 px-4 lg:px-7">
            <div className="flex items-center gap-3 min-w-0">
              <button ref={menuBtn} onClick={() => setOpen(true)} aria-label="Mở menu" aria-expanded={open} className="lg:hidden w-10 h-10 grid place-items-center rounded-lg border border-line"><Icon d="M4 7h16M4 12h16M4 17h16" /></button>
              <nav aria-label="Vị trí" className="text-sm truncate">
                <Link href="/admin" className="text-mut hover:text-white">Quản trị</Link>
                {cur && cur[0] !== "/admin" && <><span className="text-mut mx-2" aria-hidden>/</span>{detail ? <Link href={cur[0]} className="text-mut hover:text-white">{cur[1]}</Link> : <span aria-current="page">{cur[1]}</span>}</>}
                {detail && <><span className="text-mut mx-2" aria-hidden>/</span><span aria-current="page">Chi tiết</span></>}
              </nav>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link href="/" className="hidden sm:inline text-sm text-mut hover:text-white">Xem web</Link>
              <div className="hidden md:block text-right leading-tight"><div className="text-sm font-semibold max-w-[180px] truncate" title={admin.email}>{admin.name}</div><div className="text-xs text-sky">{admin.role}</div></div>
              <form action="/api/auth/logout" method="post"><button className="h-9 text-sm border border-line hover:border-mut rounded-lg px-3 whitespace-nowrap">Đăng xuất</button></form>
            </div>
          </header>
          <main className="p-4 lg:p-7">{children}</main>
        </div>
      </div>
    </ActionProvider>
  );
}
