import 'server-only';
import {cache} from 'react';
import {createClient} from '@/lib/supabase/server';
import {isSupabaseConfigured} from '@/lib/env';
import type {Artist,ArtisticCategory,Event,Gallery,Opportunity,Page,Partner,Post,Project,PublicData,SiteSettings,TeamMember} from '@/lib/types';
import {demoData} from '@/server/demo';
import {resolveNavigation,type NavigationRow} from '@/lib/navigation';

// Public content filters are explicit even for signed-in staff: their RLS read
// permission must never turn a public route into a preview of all draft content.
function assertQuery(error:{message:string}|null){if(error)throw new Error(`Não foi possível carregar os conteúdos: ${error.message}`);}
export const getPublicData=cache(async ():Promise<PublicData>=>{
 if(!isSupabaseConfigured){
  if(process.env.DEMO_MODE==='true')return structuredClone(demoData);
  throw new Error('O serviço de conteúdos ainda não está configurado.');
 }
 const supabase=await createClient();const now=new Date().toISOString();
 const content=(table:string,selection='*')=>supabase.from(table).select(selection).in('status',['published','scheduled']).lte('published_at',now).is('deleted_at',null).order('created_at',{ascending:false});
 const [artists,events,projects,posts,opportunities,categories,settings,pages,partners,galleries,navigation,sections,team]=await Promise.all([
  content('artists','*,artist_categories(artistic_categories(*))').eq('is_active',true).eq('public_consent',true),content('events'),content('projects'),content('posts'),content('opportunities'),
  supabase.from('artistic_categories').select('*').order('sort_order'),supabase.from('site_settings').select('value').eq('key','global').maybeSingle(),
  content('pages'),supabase.from('partners').select('*').eq('is_active',true).order('sort_order'),content('galleries'),
  supabase.from('navigation_items').select('*,navigation_menus!inner(slug,is_active)').eq('is_active',true).eq('navigation_menus.is_active',true).in('navigation_menus.slug',['principal','header','footer']).order('sort_order'),
  supabase.from('page_sections').select('*').eq('is_active',true).order('sort_order'),
  supabase.from('team_members').select('id,name,position,biography,image_url').eq('is_active',true).eq('public_consent',true).order('sort_order'),
 ]);
 for(const result of [artists,events,projects,posts,opportunities,categories,settings,pages,partners,galleries,navigation,sections,team])assertQuery(result.error);
 if(!settings.data?.value)throw new Error('As configurações públicas ainda não foram publicadas.');
 const siteSettings={...(settings.data.value as SiteSettings),...resolveNavigation((navigation.data??[]) as unknown as NavigationRow[])};
 const pageRows=(pages.data??[]) as unknown as Page[];
 for(const page of pageRows)page.sections=(sections.data??[]).filter(section=>section.page_id===page.id);
 const artistRows=(artists.data??[]).map(row=>{const artist=row as unknown as Artist&{artist_categories?:{artistic_categories:ArtisticCategory|ArtisticCategory[]}[]};const {artist_categories,...fields}=artist;return {...fields,categories:(artist_categories??[]).flatMap(relation=>relation.artistic_categories??[])};});
 return {team:(team.data??[]) as TeamMember[],artists:artistRows,events:(events.data??[]) as unknown as Event[],projects:(projects.data??[]) as unknown as Project[],posts:(posts.data??[]) as unknown as Post[],opportunities:(opportunities.data??[]) as unknown as Opportunity[],categories:(categories.data??[]) as ArtisticCategory[],settings:siteSettings,pages:pageRows,partners:(partners.data??[]) as Partner[],galleries:(galleries.data??[]) as unknown as Gallery[],demo:siteSettings.demo_mode===true};
});
export async function getPublicEntity(resource:'artists'|'events'|'projects'|'posts'|'opportunities'|'pages'|'galleries',slug:string){
 const data=await getPublicData();return data[resource].find(entity=>entity.slug===slug)??null;
}
