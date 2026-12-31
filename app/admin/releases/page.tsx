import { desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { downloads, releases } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { dateTimeVN, num } from "@/lib/format";
import { isSuper } from "@/lib/roles";
import { PublishButton, ReleaseActions } from "@/components/ReleaseActions";
import { Badge, PageHeader, Table } from "@/components/admin/ui";

export default async function AdminReleases() {
  const sup = isSuper(await requireAdmin());
  const rows = await db.select().from(releases).orderBy(desc(releases.createdAt));
  const counts = new Map((await db.select({ id: downloads.releaseId, c: sql<number>`count(*)::int` }).from(downloads).groupBy(downloads.releaseId)).map((x) => [x.id, x.c]));
  return (
    <>
      <PageHeader title="Phiên bản plugin" count={rows.length} sub={sup ? undefined : "Chỉ Super Admin được phát hành và sửa phiên bản."}>{sup && <PublishButton />}</PageHeader>
      <Table pin={sup} cols={["Phiên bản", "Ngày phát hành", "File cài đặt", { label: "Lượt tải", right: true }, "Có gì mới", "Trạng thái", ...(sup ? ["Thao tác"] : [])]} empty="Chưa phát hành bản nào.">
        {rows.map((r) => (
          <tr key={r.id}>
            <td className="font-mono text-sky">{r.version}</td><td className="text-mut whitespace-nowrap tabular-nums">{dateTimeVN(r.createdAt)}</td><td className="text-mut font-mono text-xs whitespace-nowrap">{r.fileUrl}{r.fileSize ? <div className="font-sans">{(r.fileSize / 1048576).toFixed(1).replace(".", ",")} MB</div> : null}</td>
            <td className="text-right tabular-nums">{num(counts.get(r.id) ?? 0)}</td><td className="text-mut min-w-[220px] whitespace-pre-line">{r.notesVi || "—"}</td><td><Badge tone={r.isLatest ? "ok" : r.withdrawn ? "bad" : "mut"}>{r.isLatest ? "Đang phát hành" : r.withdrawn ? "Đã thu hồi" : "Bản cũ"}</Badge></td>{sup && <td><ReleaseActions r={{ id: r.id, version: r.version, notes: r.notesVi, isLatest: r.isLatest, withdrawn: r.withdrawn }} /></td>}
          </tr>
        ))}
      </Table>
    </>
  );
}
