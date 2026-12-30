import { asc } from "drizzle-orm";
import { db } from "@/db";
import { brands } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function AdminCatalog() {
  const rows = await db.select().from(brands).orderBy(asc(brands.order));
  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-extrabold">Catalogue hãng nhôm ({rows.length})</h1>
        <span className="text-xs text-mut border border-line rounded-lg px-3 py-2">Thêm/sửa hãng — hoàn thiện ở bước sau</span>
      </div>
      <div className="bg-card border border-line rounded-2xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-mut text-left border-b border-line">{["Hãng","Hệ / loại","File catalogue","Điện thoại","Địa chỉ"].map(h=><th key={h} className="font-medium py-3 px-4">{h}</th>)}</tr></thead>
          <tbody>{rows.map(b=>(
            <tr key={b.id} className="border-b border-line/50">
              <td className="py-3 px-4"><b>{b.name}</b></td>
              <td className="py-3 px-4 text-mut">{b.system || "—"}</td>
              <td className="py-3 px-4 text-sky text-xs font-mono">{b.catalogUrl || "chưa có"}</td>
              <td className="py-3 px-4 text-mut">{b.phone || "—"}</td>
              <td className="py-3 px-4 text-mut">{b.address || "—"}</td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
