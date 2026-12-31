import AuthForm from "@/components/AuthForm";
import { getPlanByCode } from "@/lib/subscription";

export const dynamic = "force-dynamic";
export default async function Page() {
  const t = await getPlanByCode("trial");
  return <AuthForm mode="register" trialDays={t?.active ? t.days : undefined} />;
}
