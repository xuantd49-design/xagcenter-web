"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function OrderButton({
  planCode,
  label,
  highlight,
}: {
  planCode: string;
  label: string;
  highlight?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function order() {
    setLoading(true);
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ planCode }),
    });
    if (res.status === 401) {
      router.push("/login?next=/pricing");
      return;
    }
    const j = await res.json().catch(() => ({}));
    setLoading(false);
    if (j.ref) router.push(`/checkout?ref=${j.ref}`);
  }

  return (
    <button
      onClick={order}
      disabled={loading}
      className={`mt-7 block w-full text-center font-bold rounded-xl py-3 transition disabled:opacity-60 ${
        highlight ? "bg-sky hover:bg-sky2 text-ink" : "border border-line hover:border-sky/50 text-white"
      }`}
    >
      {loading ? "Đang tạo đơn…" : label}
    </button>
  );
}
