import { headers } from "next/headers";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";

export const ACTIONS: Record<string, string> = {
  "admin.login": "Đăng nhập Admin",
  "payment.approve": "Xác nhận thanh toán",
  "payment.reject": "Từ chối thanh toán",
  "payment.refund": "Hoàn tiền",
  "license.create": "Tạo License",
  "license.extend": "Gia hạn License",
  "license.limit": "Đổi số máy của License",
  "license.lock": "Khoá License",
  "license.unlock": "Mở khoá License",
  "user.update": "Sửa thông tin người dùng",
  "user.lock": "Khoá tài khoản",
  "user.unlock": "Mở khoá tài khoản",
  "user.role": "Đổi vai trò",
  "user.reset": "Cấp link mật khẩu",
  "user.password": "Đổi mật khẩu",
  "license.revoke": "Thu hồi License",
  "license.restore": "Khôi phục License",
  "license.unbind": "Gỡ máy",
  "data.export": "Xuất dữ liệu Excel",
  "bank.done": "Xử lý khoản tiền vào",
  "release.publish": "Phát hành phiên bản",
  "release.latest": "Đổi bản đang phát hành",
  "release.update": "Sửa thông tin phiên bản",
  "release.withdraw": "Thu hồi phiên bản",
  "release.restore": "Khôi phục phiên bản",
  "plan.create": "Thêm gói sản phẩm",
  "plan.update": "Sửa gói sản phẩm",
  "brand.create": "Thêm hãng nhôm",
  "brand.update": "Sửa hãng nhôm",
  "brand.delete": "Xoá hãng nhôm",
};
export const actionLabel = (a: string) => ACTIONS[a] ?? a;

export function clientIp() {
  return headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type Db = typeof db | Tx;
export type Actor = { id: string | null; email: string };

/** Ghi nhật ký. Truyền tx để nhật ký và thao tác cùng thành công hoặc cùng huỷ. */
export async function audit(
  actor: Actor | null,
  action: string,
  o: { type?: string; id?: string; label?: string; ok?: boolean; detail?: string; email?: string } = {},
  on: Db = db,
) {
  await on.insert(auditLogs).values({
    actorId: actor?.id ?? null, actorEmail: actor?.email ?? o.email ?? null, action,
    targetType: o.type, targetId: o.id, targetLabel: o.label, ok: o.ok ?? true, detail: o.detail?.slice(0, 1000), ip: clientIp(),
  });
}
