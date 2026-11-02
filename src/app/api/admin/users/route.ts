import {NextResponse} from 'next/server';
import {z} from 'zod';
import {apiIdentity,apiFailure,checkOrigin,databaseFailure,readJson} from '@/server/api';
const roleSchema=z.object({user_id:z.string().uuid(),role:z.enum(['super_admin','admin','editor','publisher','media_manager','viewer']),action:z.enum(['grant','revoke'])}).strict();
export async function GET(request:Request){try{
 const {supabase}=await apiIdentity('users.manage');const params=new URL(request.url).searchParams;const page=Math.max(1,Math.min(10000,Number(params.get('page'))||1));const pageSize=Math.max(1,Math.min(100,Number(params.get('pageSize'))||30));
 let profileQuery=supabase.from('profiles').select('id,full_name,created_at',{count:'exact'}).order('created_at',{ascending:false}).range((page-1)*pageSize,page*pageSize-1);const search=params.get('search')?.trim().slice(0,120);if(search)profileQuery=profileQuery.ilike('full_name',`%${search.replace(/[%_\\]/g,'\\$&')}%`);
 const profiles=await profileQuery;databaseFailure(profiles.error);const ids=(profiles.data??[]).map(profile=>profile.id);
 const roles=ids.length?await supabase.from('user_roles').select('user_id,roles(name)').in('user_id',ids):{data:[],error:null};databaseFailure(roles.error);
 return NextResponse.json({data:(profiles.data??[]).map(profile=>({...profile,roles:(roles.data??[]).filter(role=>role.user_id===profile.id).flatMap(role=>{const related=role.roles as unknown as {name:string}|{name:string}[];return Array.isArray(related)?related.map(r=>r.name):related?[related.name]:[];})})),count:profiles.count??0,page,pageSize});
}catch(error){return apiFailure(error);}}
export async function PATCH(request:Request){try{
 checkOrigin(request);const {supabase}=await apiIdentity('users.manage',true);const body=roleSchema.parse(await readJson(request));
 const {error}=await supabase.rpc('assign_user_role',{target_user:body.user_id,requested_role:body.role,revoke_role:body.action==='revoke'});databaseFailure(error);
 return NextResponse.json({data:{user_id:body.user_id,role:body.role,action:body.action}});
}catch(error){return apiFailure(error);}}
