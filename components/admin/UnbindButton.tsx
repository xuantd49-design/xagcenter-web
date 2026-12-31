"use client";

import { useAsk } from "./ActionProvider";
import { BTN } from "./ui";

export function UnbindButton({ id, licKey, machineId }: { id: string; licKey: string; machineId: string }) {
  const ask = useAsk();
  return <button className={`${BTN.base} ${BTN.sm} ${BTN.ghost}`} onClick={() => ask({ title: "Gỡ máy khỏi License?", confirm: "Gỡ máy", url: "/api/admin/licenses", payload: { id, action: "unbind", machineId }, body: <><span className="font-mono text-white">{licKey}</span> sẽ trống một chỗ để kích hoạt trên máy khác.</> })}>Gỡ máy</button>;
}
