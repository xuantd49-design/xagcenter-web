import nodemailer from "nodemailer";
import { and, eq, inArray, isNotNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { emails, users } from "@/db/schema";
import type { Db } from "@/lib/audit";

/** Địa chỉ web dùng trong thư. Không lấy từ request để không ai giả được link đặt lại mật khẩu. */
export const SITE = (process.env.SITE_URL || "https://xagcenter-web.vercel.app").replace(/\/+$/, "");
export const MAX_TRIES = 3;
export const KINDS: Record<string, string> = {
  reset: "Đặt lại mật khẩu", approved: "Xác nhận thanh toán", rejected: "Từ chối đơn", refunded: "Hoàn tiền", expiring: "Sắp hết hạn", claim: "Báo admin có đơn", bank: "Báo admin tiền vào", test: "Gửi thử",
};

const user = (process.env.MAIL_USER ?? "").trim();
const pass = (process.env.MAIL_PASS ?? "").replace(/\s+/g, ""); // Google hiện mật khẩu ứng dụng có dấu cách
export const mailReady = () => !!user && !!pass;
export const mailFrom = () => user;

const port = Number(process.env.MAIL_PORT) || 465;
const deliver = (to: string, subject: string, html: string) =>
  nodemailer.createTransport({
    host: process.env.MAIL_HOST || "smtp.gmail.com", port, secure: port === 465, requireTLS: port !== 465 && process.env.MAIL_HOST !== "127.0.0.1",
    auth: { user, pass }, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
  }).sendMail({ from: { name: "XAGCenter", address: user }, to: { name: "", address: to }, subject, html, text: html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g, "$2: $1").replace(/<[^>]+>/g, "\n").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/\n\s*\n+/g, "\n\n").trim() });

