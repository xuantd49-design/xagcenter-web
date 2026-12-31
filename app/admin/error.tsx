"use client";

import { BTN } from "@/components/admin/ui";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="bg-card border border-line rounded-xl p-8 max-w-lg">
      <h1 className="text-lg font-bold">Không tải được trang này</h1>
      <p className="text-mut text-sm mt-2">Có thể database đang bận. Thử lại, nếu vẫn lỗi thì gửi mã này cho người phụ trách: <span className="font-mono text-white">{error.digest ?? "không có"}</span></p>
      <button onClick={reset} className={`${BTN.base} ${BTN.md} ${BTN.primary} mt-5`}>Thử lại</button>
    </div>
  );
}
