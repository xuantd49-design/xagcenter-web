"use client";

import Link from "next/link";
import { useState } from "react";
import { Brand } from "@/components/Logo";

type Mode = "forgot" | "reset" | "change";
const T: Record<Mode, { title: string; sub: string; btn: string; done: string }> = {
  forgot: { title: "Quên mật khẩu", sub: "Nhập email đã đăng ký, web gửi link tạo mật khẩu mới.", btn: "Gửi link", done: "Nếu email này có tài khoản, link đặt lại mật khẩu đã được gửi. Link dùng được trong 30 phút. Không thấy thư thì xem mục Spam." },
  reset: { title: "Tạo mật khẩu mới", sub: "Sau khi đổi, các máy đang đăng nhập web bằng tài khoản này sẽ bị đăng xuất.", btn: "Lưu mật khẩu mới", done: "Đã đổi mật khẩu. Đăng nhập lại bằng mật khẩu mới." },
  change: { title: "Đổi mật khẩu", sub: "Các máy khác đang đăng nhập web sẽ bị đăng xuất. Mã bản quyền và plugin không bị ảnh hưởng.", btn: "Đổi mật khẩu", done: "Đã đổi mật khẩu." },
};
const API: Record<Mode, string> = { forgot: "forgot", reset: "reset", change: "password" };

export default function PasswordForm({ mode, token }: { mode: Mode; token?: string }) {
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const t = T[mode];
  const fields: [string, string, string, string][] = mode === "forgot" ? [["email", "Email", "email", "email"]]
    : [...(mode === "change" ? [["current", "Mật khẩu hiện tại", "password", "current-password"] as [string, string, string, string]] : []), ["password", "Mật khẩu mới (từ 6 ký tự)", "password", "new-password"], ["again", "Nhập lại mật khẩu mới", "password", "new-password"]];

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr("");
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (mode !== "forgot" && v.password !== v.again) { setErr("Hai lần nhập mật khẩu mới không giống nhau."); return; }
    setBusy(true);
    const r = await fetch(`/api/auth/${API[mode]}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(mode === "forgot" ? { email: v.email } : { token, current: v.current, password: v.password }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { error?: string } | null;
    setBusy(false);
    if (r?.ok) { if (mode === "reset") history.replaceState(null, "", "/reset"); setDone(true); } else setErr(j?.error ?? "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
  }
  const back = mode === "change" ? ["/dashboard", "Về trang tài khoản"] : ["/login", "Về trang đăng nhập"];
  return (
    <main className="min-h-screen grid place-items-center px-5 py-10">
      <div className="w-full max-w-sm">
        <Link href="/" className="flex justify-center mb-8"><Brand className="h-6 text-2xl" /></Link>
        <div className="bg-card border border-line rounded-2xl p-7 ring1">
          <h1 className="text-2xl font-extrabold mb-1">{t.title}</h1>
          {done ? <p role="status" className="text-sm mt-4 leading-relaxed">{t.done}</p> : <>
            <p className="text-mut text-sm mb-6">{t.sub}</p>
            <form onSubmit={submit} className="space-y-4">
              {fields.map(([n, l, type, ac]) => (
                <div key={n}><label htmlFor={n} className="block text-sm text-mut mb-1.5">{l}</label>
                  <input id={n} name={n} type={type} required minLength={type === "password" && n !== "current" ? 6 : undefined} maxLength={n === "email" ? 200 : 100} autoComplete={ac} className="w-full bg-panel border border-line rounded-lg px-4 py-3 text-sm outline-none focus:border-sky/60 transition" /></div>
              ))}
              {err && <p role="alert" className="text-bad text-sm">{err}{mode === "reset" && err.startsWith("Link") && <> <Link href="/forgot" className="text-sky font-semibold hover:underline">Lấy link mới</Link></>}</p>}
              <button disabled={busy} className="w-full bg-sky hover:bg-sky2 disabled:opacity-60 text-ink font-bold rounded-lg py-3 transition">{busy ? "Đang xử lý..." : t.btn}</button>
            </form></>}
          <p className="text-center text-sm mt-6"><Link href={back[0]} className="text-sky font-semibold hover:underline">{back[1]}</Link></p>
        </div>
      </div>
    </main>
  );
}
