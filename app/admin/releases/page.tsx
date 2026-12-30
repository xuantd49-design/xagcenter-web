import { desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { releases, downloads } from "@/db/schema";
import { dateVN } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminReleases() {
  const rows = await db.select().from(releases).orderBy(desc(releases.createdAt));
  const counts = await db.select({ releaseId: downloads.releaseId, c: sql<number>`count(*)` }).from(downloads).groupBy(downloads.releaseId);
  const map = new Map(counts.map(c => [c.releaseId, Number(c.c)]));
  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-extrabold">Phiên bản plugin ({rows.length})</h1>
        <span className="text-xs text-mut border border-line rounded-lg px-3 py-2">Tải lên bản mới — hoàn thiện ở bước sau</span>
      </div>
      <div className="bg-card border border-line rounded-2xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-mut text-left border-b border-line">{["Phiên bản","Phát hành","Lượt tải","Ghi chú","Mới nhất"].map(h=><th key={h} className="font-medium py-3 px-4">{h}</th>)}</tr></thead>
          <tbody>{rows.map(r=>(
            <tr key={r.id} className="border-b border-line/50">
              <td className="py-3 px-4 font-mono text-sky">{r.version}</td>
              <td className="py-3 px-4 text-mut">{dateVN(r.createdAt)}</td>
              <td className="py-3 px-4 font-semibold">{map.get(r.id) ?? 0}</td>
              <td className="py-3 px-4 text-mut">{r.notesVi || "—"}</td>
              <td className="py-3 px-4">{r.isLatest ? <span className="text-ok">● Đang phát hành</span> : <span className="text-mut">—</span>}</td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
