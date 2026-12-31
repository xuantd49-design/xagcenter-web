import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { isSuper } from "@/lib/roles";
import PlanForm from "@/components/admin/PlanForm";
import { PageHeader } from "@/components/admin/ui";

export default async function NewPlan() {
  if (!isSuper(await requireAdmin())) redirect("/admin/plans");
  return <><PageHeader title="Thêm gói sản phẩm" /><PlanForm using={0} init={{ nameVi: "", nameEn: "", price: 0, days: 30, maxDevices: 1, perks: "", order: 10, active: true, applyDevices: false }} /></>;
}
