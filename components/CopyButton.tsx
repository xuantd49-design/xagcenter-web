"use client";

import { useState } from "react";

export default function CopyButton({ value, label = "Sao chép" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  }
  return (
    <button
      onClick={copy}
      className="text-xs font-semibold border border-line hover:border-sky/50 rounded-md px-2.5 py-1 transition shrink-0"
    >
      {copied ? "Đã chép ✓" : label}
    </button>
  );
}
