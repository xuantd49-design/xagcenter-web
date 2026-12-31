import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";

export const RANGES = { "7": "7 ngày", "30": "30 ngày", "90": "90 ngày", "365": "12 tháng" } as const;
export type Range = keyof typeof RANGES;
const TZ = sql.raw("'Asia/Ho_Chi_Minh'");
type Row<T> = T[];
const q = async <T,>(s: SQL) => Array.from((await db.execute(s)) as unknown as Row<T>);

export type Period = { now: number; prev: number; all: number };
export type Bucket = { from: string; to: string; revenue: number; users: number };

/** Mọi con số của trang Tổng quan. Ngày tính theo giờ Việt Nam, kỳ trước là khoảng liền kề cùng độ dài. */
export async function getAdminStats(range: Range) {
  const n = Number(range), unit = n <= 31 ? "day" : n <= 90 ? "week" : "month";
  const start = sql`((date_trunc('day', now() at time zone ${TZ}) - make_interval(days => ${n - 1})) at time zone ${TZ})`;
  const part = (table: string, at: string, val: string, cond = "true") => sql`select
      coalesce(${sql.raw(val)} filter (where ${sql.raw(at)} >= ${start}), 0)::float8 as now,
      coalesce(${sql.raw(val)} filter (where ${sql.raw(at)} < ${start} and ${sql.raw(at)} >= ${start} - make_interval(days => ${n})), 0)::float8 as prev,
      coalesce(${sql.raw(val)}, 0)::float8 as "all" from ${sql.raw(table)} where ${sql.raw(cond)}`;
  const [revenue] = await q<Period>(part("payments", "approved_at", "sum(amount)", "status = 'APPROVED'"));
  const [users] = await q<Period>(part("users", "created_at", "count(*)"));
  const [visits] = await q<Period>(part("visits", "created_at", "count(*)"));
  const [downloads] = await q<Period>(part("downloads", "created_at", "count(*)"));
  const [lic] = await q<{ total: number; active: number; expiring: number; expired: number; locked: number; revoked: number; inactive: number; waiting: number }>(sql`select count(*)::int as total,
      count(*) filter (where status = 'ACTIVE' and expires_at > now())::int as active,
      count(*) filter (where status = 'ACTIVE' and expires_at > now() and expires_at <= now() + interval '7 days')::int as expiring,
      count(*) filter (where status = 'EXPIRED' or (status = 'ACTIVE' and (expires_at is null or expires_at <= now())))::int as expired,
      count(*) filter (where status = 'LOCKED')::int as locked, count(*) filter (where status = 'REVOKED')::int as revoked, count(*) filter (where status = 'INACTIVE')::int as inactive,
      (select count(*) from payments where status in ('PENDING','AWAITING'))::int as waiting from licenses`);
  const step = sql.raw(`'1 ${unit}'::interval`), u = sql.raw(`'${unit}'`);
  const series = await q<Bucket>(sql`with r as (select date_trunc('day', now() at time zone ${TZ}) - make_interval(days => ${n - 1}) as a, date_trunc('day', now() at time zone ${TZ}) as z),
      b as (select g as s, greatest(g, r.a) as f, least(g + ${step} - interval '1 day', r.z) as t from r, generate_series(date_trunc(${u}, r.a), r.z, ${step}) g)
    select to_char(b.f, 'YYYY-MM-DD') as "from", to_char(b.t, 'YYYY-MM-DD') as "to",
      (select coalesce(sum(amount), 0) from payments where status = 'APPROVED' and approved_at at time zone ${TZ} >= b.f and approved_at at time zone ${TZ} < b.t + interval '1 day')::float8 as revenue,
      (select count(*) from users where created_at at time zone ${TZ} >= b.f and created_at at time zone ${TZ} < b.t + interval '1 day')::int as users
    from b order by b.s`);
  return { revenue, users, visits, downloads, lic, series, unit: unit as "day" | "week" | "month" };
}
