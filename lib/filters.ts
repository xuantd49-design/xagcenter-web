import { and, eq, gt, gte, ilike, isNotNull, isNull, lt, lte, or, sql } from "drizzle-orm";
import { licenses, payments, users } from "@/db/schema";
import { day, dayEnd, dayStart, like, listParams, type SP } from "@/lib/list";
import { ROLE_LABEL } from "@/lib/roles";

// Bộ lọc dùng chung cho trang danh sách và file Excel, nên file luôn đúng những gì đang lọc trên màn hình.
export const PAY_STATUS = ["PENDING", "AWAITING", "APPROVED", "REJECTED", "REFUNDED"], LIC_STATUS = ["ACTIVE", "INACTIVE", "EXPIRED", "LOCKED", "REVOKED"];

export function paymentFilter(sp: SP) {
  const { q, page, f } = listParams(sp, { status: PAY_STATUS });
  const from = day(sp, "from"), to = day(sp, "to"), s = like(q);
  return { q, page, f, from, to, where: and(
    f.status ? eq(payments.status, f.status as "PENDING") : undefined,
    from ? gte(payments.createdAt, dayStart(from)) : undefined,
    to ? lt(payments.createdAt, dayEnd(to)) : undefined,
    q ? or(ilike(payments.ref, s), ilike(payments.txnCode, s), ilike(users.email, s), ilike(users.name, s), ilike(licenses.key, s)) : undefined) };
}

export function userFilter(sp: SP) {
  const { q, page, f } = listParams(sp, { role: Object.keys(ROLE_LABEL), status: ["ACTIVE", "LOCKED"], verified: ["yes", "no"], sort: ["old", "name", "login"] }), s = like(q);
  return { q, page, f, where: and(
    f.role ? eq(users.role, f.role as "USER") : undefined, f.status ? eq(users.status, f.status) : undefined,
    f.verified === "yes" ? isNotNull(users.emailVerified) : f.verified === "no" ? isNull(users.emailVerified) : undefined,
    q ? or(ilike(users.name, s), ilike(users.email, s), eq(users.id, q)) : undefined) };
}

export function licenseFilter(sp: SP, planIds: string[]) {
  const { q, page, f } = listParams(sp, { status: LIC_STATUS, machine: ["yes", "no"], plan: planIds, sort: ["exp"] }), s = like(q), now = new Date();
  const st = f.status === "ACTIVE" ? and(eq(licenses.status, "ACTIVE"), gt(licenses.expiresAt, now))
    : f.status === "EXPIRED" ? or(eq(licenses.status, "EXPIRED"), and(eq(licenses.status, "ACTIVE"), or(isNull(licenses.expiresAt), lte(licenses.expiresAt, now))))
    : f.status ? eq(licenses.status, f.status as "REVOKED") : undefined;
  const has = sql`exists (select 1 from license_devices d where d.license_id = "licenses"."id")`;
  return { q, page, f, where: and(st, f.plan ? eq(licenses.planId, f.plan) : undefined, f.machine ? (f.machine === "yes" ? has : sql`not ${has}`) : undefined,
    q ? or(ilike(licenses.key, s), sql`exists (select 1 from license_devices d where d.license_id = "licenses"."id" and d.machine_id ilike ${s})`, ilike(users.email, s), ilike(users.name, s)) : undefined) };
}
