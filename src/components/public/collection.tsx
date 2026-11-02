'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Grid2X2, Search } from 'lucide-react';
import type { EditorialContent, Event } from '@/lib/types';
import { ContentCard, EmptyState } from './cards';
import { maputoDate } from '@/lib/utils';
export function Collection({items,base,isEvents=false}:{items:EditorialContent[];base:string;isEvents?:boolean}) {
  const [query,setQuery]=useState('');const [view,setView]=useState('grid');const [page,setPage]=useState(1);
  const filtered=items.filter(v=>`${v.title} ${v.summary}`.toLocaleLowerCase('pt').includes(query.toLocaleLowerCase('pt')));
  return <><div className="directory-toolbar" style={{marginTop:0,marginBottom:22}}><label className="search-input"><Search size={18}/><span className="sr-only">Pesquisar conteúdos</span><input type="search" placeholder="O que procura?" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}}/></label></div><div className="collection-tools"><p>{filtered.length} {filtered.length===1?'resultado':'resultados'}</p>{isEvents&&<div className="view-toggle"><button onClick={()=>setView('grid')} className={view==='grid'?'active':''} aria-pressed={view==='grid'}><Grid2X2 size={16}/>Grelha</button><button onClick={()=>setView('calendar')} className={view==='calendar'?'active':''} aria-pressed={view==='calendar'}><CalendarDays size={16}/>Calendário</button></div>}</div>
  {view==='calendar'?<EventCalendar events={filtered as Event[]}/>:<><div className="content-grid">{filtered.slice((page-1)*9,page*9).map((v,i)=><ContentCard item={v} base={base} key={v.id} index={i}/>)}</div>{filtered.length>9&&<nav className="pagination" aria-label="Paginação">{Array.from({length:Math.ceil(filtered.length/9)},(_,i)=><button key={i} aria-current={page===i+1?'page':undefined} onClick={()=>setPage(i+1)}>{i+1}</button>)}</nav>}</>}{!filtered.length&&view!=='calendar'&&<EmptyState title={query?'Sem resultados para esta pesquisa.':undefined} description={query?'Experimente uma palavra diferente.':undefined}/>}</>;
}
function EventCalendar({events}:{events:Event[]}) {
  const [month,setMonth]=useState(()=>new Date(new Date().getFullYear(),new Date().getMonth(),1));
  const year=month.getFullYear(),m=month.getMonth();const days=new Date(year,m+1,0).getDate();const offset=(new Date(year,m,1).getDay()+6)%7;
  const dates=events.filter(e=>e.starts_at).map(e=>({event:e,parts:new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Maputo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(e.starts_at!))}));
  const get=(parts:Intl.DateTimeFormatPart[],type:string)=>Number(parts.find(p=>p.type===type)?.value);
  return <div className="calendar"><div className="calendar-toolbar"><button className="button button-outline button-icon" aria-label="Mês anterior" onClick={()=>setMonth(new Date(year,m-1,1))}><ChevronLeft size={18}/></button><h2>{new Intl.DateTimeFormat('pt-MZ',{month:'long',year:'numeric'}).format(month)}</h2><button className="button button-outline button-icon" aria-label="Mês seguinte" onClick={()=>setMonth(new Date(year,m+1,1))}><ChevronRight size={18}/></button></div><p className="muted" style={{fontSize:12,marginBottom:18}}>Horários apresentados no fuso de Maputo (UTC+2).</p><div className="calendar-scroll"><div className="calendar-grid">{['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(d=><div className="calendar-weekday" key={d}>{d}</div>)}{Array.from({length:offset},(_,i)=><div className="calendar-cell calendar-blank" key={`blank${i}`}/>)}{Array.from({length:days},(_,i)=><div className="calendar-cell" key={i}><span>{i+1}</span>{dates.filter(d=>get(d.parts,'year')===year&&get(d.parts,'month')===m+1&&get(d.parts,'day')===i+1).map(d=><Link key={d.event.id} href={`/eventos/${d.event.slug}`}><span>{maputoDate(d.event.starts_at,{hour:'2-digit',minute:'2-digit'})}</span>{d.event.title}<ArrowUpRight size={12}/></Link>)}</div>)}</div></div></div>;
}
