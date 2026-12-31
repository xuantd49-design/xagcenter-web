import { NextResponse } from "next/server";
import { and, eq, gt, isNull, lt, lte, or } from "drizzle-orm";
import { db } from "@/db";
import { licenses, loginAttempts, plans, users } from "@/db/schema";
import { dateVN } from "@/lib/format";
import { flushMail, mailReady, queueMail } from "@/lib/mail";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const DAY = 864e5;

/** Vercel gọi mỗi sáng. Gọi nhiều lần cũng không gửi trùng vì mỗi mốc nhắc có một khoá riêng. */
export async function GET(req: Request) {
  const s = process.env.CRON_SECRET;
  if (s && req.headers.get("authorization") !== `Bearer ${s}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await db.delete(loginAttempts).where(lt(loginAttempts.createdAt, new Date(Date.now() - DAY)));
  if (!mailReady()) return NextResponse.json({ ok: true, mail: false });
  const now = Date.now();
  const rows = await db.select({ l: licenses, email: users.email, name: users.name, plan: plans.nameVi, code: plans.code }).from(licenses).innerJoin(users, eq(users.id, licenses.userId)).leftJoin(plans, eq(plans.id, licenses.planId))
    .where(and(eq(licenses.status, "ACTIVE"), eq(users.status, "ACTIVE"), eq(users.role, "USER"), gt(licenses.expiresAt, new Date(now)), lte(licenses.expiresAt, new Date(now + 7 * DAY)), or(isNull(plans.id), eq(plans.id, licenses.planId))));
  for (const { l, email, name, plan, code } of rows) {
    const left = l.expiresAt!.getTime() - now, last = left <= DAY, days = Math.ceil(left / DAY);
    // gói ngắn (dùng thử) vừa cấp xong thì chưa cần nhắc mốc 7 ngày
    if (!last && now - l.createdAt.getTime() < 3 * DAY) continue;
    await queueMail(db, { key: `exp${last ? 1 : 7}:${l.id}:${l.expiresAt!.getTime()}`, kind: "expiring", to: email, userId: l.userId,
      subject: last ? "Bản quyền XAGCenter hết hạn trong 24 giờ" : `Bản quyền XAGCenter còn ${days} ngày`,
      letter: { title: last ? "Bản quyền hết hạn trong 24 giờ tới" : `Bản quyền còn ${days} ngày`, lines: [`Chào ${name || email},`, code === "trial" ? "Thời gian dùng thử XAGCenter của bạn sắp hết. Mua gói để dùng tiếp, mã bản quyền giữ nguyên, không phải cài lại." : "Gia hạn trước ngày hết hạn thì số ngày còn lại được cộng dồn, mã bản quyền giữ nguyên."],
        facts: [["Mã bản quyền", l.key], ["Gói", plan ?? "—"], ["Hết hạn", dateVN(l.expiresAt)]], button: ["Gia hạn", "/pricing"] } });
  }
  return NextResponse.json({ ok: true, ...(await flushMail({ limit: 60, retry: true, budget: 40e3 })) });
}
