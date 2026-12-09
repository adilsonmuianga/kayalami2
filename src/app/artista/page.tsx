import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Circle, FileCheck2, ImagePlus, ShieldCheck, Sparkles } from "lucide-react";
import { ArtistNotifications } from "@/components/artist/notifications";
import { reviewStateLabel } from "@/lib/artist-review";
import { getIdentity } from "@/lib/auth";
import { CompleteProfileForm } from "@/components/artist/complete-profile-form";
import { PendingMembershipView } from "@/components/artist/pending-membership-view";
import { getMembershipData, type MemberType } from "@/lib/membership";
import { getServerLanguage } from "@/lib/i18n-server";

const statusesPt: Record<string, string> = { draft: "Em rascunho", pending_review: "Em revisão", published: "Publicado", scheduled: "Publicação agendada", unpublished: "Não publicado", archived: "Arquivado", disabled: "Desactivado", trashed: "Na lixeira" };
const statusesEn: Record<string, string> = { draft: "Draft", pending_review: "Under review", published: "Published", scheduled: "Scheduled", unpublished: "Unpublished", archived: "Archived", disabled: "Disabled", trashed: "Trashed" };
export default async function ArtistDashboard() {
  const identity = await getIdentity();
  if (!identity) return null;
  const lang = await getServerLanguage();
  const isEn = lang === "en";
  const statuses = isEn ? statusesEn : statusesPt;
  const { data: artist, error } = await identity.supabase.from("artists").select("id,name,slug,biography,specialty,location,status,public_consent,image_url,is_active").eq("owner_id", identity.user.id).maybeSingle();
  if (error) return <div className="ka-portal-error" role="alert">{isEn ? "Could not load your space. Please refresh and try again." : "Não foi possível carregar o seu espaço. Actualize a página e tente novamente."}</div>;

  const metadata = identity.user.user_metadata || {};
  let membership = getMembershipData(metadata);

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
          membership = parsed;
        }
      } catch {
        // keep metadata membership
      }
    }
  }

  const isApproved = membership?.status === "approved" || artist?.status === "published";

  // Antes da homologação / aprovação oficial pelo administrador, o artista só vê a ficha ou o ecrã de análise
  if (!isApproved) {
    const fullName = (metadata.full_name as string) || (artist?.name as string) || "";
    const memberType = (metadata.member_type as MemberType) || membership?.member_type || "writer";

    if (!membership || membership.status === "incomplete") {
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

    return (
      <PendingMembershipView
        membership={membership}
        artistName={artist?.name || fullName}
        email={identity.user.email ?? ""}
        artistId={artist?.id || identity.user.id}
      />
    );
  }

  const [draft,notifications]=await Promise.all([identity.supabase.from('artist_profile_drafts').select('name,biography,state,review_comment').eq('owner_id',identity.user.id).maybeSingle(),identity.supabase.from('system_notifications').select('id,title,message,read_at,created_at').eq('user_id',identity.user.id).order('created_at',{ascending:false}).limit(10)]);
  if(draft.error||notifications.error)return <p role="alert">{isEn ? "Could not check profile status. Please try again." : "Não foi possível consultar o estado do perfil. Tenta novamente."}</p>;
  const working=draft.data;
  const { count } = artist ? await identity.supabase.from("artist_works").select("id", { count: "exact", head: true }).eq("artist_id", artist.id) : { count: 0 };
  const steps = isEn
    ? [
        { done: Boolean((working?.name??artist?.name) && (working?.biography??artist?.biography)), title: "Tell your story", text: "Stage name, biography, and artistic discipline.", href: "/artista/perfil" },
        { done: (count ?? 0) > 0, title: "Show what you create", text: "Add images and links to your works.", href: "/artista/portfolio" },
        { done: artist?.status === "pending_review" || artist?.status === "published", title: "Join the showcase", text: "Authorize publication and submit for review.", href: "/artista/perfil" },
      ]
    : [
        { done: Boolean((working?.name??artist?.name) && (working?.biography??artist?.biography)), title: "Conta a tua história", text: "Nome artístico, biografia e área de expressão.", href: "/artista/perfil" },
        { done: (count ?? 0) > 0, title: "Mostra o que crias", text: "Adiciona imagens e ligações às tuas obras.", href: "/artista/portfolio" },
        { done: artist?.status === "pending_review" || artist?.status === "published", title: "Faz parte da montra", text: "Autoriza a publicação e submete para revisão.", href: "/artista/perfil" },
      ];
  const completed = steps.filter((step) => step.done).length;
  return <>{working&&working.state!=='approved'&&<div className="ka-portal-notice"><strong>{isEn ? "New version:" : "Nova versão:"} {reviewStateLabel[working.state]}</strong>{working.state==='changes_requested'&&<p style={{whiteSpace:'pre-wrap'}}>{working.review_comment}</p>}<p>{artist?.status==='published'&&artist.public_consent?(isEn ? 'The approved version stays public while you prepare changes.' : 'A versão aprovada continua pública enquanto preparas as alterações.'):(isEn ? 'The draft stays private until approved by the team.' : 'O rascunho fica privado até aprovação da equipa.')}</p><Link href="/artista/perfil">{isEn ? "Continue my profile →" : "Continuar o meu perfil →"}</Link></div>}<div className="ka-portal-heading"><div><span className="ka-eyebrow">{isEn ? "MUSICAL ARTIST PORTAL" : "PORTAL DO ARTISTA MUSICAL"}</span><h1>{isEn ? "Hello," : "Olá,"} {artist?.name?.split(" ")[0] || identity.user.user_metadata?.full_name?.split(" ")[0] || (isEn ? "artist" : "artista")}<span className="ka-greeting-dot">.</span></h1><p>{isEn ? "Your music and rights protected in the KAYALAMI community." : "A tua música e os teus direitos protegidos na comunidade KAYALAMI."}</p></div><Link className="ka-portal-button" href="/artista/perfil">{isEn ? "Edit my profile" : "Editar o meu perfil"} <ArrowUpRight size={17}/></Link></div>
    <div className="ka-dashboard-grid"><section className="ka-welcome-card"><Sparkles size={27}/><span className="ka-eyebrow">{isEn ? "RIGHTS & REPERTOIRE" : "DIREITOS & REPERTÓRIO"}</span><h2>{isEn ? <>Your music.<br/>Further <em>ahead.</em></> : <>A tua música.<br/>Mais <em>longe.</em></>}</h2><p>{isEn ? "Manage your tracks, prove ownership of your creations, and track your royalties." : "Gere as tuas faixas, comprova a titularidade das tuas criações e acompanha os teus proventos."}</p><Link href="/artista/obras">{isEn ? "Register musical works" : "Registar obras musicais"} <ArrowRight size={18}/></Link><span className="ka-welcome-circle" aria-hidden="true"/></section><section className="ka-setup-card"><div className="ka-card-heading"><h2>{isEn ? "Your next step" : "O teu próximo passo"}</h2><span>{completed} {isEn ? "of" : "de"} 3</span></div><div className="ka-progress" role="progressbar" aria-valuenow={completed} aria-valuemin={0} aria-valuemax={3} aria-label={isEn ? "Profile setup" : "Preparação do perfil"}><span style={{ width: `${completed / 3 * 100}%` }}/></div>{steps.map((step) => <Link className="ka-setup-step" href={step.href} key={step.title}><span className={step.done ? "done" : ""}>{step.done ? <Check size={16}/> : <Circle size={16}/>}</span><div><strong>{step.title}</strong><p>{step.text}</p></div><ArrowUpRight size={18}/></Link>)}</section></div>
    <div className="ka-dashboard-grid ka-dashboard-bottom">
      {membership && (
        <section className="ka-status-card" style={{ borderLeft: '4px solid #075941' }}>
          <div className="ka-card-heading"><h2>{isEn ? "Official Musical Membership" : "Filiação Musical Oficial"}</h2><ShieldCheck size={21} color="#075941"/></div>
          <div className="ka-status-badge status-published">{membership.status === 'approved' ? (isEn ? 'Approved Member · Protected Record' : 'Membro Homologado · Ficha Protegida') : membership.status === 'changes_requested' ? (isEn ? 'Changes Requested' : 'Revisão Solicitada') : (isEn ? 'Submitted · Under Review' : 'Ficha Submetida · Em Análise')}</div>
          <h3>{membership.stage_name || artist?.name || (isEn ? 'Musical Member' : 'Membro Musical')}</h3>
          <p>{isEn ? 'Type:' : 'Modalidade:'} <strong>{membership.member_type === 'publisher' ? (isEn ? 'Publisher' : 'Editor / Produtor (Publisher)') : (isEn ? 'Author / Composer (Writer)' : 'Autor / Compositor (Writer)')}</strong> · NUIT: <strong>{membership.nuit || '—'}</strong> · {isEn ? 'Bank:' : 'Banco:'} <strong>{membership.bank_name || '—'}</strong></p>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <Link href="/artista/declaracoes?tipo=ficha" className="button button-sm button-primary">{isEn ? "View PDF Record" : "Ver Ficha PDF"} <ArrowUpRight size={14}/></Link>
            {membership.status === 'changes_requested' ? (
              <Link href="/artista/completar-perfil" className="button button-sm button-danger">{isEn ? "Update Record" : "Rectificar Ficha"} <ArrowUpRight size={14}/></Link>
            ) : (
              <Link href="/artista/completar-perfil" className="button button-sm button-outline">{isEn ? "View Record" : "Consultar Ficha"}</Link>
            )}
          </div>
        </section>
      )}
      <section className="ka-status-card"><div className="ka-card-heading"><h2>{isEn ? "My public profile" : "O meu perfil público"}</h2><FileCheck2 size={21}/></div><div className={`ka-status-badge status-${artist?.status ?? "draft"}`}>{statuses[artist?.status ?? "draft"] ?? (isEn ? "In preparation" : "Em preparação")}</div><h3>{artist?.name || (isEn ? "A tailored page" : "Uma página à tua medida")}</h3><p>{artist?.status === "published" && artist?.is_active ? (isEn ? "Your profile is live in the community." : "O teu perfil já está disponível na comunidade.") : artist?.status === "pending_review" ? (isEn ? "The team will review your profile before publishing." : "A equipa irá rever o teu perfil. Os conteúdos só ficam públicos depois da aprovação.") : (isEn ? "Save your content and submit it for review." : "Guarda os teus conteúdos e submete-os para a equipa rever. Podes preparar tudo com calma.")}</p>{artist?.status === "published" && artist?.is_active ? <Link href={`/artistas/${artist.slug}`}>{isEn ? "View my profile" : "Ver o meu perfil"} <ArrowUpRight size={16}/></Link> : <Link href="/artista/perfil">{isEn ? "Prepare profile" : "Preparar o perfil"} <ArrowRight size={16}/></Link>}</section>
      <section className="ka-status-card"><div className="ka-card-heading"><h2>{isEn ? "Musical Repertoire" : "Repertório Musical"}</h2><ImagePlus size={21}/></div><div className="ka-real-count">{count ?? 0}<span>{isEn ? (count === 1 ? "registered work" : "registered works") : (count === 1 ? "obra registada" : "obras registadas")}</span></div><p>{isEn ? "Organize your tracks, lyrics, production credits, and audio." : "Reúne as tuas músicas, letras, créditos de produção e faixas para audição."}</p><Link href="/artista/obras">{isEn ? "Manage my official catalog" : "Gerir o meu catálogo oficial"} <ArrowRight size={16}/></Link></section>
    </div>
    <ArtistNotifications items={notifications.data??[]}/><p className="ka-portal-privacy-note">{isEn ? "Your content and banking details remain confidential. Your works are cataloged with copyright protection." : "Os teus conteúdos e dados bancários permanecem confidenciais. As tuas obras são catalogadas com salvaguarda de direitos de autor."}</p>
  </>;
}
