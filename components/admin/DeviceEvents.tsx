import { dateTimeVN } from "@/lib/format";
import { DEV } from "./ui";

export default function DeviceEvents({ rows }: { rows: { id: string; event: string; label: string; ip: string | null; createdAt: Date }[] }) {
  if (!rows.length) return <p className="text-mut text-sm">Chưa có dữ liệu. Lịch sử thiết bị chỉ được ghi từ khi cập nhật Admin V2.</p>;
  return <ol className="divide-y divide-line/60 -my-3 text-sm">{rows.map((e) => <li key={e.id} className="py-3"><div className="flex justify-between gap-3"><b className={DEV[e.event]?.tone === "bad" ? "text-bad" : ""}>{DEV[e.event]?.text ?? e.event}</b><span className="text-mut text-xs tabular-nums">{dateTimeVN(e.createdAt)}</span></div><div className="text-mut text-xs font-mono break-all mt-0.5">{e.label}{e.ip && ` (IP ${e.ip})`}</div></li>)}</ol>;
}
