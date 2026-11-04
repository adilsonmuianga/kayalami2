import { getIdentity } from "@/lib/auth";
import { ArtistProfileForm, type EditableArtist } from "@/components/artist/profile-form";
export const metadata = { title: "O meu perfil artístico" };
export default async function ArtistProfilePage() {
  const identity = await getIdentity(); if (!identity) return null;
  const { data, error } = await identity.supabase.from("artists").select("name,biography,specialty,location,public_consent,status,image_url").eq("owner_id", identity.user.id).maybeSingle();
  return <><div className="ka-portal-heading"><div><span className="ka-eyebrow">PERFIL ARTÍSTICO</span><h1>A tua história, <em>pela tua voz.</em></h1><p>Preenche o teu perfil. Guarda com calma. Partilha quando estiver pronto.</p></div></div>{error ? <p className="ka-form-error" role="alert">Não foi possível carregar o perfil. Actualize a página antes de editar.</p> : <ArtistProfileForm artist={data as EditableArtist | null}/>}</>;
}
