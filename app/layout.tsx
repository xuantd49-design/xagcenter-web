import type { Metadata } from "next";
import "./globals.css";
import { getLocale } from "@/lib/i18n";
import Track from "@/components/Track";

export const metadata: Metadata = {
  metadataBase: new URL("https://xagcenter-web.vercel.app"),
  title: "XAGCenter — Plugin AutoCAD nhôm kính",
  description:
    "Plugin AutoCAD dựng shop drawing nhôm kính: thư viện cửa Xingfa, tự đặt cửa vào khung, tự chọn tỷ lệ và ghi kích thước.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = getLocale();
  return (
    <html lang={locale}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased">{children}<Track /></body>
    </html>
  );
}
