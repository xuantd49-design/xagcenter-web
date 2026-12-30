import { desc } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { dateVN } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminUsers() {
  const rows = await db.select().from(users).orderBy(desc(users.createdAt));
  return (
    <div>
      <h1 className="text-2xl font-extrabold mb-5">Người dùng ({rows.length})</h1>
      <div className="bg-card border border-line rounded-2xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-mut text-left border-b border-line">{["Người dùng","Email","Vai trò","Xác thực","Ngày tạo"].map(h=><th key={h} className="font-medium py-3 px-4">{h}</th>)}</tr></thead>
          <tbody>{rows.map(u=>(
            <tr key={u.id} className="border-b border-line/50">
              <td className="py-3 px-4"><b>{u.name || "—"}</b></td>
              <td className="py-3 px-4 text-mut">{u.email}</td>
              <td className="py-3 px-4">{u.role === "ADMIN" ? <span className="text-sky font-semibold">Admin</span> : "User"}</td>
              <td className="py-3 px-4">{u.emailVerified ? <span className="text-ok">✓</span> : <span className="text-mut">—</span>}</td>
              <td className="py-3 px-4 text-mut">{dateVN(u.createdAt)}</td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
