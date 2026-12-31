"use client";

import { Brand } from "@/components/Logo";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Field = { name: string; label: string; type: string; placeholder?: string };

export default function AuthForm({
  mode,
  trialDays,
}: {
  mode: "register" | "login";
  trialDays?: number;
}) {
  const router = useRouter();
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const isReg = mode === "register";
  const fields: Field[] = isReg
    ? [
        { name: "name", label: "Họ tên", type: "text", placeholder: "Nguyễn Văn A" },
        { name: "email", label: "Email", type: "email", placeholder: "you@email.com" },
        { name: "password", label: "Mật khẩu", type: "password", placeholder: "Tối thiểu 6 ký tự" },
      ]
    : [
        { name: "email", label: "Email", type: "email", placeholder: "you@email.com" },
        { name: "password", label: "Mật khẩu", type: "password", placeholder: "••••••••" },
      ];

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const payload = Object.fromEntries(fd.entries());
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    setLoading(false);
    if (res.ok) {
      router.push("/dashboard");
      router.refresh();
      return;
    }
    const j = await res.json().catch(() => ({}));
    if (j.error === "email_taken") setErr("Email này đã được đăng ký.");
    else if (j.error === "bad_credentials") setErr("Email hoặc mật khẩu không đúng.");
    else if (j.error === "locked") setErr("Tài khoản đang bị khoá. Liên hệ XAGCenter để được hỗ trợ.");
    else if (j.error === "too_many") setErr("Nhập sai quá nhiều lần. Thử lại sau 15 phút.");
    else if (j.error === "invalid") setErr("Thông tin chưa hợp lệ, vui lòng kiểm tra lại.");
    else setErr("Có lỗi xảy ra, thử lại sau.");
  }

  return (
    <div className="min-h-screen grid place-items-center px-5">
      <div className="w-full max-w-sm">
        <Link href="/" className="flex items-center justify-center gap-2.5 font-extrabold text-xl mb-8">
          <Brand className="h-6 text-2xl" />
        </Link>
        <div className="bg-card border border-line rounded-2xl p-7 ring1">
          <h1 className="text-2xl font-extrabold mb-1">{isReg ? "Tạo tài khoản" : "Đăng nhập"}</h1>
          <p className="text-mut text-sm mb-6">
            {isReg ? (trialDays ? `Dùng thử XAGCenter miễn phí ${trialDays} ngày.` : "Tạo tài khoản để mua gói và tải plugin.") : "Chào mừng trở lại."}
          </p>
          <form onSubmit={onSubmit} className="space-y-4">
            {fields.map((f) => (
              <div key={f.name}>
                <label className="block text-sm text-mut mb-1.5">{f.label}</label>
                <input
                  name={f.name}
                  type={f.type}
                  required
                  placeholder={f.placeholder}
                  autoComplete={f.name === "password" ? (isReg ? "new-password" : "current-password") : f.name}
                  className="w-full bg-panel border border-line rounded-lg px-4 py-3 text-sm outline-none focus:border-sky/60 transition"
                />
              </div>
            ))}
            {!isReg && <p className="text-right text-sm"><Link href="/forgot" className="text-sky hover:underline">Quên mật khẩu?</Link></p>}
            {err && <p role="alert" className="text-bad text-sm">{err}</p>}
            <button
              disabled={loading}
              className="w-full bg-sky hover:bg-sky2 disabled:opacity-60 text-ink font-bold rounded-lg py-3 transition"
            >
              {loading ? "Đang xử lý…" : isReg ? "Tạo tài khoản" : "Đăng nhập"}
            </button>
          </form>
          <p className="text-center text-sm text-mut mt-6">
            {isReg ? (
              <>Đã có tài khoản? <Link href="/login" className="text-sky font-semibold hover:underline">Đăng nhập</Link></>
            ) : (
              <>Chưa có tài khoản? <Link href="/register" className="text-sky font-semibold hover:underline">Đăng ký</Link></>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
