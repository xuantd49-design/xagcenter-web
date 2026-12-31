import { randomBytes, randomInt } from "crypto";

/** Short, URL-safe unique id (base64url, 24 chars). */
export function createId(): string {
  return randomBytes(18).toString("base64url");
}

/** Human-friendly license key: XAG-XXXX-XXXX-XXXX */
export function createLicenseKey(): string {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const grp = () => Array.from({ length: 4 }, () => a[randomInt(a.length)]).join("");
  return `XAG-${grp()}-${grp()}-${grp()}`;
}

/** Bank transfer reference, e.g. FT26XAG482913. Ngẫu nhiên để không trùng khi có đơn bị xoá. */
export function createPaymentRef(): string {
  const yy = new Date().getFullYear().toString().slice(-2);
  return `FT${yy}XAG${String(randomInt(1_000_000)).padStart(6, "0")}`;
}
