import { isAdmin } from "@/lib/roles";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

/** For server pages: redirect non-admins. */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isAdmin(user)) redirect("/dashboard");
  return user;
}

/** For API routes: returns user or null (caller sends 403). */
export async function getAdmin() {
  const user = await getCurrentUser();
  return user && isAdmin(user) ? user : null;
}
