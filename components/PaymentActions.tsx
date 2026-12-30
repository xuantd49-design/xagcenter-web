"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PaymentActions({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function act(action: "approve" | "reject") {
    if (action === "reject" && !confirm("Từ chối đơn này?")) return;
    setBusy(true);
    const res = await fetch("/api/admin/payments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    setBusy(false);
    if (res.ok) router.refresh();
    else alert("Lỗi: " + (await res.json().catch(() => ({}))).error);
  }

  return (
    <div className="flex gap-2">
      <button onClick={() => act("approve")} disabled={busy} className="text-xs font-semibold bg-ok/15 text-ok border border-ok/30 rounded px-2.5 py-1 hover:bg-ok hover:text-ink transition disabled:opacity-50">
        Duyệt
      </button>
      <button onClick={() => act("reject")} disabled={busy} className="text-xs font-semibold bg-bad/10 text-bad border border-bad/30 rounded px-2.5 py-1 hover:bg-bad hover:text-ink transition disabled:opacity-50">
        Từ chối
      </button>
    </div>
  );
}
