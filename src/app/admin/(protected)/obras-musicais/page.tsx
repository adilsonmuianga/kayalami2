import { getIdentity } from "@/lib/auth";
import { AdminMusicalWorks } from "@/components/admin/admin-musical-works";
import { redirect } from "next/navigation";

export const metadata = { title: "Repertório & Obras Musicais | Administração KAYALAMI" };

export default async function AdminMusicalWorksPage() {
  const identity = await getIdentity();
  if (!identity || !identity.isStaff) {
    redirect("/admin/login");
  }

  return <AdminMusicalWorks roles={identity.roles} />;
}
