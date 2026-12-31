"use client";

import { useAsk } from "@/components/admin/ActionProvider";
import { BTN } from "@/components/admin/ui";

export default function LicenseActions({ id, licKey, status, hasMachine }: { id: string; licKey: string; status: string; hasMachine: boolean }) {
  const ask = useAsk();
  const url = "/api/admin/licenses", b = `${BTN.base} ${BTN.sm}`, k = <span className="font-mono text-white">{licKey}</span>;
  return (
    <div className="flex gap-2">
      {hasMachine && <button className={`${b} ${BTN.ghost}`} onClick={() => ask({ title: "Gỡ máy khỏi License?", confirm: "Gỡ máy", url, payload: { id, action: "unbind" }, body: <>{k} sẽ gắn với máy đầu tiên kích hoạt lại. Máy cũ phải nhập lại key nếu khách vẫn muốn dùng.</> })}>Gỡ máy</button>}
      {status === "REVOKED"
        ? <button className={`${b} ${BTN.ghost}`} onClick={() => ask({ title: "Khôi phục License?", confirm: "Khôi phục", url, payload: { id, action: "restore" }, body: <>Khách dùng lại được {k} nếu còn hạn.</> })}>Khôi phục</button>
        : <button className={`${b} ${BTN.danger}`} onClick={() => ask({ title: "Thu hồi License?", confirm: "Thu hồi", danger: true, url, payload: { id, action: "revoke" }, body: <>Khách sẽ không dùng được plugin với {k} từ lần mở AutoCAD tiếp theo có mạng.</>, fields: [{ name: "reason", label: "Lý do", multiline: true }] })}>Thu hồi</button>}
    </div>
  );
}
