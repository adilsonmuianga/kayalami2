import Link from 'next/link';
import { ArrowUpRight, MapPin } from 'lucide-react';
import type { Artist, EditorialContent, Event, Opportunity } from '@/lib/types';
import { eventPeriod, opportunityState } from '@/lib/participation';
import { safeHref, maputoDate } from '@/lib/utils';

export function EmptyState({title='Novidades a caminho.',description='Ainda não existem conteúdos publicados nesta secção.'}:{title?:string;description?:string}) {
  return <div className="empty-state"><span className="empty-sun" aria-hidden="true">✳</span><h3>{title}</h3><p>{description}</p></div>;
}
export function ArtistCard({artist,index=0}:{artist:Artist;index?:number}) {
  return <Link href={`/artistas/${artist.slug}`} className={`artist-card accent-${index%3}`}><div className="artist-photo">{artist.image_url?<img src={safeHref(artist.image_url)} alt={`Retrato de ${artist.name}`} loading="lazy" width="600" height="720"/>:<div className="photo-placeholder">{artist.name.charAt(0)}</div>}<span className="card-arrow"><ArrowUpRight size={22}/></span>{artist.is_demo&&<span className="image-demo">Perfil de demonstração</span>}</div><div className="artist-info"><p className="card-category">{artist.categories?.map(c=>c.name).join(' · ')||artist.specialty||'Artista'}</p><h3>{artist.name}</h3>{artist.location&&<p className="card-location"><MapPin size={13}/>{artist.location}</p>}</div></Link>;
}
export function ContentCard({item,base,index=0,now}:{item:EditorialContent;base:string;index?:number;now?:number}) {
  const event='starts_at' in item?item as Event:null;
  const opportunity='deadline' in item?item as Opportunity:null;
  return <Link href={`/${base}/${item.slug}`} className={`content-card accent-${index%3}`}><div className="content-photo">{item.image_url?<img src={safeHref(item.image_url)} alt={item.title} loading="lazy" width="720" height="480"/>:<div className="photo-placeholder" aria-hidden="true">K.</div>}{event&&<span className="date-tile"><b>{maputoDate(event.starts_at,{day:'2-digit'})}</b><span>{maputoDate(event.starts_at,{month:'short'}).replace('.','')}</span></span>}</div><div className="content-info"><p className="card-category">{event?maputoDate(event.starts_at,{hour:'2-digit',minute:'2-digit'}):item.is_demo?'Conteúdo de demonstração':maputoDate(item.published_at)}</p><div className="card-title-row"><h3>{item.title}</h3><ArrowUpRight size={22}/></div><p>{item.summary}</p>{event&&now!==undefined&&<p className="status-tag">{event.event_status==='cancelled'?'Cancelado':eventPeriod(event,now)==='past'?'Passado':eventPeriod(event,now)==='undated'?'Data por anunciar':'Próximo / em curso'}</p>}{opportunity&&now!==undefined&&<p className="status-tag">{opportunityState(opportunity,now)==='closed'?'Candidaturas encerradas':opportunityState(opportunity,now)==='open'?'Candidaturas abertas':'Abertura por anunciar'}</p>}{event?.location&&<p className="card-location"><MapPin size={14}/>{event.location}</p>}</div></Link>;
}
