"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Action = "unbind" | "revoke" | "restore";

export default function LicenseActions({ id, status, hasMachine }: { id: string; status: string; hasMachine: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function act(action: Action, confirmMsg?: string) {
    if (confirmMsg && !confirm(confirmMsg)) return;
    setBusy(true);
    const res = await fetch("/api/admin/licenses", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    setBusy(false);
    if (res.ok) router.refresh();
    else alert("Lỗi: " + ((await res.json().catch(() => ({}))) as { error?: string }).error);
  }

  const btn = "text-xs font-semibold rounded px-2.5 py-1 transition disabled:opacity-50";

  return (
    <div className="flex gap-2 flex-wrap">
      {hasMachine && (
        <button onClick={() => act("unbind", "Gỡ liên kết máy cho key này? Khách sẽ kích hoạt lại trên máy bất kỳ.")} disabled={busy}
          className={`${btn} bg-sky/15 text-sky border border-sky/30 hover:bg-sky hover:text-ink`}>
          Gỡ máy
        </button>
      )}
      {status === "REVOKED" ? (
        <button onClick={() => act("restore")} disabled={busy}
          className={`${btn} bg-ok/15 text-ok border border-ok/30 hover:bg-ok hover:text-ink`}>
          Khôi phục
        </button>
      ) : (
        <button onClick={() => act("revoke", "Thu hồi key này? Khách sẽ không dùng được plugin.")} disabled={busy}
          className={`${btn} bg-bad/10 text-bad border border-bad/30 hover:bg-bad hover:text-ink`}>
          Thu hồi
        </button>
      )}
    </div>
  );
}
