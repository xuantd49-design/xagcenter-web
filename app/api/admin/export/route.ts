import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { asc, desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { licenses, payments, plans, users } from "@/db/schema";
import { LIC, METHOD, PAY, licState } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { audit } from "@/lib/audit";
import { licenseFilter, paymentFilter, userFilter } from "@/lib/filters";
import { boundDevices } from "@/lib/licensing";
import { ROLE_LABEL, isSuper } from "@/lib/roles";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const MAX = 20000;
type Col = [title: string, width: number, fmt?: "money" | "date" | "int"];
const FMT = { money: '#,##0"đ"', date: "dd/mm/yyyy hh:mm", int: "#,##0" };
// Excel không có múi giờ: dời sang giờ Việt Nam để số hiện đúng như trên web
const vn = (d: Date | null) => (d ? new Date(d.getTime() + 7 * 36e5) : null);

function sheet(wb: ExcelJS.Workbook, name: string, cols: Col[], rows: unknown[][]) {
  const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = cols.map(([header, width, f]) => ({ header, width, style: f ? { numFmt: FMT[f] } : {} }));
  ws.addRows(rows);
  const h = ws.getRow(1); h.font = { bold: true, color: { argb: "FFFFFFFF" } }; h.height = 22; h.alignment = { vertical: "middle" };
  h.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF002359" } }; c.numFmt = "General"; });
  if (rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: rows.length + 1, column: cols.length } };
  return ws;
}

