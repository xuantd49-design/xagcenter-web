import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { licenses, users } from "@/db/schema";
import { dateVN } from "@/lib/format";
import LicenseActions from "@/components/LicenseActions";

export const dynamic = "force-dynamic";
const LABEL: Record<string,string> = { ACTIVE:"Hợp lệ", INACTIVE:"Chưa KH", EXPIRED:"Hết hạn", REVOKED:"Thu hồi" };

export default async function AdminLicenses() {
  const rows = await db.select({ id:licenses.id, key:licenses.key, machineId:licenses.machineId, status:licenses.status, expiresAt:licenses.expiresAt, checks:licenses.checks, email:users.email, name:users.name })
    .from(licenses).leftJoin(users, eq(users.id, licenses.userId)).orderBy(desc(licenses.createdAt));
  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-5">Bản quyền ({rows.length})</h1>
      <div className="bg-card border border-line rounded-2xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-mut text-left border-b border-line">{["Mã key","Người dùng","Máy","Kiểm tra","Hết hạn","Trạng thái","Thao tác"].map(h=><th key={h} className="font-medium py-3 px-4">{h}</th>)}</tr></thead>
          <tbody>{rows.map(l=>(
            <tr key={l.id} className="border-b border-line/50">
              <td className="py-3 px-4 font-mono text-xs text-sky">{l.key}</td>
              <td className="py-3 px-4">{l.name || l.email}</td>
              <td className="py-3 px-4 font-mono text-xs text-mut">{l.machineId || "chưa gắn"}</td>
              <td className="py-3 px-4 text-mut">{l.checks}</td>
              <td className="py-3 px-4 text-mut">{dateVN(l.expiresAt)}</td>
              <td className="py-3 px-4">{LABEL[l.status] ?? l.status}</td>
              <td className="py-3 px-4"><LicenseActions id={l.id} status={l.status} hasMachine={!!l.machineId} /></td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
