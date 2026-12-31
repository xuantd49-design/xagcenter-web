const TZ = "Asia/Ho_Chi_Minh";
export const vnd = (n: number) => new Intl.NumberFormat("vi-VN").format(n) + "đ";
export const num = (n: number) => new Intl.NumberFormat("vi-VN").format(n);
export const dateVN = (d: Date | string | null | undefined) =>
  d ? new Date(d).toLocaleDateString("vi-VN", { timeZone: TZ }) : "—";
export const dateTimeVN = (d: Date | string | null | undefined) =>
  d ? new Date(d).toLocaleString("vi-VN", { hour12: false, timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