export async function GET(req: Request) {
  const me = await getAdmin();
  if (!me || !isSuper(me)) return NextResponse.json({ error: "Chỉ Super Admin được xuất dữ liệu." }, { status: 403 });
  const sp = Object.fromEntries(new URL(req.url).searchParams), type = sp.type, wb = new ExcelJS.Workbook();
  let n = 0, label = "";

  if (type === "payments") {
    const by = alias(users, "by_user");
    const rows = await db.select({ p: payments, plan: plans.nameVi, days: plans.days, name: users.name, email: users.email, key: licenses.key, by: by.email }).from(payments)
      .leftJoin(plans, eq(plans.id, payments.planId)).leftJoin(users, eq(users.id, payments.userId)).leftJoin(licenses, eq(licenses.id, payments.licenseId)).leftJoin(by, eq(by.id, payments.processedBy))
      .where(paymentFilter(sp).where).orderBy(desc(payments.createdAt), desc(payments.id)).limit(MAX);
    n = rows.length; label = "Đơn hàng";
    sheet(wb, "Đơn hàng", [["Mã đơn", 17], ["Trạng thái", 17], ["Khách hàng", 24], ["Email", 28], ["Gói", 20], ["Số ngày", 9, "int"], ["Số tiền", 14, "money"], ["Phương thức", 14], ["Mã giao dịch", 20], ["Ngày tạo", 17, "date"], ["Khách báo chuyển", 17, "date"], ["Ngày xác nhận", 17, "date"], ["Mã bản quyền", 22], ["Người xử lý", 26], ["Ghi chú", 34]],
      rows.map(({ p, plan, days, name, email, key, by }) => [p.ref, PAY[p.status].text, name, email, plan, p.grantedDays ?? p.orderDays ?? days, p.amount, METHOD[p.method] ?? p.method, p.txnCode, vn(p.createdAt), vn(p.claimedAt), vn(p.approvedAt), key, by, p.note]));
    // tổng theo tháng xác nhận, giờ Việt Nam; công thức tính thẳng từ trang Đơn hàng nên sửa số bên kia là đổi theo
    const months = Array.from(new Set(rows.filter((r) => r.p.status === "APPROVED" && r.p.approvedAt).map((r) => vn(r.p.approvedAt)!.toISOString().slice(0, 7)))).sort();
    const last = Math.max(2, n + 1), R = (c: string) => `'Đơn hàng'!$${c}$2:$${c}$${last}`;
    const ws = sheet(wb, "Doanh thu theo tháng", [["Tháng", 14], ["Số đơn đã xác nhận", 21, "int"], ["Doanh thu", 18, "money"]], []);
    months.forEach((m, i) => {
      const [y, mo] = m.split("-").map(Number), cond = `${R("B")},"${PAY.APPROVED.text}",${R("L")},">="&DATE(${y},${mo},1),${R("L")},"<"&DATE(${y},${mo + 1},1)`;
      const hit = rows.filter((r) => r.p.status === "APPROVED" && r.p.approvedAt && vn(r.p.approvedAt)!.toISOString().startsWith(m));
      ws.addRow([`${String(mo).padStart(2, "0")}/${y}`, { formula: `COUNTIFS(${cond})`, result: hit.length }, { formula: `SUMIFS(${R("G")},${cond})`, result: hit.reduce((a, r) => a + r.p.amount, 0) }]);
      if (i === months.length - 1) {
        const ok = rows.filter((r) => r.p.status === "APPROVED" && r.p.approvedAt), t = ws.addRow(["Tổng", { formula: `SUM(B2:B${i + 2})`, result: ok.length }, { formula: `SUM(C2:C${i + 2})`, result: ok.reduce((a, r) => a + r.p.amount, 0) }]);
        t.font = { bold: true }; t.eachCell((c) => { c.border = { top: { style: "thin" } }; });
      }
    });
  } else if (type === "users") {
    const rows = await db.select({ name: users.name, email: users.email, role: users.role, status: users.status, ev: users.emailVerified, at: users.createdAt, last: users.lastLoginAt,
      lic: sql<number>`(select count(*)::int from licenses l where l.user_id = "users"."id")`, paid: sql<number>`(select coalesce(sum(p.amount), 0)::int from payments p where p.user_id = "users"."id" and p.status = 'APPROVED')` })
      .from(users).where(userFilter(sp).where).orderBy(desc(users.createdAt), desc(users.id)).limit(MAX);
    n = rows.length; label = "Khách hàng";
    sheet(wb, "Khách hàng", [["Họ tên", 26], ["Email", 32], ["Vai trò", 14], ["Trạng thái", 14], ["Xác thực email", 15], ["Số License", 11, "int"], ["Đã thanh toán", 16, "money"], ["Ngày đăng ký", 17, "date"], ["Đăng nhập gần nhất", 19, "date"]],
      rows.map((u) => [u.name, u.email, ROLE_LABEL[u.role], u.status === "LOCKED" ? "Đang khoá" : "Hoạt động", u.ev ? "Đã xác thực" : "Chưa", u.lic, Number(u.paid), vn(u.at), vn(u.last)]));
  } else if (type === "licenses") {
    const ids = (await db.select({ id: plans.id }).from(plans)).map((p) => p.id), { where, f } = licenseFilter(sp, ids);
    const rows = await db.select({ l: licenses, email: users.email, name: users.name, plan: plans.nameVi }).from(licenses).leftJoin(plans, eq(plans.id, licenses.planId)).leftJoin(users, eq(users.id, licenses.userId)).where(where).orderBy(f.sort ? asc(licenses.expiresAt) : desc(licenses.createdAt), desc(licenses.id)).limit(MAX);
    const bound = new Map<string, string[]>();
    for (let i = 0; i < rows.length; i += 1000) for (const [k, v] of Array.from(await boundDevices(rows.slice(i, i + 1000).map((r) => r.l.id)))) bound.set(k, v.map((d) => d.name ?? d.machineId));
    n = rows.length; label = "Bản quyền";
    sheet(wb, "Bản quyền", [["Mã bản quyền", 22], ["Trạng thái", 16], ["Khách hàng", 24], ["Email", 30], ["Gói", 20], ["Ngày cấp", 17, "date"], ["Hết hạn", 17, "date"], ["Số máy cho phép", 16, "int"], ["Số máy đang gắn", 16, "int"], ["Máy đang gắn", 40], ["Kiểm tra gần nhất", 18, "date"]],
      rows.map(({ l, email, name, plan }) => { const m = bound.get(l.id) ?? []; return [l.key, LIC[licState(l)].text, name, email, plan, vn(l.createdAt), vn(l.expiresAt), l.maxDevices, m.length, m.join(", "), vn(l.lastCheck)]; }));
  } else return NextResponse.json({ error: "Loại dữ liệu không hợp lệ." }, { status: 400 });

  await audit(me, "data.export", { type: "export", label, detail: `${n} dòng${n === MAX ? ` (chạm mức tối đa ${MAX})` : ""}` });
  const d = vn(new Date())!.toISOString().slice(0, 10), file = { payments: "Don hang", users: "Khach hang", licenses: "Ban quyen" }[type];
  return new Response(await wb.xlsx.writeBuffer(), { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": `attachment; filename="XAGCenter ${file} ${d}.xlsx"`, "cache-control": "no-store" } });
}
