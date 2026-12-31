import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { users } from "@/db/schema";
import type { Db } from "@/lib/audit";

export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
/** Tạo link đặt lại mật khẩu, dùng một lần. Database chỉ lưu mã băm; link mới làm link cũ hết hiệu lực. */
export async function newResetPath(on: Db, userId: string, via: "mail" | "admin", minutes: number) {
  const token = (via === "mail" ? "m" : "a") + randomBytes(32).toString("hex");
  await on.update(users).set({ resetToken: hashToken(token), resetExpires: new Date(Date.now() + minutes * 60e3) }).where(eq(users.id, userId));
  return `/reset?token=${token}`;
}
