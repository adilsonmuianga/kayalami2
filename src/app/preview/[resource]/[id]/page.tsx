import Link from 'next/link';
import { redirect,notFound } from 'next/navigation';
import { getIdentity } from '@/lib/auth';
import { getPublicData } from '@/server/queries';
import { RichText } from '@/components/public/rich-text';
import { PageBlocks } from '@/components/public/page-blocks';
import { safeHref } from '@/lib/utils';
import type { PageSection } from '@/lib/types';
export const metadata={title:'Pré-visualização privada',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';
export default async function Preview({params}:{params:Promise<{resource:string;id:string}>}) {
 const {resource,id}=await params;const identity=await getIdentity();if(!identity)redirect('/admin/login');if(!identity.isStaff)redirect('/artista');if(!['artists','events','projects','posts','opportunities','pages','galleries'].includes(resource))notFound();
 if(identity.aal!=='aal2')redirect(`/auth/mfa?next=${encodeURIComponent(`/preview/${resource}/${id}`)}`);
 const {data:entry,error}=await identity.supabase.from(resource).select('*').eq('id',id).maybeSingle();if(error||!entry)notFound();
 let sections:PageSection[]=[];if(resource==='pages'){const result=await identity.supabase.from('page_sections').select('*').eq('page_id',id).order('sort_order');if(result.error)throw new Error('Não foi possível preparar a pré-visualização.');sections=result.data||[];}
 return <><div className="notice">Pré-visualização privada · Estado: {entry.status} · <Link href="/admin">Voltar ao painel</Link></div>{sections.length?<PageBlocks sections={sections} data={await getPublicData()}/>:<article className="container section"><h1 className="detail-title">{entry.name||entry.title}</h1>{entry.image_url&&<img className="detail-image" src={safeHref(entry.image_url)} alt={entry.name||entry.title} width="1200" height="600"/>}<div className="cms-text"><RichText value={entry.biography||entry.body||entry.description}/></div></article>}</>;
}
