import type { Metadata } from "next";
import { cookies } from "next/headers";
import { eq, sql } from "drizzle-orm";
import Shell from "@/components/admin/Shell";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { autopayOn } from "@/lib/autopay";
import { requireAdmin } from "@/lib/admin";
import { ROLE_LABEL } from "@/lib/roles";

export const metadata: Metadata = { title: "Quản trị XAGCenter", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const a = await requireAdmin();
  const [w] = await db.select({ c: sql<number>`count(*)::int` }).from(payments).where(eq(payments.status, "AWAITING"));
  return <Shell admin={{ name: a.name || a.email, email: a.email, role: ROLE_LABEL[a.role] }} awaiting={w.c} bank={autopayOn()} slim0={cookies().get("adm_slim")?.value === "1"}>{children}</Shell>;
}
