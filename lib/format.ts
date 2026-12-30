export const vnd = (n: number) => new Intl.NumberFormat("vi-VN").format(n) + "đ";
export const num = (n: number) => new Intl.NumberFormat("vi-VN").format(n);
export const dateVN = (d: Date | string | null | undefined) =>
  d ? new Date(d).toLocaleDateString("vi-VN") : "—";
export const dateTimeVN = (d: Date | string | null | undefined) =>
  d ? new Date(d).toLocaleString("vi-VN", { hour12: false }) : "—";
