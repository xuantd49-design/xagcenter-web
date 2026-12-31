"use client";
import { useEffect } from "react";

export default function Track() {
  useEffect(() => {
    const p = window.location.pathname;
    if (/^\/(admin|dashboard|checkout|login|register|forgot|reset|account)/.test(p)) return;
    const key = "xag_v_" + p;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch {}
    fetch("/api/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ path: p }), keepalive: true }).catch(() => {});
  }, []);
  return null;
}
