import { desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { downloads, releases } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { dateTimeVN, num } from "@/lib/format";
import { MakeLatest, PublishButton } from "@/components/ReleaseActions";
import { Badge, PageHeader, Table } from "@/components/admin/ui";

export default async function AdminReleases() {
  await requireAdmin();
  const rows = await db.select().from(releases).orderBy(desc(releases.createdAt));
  const counts = new Map((await db.select({ id: downloads.releaseId, c: sql<number>`count(*)::int` }).from(downloads).groupBy(downloads.releaseId)).map((x) => [x.id, x.c]));
  return (
    <>
      <PageHeader title="Phiên bản plugin" count={rows.length}><PublishButton /></PageHeader>
      <Table cols={["Phiên bản", "Ngày phát hành", "File cài đặt", { label: "Lượt tải", right: true }, "Có gì mới", "Trạng thái"]} empty="Chưa phát hành bản nào.">
        {rows.map((r) => (
          <tr key={r.id}>
            <td className="font-mono text-sky">{r.version}</td><td className="text-mut whitespace-nowrap tabular-nums">{dateTimeVN(r.createdAt)}</td><td className="text-mut font-mono text-xs break-all">{r.fileUrl}</td>
            <td className="text-right tabular-nums">{num(counts.get(r.id) ?? 0)}</td><td className="text-mut">{r.notesVi || "—"}</td><td>{r.isLatest ? <Badge tone="ok">Đang phát hành</Badge> : <MakeLatest id={r.id} version={r.version} />}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
