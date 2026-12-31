// Chạy tự động sau khi build trên Vercel. Mỗi file trong db/upgrades chỉ chạy đúng một lần.
import { readdirSync, readFileSync } from "node:fs";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  if (process.env.VERCEL) { console.error("[db] Thiếu DATABASE_URL, dừng deploy để web cũ vẫn chạy."); process.exit(1); }
  console.log("[db] Không có DATABASE_URL, bỏ qua nâng cấp."); process.exit(0);
}
const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
try {
  await sql`CREATE TABLE IF NOT EXISTS schema_upgrades (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`;
  for (const f of readdirSync("db/upgrades").filter((x) => x.endsWith(".sql")).sort()) {
    await sql.begin(async (tx) => {
      await tx`SELECT pg_advisory_xact_lock(726001)`;
      if ((await tx`SELECT 1 FROM schema_upgrades WHERE name = ${f}`).length) return;
      await tx.unsafe(readFileSync(`db/upgrades/${f}`, "utf8"));
      await tx`INSERT INTO schema_upgrades (name) VALUES (${f})`;
      console.log("[db] đã nâng cấp", f);
    });
  }
  const seed = "$2b$10$EtziMdx8Mg..DyCbhtac/O7O5S3PnJnMz99wFpprcIxd70/wm2k2K"; // mật khẩu mặc định của tài khoản mẫu
  // Chủ hệ thống: chỉ xét tài khoản vốn đã là ADMIN và không dùng mật khẩu mặc định, chỉ khi chưa có Super Admin.
  // Có nhiều hơn một admin như vậy thì đặt biến SUPER_ADMIN_EMAIL trên Vercel để chỉ rõ.
  if (!(await sql`SELECT 1 FROM users WHERE role = 'SUPER_ADMIN' LIMIT 1`).length) {
    const want = (process.env.SUPER_ADMIN_EMAIL || "").trim().toLowerCase();
    const c = await sql`SELECT id FROM users WHERE role = 'ADMIN' AND password_hash <> ${seed} AND (${want} = '' OR email = ${want})`;
    if (c.length === 1) { await sql`UPDATE users SET role = 'SUPER_ADMIN' WHERE id = ${c[0].id}`; console.log("[db] đã đặt Super Admin"); }
    else console.log(`[db] chưa đặt Super Admin (có ${c.length} admin phù hợp), hãy đặt biến SUPER_ADMIN_EMAIL`);
  }
  // Tài khoản mẫu còn nguyên mật khẩu mặc định (ai cũng biết): khoá lại khi đã có Super Admin thật
  const lock = await sql`UPDATE users SET status = 'LOCKED', lock_reason = 'Mật khẩu mặc định' WHERE password_hash = ${seed} AND status <> 'LOCKED' AND role <> 'SUPER_ADMIN' AND EXISTS (SELECT 1 FROM users WHERE role = 'SUPER_ADMIN' AND status = 'ACTIVE') RETURNING id`;
  for (const u of lock) { await sql`DELETE FROM sessions WHERE user_id = ${u.id}`; console.log("[db] đã khoá một tài khoản mẫu"); }
  console.log("[db] database sẵn sàng");
} catch (e) {
  console.error("[db] Nâng cấp lỗi, dừng deploy để web cũ vẫn chạy:", e.message); process.exitCode = 1;
} finally { await sql.end(); }
