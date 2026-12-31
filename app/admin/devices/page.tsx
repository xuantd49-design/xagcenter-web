import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { DEVICE_STATE, listDevices } from "@/lib/devices";
import { dateTimeVN } from "@/lib/format";
import { listParams, pager, type SP } from "@/lib/list";
import FilterBar from "@/components/admin/FilterBar";
import { UnbindButton } from "@/components/admin/UnbindButton";
import { Badge, PageHeader, Pagination, Table } from "@/components/admin/ui";

export default async function Devices({ searchParams: sp }: { searchParams: SP }) {
  await requireAdmin();
  const { q, page, f } = listParams(sp, { state: Object.keys(DEVICE_STATE), shared: ["1"] });
  const { total, rows } = await listDevices({ q, page, state: f.state, shared: !!f.shared });
  return (
    <>
      <PageHeader title="Thiết bị" count={total} sub="Máy đã hoặc đang dùng License. Trạng thái lấy trực tiếp từ hệ thống kích hoạt của plugin." />
      <FilterBar placeholder="Tìm Machine ID, mã key, khách hàng" tabs={{ name: "state", options: Object.entries(DEVICE_STATE).map(([k, v]) => [k, v.text]) }} selects={[{ name: "shared", label: "Tài khoản", first: "Mọi máy", options: [["1", "Máy dùng nhiều tài khoản"]] }]} />
      <Table pin cols={["Machine ID", "Trạng thái", "Khách hàng", "License", "Ngày kích hoạt", "Kiểm tra gần nhất", { label: "Số tài khoản", right: true }, "Thao tác"]} empty={q || f.state || f.shared ? "Không có máy nào khớp bộ lọc." : "Chưa có máy nào kích hoạt."}>
        {rows.map((d) => { const s = DEVICE_STATE[d.state]; return (
          <tr key={d.machine_id + d.license_id}>
            <td><Link href={`/admin/devices/${encodeURIComponent(d.machine_id)}`} title={d.machine_id} className="font-mono text-xs text-sky hover:underline block max-w-[190px] truncate">{d.machine_id}</Link>{d.machine_name && <div className="text-xs mt-0.5">{d.machine_name}</div>}</td>
            <td><Badge tone={s.tone}>{s.text}</Badge></td>
            <td><Link href={`/admin/users/${d.user_id}`} className="font-semibold hover:text-sky">{d.name || "—"}</Link><div className="text-mut text-xs">{d.email}</div></td>
            <td><Link href={`/admin/licenses/${d.license_id}`} className="font-mono text-xs text-sky hover:underline whitespace-nowrap">{d.key}</Link></td>
            <td className="text-mut whitespace-nowrap tabular-nums">{d.bound_at ? dateTimeVN(d.bound_at) : "Chưa ghi nhận"}</td><td className="text-mut whitespace-nowrap tabular-nums">{dateTimeVN(d.last_check)}</td>
            <td className={`text-right tabular-nums ${d.accounts > 1 ? "text-warn font-bold" : ""}`}>{d.accounts}</td>
            <td>{d.state === "ON" ? <UnbindButton id={d.license_id} licKey={d.key} machineId={d.machine_id} /> : <span className="text-mut">—</span>}</td>
          </tr>); })}
      </Table>
      <Pagination {...pager("/admin/devices", sp, total, page)} />
    </>
  );
}
