"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useNotify } from "./ActionProvider";
import { BTN } from "./ui";

/** Tải Excel theo đúng bộ lọc đang chọn trên trang. */
export default function ExportButton({ type }: { type: "payments" | "users" | "licenses" }) {
  const sp = useSearchParams(), notify = useNotify(), [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    const u = new URLSearchParams(sp.toString()); u.delete("page"); u.set("type", type);
    const r = await fetch(`/api/admin/export?${u}`).catch(() => null);
    if (r?.ok) {
      const a = document.createElement("a"), url = URL.createObjectURL(await r.blob());
      a.href = url; a.download = r.headers.get("content-disposition")?.match(/filename="(.+?)"/)?.[1] ?? `${type}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify(true, "Đã tải file Excel.");
    } else notify(false, ((await r?.json().catch(() => null)) as { error?: string } | null)?.error ?? "Không xuất được file, thử lại sau.");
    setBusy(false);
  }
  return <button onClick={go} disabled={busy} className={`${BTN.base} ${BTN.md} ${BTN.ghost}`}>{busy ? "Đang tạo file..." : "Xuất Excel"}</button>;
}
