import { redirect } from "next/navigation";
import PasswordForm from "@/components/PasswordForm";
import { getCurrentUser } from "@/lib/auth";
export const metadata = { title: "Đổi mật khẩu — XAGCenter" };
export default async function Page() { if (!(await getCurrentUser())) redirect("/login"); return <PasswordForm mode="change" />; }
