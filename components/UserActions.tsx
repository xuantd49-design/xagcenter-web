"use client";

import { useAsk } from "@/components/admin/ActionProvider";
import { BTN } from "@/components/admin/ui";

const url = "/api/admin/users";
type U = { id: string; name: string | null; email: string; role: string; status: string };

export default function UserActions({ u, canEdit, canBlock, canRole }: { u: U; canEdit: boolean; canBlock: boolean; canRole: boolean }) {
  const ask = useAsk(), b = `${BTN.base} ${BTN.md}`, who = <b className="text-white">{u.email}</b>;
  return (
    <div className="flex flex-wrap gap-2">
      {canEdit && <button className={`${b} ${BTN.ghost}`} onClick={() => ask({ title: "Sửa thông tin", confirm: "Lưu", url, payload: { id: u.id, action: "update" }, fields: [{ name: "name", label: "Họ tên", required: true, value: u.name ?? "" }, { name: "email", label: "Email đăng nhập", required: true, value: u.email, hint: "Đổi email thì khách phải đăng nhập bằng email mới." }] })}>Sửa thông tin</button>}
      {canRole && <button className={`${b} ${BTN.ghost}`} onClick={() => ask({ title: "Đổi vai trò", confirm: "Đổi vai trò", url, payload: { id: u.id, action: "role" }, body: <>Admin xem và xử lý được đơn hàng, khách, License. Áp dụng cho {who}.</>, fields: [{ name: "role", label: "Vai trò", required: true, value: u.role, options: [["USER", "Khách hàng"], ["ADMIN", "Admin"]] }] })}>Đổi vai trò</button>}
      {canBlock && u.status !== "LOCKED" && <button className={`${b} ${BTN.ghost}`} onClick={() => ask({ title: "Cấp link mật khẩu", confirm: "Tạo link", url, payload: { id: u.id, action: "reset" }, body: <>Tạo link để {who} tự đặt mật khẩu mới. Chỉ gửi link cho đúng chủ tài khoản. Link dùng một lần, trong 24 giờ, link cũ hết hiệu lực.</> })}>Cấp link mật khẩu</button>}
      {canBlock && (u.status === "LOCKED"
        ? <button className={`${b} ${BTN.primary}`} onClick={() => ask({ title: "Mở khoá tài khoản?", confirm: "Mở khoá", url, payload: { id: u.id, action: "unlock" }, body: <>{who} đăng nhập và dùng plugin lại được.</> })}>Mở khoá</button>
        : <button className={`${b} ${BTN.danger}`} onClick={() => ask({ title: "Khoá tài khoản?", confirm: "Khoá tài khoản", danger: true, url, payload: { id: u.id, action: "lock" }, body: <>{who} bị đăng xuất ngay, không đăng nhập được, và mọi License của tài khoản này ngừng hoạt động ở lần kiểm tra tiếp theo.</>, fields: [{ name: "reason", label: "Lý do", required: true, multiline: true }] })}>Khoá tài khoản</button>)}
    </div>
  );
}
