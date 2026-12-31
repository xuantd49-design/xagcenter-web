"use client";

import { useAsk, type Field } from "@/components/admin/ActionProvider";
import { BTN } from "@/components/admin/ui";

const url = "/api/admin/brands";
type B = { id: string; name: string; system: string | null; catalogUrl: string | null; phone: string | null; email: string | null; address: string | null; order: number; active: boolean };
const fields = (b?: B): Field[] => [
  { name: "name", label: "Tên hãng", required: true, value: b?.name }, { name: "system", label: "Hệ / loại nhôm", value: b?.system ?? "" },
  { name: "catalogUrl", label: "Link catalogue", value: b?.catalogUrl ?? "", max: 1000, hint: "Up file PDF lên Google Drive, bật chia sẻ công khai rồi dán link vào đây." },
  { name: "phone", label: "Điện thoại", value: b?.phone ?? "" }, { name: "email", label: "Email", value: b?.email ?? "" }, { name: "address", label: "Địa chỉ", value: b?.address ?? "", max: 300 },
  { name: "order", label: "Thứ tự", required: true, numeric: true, value: String(b?.order ?? 10) }, { name: "active", label: "Hiển thị trên web", required: true, value: b && !b.active ? "0" : "1", options: [["1", "Hiện"], ["0", "Ẩn"]] },
];

export function AddBrand() {
  const ask = useAsk();
  return <button className={`${BTN.base} ${BTN.md} ${BTN.primary}`} onClick={() => ask({ title: "Thêm hãng nhôm", confirm: "Thêm hãng", url, payload: { action: "create" }, fields: fields() })}>Thêm hãng</button>;
}
export function BrandActions({ b }: { b: B }) {
  const ask = useAsk(), c = `${BTN.base} ${BTN.sm}`;
  return <div className="flex gap-2"><button className={`${c} ${BTN.ghost}`} onClick={() => ask({ title: `Sửa ${b.name}`, confirm: "Lưu", url, payload: { action: "update", id: b.id }, fields: fields(b) })}>Sửa</button><button className={`${c} ${BTN.danger}`} onClick={() => ask({ title: `Xoá ${b.name}?`, confirm: "Xoá hãng", danger: true, url, payload: { action: "delete", id: b.id }, body: "Không khôi phục được. Nếu chỉ muốn tạm ẩn khỏi web thì bấm Sửa và chọn Ẩn." })}>Xoá</button></div>;
}
