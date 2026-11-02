import type { ReactNode } from 'react';
import { safeHref } from '@/lib/utils';
type RichNode = {type?:string;text?:string;content?:RichNode[];attrs?:{level?:number;href?:string};marks?:{type:string;attrs?:{href?:string}}[]};
function node(n:RichNode,key:number):ReactNode {
  const children=n.content?.map((v,i)=>node(v,i));
  if(n.type==='text') return (n.marks||[]).reduce<ReactNode>((text,mark)=>mark.type==='bold'?<strong>{text}</strong>:mark.type==='italic'?<em>{text}</em>:mark.type==='strike'?<s>{text}</s>:mark.type==='link'?<a href={safeHref(mark.attrs?.href)} rel="noopener noreferrer">{text}</a>:text,n.text||'');
  switch(n.type){case 'doc':return <div key={key}>{children}</div>;case 'paragraph':return <p key={key}>{children}</p>;case 'heading':return n.attrs?.level===3?<h3 key={key}>{children}</h3>:<h2 key={key}>{children}</h2>;case 'bulletList':return <ul key={key}>{children}</ul>;case 'orderedList':return <ol key={key}>{children}</ol>;case 'listItem':return <li key={key}>{children}</li>;case 'blockquote':return <blockquote key={key}>{children}</blockquote>;case 'hardBreak':return <br key={key}/>;case 'horizontalRule':return <hr key={key}/>;default:return <span key={key}>{children}</span>;}
}
export function RichText({value}:{value:string|undefined|null}) {
  if(!value)return null;
  let parsed:RichNode|null=null;
  try { parsed=JSON.parse(value) as RichNode; } catch { /* Plain text content is rendered without HTML interpretation. */ }
  if(parsed?.type==='doc')return <div className="prose">{node(parsed,0)}</div>;
  return <div className="prose">{value.split(/\n\n+/).map((p,i)=><p key={i}>{p}</p>)}</div>;
}
