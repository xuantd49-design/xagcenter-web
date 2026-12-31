import { and, eq, gt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { loginAttempts as a } from "@/db/schema";
import { clientIp } from "@/lib/audit";

const WINDOW = 15 * 60e3;
// cùng tài khoản và cùng mạng: 8 lần; cả mạng: 40 (văn phòng nhiều người chung một địa chỉ); cả tài khoản từ mọi nơi: 60
const PAIR = 8, IP = 40, EMAIL = 60;

/** Trả về null nếu đã thử quá nhiều lần trong 15 phút. Đăng nhập đúng thì gọi clear() để xoá các lượt đã đếm. */
export async function beginLogin(email: string) {
  const ip = clientIp() ?? "", since = new Date(Date.now() - WINDOW);
  const [row] = await db.insert(a).values({ email, ip }).returning({ id: a.id });
  const [n] = await db.select({
    pair: sql<number>`count(*) filter (where ${a.email} = ${email} and ${a.ip} = ${ip})::int`,
    ip: sql<number>`count(*) filter (where ${a.ip} = ${ip})::int`,
    email: sql<number>`count(*) filter (where ${a.email} = ${email})::int`,
  }).from(a).where(and(gt(a.createdAt, since), or(eq(a.email, email), eq(a.ip, ip))));
  if (n.pair > PAIR || n.ip > IP || n.email > EMAIL) {
    await db.delete(a).where(eq(a.id, row.id)); // lượt bị chặn không tính, nên hết 15 phút là thử lại được
    return null;
  }
  return { clear: () => db.delete(a).where(and(eq(a.email, email), eq(a.ip, ip))) };
}
