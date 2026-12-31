import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { deviceEvents, licenses, users } from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { DEVICE_STATE, listDevices } from "@/lib/devices";
import { dateTimeVN } from "@/lib/format";
import DeviceEvents from "@/components/admin/DeviceEvents";
import { UnbindButton } from "@/components/admin/UnbindButton";
import { Badge, Card, PageHeader, Table } from "@/components/admin/ui";

export default async function DeviceDetail({ params }: { params: { machine: string } }) {
  await requireAdmin();
  let machine: string; try { machine = decodeURIComponent(params.machine); } catch { notFound(); }
  const { rows } = await listDevices({ machine, page: 1 });
  if (!rows.length) notFound();
  const ev = await db.select({ e: deviceEvents, key: licenses.key, email: users.email }).from(deviceEvents).innerJoin(licenses, eq(licenses.id, deviceEvents.licenseId)).innerJoin(users, eq(users.id, licenses.userId)).where(eq(deviceEvents.machineId, machine)).orderBy(desc(deviceEvents.createdAt)).limit(100);
  const many = rows[0].accounts > 1;
  return (
    <>
      <PageHeader title="Chi tiết thiết bị" sub={<span className="font-mono break-all">{machine}</span>} />
      {many && <p className="mb-5 text-sm bg-warn/10 text-warn rounded-lg px-4 py-3">Máy này đã kích hoạt License của {rows[0].accounts} tài khoản. Có thể khách tạo tài khoản mới để dùng thử lại.</p>}
      <div className="mb-6"><Table cols={["License", "Khách hàng", "Trạng thái", "Ngày kích hoạt", "Kiểm tra gần nhất", "Thao tác"]} empty="">
        {rows.map((d) => { const s = DEVICE_STATE[d.state]; return <tr key={d.license_id}><td><Link href={`/admin/licenses/${d.license_id}`} className="font-mono text-xs text-sky hover:underline">{d.key}</Link></td><td><Link href={`/admin/users/${d.user_id}`} className="hover:text-sky">{d.email}</Link></td><td><Badge tone={s.tone}>{s.text}</Badge></td><td className="text-mut tabular-nums">{d.bound_at ? dateTimeVN(d.bound_at) : "Chưa ghi nhận"}</td><td className="text-mut tabular-nums">{dateTimeVN(d.last_check)}</td><td>{d.state === "ON" ? <UnbindButton id={d.license_id} licKey={d.key} machineId={d.machine_id} /> : <span className="text-mut">—</span>}</td></tr>; })}
      </Table></div>
      <Card title="Lịch sử kích hoạt và gỡ máy"><DeviceEvents rows={ev.map(({ e, key, email }) => ({ ...e, label: `${key}, ${email}` }))} /></Card>
    </>
  );
}
