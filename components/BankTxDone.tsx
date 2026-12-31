"use client";

import { useAsk } from "@/components/admin/ActionProvider";
import { BTN } from "@/components/admin/ui";

export default function BankTxDone({ id, amount }: { id: string; amount: string }) {
  const ask = useAsk();
  return <button className={`${BTN.base} ${BTN.sm} ${BTN.ghost}`} onClick={() => ask({ title: "Đánh dấu đã xử lý?", confirm: "Đã xử lý", url: "/api/admin/transactions", payload: { action: "done", id }, body: <>Khoản <b className="text-white">{amount}</b>. Bước này không cấp License. Cần cấp thì xác nhận đơn ở mục Thanh toán trước.</>, fields: [{ name: "note", label: "Bạn đã xử lý thế nào", required: true, multiline: true }] })}>Đã xử lý</button>;
}
