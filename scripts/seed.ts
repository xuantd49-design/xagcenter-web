import "dotenv/config";
import { db } from "../db";
import { plans, brands, users } from "../db/schema";
import { hashPassword } from "../lib/auth";
import { eq } from "drizzle-orm";

async function main() {
  // Plans
  const planRows = [
    { code: "trial", nameVi: "Dùng thử", nameEn: "Free trial", price: 0, days: 14, order: 0 },
    { code: "monthly", nameVi: "Thuê bao Tháng", nameEn: "Monthly", price: 199000, days: 30, order: 1 },
    { code: "yearly", nameVi: "Thuê bao Năm", nameEn: "Yearly", price: 1990000, days: 365, order: 2 },
  ];
  for (const p of planRows) {
    const ex = await db.select().from(plans).where(eq(plans.code, p.code)).limit(1);
    if (!ex[0]) await db.insert(plans).values(p);
  }

  // Brands
  const brandRows = [
    { name: "Xingfa Quảng Đông", system: "Hệ 55", order: 0 },
    { name: "Xingfa Quảng Tây", system: "Hệ 55/65", order: 1 },
    { name: "PMA", system: "Cao cấp", order: 2 },
    { name: "Việt Pháp (Shalumi)", system: "Nhôm & phụ kiện", order: 3 },
    { name: "Topal", system: "Phụ kiện cửa", order: 4 },
  ];
  for (const b of brandRows) {
    const ex = await db.select().from(brands).where(eq(brands.name, b.name)).limit(1);
    if (!ex[0]) await db.insert(brands).values(b);
  }

  // Admin
  const adminEmail = "admin@xagcenter.com";
  const ex = await db.select().from(users).where(eq(users.email, adminEmail)).limit(1);
  if (!ex[0]) {
    await db.insert(users).values({
      email: adminEmail, name: "XUANTONG", role: "ADMIN",
      passwordHash: await hashPassword("admin123"), emailVerified: new Date(),
    });
    console.log("Admin created:", adminEmail, "/ admin123");
  } else console.log("Admin exists");

  console.log("Seed done.");
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
