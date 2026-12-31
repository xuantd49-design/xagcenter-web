import ZaloGroup from "@/components/ZaloGroup";
import Logo, { Brand } from "@/components/Logo";
import Link from "next/link";
import { featureMode } from "@/lib/features";
import { getLocale, t } from "@/lib/i18n";
import LanguageToggle from "@/components/LanguageToggle";

export default function Home() {
  const locale = getLocale();
  const d = t(locale), locked = featureMode() === "admin"; // hai mục cuối đang khoá với khách thì ghi rõ

  return (
    <main>
      {/* NAV */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-ink/80 border-b border-line/60">
        <nav className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-extrabold text-lg tracking-tight">
            <Brand className="h-5 text-xl" />
          </Link>
          <div className="hidden lg:flex items-center gap-7 text-sm text-mut whitespace-nowrap">
            <a href="#features" className="hover:text-white transition">{d.nav.features}</a>
            <Link href="/pricing" className="hover:text-white transition">{d.nav.pricing}</Link>
            <Link href="/catalogue" className="hover:text-white transition">{d.nav.catalog}</Link>
            <Link href="/huong-dan" className="hover:text-white transition">{d.nav.guide}</Link>
            <a href="#support" className="hover:text-white transition">{d.nav.contact}</a>
          </div>
          <div className="flex items-center gap-2">
            <LanguageToggle locale={locale} />
            <Link href="/login" className="hidden sm:inline-block whitespace-nowrap text-sm font-semibold text-mut hover:text-white px-3 py-2 transition">{d.nav.login}</Link>
            <Link href="/register" className="whitespace-nowrap text-sm font-semibold bg-sky hover:bg-sky2 text-ink px-4 py-2 rounded-lg transition">{d.nav.register}</Link>
          </div>
        </nav>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0" style={{ background: "radial-gradient(60% 60% at 50% 0%,rgba(47,123,255,.16),transparent 70%)" }} />
        <div className="relative max-w-7xl mx-auto px-5 pt-16 pb-20 lg:pt-24 text-center">
          <Logo animate className="h-16 sm:h-24 lg:h-28 mx-auto mb-8 text-white" />
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky bg-sky/10 border border-sky/20 rounded-full px-3 py-1.5 mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-sky animate-pulse" />
            {d.hero.badge}
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.05] tracking-tight">
            {d.hero.h1a}<br />
            <span className="grad-text">{d.hero.h1b}</span>
          </h1>
          <p className="mt-6 text-lg text-mut max-w-2xl mx-auto leading-relaxed">{d.hero.sub}</p>
          <div className="mt-8 flex flex-wrap gap-3 justify-center">
            <Link href="/register" className="bg-sky hover:bg-sky2 text-ink font-bold px-6 py-3.5 rounded-xl transition shadow-lg shadow-sky/20">{d.hero.cta1}</Link>
            <a href="#features" className="border border-line hover:border-sky/50 text-white font-semibold px-6 py-3.5 rounded-xl transition">{d.hero.cta2} →</a>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="max-w-7xl mx-auto px-5 py-20 lg:py-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="text-sky font-bold text-sm uppercase tracking-wider mb-3">{d.features.kicker}</div>
          <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight">{d.features.h2}</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-5 max-w-4xl mx-auto">
          {d.features.items.map((f: string[], i: number) => (
            <div key={i} className="bg-card border border-line rounded-2xl p-6 hover:border-sky/40 transition">
              <div className="w-11 h-11 rounded-xl bg-sky/10 text-sky grid place-items-center mb-4 font-black">{i + 1}</div>
              <h3 className="font-bold text-lg mb-2 flex flex-wrap items-center gap-2">{f[0]}{locked && i >= 2 && <span className="text-xs font-semibold text-warn bg-warn/10 rounded-md px-2 py-1">{d.features.soon}</span>}</h3>
              <p className="text-mut text-sm leading-relaxed">{f[1]}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section id="contact" className="max-w-7xl mx-auto px-5 pb-20">
        <div className="rounded-3xl border border-line bg-gradient-to-b from-card to-panel p-10 lg:p-16 text-center ring1">
          <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight">{d.cta.h2}</h2>
          <p className="mt-4 text-mut text-lg max-w-xl mx-auto">{d.cta.sub}</p>
          <div className="mt-8 flex flex-wrap gap-3 justify-center">
            <Link href="/register" className="bg-sky hover:bg-sky2 text-ink font-bold px-7 py-3.5 rounded-xl transition shadow-lg shadow-sky/20">{d.cta.btn}</Link>
            <a href="tel:0348510597" className="border border-line hover:border-sky/50 text-white font-semibold px-7 py-3.5 rounded-xl transition">0348 510 597</a>
          </div>
        </div>
      </section>

      {/* SUPPORT */}
      <section id="support" className="max-w-7xl mx-auto px-5 pb-20 scroll-mt-20">
        <div className="rounded-3xl border border-line bg-card p-8 lg:p-10 grid place-items-center"><ZaloGroup {...d.zalo} /></div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-line/60">
        <div className="max-w-7xl mx-auto px-5 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-mut">
          <div className="flex items-center gap-2.5 font-extrabold text-white">
            <Brand className="h-5 text-xl" />
          </div>
          <div className="text-center">{d.foot.by} · <Link href="/huong-dan" className="text-sky hover:underline whitespace-nowrap">{d.nav.guide}</Link> · <a href="#support" className="text-sky hover:underline whitespace-nowrap">{d.zalo.title}</a></div>
          <div>© {new Date().getFullYear()} XAGCenter</div>
        </div>
      </footer>
    </main>
  );
}
