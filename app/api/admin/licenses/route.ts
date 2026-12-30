import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getAdmin } from "@/lib/admin";
import { db } from "@/db";
import { licenses } from "@/db/schema";

/** Admin license actions: unbind machine, revoke, restore. */
export async function POST(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const { id, action } = (await req.json().catch(() => ({}))) as { id?: string; action?: string };
  if (!id || !action) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const lic = (await db.select().from(licenses).where(eq(licenses.id, id)).limit(1))[0];
  if (!lic) return NextResponse.json({ error: "not_found" }, { status: 404 });

  if (action === "unbind") {
    await db.update(licenses).set({ machineId: null }).where(eq(licenses.id, id));
  } else if (action === "revoke") {
    await db.update(licenses).set({ status: "REVOKED" }).where(eq(licenses.id, id));
  } else if (action === "restore") {
    const now = new Date();
    const active = lic.expiresAt && lic.expiresAt > now;
    await db.update(licenses).set({ status: active ? "ACTIVE" : "EXPIRED" }).where(eq(licenses.id, id));
  } else {
    return NextResponse.json({ error: "invalid_action" }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
