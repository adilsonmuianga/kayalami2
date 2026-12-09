'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {adminRequest} from './resource-manager';
import {mayPublish} from './config';
import type {ArtistDraft} from '@/lib/artist-review';
import {reviewStateLabel} from '@/lib/artist-review';
import {RichText} from '@/components/public/rich-text';
import {safeHref} from '@/lib/utils';
import {useLanguage} from '@/components/i18n/language-context';

const reviewStateLabelEn: Record<string, string> = {
  draft: 'Draft',
  pending_review: 'Pending review',
  changes_requested: 'Changes requested',
  approved: 'Approved',
};

type Profile={name:string;biography:string;specialty:string;location:string;image_url:string|null;cover_url:string|null;public_consent:boolean};
type Review=ArtistDraft & {artist:Profile & {status:string;slug:string;deleted_at:string|null}};
type Work={id:string;artist_id:string;title:string;description:string;external_url:string|null;media_asset_id:string|null;is_approved:boolean;pending_removal:boolean};
type Response={data:Review[];works:Work[];count:number};

function ProfilePreview({profile,label}:{profile:Profile;label:string}) {
  return <section className="adm-review-version"><h3>{label}</h3>{profile.cover_url&&<img className="adm-review-cover" src={safeHref(profile.cover_url)} alt={`Capa: ${profile.name}`} width={700} height={220}/>}<div className="adm-review-identity">{profile.image_url&&<img src={safeHref(profile.image_url)} alt={`Retrato: ${profile.name}`} width={90} height={90}/>}<div><h4>{profile.name||'Sem nome'}</h4><p>{profile.specialty||'Sem área artística'} · {profile.location||'Sem localidade'}</p></div></div><RichText value={profile.biography}/><p>Publicação autorizada: <strong>{profile.public_consent?'Sim':'Não'}</strong></p></section>;
}
function ReviewCard({review,works,publisher,onReviewed}:{review:Review;works:Work[];publisher:boolean;onReviewed:()=>void}) {
  const [comment,setComment]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  async function decide(decision:'approve'|'request_changes') {
    setError('');if(decision==='request_changes'&&comment.trim().length<3){setError('Explique o que o artista precisa de alterar.');return;}
    setBusy(true);try{await adminRequest('/api/admin/artist-reviews',{method:'POST',body:JSON.stringify({id:review.id,version:review.version,decision,comment})});onReviewed();}catch(error){setError(error instanceof Error?error.message:'Não foi possível guardar a decisão.');}finally{setBusy(false);}
  }
  return <article className="adm-panel adm-review-card"><header><div><h2>{review.name||review.artist.name}</h2><p>{reviewStateLabel[review.state]} · versão {review.version}</p></div><Link className="adm-text-link" href={`/artistas/${review.artist.slug}`} target="_blank" rel="noreferrer">Consultar perfil público ↗</Link></header><div className="adm-review-versions"><ProfilePreview profile={review.artist} label={review.artist.status==='published'?'Versão aprovada':'Registo actual (ainda não publicado)'}/><ProfilePreview profile={review} label="Versão submetida pelo artista"/></div><h3>Portefólio a rever</h3>{!works.length&&<p className="adm-hint">Sem obras neste perfil.</p>}<div className="adm-review-works">{works.map(work=><article key={work.id}>{work.media_asset_id&&<img src={`/api/media/${work.media_asset_id}`} alt={work.title} width={300} height={200}/>}<strong>{work.title}</strong><p>{work.pending_removal?'Remoção pedida — mantém-se na versão aprovada':work.is_approved?'Já aprovada':'Obra nova, ainda privada'}</p><p>{work.description}</p>{work.external_url&&<a href={safeHref(work.external_url)} target="_blank" rel="noopener noreferrer">Ver ligação da obra ↗</a>}</article>)}</div>{review.review_comment&&<p className="adm-hint">Último comentário da equipa: {review.review_comment}</p>}{review.state==='pending_review'&&<form onSubmit={event=>{event.preventDefault();void decide('request_changes');}}><label className="adm-field"><span>Comentário para o artista</span><textarea rows={3} maxLength={4000} value={comment} onChange={event=>setComment(event.target.value)} disabled={busy} placeholder="Indique as correcções necessárias. O artista recebe este texto no portal."/></label><div className="adm-review-actions"><button className="adm-button" disabled={busy} type="submit">Pedir alterações</button>{publisher&&<button className="adm-button adm-button-primary" disabled={busy} type="button" onClick={()=>void decide('approve')}>{busy?'A confirmar…':'Aprovar esta versão'}</button>}</div><p className="adm-hint">A aprovação publica o perfil, as fotografias e as alterações ao portefólio apresentados acima.</p></form>}{error&&<p className="adm-error" role="alert">{error}</p>}</article>;
}
export function ArtistReviews({roles}:{roles:string[]}) {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [state,setState]=useState('pending_review');const [page,setPage]=useState(1);const [reload,setReload]=useState(0);const [result,setResult]=useState<Response|null>(null);const [error,setError]=useState('');
  useEffect(()=>{const controller=new AbortController();adminRequest<Response>(`/api/admin/artist-reviews?state=${state}&page=${page}`,{signal:controller.signal}).then(data=>{setResult(data);setError('');}).catch(error=>{if(!controller.signal.aborted)setError(error.message);});return ()=>controller.abort();},[state,page,reload]);
  return <><div className="adm-page-header"><div><p className="adm-eyebrow">{isEn ? 'Editorial review' : 'Revisão editorial'}</p><h1>{isEn ? 'Artist reviews' : 'Revisões dos artistas'}</h1><p>{isEn ? 'Compare the approved version with the draft. Your decision is logged and the artist receives a portal notification.' : 'Compare a versão aprovada com o rascunho. A decisão fica registada e o artista recebe uma notificação no portal.'}</p></div><button className="adm-button" onClick={()=>{setResult(null);setReload(n=>n+1);}}>{isEn ? 'Refresh' : 'Actualizar'}</button></div><div className="adm-review-filters" aria-label={isEn ? 'Review status' : 'Estado da revisão'}>{['pending_review','changes_requested'].map(value=><button className="adm-button" key={value} aria-pressed={state===value} onClick={()=>{setState(value);setPage(1);setResult(null);}}>{isEn ? (reviewStateLabelEn[value] ?? reviewStateLabel[value]) : reviewStateLabel[value]}</button>)}</div>{error&&<p className="adm-error" role="alert">{error}</p>}{!result&&!error&&<p className="adm-loading">{isEn ? 'Loading reviews…' : 'A consultar revisões…'}</p>}{result?.data.map(review=><ReviewCard key={`${review.id}-${review.version}`} review={review} works={result.works.filter(work=>work.artist_id===review.artist_id)} publisher={mayPublish(roles)} onReviewed={()=>{setResult(null);setReload(n=>n+1);}}/>)}{result&&!result.data.length&&<div className="adm-panel"><p>{isEn ? 'No profiles in this status.' : 'Sem perfis neste estado.'}</p></div>}{result&&<div className="adm-pagination"><p>{result.count} {isEn ? 'reviews · page' : 'revisões · página'} {page}</p><button className="adm-button" disabled={page===1} onClick={()=>{setPage(n=>n-1);setResult(null);}}>{isEn ? 'Previous' : 'Anterior'}</button><button className="adm-button" disabled={page*20>=result.count} onClick={()=>{setPage(n=>n+1);setResult(null);}}>{isEn ? 'Next' : 'Seguinte'}</button></div>}</>;
}
