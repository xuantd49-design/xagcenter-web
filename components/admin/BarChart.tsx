"use client";

import { useState } from "react";

export type Bar = { label: string; full: string; value: number };

/** Biểu đồ cột một chuỗi số, có trục, gợi ý khi rê chuột hoặc dùng bàn phím, và bảng số liệu. */
export default function BarChart({ bars, unit, name, money }: { bars: Bar[]; unit: string; name: string; money?: boolean }) {
  const [on, setOn] = useState<number | null>(null);
  const fmt = (n: number) => n.toLocaleString("vi-VN") + (money ? "đ" : ` ${unit}`);
  const short = (n: number) => (!money ? n.toLocaleString("vi-VN") : n >= 1e9 ? `${(n / 1e9).toLocaleString("vi-VN")} tỷ` : n >= 1e6 ? `${(n / 1e6).toLocaleString("vi-VN")} tr` : n >= 1e3 ? `${(n / 1e3).toLocaleString("vi-VN")}k` : String(n));
  const max = Math.max(...bars.map((b) => b.value), 0);
  if (max === 0) return <p className="h-52 grid place-items-center text-mut text-sm">Chưa có số liệu trong khoảng này.</p>;
  // mốc trục tròn số: 4 khoảng bằng nhau
  const raw = max / 4, mag = 10 ** Math.floor(Math.log10(raw)), stepv = Math.max(money ? 1 : 1, [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!);
  const s = money ? stepv : Math.ceil(stepv), top = s * Math.ceil(max / s), ticks = Array.from({ length: top / s + 1 }, (_, i) => i * s);
  const every = Math.ceil(bars.length / 7);
  return (
    <div>
      <div className="flex gap-2 text-xs text-mut">
        <div className="relative w-12 h-52 shrink-0 tabular-nums" aria-hidden>{ticks.map((t) => <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(t / top) * 100}%` }}>{short(t)}</span>)}</div>
        <div className="relative flex-1 min-w-0 h-52" onMouseLeave={() => setOn(null)}>
          {ticks.map((t) => <div key={t} className={`absolute inset-x-0 border-t ${t ? "border-line/50" : "border-mut/50"}`} style={{ bottom: `${(t / top) * 100}%` }} />)}
          <div className="absolute inset-0 flex">
            {bars.map((b, i) => (
              <button key={i} type="button" aria-label={`${b.full}: ${fmt(b.value)}`} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} className="flex-1 min-w-0 h-full flex items-end justify-center px-px outline-offset-0">
                <span className={`w-full max-w-6 rounded-t transition-colors ${on === i ? "bg-white" : "bg-sky"}`} style={{ height: `${(b.value / top) * 100}%`, minHeight: b.value ? 2 : 0 }} />
              </button>))}
          </div>
          {on !== null && <div className="absolute top-0 z-10 pointer-events-none bg-raise border border-line rounded-lg px-3 py-2 whitespace-nowrap" style={{ left: `${((on + 0.5) / bars.length) * 100}%`, transform: `translateX(${on > bars.length / 2 ? "calc(-100% - 10px)" : "10px"})` }}><div className="text-sm font-bold text-white tabular-nums">{fmt(bars[on].value)}</div><div>{bars[on].full}</div></div>}
        </div>
      </div>
      <div className="flex ml-14 mt-2 text-xs text-mut tabular-nums" aria-hidden>{bars.map((b, i) => <span key={i} className="flex-1 min-w-0 flex justify-center"><span className="whitespace-nowrap w-0 flex justify-center">{i % every === 0 ? b.label : ""}</span></span>)}</div>
      <details className="mt-4 text-sm"><summary className="text-mut cursor-pointer hover:text-white w-fit">Xem bảng số liệu</summary>
        <div className="mt-2 max-h-56 overflow-auto"><table className="w-full"><thead className="text-mut text-left"><tr><th scope="col" className="py-1.5 font-medium">Thời gian</th><th scope="col" className="py-1.5 font-medium text-right">{name}</th></tr></thead><tbody>{bars.map((b, i) => <tr key={i} className="border-t border-line/60"><td className="py-1.5">{b.full}</td><td className="py-1.5 text-right tabular-nums">{fmt(b.value)}</td></tr>)}</tbody></table></div></details>
    </div>
  );
}
