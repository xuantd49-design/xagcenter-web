"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ClaimForm({ payRef }: { payRef: string }) {
  const router = useRouter();
  const [txnCode, setTxn] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch("/api/orders/claim", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ref: payRef, txnCode }) }).catch(() => null);
    if (r?.ok) { router.refresh(); return; }
    setBusy(false);
    setErr(((await r?.json().catch(() => null)) as { error?: string } | null)?.error ?? "Không gửi được, thử lại.");
  }
  return (
    <form onSubmit={submit} className="mt-5 bg-card border border-line rounded-2xl p-5 text-sm">
      <label className="block text-mut mb-1.5" htmlFor="txn">Mã giao dịch ngân hàng (nếu có)</label>
      <input id="txn" value={txnCode} onChange={(e) => setTxn(e.target.value)} maxLength={60} className="w-full bg-panel border border-line rounded-lg px-3 py-2.5 font-mono mb-3" />
      <button disabled={busy} className="w-full bg-sky hover:bg-sky2 text-ink font-bold rounded-lg py-2.5 transition disabled:opacity-60">{busy ? "Đang gửi..." : "Tôi đã chuyển khoản"}</button>
      {err && <p role="alert" className="text-bad mt-2">{err}</p>}
    </form>
  );
}
