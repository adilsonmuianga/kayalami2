import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Circle, FileCheck2, ImagePlus, ShieldCheck, Sparkles } from "lucide-react";
import { ArtistNotifications } from "@/components/artist/notifications";
import { reviewStateLabel } from "@/lib/artist-review";
import { getIdentity } from "@/lib/auth";
import { CompleteProfileForm } from "@/components/artist/complete-profile-form";
import { PendingMembershipView } from "@/components/artist/pending-membership-view";
import { getMembershipData, type MemberType } from "@/lib/membership";

const statuses: Record<string, string> = { draft: "Em rascunho", pending_review: "Em revisão", published: "Publicado", scheduled: "Publicação agendada", unpublished: "Não publicado", archived: "Arquivado", disabled: "Desactivado", trashed: "Na lixeira" };
export default async function ArtistDashboard() {
  const identity = await getIdentity();
  if (!identity) return null;
  const { data: artist, error } = await identity.supabase.from("artists").select("id,name,slug,biography,specialty,location,status,public_consent,image_url,is_active").eq("owner_id", identity.user.id).maybeSingle();
  if (error) return <div className="ka-portal-error" role="alert">Não foi possível carregar o seu espaço. Actualize a página e tente novamente.</div>;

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
  if(draft.error||notifications.error)return <p role="alert">Não foi possível consultar o estado do perfil. Tenta novamente.</p>;
  const working=draft.data;
  const { count } = artist ? await identity.supabase.from("artist_works").select("id", { count: "exact", head: true }).eq("artist_id", artist.id) : { count: 0 };
  const steps = [{ done: Boolean((working?.name??artist?.name) && (working?.biography??artist?.biography)), title: "Conta a tua história", text: "Nome artístico, biografia e área de expressão.", href: "/artista/perfil" }, { done: (count ?? 0) > 0, title: "Mostra o que crias", text: "Adiciona imagens e ligações às tuas obras.", href: "/artista/portfolio" }, { done: artist?.status === "pending_review" || artist?.status === "published", title: "Faz parte da montra", text: "Autoriza a publicação e submete para revisão.", href: "/artista/perfil" }];
  const completed = steps.filter((step) => step.done).length;
  return <>{working&&working.state!=='approved'&&<div className="ka-portal-notice"><strong>Nova versão: {reviewStateLabel[working.state]}</strong>{working.state==='changes_requested'&&<p style={{whiteSpace:'pre-wrap'}}>{working.review_comment}</p>}<p>{artist?.status==='published'&&artist.public_consent?'A versão aprovada continua pública enquanto preparas as alterações.':'O rascunho fica privado até aprovação da equipa.'}</p><Link href="/artista/perfil">Continuar o meu perfil →</Link></div>}<div className="ka-portal-heading"><div><span className="ka-eyebrow">PORTAL DO ARTISTA MUSICAL</span><h1>Olá, {artist?.name?.split(" ")[0] || identity.user.user_metadata?.full_name?.split(" ")[0] || "artista"}<span className="ka-greeting-dot">.</span></h1><p>A tua música e os teus direitos protegidos na comunidade KAYALAMI.</p></div><Link className="ka-portal-button" href="/artista/perfil">Editar o meu perfil <ArrowUpRight size={17}/></Link></div>
    <div className="ka-dashboard-grid"><section className="ka-welcome-card"><Sparkles size={27}/><span className="ka-eyebrow">DIREITOS & REPERTÓRIO</span><h2>A tua música.<br/>Mais <em>longe.</em></h2><p>Gere as tuas faixas, comprova a titularidade das tuas criações e acompanha os teus proventos.</p><Link href="/artista/obras">Registar obras musicais <ArrowRight size={18}/></Link><span className="ka-welcome-circle" aria-hidden="true"/></section><section className="ka-setup-card"><div className="ka-card-heading"><h2>O teu próximo passo</h2><span>{completed} de 3</span></div><div className="ka-progress" role="progressbar" aria-valuenow={completed} aria-valuemin={0} aria-valuemax={3} aria-label="Preparação do perfil"><span style={{ width: `${completed / 3 * 100}%` }}/></div>{steps.map((step) => <Link className="ka-setup-step" href={step.href} key={step.title}><span className={step.done ? "done" : ""}>{step.done ? <Check size={16}/> : <Circle size={16}/>}</span><div><strong>{step.title}</strong><p>{step.text}</p></div><ArrowUpRight size={18}/></Link>)}</section></div>
    <div className="ka-dashboard-grid ka-dashboard-bottom">
      {membership && (
        <section className="ka-status-card" style={{ borderLeft: '4px solid #075941' }}>
          <div className="ka-card-heading"><h2>Filiação Musical Oficial</h2><ShieldCheck size={21} color="#075941"/></div>
          <div className="ka-status-badge status-published">{membership.status === 'approved' ? 'Membro Homologado · Ficha Protegida' : membership.status === 'changes_requested' ? 'Revisão Solicitada' : 'Ficha Submetida · Em Análise'}</div>
          <h3>{membership.stage_name || artist?.name || 'Membro Musical'}</h3>
          <p>Modalidade: <strong>{membership.member_type === 'publisher' ? 'Editor / Produtor (Publisher)' : 'Autor / Compositor (Writer)'}</strong> · NUIT: <strong>{membership.nuit || '—'}</strong> · Banco: <strong>{membership.bank_name || '—'}</strong></p>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <Link href="/artista/declaracoes?tipo=ficha" className="button button-sm button-primary">Ver Ficha PDF <ArrowUpRight size={14}/></Link>
            {membership.status === 'changes_requested' ? (
              <Link href="/artista/completar-perfil" className="button button-sm button-danger">Rectificar Ficha <ArrowUpRight size={14}/></Link>
            ) : (
              <Link href="/artista/completar-perfil" className="button button-sm button-outline">Consultar Ficha</Link>
            )}
          </div>
        </section>
      )}
      <section className="ka-status-card"><div className="ka-card-heading"><h2>O meu perfil público</h2><FileCheck2 size={21}/></div><div className={`ka-status-badge status-${artist?.status ?? "draft"}`}>{statuses[artist?.status ?? "draft"] ?? "Em preparação"}</div><h3>{artist?.name || "Uma página à tua medida"}</h3><p>{artist?.status === "published" && artist?.is_active ? "O teu perfil já está disponível na comunidade." : artist?.status === "pending_review" ? "A equipa irá rever o teu perfil. Os conteúdos só ficam públicos depois da aprovação." : "Guarda os teus conteúdos e submete-os para a equipa rever. Podes preparar tudo com calma."}</p>{artist?.status === "published" && artist?.is_active ? <Link href={`/artistas/${artist.slug}`}>Ver o meu perfil <ArrowUpRight size={16}/></Link> : <Link href="/artista/perfil">Preparar o perfil <ArrowRight size={16}/></Link>}</section>
      <section className="ka-status-card"><div className="ka-card-heading"><h2>Repertório Musical</h2><ImagePlus size={21}/></div><div className="ka-real-count">{count ?? 0}<span>{count === 1 ? "obra registada" : "obras registadas"}</span></div><p>Reúne as tuas músicas, letras, créditos de produção e faixas para audição.</p><Link href="/artista/obras">Gerir o meu catálogo oficial <ArrowRight size={16}/></Link></section>
    </div>
    <ArtistNotifications items={notifications.data??[]}/><p className="ka-portal-privacy-note">Os teus conteúdos e dados bancários permanecem confidenciais. As tuas obras são catalogadas com salvaguarda de direitos de autor.</p>
  </>;
}
