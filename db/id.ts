import { randomBytes } from "crypto";

/** Short, URL-safe unique id (base64url, 24 chars). */
export function createId(): string {
  return randomBytes(18).toString("base64url");
}

/** Human-friendly license key: XAG-XXXX-XXXX-XXXX */
export function createLicenseKey(): string {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const grp = () => Array.from({ length: 4 }, () => a[Math.floor(Math.random() * a.length)]).join("");
  return `XAG-${grp()}-${grp()}-${grp()}`;
}

/** Bank transfer reference, e.g. FT26XAG0001 */
export function createPaymentRef(n: number): string {
  const yy = new Date().getFullYear().toString().slice(-2);
  return `FT${yy}XAG${String(n).padStart(4, "0")}`;
}
