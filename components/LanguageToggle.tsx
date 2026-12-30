"use client";

import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n";

export default function LanguageToggle({ locale }: { locale: Locale }) {
  const router = useRouter();
  const next: Locale = locale === "vi" ? "en" : "vi";
  function toggle() {
    document.cookie = `locale=${next};path=/;max-age=31536000;samesite=lax`;
    router.refresh();
  }
  return (
    <button
      onClick={toggle}
      className="text-xs font-semibold px-2.5 py-1.5 rounded-md border border-line text-mut hover:text-white hover:border-sky/50 transition font-mono"
      aria-label="Switch language"
    >
      {locale === "vi" ? "EN" : "VI"}
    </button>
  );
}
