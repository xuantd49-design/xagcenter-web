import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { PER, like } from "@/lib/list";

export type Device = { machine_id: string; license_id: string; key: string; user_id: string; name: string | null; email: string; state: "ON" | "OFF" | "DENIED"; bound_at: string | null; last_check: string | null; accounts: number; machine_name: string | null };
export const DEVICE_STATE = { ON: { text: "Đang gắn", tone: "ok" }, OFF: { text: "Đã gỡ", tone: "mut" }, DENIED: { text: "Bị từ chối", tone: "bad" } } as const;

/**
 * Mỗi dòng là một cặp máy và License. "Đang gắn" đọc thẳng từ license_devices,
 * đúng bảng mà API kích hoạt của plugin dùng, nên không bao giờ lệch nhau.
 */
export async function listDevices(o: { q?: string; state?: string; shared?: boolean; machine?: string; page: number }) {
  const base = sql`with pairs as (
      select machine_id, license_id from license_devices
      union select machine_id, license_id from device_events),
    used as (select p.machine_id, count(distinct l.user_id)::int as accounts from pairs p join licenses l on l.id = p.license_id left join license_devices d on d.license_id = p.license_id and d.machine_id = p.machine_id
      where d.machine_id is not null or exists (select 1 from device_events e where e.license_id = l.id and e.machine_id = p.machine_id and e.event = 'BIND') group by 1),
    rows as (select p.machine_id, l.id as license_id, l.key, u.id as user_id, u.name, u.email,
      case when d.machine_id is not null then 'ON' when exists (select 1 from device_events e where e.license_id = l.id and e.machine_id = p.machine_id and e.event in ('BIND','UNBIND','SELF_UNBIND')) then 'OFF' else 'DENIED' end as state,
      coalesce(d.bound_at, (select max(e.created_at) from device_events e where e.license_id = l.id and e.machine_id = p.machine_id and e.event = 'BIND')) as bound_at,
      case when d.machine_id is not null then d.last_check else (select max(e.created_at) from device_events e where e.license_id = l.id and e.machine_id = p.machine_id) end as last_check,
      coalesce(x.accounts, 0) as accounts, d.name as machine_name
      from pairs p join licenses l on l.id = p.license_id join users u on u.id = l.user_id left join license_devices d on d.license_id = p.license_id and d.machine_id = p.machine_id left join used x on x.machine_id = p.machine_id)`;
  const w: SQL[] = [sql`true`];
  if (o.machine) w.push(sql`machine_id = ${o.machine}`);
  if (o.state) w.push(sql`state = ${o.state}`);
  if (o.shared) w.push(sql`accounts > 1`);
  if (o.q) { const s = like(o.q); w.push(sql`(machine_id ilike ${s} or machine_name ilike ${s} or key ilike ${s} or email ilike ${s} or name ilike ${s})`); }
  const where = sql.join(w, sql` and `);
  const [t] = (await db.execute(sql`${base} select count(*)::int as c from rows where ${where}`)) as unknown as { c: number }[];
  const page = Math.min(o.page, Math.max(1, Math.ceil(t.c / PER)));
  const rows = (await db.execute(sql`${base} select * from rows where ${where} order by last_check desc nulls last, machine_id, license_id limit ${PER} offset ${(page - 1) * PER}`)) as unknown as Device[];
  return { total: t.c, rows: Array.from(rows) };
}
