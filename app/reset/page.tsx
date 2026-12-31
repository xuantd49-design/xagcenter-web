import type { Metadata } from "next";
import PasswordForm from "@/components/PasswordForm";
// không để link bí mật lọt sang trang khác qua referrer hay máy tìm kiếm
export const metadata: Metadata = { title: "Tạo mật khẩu mới — XAGCenter", referrer: "no-referrer", robots: { index: false, follow: false } };
export default function Page({ searchParams }: { searchParams: { token?: string | string[] } }) { return <PasswordForm mode="reset" token={String(searchParams.token ?? "")} />; }
