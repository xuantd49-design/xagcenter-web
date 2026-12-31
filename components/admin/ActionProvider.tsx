"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BTN } from "./ui";

export type Field = { name: string; label: string; required?: boolean; multiline?: boolean; numeric?: boolean; value?: string; hint?: string };
export type Ask = {
  title: string; body?: React.ReactNode; confirm: string; danger?: boolean; fields?: Field[];
  url: string; payload: Record<string, unknown>;
};
type Toast = { id: number; ok: boolean; text: string };
const Ctx = createContext<(a: Ask) => void>(() => {});
export const useAsk = () => useContext(Ctx);

/** Hộp thoại xác nhận và thông báo dùng chung cho mọi thao tác admin. */
export default function ActionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const dlg = useRef<HTMLDialogElement>(null);
  const [a, setA] = useState<Ask | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);

  const ask = useCallback((x: Ask) => { setErr(""); setA(x); }, []);
  useEffect(() => { if (a && !dlg.current?.open) dlg.current?.showModal(); }, [a]);
  const toast = (ok: boolean, text: string) => { const id = Date.now() + Math.random(); setToasts((t) => [...t, { id, ok, text }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 7000); };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!a || busy) return;
    const form = new FormData(e.currentTarget), v: Record<string, unknown> = {};
    for (const f of a.fields ?? []) { const s = String(form.get(f.name) ?? "").trim(); v[f.name] = f.numeric ? Number(s.replace(/\D/g, "")) : s; }
    setBusy(true); setErr("");
    const r = await fetch(a.url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...a.payload, ...v }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { error?: string; message?: string } | null;
    setBusy(false);
    if (!r?.ok) { setErr(j?.error ?? "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại."); router.refresh(); return; }
    dlg.current?.close(); toast(true, j?.message ?? "Đã xong."); router.refresh();
  }
  const input = "w-full rounded-lg bg-panel border border-line px-3 py-2.5 text-sm text-white";

  return (
    <Ctx.Provider value={ask}>
      {children}
      <dialog ref={dlg} aria-labelledby="dlg-t" onCancel={(e) => { if (busy) e.preventDefault(); }} onClose={() => setA(null)}
        className="w-[min(460px,calc(100vw-32px))] rounded-xl bg-card border border-line text-white p-0 backdrop:bg-black/65">
        {a && (
          <form onSubmit={submit} className="p-6">
            <h2 id="dlg-t" className="text-lg font-bold">{a.title}</h2>
            {a.body && <div className="text-sm text-mut mt-2">{a.body}</div>}
            {a.fields?.map((f, i) => (
              <div key={f.name} className="mt-4">
                <label htmlFor={`f-${f.name}`} className="block text-sm mb-1.5">{f.label}{!f.required && <span className="text-mut"> (không bắt buộc)</span>}</label>
                {f.multiline ? <textarea id={`f-${f.name}`} name={f.name} rows={3} maxLength={500} required={f.required} defaultValue={f.value} autoFocus={i === 0} className={input} />
                  : <input id={`f-${f.name}`} name={f.name} inputMode={f.numeric ? "numeric" : undefined} maxLength={60} required={f.required} defaultValue={f.value} autoFocus={i === 0} autoComplete="off" className={input} />}
                {f.hint && <p className="text-xs text-mut mt-1">{f.hint}</p>}
              </div>
            ))}
            {err && <p role="alert" className="mt-4 text-sm text-bad">{err}</p>}
            <div className="flex justify-end gap-2 mt-6">
              <button type="button" disabled={busy} onClick={() => dlg.current?.close()} className={`${BTN.base} ${BTN.ghost} ${BTN.md}`}>Đóng</button>
              <button disabled={busy} className={`${BTN.base} ${BTN.md} ${a.danger ? "bg-bad text-ink hover:brightness-110" : BTN.primary}`}>{busy ? "Đang xử lý..." : a.confirm}</button>
            </div>
          </form>
        )}
      </dialog>
      <div aria-live="polite" className="fixed bottom-5 right-5 z-50 space-y-2 w-[min(380px,calc(100vw-40px))]">
        {toasts.map((t) => (
          <div key={t.id} className="flex gap-3 items-start bg-raise border border-line rounded-lg px-4 py-3 text-sm shadow-xl">
            <span className={t.ok ? "text-ok" : "text-bad"} aria-hidden>{t.ok ? "✓" : "!"}</span><span className="flex-1">{t.text}</span>
            <button aria-label="Đóng thông báo" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} className="text-mut hover:text-white">✕</button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
