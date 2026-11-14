import { redirect } from "next/navigation";
import { getIdentity } from "@/lib/auth";
import { CompleteProfileForm } from "@/components/artist/complete-profile-form";
import { ApprovedMembershipView } from "@/components/artist/approved-membership-view";
import { getMembershipData, type MemberType, type ArtistMembershipData } from "@/lib/membership";

export const metadata = {
  title: "Ficha de Inscrição de Membro | KAYALAMI",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CompleteProfilePage() {
  const identity = await getIdentity();
  if (!identity) redirect("/entrar?next=/artista/completar-perfil");

  const metadata = identity.user.user_metadata || {};
  let membership = getMembershipData(metadata);
  const fullName = (metadata.full_name as string) || "";
  const memberType = (metadata.member_type as MemberType) || membership?.member_type || "writer";

  // Check artist and private details for approved or changes_requested status
  const { data: artist } = await identity.supabase
    .from("artists")
    .select("id, name, status")
    .eq("owner_id", identity.user.id)
    .maybeSingle();

  if (artist?.id) {
    const { data: priv } = await identity.supabase
      .from("artist_private_details")
      .select("membership_notes")
      .eq("artist_id", artist.id)
      .maybeSingle();

    if (priv?.membership_notes) {
      try {
        const parsed = JSON.parse(priv.membership_notes);
        if (parsed && typeof parsed === "object") {
          membership = parsed as Partial<ArtistMembershipData>;
        }
      } catch {
        // keep metadata
      }
    }
  }

  const isApproved = membership?.status === "approved" || artist?.status === "published";
  const isChangesRequested = membership?.status === "changes_requested";

  // If approved and no changes requested, show the locked read-only official view!
  if (isApproved && !isChangesRequested && membership) {
    return (
      <ApprovedMembershipView
        membership={membership}
        artistName={artist?.name || fullName}
        email={identity.user.email ?? ""}
        artistId={artist?.id || identity.user.id}
      />
    );
  }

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
