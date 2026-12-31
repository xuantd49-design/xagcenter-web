import { sql } from "drizzle-orm";
import { db } from "@/db";

export type AdminStats = { visits: number; downloads: number; users: number; revenue: number; licenses: number; active: number; expiring: number; waiting: number };

/** Một câu truy vấn cho mọi chỉ số tổng quan. */
export async function getAdminStats(): Promise<AdminStats> {
  const [r] = await db.execute(sql`select
    (select count(*) from visits)::int as visits, (select count(*) from downloads)::int as downloads, (select count(*) from users)::int as users,
    (select coalesce(sum(amount),0) from payments where status='APPROVED')::float8 as revenue,
    (select count(*) from licenses)::int as licenses,
    (select count(*) from licenses where status='ACTIVE' and expires_at > now())::int as active,
    (select count(*) from licenses where status='ACTIVE' and expires_at > now() and expires_at <= now() + interval '7 days')::int as expiring,
    (select count(*) from payments where status in ('PENDING','AWAITING'))::int as waiting`);
  return r as unknown as AdminStats;
}
