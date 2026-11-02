import { redirect } from "next/navigation";
import { getIdentity } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { ArtistShell } from "@/components/artist/artist-shell";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthForm } from "@/components/auth/auth-form";
export const dynamic = "force-dynamic";
export const metadata = { title: "Portal do artista", robots: { index: false, follow: false } };

export default async function ArtistLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured) return <AuthShell title="O teu espaço começa aqui." intro="Estamos a preparar a ligação segura do portal do artista."><AuthForm mode="login"/></AuthShell>;
  const identity = await getIdentity();
  if (!identity) redirect("/entrar?next=/artista");
  const { data } = await identity.supabase.from("profiles").select("full_name").eq("id", identity.user.id).maybeSingle();
  return <ArtistShell name={data?.full_name || "Artista"} email={identity.user.email ?? ""} isStaff={identity.isStaff}>{children}</ArtistShell>;
}
