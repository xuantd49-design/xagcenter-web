"use client";

import { useAsk } from "@/components/admin/ActionProvider";
import { BTN } from "@/components/admin/ui";

const url = "/api/admin/releases";

export function PublishButton() {
  const ask = useAsk();
  return <button className={`${BTN.base} ${BTN.md} ${BTN.primary}`} onClick={() => ask({
    title: "Phát hành bản mới", confirm: "Phát hành", url, payload: { action: "publish" },
    body: "Up file bộ cài lên GitHub trước và đợi Vercel deploy xong. Hệ thống sẽ kiểm tra file có trên web rồi mới phát hành.",
    fields: [{ name: "version", label: "Phiên bản, ví dụ 1.5.0", required: true }, { name: "notes", label: "Có gì mới (khách thấy ở trang tài khoản)", multiline: true }],
  })}>Phát hành bản mới</button>;
}

export function MakeLatest({ id, version }: { id: string; version: string }) {
  const ask = useAsk();
  return <button className={`${BTN.base} ${BTN.sm} ${BTN.ghost}`} onClick={() => ask({ title: `Cho khách tải bản ${version}?`, confirm: "Dùng bản này", url, payload: { action: "latest", id }, body: "Khách bấm Tải về sẽ nhận bản này thay cho bản đang phát hành." })}>Dùng bản này</button>;
}
