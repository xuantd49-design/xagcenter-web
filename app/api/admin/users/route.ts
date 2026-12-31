import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { Stop, runAction } from "@/lib/action";
import { getAdmin } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { SITE } from "@/lib/mail";
import { newResetPath } from "@/lib/reset";
import { ROLE_LABEL, isSuper } from "@/lib/roles";

const id = z.string().min(1);
const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("update"), id, name: z.string().trim().min(1, "Nhập họ tên.").max(100), email: z.string().trim().toLowerCase().email("Email không hợp lệ.").max(200) }),
  z.object({ action: z.literal("lock"), id, reason: z.string().trim().min(3, "Nhập lý do (ít nhất 3 ký tự).").max(500) }),
  z.object({ action: z.literal("unlock"), id }),
  z.object({ action: z.literal("reset"), id }),
  z.object({ action: z.literal("role"), id, role: z.enum(["USER", "ADMIN"], "Vai trò không hợp lệ.") }),
]);

export async function POST(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Bạn không có quyền." }, { status: 403 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." }, { status: 400 });
  const d = p.data, act = `user.${d.action}`;

  let link: string | undefined;
  const target = async () => ({ type: "user", id: d.id, label: (await db.select({ e: users.email }).from(users).where(eq(users.id, d.id)).limit(1))[0]?.e });
  const r = await runAction(admin, act, target, async (tx) => {
    const u = (await tx.select().from(users).where(eq(users.id, d.id)).for("update"))[0];
    if (!u) throw new Stop("Không tìm thấy người dùng.");
    const self = u.id === admin.id;
    // Admin thường chỉ thao tác trên khách hàng; không ai đụng được vào Super Admin khác
    if (!self && u.role === "SUPER_ADMIN") throw new Stop("Không thể thay đổi tài khoản Super Admin.");
    if (!self && u.role === "ADMIN" && !isSuper(admin)) throw new Stop("Chỉ Super Admin được thay đổi tài khoản Admin.");
    const log = (detail?: string) => audit(admin, act, { type: "user", id: u.id, label: u.email, detail }, tx);

    if (d.action === "update") {
      if (d.name === (u.name ?? "") && d.email === u.email) throw new Stop("Chưa có gì thay đổi.");
      await tx.update(users).set({ name: d.name, email: d.email, ...(d.email !== u.email ? { emailVerified: null } : {}) }).where(eq(users.id, u.id));
      await log([d.name !== (u.name ?? "") && `Tên: ${u.name ?? "(trống)"} thành ${d.name}`, d.email !== u.email && `Email: ${u.email} thành ${d.email}`].filter(Boolean).join(". "));
      return "Đã lưu thông tin người dùng.";
    }
    if (d.action === "reset") {
      if (self) throw new Stop("Dùng mục Đổi mật khẩu trong trang tài khoản của bạn.");
      if (u.status === "LOCKED") throw new Stop("Tài khoản đang bị khoá. Mở khoá trước.");
      link = SITE + (await newResetPath(tx, u.id, "admin", 24 * 60));
      await log("Hiệu lực 24 giờ");
      return `Đã tạo link cho ${u.email}.`;
    }
    if (self) throw new Stop("Không thể tự khoá hay đổi vai trò của chính mình.");
    if (d.action === "lock") {
      if (u.status === "LOCKED") throw new Stop("Tài khoản này đang bị khoá rồi.");
      await tx.update(users).set({ status: "LOCKED", lockReason: d.reason }).where(eq(users.id, u.id));
      await tx.delete(sessions).where(eq(sessions.userId, u.id));
      await log(d.reason);
      return `Đã khoá ${u.email}.`;
    }
    if (d.action === "unlock") {
      if (u.status !== "LOCKED") throw new Stop("Tài khoản này không bị khoá.");
      await tx.update(users).set({ status: "ACTIVE", lockReason: null }).where(eq(users.id, u.id));
      await log();
      return `Đã mở khoá ${u.email}.`;
    }
    if (!isSuper(admin)) throw new Stop("Chỉ Super Admin được đổi vai trò.");
    if (u.role === d.role) throw new Stop("Người này đang có đúng vai trò đó.");
    await tx.update(users).set({ role: d.role }).where(eq(users.id, u.id));
    await log(`${ROLE_LABEL[u.role]} thành ${ROLE_LABEL[d.role]}`);
    return `${u.email} giờ là ${ROLE_LABEL[d.role]}.`;
  }, { users_email: "Email này đã có tài khoản khác dùng." });
  return r.ok ? NextResponse.json({ ok: true, message: r.message, link }) : NextResponse.json({ error: r.reason }, { status: 409 });
}
