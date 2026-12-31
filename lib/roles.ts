export type Role = "USER" | "ADMIN" | "SUPER_ADMIN";
export const isAdmin = (u: { role: string }) => u.role === "ADMIN" || u.role === "SUPER_ADMIN";
export const isSuper = (u: { role: string }) => u.role === "SUPER_ADMIN";
export const ROLE_LABEL: Record<string, string> = { USER: "Khách hàng", ADMIN: "Admin", SUPER_ADMIN: "Super Admin" };
