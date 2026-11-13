import { redirect } from "next/navigation";
import { getIdentity } from "@/lib/auth";
import { CompleteProfileForm } from "@/components/artist/complete-profile-form";
import { getMembershipData, type MemberType } from "@/lib/membership";

export const metadata = {
  title: "Ficha de Inscrição de Membro | KAYALAMI",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CompleteProfilePage() {
  const identity = await getIdentity();
  if (!identity) redirect("/entrar?next=/artista/completar-perfil");

  const metadata = identity.user.user_metadata || {};
  const membership = getMembershipData(metadata);
  const fullName = (metadata.full_name as string) || "";
  const memberType = (metadata.member_type as MemberType) || membership?.member_type || "writer";

  return (
    <div className="ka-portal-complete-wrapper">
      <CompleteProfileForm
        initialData={membership}
        defaultFullName={fullName}
        defaultEmail={identity.user.email ?? ""}
        defaultMemberType={memberType}
      />
    </div>
  );
}
