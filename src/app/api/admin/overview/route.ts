import {NextResponse} from 'next/server';
import {apiIdentity,apiFailure,databaseFailure} from '@/server/api';
import {hasPermission} from '@/server/resources';
export async function GET(){try{
 const {supabase,roles}=await apiIdentity();
 const count=(table:string)=>supabase.from(table).select('id',{count:'exact',head:true});
 const queryResults=await Promise.all([
  count('artists').is('deleted_at',null),
  count('artists').eq('is_active',true).is('deleted_at',null),
  count('artists').eq('is_active',false).is('deleted_at',null),
  count('events').is('deleted_at',null),
  count('events').gte('starts_at',new Date().toISOString()).is('deleted_at',null),
  count('projects').is('deleted_at',null),
  count('posts').eq('status','published').is('deleted_at',null),
  count('artist_profile_drafts').eq('state','pending_review'),
  count('artists').eq('status','pending_review').is('deleted_at',null),
  ...['artists','events','projects','posts','opportunities','pages'].map(table=>count(table).in('status',['draft','pending_review']).is('deleted_at',null))
 ]);
 for(const result of queryResults)databaseFailure(result.error);
 const values=queryResults.map(result=>result.count??0);
 let unansweredMessages:number|null=null;
 if(hasPermission(roles,'messages.read')){const result=await count('contact_submissions').in('status',['new','in_progress']);databaseFailure(result.error);unansweredMessages=result.count??0;}
 let activity:unknown[]=[];
 if(hasPermission(roles,'audit.read')){const result=await supabase.from('audit_logs').select('*').order('created_at',{ascending:false}).limit(10);databaseFailure(result.error);activity=result.data??[];}
 return NextResponse.json({data:{artists:values[0],activeArtists:values[1],inactiveArtists:values[2],events:values[3],upcomingEvents:values[4],projects:values[5],publishedPosts:values[6],pendingArtists:values[7],pendingMemberships:values[8],drafts:values.slice(9).reduce((a,b)=>a+b,0),unansweredMessages},activity});
}catch(error){return apiFailure(error);}}
