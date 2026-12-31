"use client";

import { useAsk } from "@/components/admin/ActionProvider";
import { BTN } from "@/components/admin/ui";

const url = "/api/admin/licenses";
const why = { name: "reason", label: "Lý do", required: true, multiline: true };

/** full = trang chi tiết: hiện mọi thao tác. Ở bảng chỉ hiện các thao tác hay dùng. */
export default function LicenseActions({ id, licKey, status, machines, max, full }: { id: string; licKey: string; status: string; machines: string[]; max: number; full?: boolean }) {
  const ask = useAsk();
  const b = `${BTN.base} ${full ? BTN.md : BTN.sm}`, k = <span className="font-mono text-white">{licKey}</span>;
  const off = status === "REVOKED" || status === "LOCKED";
  return (
    <div className={`flex gap-2 ${full ? "flex-wrap" : ""}`}>
      {!off && <button className={`${b} ${full ? BTN.primary : BTN.ghost}`} onClick={() => ask({ title: "Gia hạn License", confirm: "Gia hạn", url, payload: { id, action: "extend" }, body: <>{k}. Còn hạn thì cộng nối tiếp, hết hạn thì tính từ hôm nay. Khách mua gói thì duyệt ở mục Thanh toán, không gia hạn ở đây.</>, fields: [{ name: "days", label: "Số ngày thêm", required: true, numeric: true }, why] })}>Gia hạn</button>}
      {machines.length > 0 && <button className={`${b} ${BTN.ghost}`} onClick={() => ask({ title: "Gỡ máy khỏi License?", confirm: "Gỡ máy", url, payload: { id, action: "unbind" }, body: <>{k} sẽ gắn với máy đầu tiên kích hoạt lại. Máy cũ phải nhập lại key nếu khách vẫn muốn dùng.</>, fields: machines.length > 1 ? [{ name: "machineId", label: "Gỡ máy nào", required: true, options: machines.map((m) => [m, m] as [string, string]) }] : [] })}>Gỡ máy</button>}
      {full && !off && <button className={`${b} ${BTN.ghost}`} onClick={() => ask({ title: "Đổi số máy", confirm: "Lưu", url, payload: { id, action: "limit" }, body: <>{k} đang gắn {machines.length} máy, cho phép {max} máy. Giảm số máy không tự gỡ máy đang gắn.</>, fields: [{ name: "maxDevices", label: "Số máy được dùng cùng lúc", required: true, numeric: true, value: String(max) }, why] })}>Đổi số máy</button>}
      {full && !off && <button className={`${b} ${BTN.ghost}`} onClick={() => ask({ title: "Tạm khoá License?", confirm: "Tạm khoá", danger: true, url, payload: { id, action: "lock" }, body: <>Khách không dùng được {k} từ lần mở AutoCAD tiếp theo có mạng, cho đến khi mở khoá. Ngày hết hạn không đổi.</>, fields: [{ ...why, label: "Lý do (khách sẽ thấy)" }] })}>Tạm khoá</button>}
      {status === "LOCKED" && <button className={`${b} ${BTN.ghost}`} onClick={() => ask({ title: "Mở khoá License?", confirm: "Mở khoá", url, payload: { id, action: "unlock" }, body: <>Khách dùng lại được {k} nếu còn hạn.</> })}>Mở khoá</button>}
      {status === "REVOKED"
        ? <button className={`${b} ${BTN.ghost}`} onClick={() => ask({ title: "Khôi phục License?", confirm: "Khôi phục", url, payload: { id, action: "restore" }, body: <>Khách dùng lại được {k} nếu còn hạn.</> })}>Khôi phục</button>
        : <button className={`${b} ${BTN.danger}`} onClick={() => ask({ title: "Thu hồi License?", confirm: "Thu hồi", danger: true, url, payload: { id, action: "revoke" }, body: <>Dùng khi chấm dứt quyền của khách. Khách không dùng được {k} từ lần mở AutoCAD tiếp theo có mạng.</>, fields: [{ ...why, required: false, label: "Lý do, khách sẽ thấy" }] })}>Thu hồi</button>}
    </div>
  );
}

export function CreateLicense({ plans, email }: { plans: [string, string][]; email?: string }) {
  const ask = useAsk();
  return <button className={`${BTN.base} ${BTN.md} ${email ? BTN.ghost : BTN.primary}`} onClick={() => ask({
    title: "Cấp License mới", confirm: "Cấp License", url, payload: { action: "create", ...(email ? { email } : {}) },
    body: <>Dùng khi tặng, đổi trả hoặc cấp thêm máy. Khách mua gói thì duyệt ở mục Thanh toán.{email && <> Cấp cho <b className="text-white">{email}</b>.</>}</>,
    fields: [...(email ? [] : [{ name: "email", label: "Email tài khoản khách", required: true }]), { name: "planId", label: "Gói", required: true, options: plans }, { name: "days", label: "Số ngày dùng", required: true, numeric: true }, why],
  })}>Cấp License mới</button>;
}
