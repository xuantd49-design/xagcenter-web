"use client";

import { useAsk } from "@/components/admin/ActionProvider";
import { BTN } from "@/components/admin/ui";

const url = "/api/admin/releases";
const notes = (value = "") => ({ name: "notes", label: "Có gì mới (khách thấy ở trang tài khoản)", multiline: true, value, max: 2000 });

export function PublishButton() {
  const ask = useAsk();
  return <button className={`${BTN.base} ${BTN.md} ${BTN.primary}`} onClick={() => ask({
    title: "Phát hành bản mới", confirm: "Kiểm tra và phát hành", url, payload: { action: "publish" },
    body: "Up file bộ cài lên GitHub trước và đợi Vercel deploy xong. Hệ thống kiểm tra bộ cài và đủ file thư viện trên web rồi mới phát hành.",
    fields: [{ name: "version", label: "Phiên bản, ví dụ 1.5.0", required: true }, notes()],
  })}>Phát hành bản mới</button>;
}

export function ReleaseActions({ r }: { r: { id: string; version: string; notes: string | null; isLatest: boolean; withdrawn: boolean } }) {
  const ask = useAsk(), b = `${BTN.base} ${BTN.sm} ${BTN.ghost}`, id = r.id;
  return (
    <div className="flex gap-2">
      <button className={b} onClick={() => ask({ title: `Sửa nội dung ${r.version}`, confirm: "Lưu", url, payload: { action: "update", id }, fields: [notes(r.notes ?? "")] })}>Sửa</button>
      {!r.isLatest && !r.withdrawn && <button className={b} onClick={() => ask({ title: `Cho khách tải bản ${r.version}?`, confirm: "Dùng bản này", url, payload: { action: "latest", id }, body: "Khách bấm Tải về sẽ nhận bản này thay cho bản đang phát hành." })}>Dùng bản này</button>}
      {!r.isLatest && (r.withdrawn ? <button className={b} onClick={() => ask({ title: `Khôi phục ${r.version}?`, confirm: "Khôi phục", url, payload: { action: "restore", id } })}>Khôi phục</button>
        : <button className={`${BTN.base} ${BTN.sm} ${BTN.danger}`} onClick={() => ask({ title: `Thu hồi ${r.version}?`, confirm: "Thu hồi", danger: true, url, payload: { action: "withdraw", id }, body: "Dùng cho bản bị lỗi. Bản này không chọn làm bản phát hành được nữa cho đến khi khôi phục. Máy đã cài không bị ảnh hưởng." })}>Thu hồi</button>)}
    </div>
  );
}
