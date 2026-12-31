/**
 * Ai được mở đủ chức năng plugin. Đổi bằng biến môi trường FEATURE_MODE trên Vercel rồi Redeploy:
 *  - admin (mặc định): chỉ admin; mọi người khác chỉ có thư viện cửa, ghi kích thước, khung, lấy lỗ mở
 *  - paid: admin và khách đang có gói trả phí
 *  - all: tất cả
 */
export type FeatureMode = "admin" | "paid" | "all";

export function featureMode(): FeatureMode {
  const m = process.env.FEATURE_MODE;
  return m === "paid" || m === "all" ? m : "admin";
}

/** Một máy chỉ được dùng thử một lần, kể cả khi đổi tài khoản. Đặt TRIAL_GUARD=off trên Vercel để tắt. */
export const trialGuard = () => process.env.TRIAL_GUARD !== "off";
