"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type M = { id: string; name: string; bound: string; seen: string };

/** Danh sách máy đang gắn của khách, kèm nút tự gỡ (xác nhận hai bước). */
export default function MyDevices({ licenseId, machines, left, limit, next, frozen }: { licenseId: string; machines: M[]; left: number; limit: number; next: string | null; frozen: boolean }) {
  const router = useRouter();
  const [ask, setAsk] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [done, setDone] = useState("");
  async function go(m: M) {
    setBusy(true); setErr("");
    const r = await fetch("/api/account/devices", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ licenseId, machineId: m.id }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { error?: string } | null;
    setBusy(false);
    if (r?.ok) { setAsk(""); setDone(`Đã gỡ ${m.name}. Kích hoạt máy mới trước khi mở AutoCAD trên máy cũ, nếu không máy cũ sẽ tự gắn lại.`); router.refresh(); }
    else setErr(j?.error ?? "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
  }
  const can = limit > 0 && left > 0 && !frozen;
  return (
    <div className="text-sm">
      {machines.length > 0 && (
        <ul className="border border-line rounded-lg divide-y divide-line/60">
          {machines.map((m) => (
            <li key={m.id} className="px-3 py-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0"><p className="font-semibold truncate">{m.name}</p><p className="text-mut text-xs">Gắn {m.bound}, mở gần nhất {m.seen}</p></div>
                {can && ask !== m.id && <button onClick={() => { setAsk(m.id); setErr(""); setDone(""); }} className="shrink-0 border border-line hover:border-mut rounded-md px-3 h-9 text-xs font-semibold">Gỡ máy</button>}
              </div>
              {ask === m.id && (
                <div className="mt-2.5">
                  <p className="text-mut text-xs">Plugin trên máy này sẽ ngừng dùng được mã. Bạn còn {left} lần tự gỡ.</p>
                  <div className="flex gap-2 mt-2"><button disabled={busy} onClick={() => go(m)} className="bg-bad text-ink rounded-md px-3 h-9 text-xs font-bold disabled:opacity-60">{busy ? "Đang gỡ..." : "Gỡ máy này"}</button><button disabled={busy} onClick={() => setAsk("")} className="border border-line rounded-md px-3 h-9 text-xs font-semibold">Thôi</button></div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {err && <p role="alert" className="text-bad mt-2">{err}</p>}
      {done && <p role="status" className="text-ok mt-2">{done}</p>}
      {machines.length > 0 && !frozen && limit > 0 && left <= 0 && <p className="text-mut text-xs mt-2">Đã tự gỡ {limit} lần trong 30 ngày. Tự gỡ lại được từ {next}. Cần gấp thì <a href="/nhom-zalo" target="_blank" rel="noreferrer" className="text-sky hover:underline">nhắn nhóm Zalo</a>.</p>}
    </div>
  );
}
