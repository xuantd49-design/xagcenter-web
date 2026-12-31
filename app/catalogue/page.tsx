import type { Metadata } from "next";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { brands } from "@/db/schema";
import { getLocale } from "@/lib/i18n";

export const metadata: Metadata = { title: "Catalogue hãng nhôm | XAGCenter" };
export const dynamic = "force-dynamic";

export default async function Catalogue() {
  const en = getLocale() === "en";
  const rows = await db.select().from(brands).where(eq(brands.active, true)).orderBy(asc(brands.order), asc(brands.name));
  return (
    <div className="min-h-screen">
      <header className="h-16 border-b border-line flex items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold"><span className="w-8 h-8 rounded-lg bg-sky grid place-items-center text-ink font-black">X</span><span>XAG<span className="text-sky">Center</span></span></Link>
        <Link href="/pricing" className="text-sm text-mut hover:text-white transition">{en ? "Pricing" : "Bảng giá"}</Link>
      </header>
      <main className="max-w-5xl mx-auto px-5 py-12">
        <h1 className="text-3xl font-extrabold tracking-tight">{en ? "Aluminium brand catalogues" : "Catalogue hãng nhôm"}</h1>
        <p className="mt-2 text-mut mb-8">{en ? "Catalogues and contacts of aluminium suppliers." : "Tài liệu và thông tin liên hệ của các hãng nhôm."}</p>
        {rows.length === 0 ? <p className="text-mut">{en ? "Nothing here yet." : "Chưa có hãng nào."}</p> : (
          <ul className="divide-y divide-line border-y border-line">{rows.map((b) => (
            <li key={b.id} className="py-5 flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0"><h2 className="font-bold text-lg">{b.name}</h2>{b.system && <p className="text-mut text-sm">{b.system}</p>}
                <div className="text-sm mt-2 flex flex-wrap gap-x-5 gap-y-1">{b.phone && <a href={`tel:${b.phone.replace(/[^\d+]/g, "")}`} className="hover:text-sky">{b.phone}</a>}{b.email && <a href={`mailto:${b.email}`} className="hover:text-sky">{b.email}</a>}{b.address && <span className="text-mut">{b.address}</span>}</div></div>
              {b.catalogUrl && <a href={b.catalogUrl} target="_blank" rel="noopener noreferrer" className="border border-line hover:border-sky/50 rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap">{en ? "View catalogue" : "Xem catalogue"}</a>}
            </li>))}</ul>)}
      </main>
    </div>
  );
}
