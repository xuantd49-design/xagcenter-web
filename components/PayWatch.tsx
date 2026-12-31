"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** Theo dõi đơn trong lúc khách chuyển khoản; có kết quả thì trang tự đổi. Dừng sau 20 phút hoặc khi khách rời tab. */
export default function PayWatch({ payRef, status }: { payRef: string; status: string }) {
  const router = useRouter();
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t0 = Date.now(); let busy = false;
    const t = setInterval(async () => {
      if (Date.now() - t0 > 20 * 60e3) { clearInterval(t); setOn(false); return; }
      if (document.hidden || busy) return;
      busy = true;
      const j = (await fetch(`/api/orders/status?ref=${encodeURIComponent(payRef)}`, { cache: "no-store" }).then((r) => r.json()).catch(() => null)) as { status?: string } | null;
      busy = false;
      if (j?.status && j.status !== status) { clearInterval(t); router.refresh(); }
    }, 5000);
    return () => clearInterval(t);
  }, [payRef, status, router]);
  return <p role="status" className="mt-4 text-sm text-mut flex items-center justify-center gap-2 text-center">{on ? <><span aria-hidden className="w-2 h-2 rounded-full bg-sky animate-pulse shrink-0" />Đang chờ tiền vào. Thường mất dưới 1 phút, trang sẽ tự đổi khi nhận được.</> : "Đã ngừng tự kiểm tra. Tải lại trang để xem kết quả."}</p>;
}
