"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

async function send(body: object): Promise<string | null> {
  const r = await fetch("/api/admin/releases", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  if (r?.ok) return null;
  return ((await r?.json().catch(() => null)) as { error?: string } | null)?.error ?? "Không gửi được, thử lại.";
}

export function PublishForm() {
  const router = useRouter();
  const [version, setVersion] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const input = "bg-ink border border-line rounded-lg px-3 py-2 text-sm text-white";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const err = await send({ action: "publish", version, notes });
    setBusy(false);
    setMsg(err ? { ok: false, text: err } : { ok: true, text: "Đã phát hành. Khách tải về sẽ nhận bản này." });
    if (!err) { setVersion(""); setNotes(""); router.refresh(); }
  }

  return (
    <form onSubmit={submit} className="bg-card border border-line rounded-2xl p-5 mb-5">
      <h2 className="font-bold mb-1">Phát hành bản mới</h2>
      <p className="text-mut text-xs mb-4">Up file bộ cài lên GitHub trước, đợi Vercel deploy xong rồi điền số phiên bản.</p>
      <div className="flex gap-3 flex-wrap items-end">
        <label className="text-xs text-mut flex flex-col gap-1">Phiên bản
          <input required value={version} onChange={(e) => setVersion(e.target.value)} placeholder="1.5.0" className={`${input} w-28 font-mono`} />
        </label>
        <label className="text-xs text-mut flex flex-col gap-1 flex-1 min-w-[220px]">Có gì mới (khách thấy ở trang tài khoản)
          <input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} className={input} />
        </label>
        <button disabled={busy} className="bg-sky hover:bg-sky2 text-ink font-bold rounded-lg px-5 py-2 text-sm transition disabled:opacity-50">{busy ? "Đang kiểm tra..." : "Phát hành"}</button>
      </div>
      {msg && <p role="status" className={`text-sm mt-3 ${msg.ok ? "text-ok" : "text-bad"}`}>{msg.text}</p>}
    </form>
  );
}

export function MakeLatest({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button disabled={busy} className="text-xs font-semibold rounded px-2.5 py-1 border border-line text-mut hover:text-white transition disabled:opacity-50"
      onClick={async () => { setBusy(true); const err = await send({ action: "latest", id }); setBusy(false); if (err) alert(err); else router.refresh(); }}>
      Dùng bản này
    </button>
  );
}
