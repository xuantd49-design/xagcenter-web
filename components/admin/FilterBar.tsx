"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

type Opt = [value: string, label: string];
const field = "h-10 rounded-lg bg-panel border border-line px-3 text-sm text-white";

/** Tìm kiếm + bộ lọc dùng chung. Mọi trạng thái nằm trên URL nên tải lại trang hay gửi link vẫn giữ nguyên. */
export default function FilterBar({ placeholder, tabs, selects = [], dates }: {
  placeholder: string; tabs?: { name: string; options: Opt[] }; selects?: { name: string; label: string; first?: string; options: Opt[] }[]; dates?: boolean;
}) {
  const sp = useSearchParams(), path = usePathname(), router = useRouter();
  const [pending, start] = useTransition();
  const urlQ = sp.get("q") ?? "";
  const [q, setQ] = useState(urlQ);
  const t = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => setQ(urlQ), [urlQ]);
  useEffect(() => () => clearTimeout(t.current), []);

  function set(k: string, v: string) {
    const u = new URLSearchParams(window.location.search);
    if (v) u.set(k, v); else u.delete(k);
    u.delete("page");
    start(() => router.replace(u.size ? `${path}?${u}` : path, { scroll: false }));
  }
  const active = Array.from(sp.keys()).some((k) => k !== "page");

  return (
    <div className="mb-4 space-y-3" aria-busy={pending}>
      {tabs && (
        <div className="flex gap-1 overflow-x-auto border-b border-line" role="group" aria-label="Lọc trạng thái">
          {([["", "Tất cả"], ...tabs.options] as Opt[]).map(([v, l]) => {
            const on = (sp.get(tabs.name) ?? "") === v;
            return <button key={v} type="button" aria-pressed={on} onClick={() => set(tabs.name, v)} className={`px-3 h-10 text-sm whitespace-nowrap border-b-2 -mb-px transition ${on ? "border-sky text-white font-semibold" : "border-transparent text-mut hover:text-white"}`}>{l}</button>;
          })}
        </div>
      )}
      <div className="flex flex-wrap gap-2 items-center">
        <input type="search" aria-label={placeholder} placeholder={placeholder} value={q} className={`${field} flex-1 min-w-[220px] max-w-md placeholder:text-mut`}
          onChange={(e) => { const v = e.target.value; setQ(v); clearTimeout(t.current); t.current = setTimeout(() => set("q", v.trim()), 350); }} />
        {selects.map((s) => (
          <select key={s.name} aria-label={s.label} value={sp.get(s.name) ?? ""} onChange={(e) => set(s.name, e.target.value)} className={field}>
            <option value="">{s.first ?? `${s.label}: tất cả`}</option>
            {s.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        ))}
        {dates && (["from", "to"] as const).map((k) => (
          <label key={k} className="flex items-center gap-2 text-sm text-mut">{k === "from" ? "Từ" : "Đến"}
            <input type="date" value={sp.get(k) ?? ""} onChange={(e) => set(k, e.target.value)} className={field} />
          </label>
        ))}
        {active && <button type="button" onClick={() => { clearTimeout(t.current); setQ(""); start(() => router.replace(path, { scroll: false })); }} className="h-10 px-3 text-sm text-mut hover:text-white">Xoá lọc</button>}
        <span role="status" className="text-xs text-mut">{pending ? "Đang lọc..." : ""}</span>
      </div>
    </div>
  );
}
