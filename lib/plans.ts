import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { licenses, payments, plans } from "@/db/schema";
import { Stop, runAction } from "@/lib/action";
import { audit, type Actor, type Db } from "@/lib/audit";
import { featureMode } from "@/lib/features";
import { vnd } from "@/lib/format";

export type Plan = typeof plans.$inferSelect;
export type PlanInput = { nameVi: string; nameEn: string; price: number; days: number; maxDevices: number; perks: string; order: number; active: boolean; applyDevices: boolean };

export const period = (days: number) => (days === 30 ? "/ tháng" : days === 365 ? "/ năm" : `/ ${days} ngày`);

const BASIC = ["Thư viện cửa mẫu", "Ghi kích thước, khung bản vẽ, lấy lỗ mở"];
/** Quyền lợi hiện ở trang giá: dùng nội dung admin nhập, để trống thì tự lấy theo chức năng đang mở. */
export function perksOf(p: Plan, monthly?: Plan): string[] {
  const own = (p.perks ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
  const dev = `${p.maxDevices} máy mỗi License`;
  if (own.length) return [...own, dev];
  const mode = featureMode(), trial = p.code === "trial";
  const save = monthly?.days === 30 && p.days >= 360 && p.days <= 366 ? monthly.price * 12 - p.price : 0;
  return [
    ...(trial ? [`Dùng trong ${p.days} ngày`] : []), ...(save > 0 ? [`Rẻ hơn ${vnd(save)} so với mua 12 tháng`] : []),
    ...(mode === "all" || (mode === "paid" && !trial) ? ["Toàn bộ tính năng"] : BASIC),
    ...(trial ? ["Không cần thẻ"] : ["Cập nhật liên tục", "Hỗ trợ ưu tiên"]), dev,
  ];
}

/** So sánh với bản đang chạy và nêu rõ ảnh hưởng tới License, đơn hàng hiện có. */
export async function planImpact(old: Plan, n: PlanInput, on: Db = db) {
  const live = and(eq(licenses.planId, old.id), eq(licenses.status, "ACTIVE"), sql`${licenses.expiresAt} > now()`);
  const [l] = await on.select({ c: sql<number>`count(*)::int`, over: sql<number>`count(*) filter (where (select count(*) from license_devices d where d.license_id = "licenses"."id") > ${n.maxDevices})::int` }).from(licenses).where(live);
  const [o] = await on.select({ c: sql<number>`count(*)::int` }).from(payments).where(and(eq(payments.planId, old.id), inArray(payments.status, ["PENDING", "AWAITING"])));
  const ch: { text: string; effect: string }[] = [];
  const add = (label: string, a: string, b: string, effect: string) => { if (a !== b) ch.push({ text: `${label}: ${a || "(trống)"} thành ${b || "(trống)"}`, effect }); };
  add("Tên", old.nameVi, n.nameVi, "Đổi tên ở mọi nơi, kể cả đơn cũ."); add("Tên tiếng Anh", old.nameEn, n.nameEn, "Chỉ đổi tên hiển thị.");
  add("Giá", vnd(old.price), vnd(n.price), `Chỉ áp dụng cho đơn mới. ${o.c} đơn đang chờ giữ giá cũ.`);
  add("Thời hạn", `${old.days} ngày`, `${n.days} ngày`, old.code === "trial" ? `Áp dụng cho tài khoản đăng ký mới. ${l.c} License đang dùng thử giữ nguyên ngày hết hạn.` : `${l.c} License đang dùng giữ nguyên ngày hết hạn. ${o.c} đơn đang chờ vẫn được cộng ${old.days} ngày.`);
  if (old.maxDevices !== n.maxDevices) add("Giới hạn thiết bị", `${old.maxDevices} máy`, `${n.maxDevices} máy`, n.applyDevices
    ? `Áp dụng ngay cho ${l.c} License đang dùng.${l.over ? ` ${l.over} License đang gắn nhiều hơn mức mới: máy đang gắn không bị gỡ nhưng không gắn thêm được.` : ""}`
    : `Chỉ áp dụng cho License cấp sau này. ${l.c} License đang dùng giữ nguyên.`);
  add("Quyền lợi", (old.perks ?? "").trim().split("\n").join(", "), n.perks.trim().split("\n").join(", "), "Chỉ đổi nội dung ở trang giá.");
  add("Thứ tự", String(old.order), String(n.order), "Chỉ đổi vị trí ở trang giá.");
  add("Trạng thái", old.active ? "Đang bán" : "Ngừng bán", n.active ? "Đang bán" : "Ngừng bán", n.active ? "Gói hiện lại ở trang giá." : old.code === "trial" ? "Tài khoản đăng ký mới sẽ không có License dùng thử." : `Gói ẩn khỏi trang giá. ${l.c} License đang dùng không bị ảnh hưởng, ${o.c} đơn đang chờ vẫn duyệt được.`);
  return ch;
}

export const savePlan = (actor: Actor, id: string, n: PlanInput) => runAction(actor, "plan.update", { type: "plan", id, label: n.nameVi }, async (tx) => {
  const old = (await tx.select().from(plans).where(eq(plans.id, id)).for("update"))[0];
  if (!old) throw new Stop("Không tìm thấy gói.");
  if (old.code === "trial" && n.price !== 0) throw new Stop("Gói dùng thử phải có giá 0đ.");
  if (old.code !== "trial" && n.price < 1000) throw new Stop("Giá gói bán phải từ 1.000đ.");
  const ch = await planImpact(old, n, tx);
  if (!ch.length) throw new Stop("Chưa có gì thay đổi.");
  const { applyDevices, ...v } = n;
  await tx.update(plans).set({ ...v, perks: v.perks.trim() || null }).where(eq(plans.id, id));
  if (applyDevices && old.maxDevices !== n.maxDevices) await tx.update(licenses).set({ maxDevices: n.maxDevices }).where(and(eq(licenses.planId, id), ne(licenses.status, "REVOKED")));
  await audit(actor, "plan.update", { type: "plan", id, label: old.code, detail: ch.map((c) => c.text).join(". ") + (applyDevices && old.maxDevices !== n.maxDevices ? ". Áp dụng số máy cho License hiện có" : "") }, tx);
  return `Đã lưu gói ${n.nameVi}.`;
});

export const createPlan = (actor: Actor, code: string, n: PlanInput) => runAction(actor, "plan.create", { type: "plan", label: code }, async (tx) => {
  if (n.price < 1000) throw new Stop("Giá gói bán phải từ 1.000đ.");
  const { applyDevices: _, ...v } = n; void _;
  const [p] = await tx.insert(plans).values({ ...v, code, perks: v.perks.trim() || null }).returning();
  await audit(actor, "plan.create", { type: "plan", id: p.id, label: code, detail: `${n.nameVi}, ${vnd(n.price)}, ${n.days} ngày, ${n.maxDevices} máy` }, tx);
  return `Đã thêm gói ${n.nameVi}.`;
}, { plans_code: "Mã sản phẩm này đã tồn tại." });
