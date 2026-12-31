"use client";

import { useAsk } from "@/components/admin/ActionProvider";
import { BTN } from "@/components/admin/ui";
import { vnd } from "@/lib/format";

type P = { id: string; refCode: string; amount: number; status: string; customer: string; plan: string; txnCode: string | null; days: number; lics?: [string, string][] };

export default function PaymentActions({ p, size = "sm" }: { p: P; size?: "sm" | "md" }) {
  const ask = useAsk();
  const url = "/api/admin/payments", b = `${BTN.base} ${BTN[size]}`;
  const info = <><b className="text-white">{p.customer}</b> mua {p.plan}. Mã đơn <span className="font-mono text-white">{p.refCode}</span>, số tiền phải thu <b className="text-white">{vnd(p.amount)}</b>.</>;
  if (p.status === "PENDING" || p.status === "AWAITING") return (
    <div className="flex gap-2">
      <button className={`${b} ${BTN.primary}`} onClick={() => ask({
        title: "Xác nhận đã nhận tiền", confirm: "Xác nhận và cấp License", url, payload: { id: p.id, action: "approve" },
        body: <><p>{info}</p><p className="mt-2">Mở sao kê ngân hàng, thấy đúng khoản này rồi mới xác nhận. License sẽ được cộng {p.days} ngày.</p></>,
        fields: [
          { name: "amount", label: "Số tiền thực nhận trên sao kê (đ)", required: true, numeric: true, hint: "Phải khớp đúng số tiền của đơn." },
          { name: "txnCode", label: "Mã giao dịch ngân hàng", value: p.txnCode ?? "", hint: "Mỗi mã chỉ dùng được cho một đơn, tránh duyệt trùng một khoản tiền." },
          ...((p.lics?.length ?? 0) > 1 ? [{ name: "licenseId", label: "Gia hạn cho License nào", required: true, options: p.lics }] : []),
          { name: "note", label: "Ghi chú", multiline: true },
        ],
      })}>Xác nhận</button>
      <button className={`${b} ${BTN.danger}`} onClick={() => ask({
        title: "Từ chối đơn này?", confirm: "Từ chối đơn", danger: true, url, payload: { id: p.id, action: "reject" }, body: info,
        fields: [{ name: "reason", label: "Lý do (khách sẽ thấy)", required: true, multiline: true }],
      })}>Từ chối</button>
    </div>
  );
  if (p.status === "APPROVED" && size === "md") return (
    <button className={`${b} ${BTN.danger}`} onClick={() => ask({
      title: "Ghi nhận đã hoàn tiền?", confirm: "Ghi nhận hoàn tiền", danger: true, url, payload: { id: p.id, action: "refund" },
      body: <><p>{info}</p><p className="mt-2">Hệ thống không tự chuyển tiền. Bạn chuyển trả khách trước, sau đó ghi nhận ở đây. License sẽ bị trừ lại {p.days} ngày.</p></>,
      fields: [{ name: "reason", label: "Lý do (khách sẽ thấy)", required: true, multiline: true }],
    })}>Hoàn tiền</button>
  );
  return null;
}