const errVi = (e: unknown) => {
  const x = e as { code?: string; responseCode?: number; message?: string };
  if (x.code === "EAUTH") return "Sai email hoặc mật khẩu ứng dụng của hộp thư gửi.";
  if (x.code === "ETIMEDOUT" || x.code === "ESOCKET" || x.code === "ECONNECTION" || x.code === "EDNS") return "Không kết nối được máy chủ gửi thư.";
  if (x.code === "EENVELOPE") return "Địa chỉ người nhận không được chấp nhận.";
  return String(x.message ?? e).slice(0, 300);
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export type Letter = { title: string; lines: string[]; facts?: [string, string][]; button?: [label: string, path: string]; foot?: string };
export function render(l: Letter) {
  return `<!doctype html><html lang="vi"><body style="margin:0;background:#eef2f8;padding:24px 12px;font-family:Segoe UI,Arial,sans-serif;color:#14233c">
<table role="presentation" width="100%" style="max-width:540px;margin:0 auto;background:#fff;border-radius:12px;border-collapse:separate"><tr><td style="padding:28px 30px">
<p style="margin:0 0 22px;font-size:20px;font-weight:700;color:#002359"><img src="${SITE}/apple-icon.png" width="36" height="36" alt="" style="vertical-align:middle;margin-right:8px">XAGCenter</p>
<h1 style="margin:0 0 14px;font-size:21px;line-height:1.35;color:#002359">${esc(l.title)}</h1>
${l.lines.map((x) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.6">${esc(x)}</p>`).join("\n")}
${l.facts ? `<table role="presentation" width="100%" style="margin:8px 0 14px;border-collapse:collapse;border-top:1px solid #dde4ef;font-size:15px">${l.facts.map(([k, v]) => `<tr><td style="padding:9px 12px 9px 0;color:#5a6a84;border-bottom:1px solid #dde4ef">${esc(k)}</td><td style="padding:9px 0;text-align:right;font-weight:600;border-bottom:1px solid #dde4ef">${esc(v)}</td></tr>`).join("")}</table>` : ""}
${l.button ? `<p style="margin:20px 0 8px"><a href="${esc(SITE + l.button[1])}" style="display:inline-block;background:#0059ff;color:#fff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 22px;border-radius:8px">${esc(l.button[0])}</a></p>` : ""}
<p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:#5a6a84">${esc(l.foot ?? "Cần hỗ trợ, gọi hoặc nhắn Zalo 0348 510 597.")}<br><a href="${SITE}/nhom-zalo" style="color:#0059ff">Vào nhóm Zalo hỗ trợ</a></p>
</td></tr></table></body></html>`;
}

/** Xếp thư vào hàng chờ, cùng giao dịch với thao tác chính. Chưa cài hộp thư thì bỏ qua để sau này không gửi dồn thư cũ. */
export async function queueMail(on: Db, m: { key: string; kind: string; to: string; userId?: string; subject: string; letter: Letter }) {
  if (!mailReady()) return;
  await on.insert(emails).values({ dedupeKey: m.key, kind: m.kind, toEmail: m.to, userId: m.userId, subject: m.subject, body: render(m.letter) }).onConflictDoNothing();
}

const STUCK = 10 * 60e3;
/** Gửi các thư đang chờ. Mỗi thư được một tiến trình giữ chỗ nên không gửi trùng. Không bao giờ làm hỏng thao tác chính. */
export async function flushMail(o: { limit?: number; retry?: boolean; budget?: number; ids?: string[] } = {}) {
  let sent = 0, failed = 0;
  if (!mailReady()) return { sent, failed };
  try {
    const stop = Date.now() + (o.budget ?? 12e3);
    for (let i = 0; i < (o.limit ?? 5) && Date.now() < stop; i++) {
      const free = or(eq(emails.status, "PENDING"), and(eq(emails.status, "SENDING"), lt(emails.triedAt, new Date(Date.now() - STUCK))), o.retry ? eq(emails.status, "FAILED") : undefined);
      const pick = db.select({ id: emails.id }).from(emails).where(and(free, isNotNull(emails.body), lt(emails.attempts, MAX_TRIES), lt(sql`coalesce(${emails.triedAt}, 'epoch')`, sql`now() - interval '1 minute'`), o.ids ? inArray(emails.id, o.ids) : undefined))
        .orderBy(emails.createdAt).limit(1).for("update", { skipLocked: true });
      const [m] = await db.update(emails).set({ status: "SENDING", triedAt: new Date(), attempts: sql`${emails.attempts} + 1` }).where(inArray(emails.id, pick)).returning();
      if (!m) break;
      try { await deliver(m.toEmail, m.subject, m.body!); await db.update(emails).set({ status: "SENT", sentAt: new Date(), error: null }).where(eq(emails.id, m.id)); sent++; }
      catch (e) { await db.update(emails).set({ status: "FAILED", error: errVi(e) }).where(eq(emails.id, m.id)); failed++; if ((e as { code?: string }).code !== "EENVELOPE") break; }
    }
  } catch (e) { console.error("flushMail", e); }
  return { sent, failed };
}

/** Gửi ngay, không lưu nội dung (link bí mật, thư thử). Trả về lỗi nếu có. */
export async function sendNow(m: { kind: string; to: string; userId?: string; subject: string; letter: Letter; ip?: string | null }) {
  const [row] = await db.insert(emails).values({ kind: m.kind, toEmail: m.to, userId: m.userId, subject: m.subject, ip: m.ip, status: "SENDING", attempts: 1, triedAt: new Date() }).returning({ id: emails.id });
  let error: string | null = null;
  try { await deliver(m.to, m.subject, render(m.letter)); } catch (e) { error = errVi(e); }
  await db.update(emails).set(error ? { status: "FAILED", error } : { status: "SENT", sentAt: new Date() }).where(eq(emails.id, row.id));
  return error;
}

/** Báo cho chủ web. */
export async function queueOwners(on: Db, m: { key: string; kind: string; subject: string; letter: Letter }) {
  if (!mailReady()) return;
  for (const u of await on.select({ id: users.id, email: users.email }).from(users).where(and(eq(users.role, "SUPER_ADMIN"), eq(users.status, "ACTIVE"))))
    await queueMail(on, { ...m, key: `${m.key}:${u.id}`, to: u.email, userId: u.id });
}
