import { getIdentity } from "@/lib/auth";
import { ArtistProfileForm, type EditableArtist } from "@/components/artist/profile-form";
export const metadata = { title: "O meu perfil artístico" };
export default async function ArtistProfilePage() {
  const identity = await getIdentity(); if (!identity) return null;
  const [{ data, error }, draft] = await Promise.all([
    identity.supabase.from('artists').select('name,biography,specialty,location,public_consent,status,image_url,cover_url,is_active').eq('owner_id', identity.user.id).maybeSingle(),
    identity.supabase.from('artist_profile_drafts').select('*').eq('owner_id', identity.user.id).maybeSingle(),
  ]);
  const live = Boolean(data?.status === 'published' && data.is_active && data.public_consent);
  const editable = draft.data ? { ...(draft.data.state==='approved'&&data?data:draft.data), version:draft.data.version, review_comment:draft.data.review_comment, status: draft.data.state, live } : data ? { ...data, live } : null;
  return <><div className="ka-portal-heading"><div><span className="ka-eyebrow">PERFIL ARTÍSTICO</span><h1>A tua história, <em>pela tua voz.</em></h1><p>Guarda o progresso mesmo incompleto. Os campos assinalados são necessários apenas ao submeter para revisão.</p></div></div>{error || draft.error ? <p className="ka-form-error" role="alert">Não foi possível carregar o perfil. Actualize a página antes de editar.</p> : <ArtistProfileForm artist={editable as EditableArtist | null}/>}</>;
}
