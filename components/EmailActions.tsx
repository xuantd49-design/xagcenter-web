"use client";

import { useAsk } from "@/components/admin/ActionProvider";
import { BTN } from "@/components/admin/ui";

const url = "/api/admin/emails";
export function TestMail({ to }: { to: string }) {
  const ask = useAsk();
  return <button className={`${BTN.base} ${BTN.md} ${BTN.primary}`} onClick={() => ask({ title: "Gửi thư thử", confirm: "Gửi", url, payload: { action: "test" }, fields: [{ name: "to", label: "Gửi tới", required: true, value: to, max: 200 }] })}>Gửi thư thử</button>;
}
export function RetryMail({ id, to }: { id: string; to: string }) {
  const ask = useAsk();
  return <button className={`${BTN.base} ${BTN.sm} ${BTN.ghost}`} onClick={() => ask({ title: "Gửi lại thư?", confirm: "Gửi lại", url, payload: { action: "retry", id }, body: <>Thư gửi tới <b className="text-white">{to}</b>.</> })}>Gửi lại</button>;
}
