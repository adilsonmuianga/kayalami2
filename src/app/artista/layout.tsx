import { redirect } from "next/navigation";
import { getIdentity } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { ArtistShell } from "@/components/artist/artist-shell";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";
import { isMembershipComplete, getMembershipData } from "@/lib/membership";

export const dynamic = "force-dynamic";
export const metadata = { title: "Portal do artista | KAYALAMI", robots: { index: false, follow: false } };

export default async function ArtistLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured) return <AuthShell title="O teu espaço começa aqui." intro="Estamos a preparar a ligação segura do portal do artista."><AuthForm mode="login"/></AuthShell>;
  const identity = await getIdentity();
  if (!identity) redirect("/entrar?next=/artista");

  const [profileRes, artistRes] = await Promise.all([
    identity.supabase.from("profiles").select("full_name").eq("id", identity.user.id).maybeSingle(),
    identity.supabase.from("artists").select("id, status").eq("owner_id", identity.user.id).maybeSingle(),
  ]);

  const metadata = identity.user.user_metadata || {};
  let membership = getMembershipData(metadata);

  if (artistRes.data?.id) {
    const { data: priv } = await identity.supabase
      .from("artist_private_details")
      .select("membership_notes")
      .eq("artist_id", artistRes.data.id)
      .maybeSingle();
    if (priv?.membership_notes) {
      try {
        const parsed = JSON.parse(priv.membership_notes);
        if (parsed && typeof parsed === "object") {
          membership = parsed;
        }
      } catch {
        // keep metadata membership
      }
    }
  }

  // A profile is considered complete if the membership form was submitted/approved OR if they are an existing artist with established status
  const isComplete = (membership?.status === "submitted" || membership?.status === "approved" || membership?.status === "under_review") || isMembershipComplete(metadata) || Boolean(artistRes.data && ["published", "draft", "pending_review"].includes(artistRes.data.status));
  const fullName = profileRes.data?.full_name || (metadata.full_name as string) || "Artista";
  const memberType = membership?.member_type || (metadata.member_type as "writer" | "publisher") || "writer";

  return (
    <ArtistShell
      name={fullName}
      email={identity.user.email ?? ""}
      isStaff={identity.isStaff}
      isComplete={isComplete}
      memberType={memberType}
    >
      {children}
    </ArtistShell>
  );
}
