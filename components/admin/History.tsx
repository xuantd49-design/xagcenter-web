import type { auditLogs } from "@/db/schema";
import { actionLabel } from "@/lib/audit";
import { dateTimeVN } from "@/lib/format";

export default function History({ logs, empty, target }: { logs: (typeof auditLogs.$inferSelect)[]; empty: string; target?: boolean }) {
  if (!logs.length) return <p className="text-mut text-sm">{empty}</p>;
  return (
    <ol className="divide-y divide-line/60 -my-3 text-sm">
      {logs.map((l) => (
        <li key={l.id} className="py-3">
          <div className="flex flex-wrap justify-between gap-x-3"><b className={l.ok ? "" : "text-bad"}>{actionLabel(l.action)}{!l.ok && " (không thành công)"}{target && l.targetLabel && <span className="font-mono font-normal text-xs text-mut ml-2">{l.targetLabel}</span>}</b><span className="text-mut text-xs tabular-nums">{dateTimeVN(l.createdAt)}</span></div>
          <div className="text-mut mt-0.5 break-words">{l.actorEmail ?? "Không rõ"}{l.detail && `: ${l.detail}`}</div>
        </li>
      ))}
    </ol>
  );
}
