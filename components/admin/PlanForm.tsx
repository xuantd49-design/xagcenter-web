"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useNotify } from "./ActionProvider";
import { BTN } from "./ui";

type V = { nameVi: string; nameEn: string; price: number; days: number; maxDevices: number; perks: string; order: number; active: boolean; applyDevices: boolean };
type Change = { text: string; effect: string };
const input = "w-full h-10 rounded-lg bg-panel border border-line px-3 text-sm text-white disabled:opacity-60";

export default function PlanForm({ id, code, init, using }: { id?: string; code?: string; init: V; using: number }) {
  const router = useRouter(), notify = useNotify();
  const [v, setV] = useState(init), [newCode, setCode] = useState("");
  const [changes, setChanges] = useState<Change[] | null>(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const trial = code === "trial";
  const set = (k: keyof V, x: string | number | boolean) => { setV((o) => ({ ...o, [k]: x })); setChanges(null); setErr(""); };

  async function send(mode: string) {
    setBusy(true); setErr("");
    const r = await fetch("/api/admin/plans", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode, id, code: newCode, plan: v }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { error?: string; message?: string; changes?: Change[] } | null;
    setBusy(false);
    if (!r?.ok) { setErr(j?.error ?? "Không kết nối được máy chủ. Thử lại sau."); return; }
    if (mode === "preview") { if (!j?.changes?.length) setErr("Chưa có gì thay đổi."); else setChanges(j.changes); return; }
    notify(true, j?.message ?? "Đã lưu."); router.push("/admin/plans"); router.refresh();
  }
  const num = (k: "price" | "days" | "maxDevices" | "order", label: string, hint?: string, off?: boolean) => (
    <div><label htmlFor={k} className="block text-sm mb-1.5">{label}</label>
      <input id={k} inputMode="numeric" disabled={off} className={input} value={k === "price" ? v[k].toLocaleString("vi-VN") : String(v[k])} onChange={(e) => set(k, Number(e.target.value.replace(/\D/g, "").slice(0, 10)))} />
      {hint && <p className="text-xs text-mut mt-1">{hint}</p>}</div>
  );
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!busy) send(id ? (changes ? "save" : "preview") : "create"); }} className="bg-card border border-line rounded-xl p-5 max-w-3xl">
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label htmlFor="nameVi" className="block text-sm mb-1.5">Tên sản phẩm</label><input id="nameVi" required maxLength={80} className={input} value={v.nameVi} onChange={(e) => set("nameVi", e.target.value)} /></div>
        <div><label htmlFor="nameEn" className="block text-sm mb-1.5">Tên tiếng Anh</label><input id="nameEn" required maxLength={80} className={input} value={v.nameEn} onChange={(e) => set("nameEn", e.target.value)} /></div>
        <div><label htmlFor="code" className="block text-sm mb-1.5">Mã sản phẩm</label><input id="code" required disabled={!!id} className={`${input} font-mono`} value={id ? code : newCode} onChange={(e) => setCode(e.target.value)} placeholder="quy-3-thang" /><p className="text-xs text-mut mt-1">{id ? "Không đổi được vì đơn hàng và plugin dựa vào mã này." : "Chữ thường không dấu, số, dấu gạch ngang. Không đổi được sau khi tạo."}</p></div>
        {num("price", "Giá (đ)", trial ? "Gói dùng thử luôn miễn phí." : undefined, trial)}
        {num("days", "Thời hạn (ngày)")}
        {num("maxDevices", "Giới hạn thiết bị", "Số máy dùng cùng lúc trên một License.")}
        {id && using > 0 && v.maxDevices !== init.maxDevices && (
          <fieldset className="sm:col-span-2 text-sm"><legend className="mb-2">Áp dụng số máy mới cho</legend>
            {([[false, "Chỉ License cấp sau này"], [true, `Cả License đang dùng gói này (${using} License còn hạn)`]] as const).map(([x, l]) => <label key={String(x)} className="flex items-center gap-2 py-1"><input type="radio" name="apply" checked={v.applyDevices === x} onChange={() => set("applyDevices", x)} />{l}</label>)}
          </fieldset>)}
        <div className="sm:col-span-2"><label htmlFor="perks" className="block text-sm mb-1.5">Quyền lợi</label><textarea id="perks" rows={5} maxLength={1000} className={`${input} h-auto py-2.5`} value={v.perks} onChange={(e) => set("perks", e.target.value)} /><p className="text-xs text-mut mt-1">Mỗi dòng một ý, hiện ở trang giá. Để trống thì web tự ghi theo chức năng plugin đang mở. Số máy tự thêm vào cuối.</p></div>
        {num("order", "Thứ tự ở trang giá", "Số nhỏ đứng trước.")}
        <div><label htmlFor="active" className="block text-sm mb-1.5">Trạng thái kinh doanh</label><select id="active" className={input} value={v.active ? "1" : "0"} onChange={(e) => set("active", e.target.value === "1")}><option value="1">Đang bán</option><option value="0">Ngừng bán</option></select></div>
      </div>
      {changes && (
        <div role="status" className="mt-5 bg-panel border border-line rounded-lg p-4">
          <h2 className="font-bold text-sm mb-3">Ảnh hưởng nếu áp dụng</h2>
          <ul className="space-y-3 text-sm">{changes.map((c) => <li key={c.text}><b>{c.text}</b><p className="text-mut mt-0.5">{c.effect}</p></li>)}</ul>
        </div>)}
      {err && <p role="alert" className="mt-4 text-sm text-bad">{err}</p>}
      <div className="flex gap-2 mt-6"><button disabled={busy} className={`${BTN.base} ${BTN.md} ${BTN.primary}`}>{busy ? "Đang xử lý..." : !id ? "Thêm gói" : changes ? "Áp dụng thay đổi" : "Kiểm tra ảnh hưởng"}</button><Link href="/admin/plans" className={`${BTN.base} ${BTN.md} ${BTN.ghost}`}>Quay lại</Link></div>
    </form>
  );
}
