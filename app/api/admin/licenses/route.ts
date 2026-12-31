import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getAdmin } from "@/lib/admin";
import { audit, clientIp } from "@/lib/audit";
import { db } from "@/db";
import { deviceEvents, licenses } from "@/db/schema";

/** Admin license actions: unbind machine, revoke, restore. */
export async function POST(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Bạn không có quyền." }, { status: 403 });
  const { id, action, reason } = (await req.json().catch(() => ({}))) as { id?: string; action?: string; reason?: string };
  if (!id || !["unbind", "revoke", "restore"].includes(action ?? "")) return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
  const why = String(reason ?? "").trim().slice(0, 500);

  return db.transaction(async (tx) => {
    const lic = (await tx.select().from(licenses).where(eq(licenses.id, id)).for("update"))[0];
    if (!lic) return NextResponse.json({ error: "Không tìm thấy License." }, { status: 404 });
    const t = { type: "license", id, label: lic.key };

    if (action === "unbind") {
      if (!lic.machineId) return NextResponse.json({ error: "License này chưa gắn máy nào." }, { status: 409 });
      await tx.update(licenses).set({ machineId: null }).where(eq(licenses.id, id));
      await tx.insert(deviceEvents).values({ licenseId: id, machineId: lic.machineId, event: "UNBIND", ip: clientIp() });
      await audit(admin, "license.unbind", { ...t, detail: `Máy ${lic.machineId}` }, tx);
      return NextResponse.json({ ok: true, message: `Đã gỡ máy khỏi ${lic.key}. Khách kích hoạt lại được trên máy khác.` });
    }
    if (action === "revoke") {
      if (lic.status === "REVOKED") return NextResponse.json({ error: "License này đã bị thu hồi rồi." }, { status: 409 });
      await tx.update(licenses).set({ status: "REVOKED" }).where(eq(licenses.id, id));
      await audit(admin, "license.revoke", { ...t, detail: why }, tx);
      return NextResponse.json({ ok: true, message: `Đã thu hồi ${lic.key}.` });
    }
    if (lic.status !== "REVOKED") return NextResponse.json({ error: "License này không bị thu hồi." }, { status: 409 });
    await tx.update(licenses).set({ status: lic.expiresAt && lic.expiresAt > new Date() ? "ACTIVE" : "EXPIRED" }).where(eq(licenses.id, id));
    await audit(admin, "license.restore", t, tx);
    return NextResponse.json({ ok: true, message: `Đã khôi phục ${lic.key}.` });
  });
}
