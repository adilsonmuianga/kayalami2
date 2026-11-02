import {NextResponse} from 'next/server';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {apiFailure,apiIdentity,ApiError,checkOrigin,databaseFailure,readJson} from '@/server/api';
import {resources} from '@/server/resources';
const querySchema=z.object({resource:z.enum(['artists','events','projects','posts','opportunities','pages','galleries']),record_id:z.string().uuid()});
export async function GET(request:Request){try{
 const {supabase}=await apiIdentity('content.edit');const params=new URL(request.url).searchParams;const body=querySchema.parse({resource:params.get('resource'),record_id:params.get('record_id')});
 const {data,error}=await supabase.from('content_revisions').select('*').eq('table_name',body.resource).eq('record_id',body.record_id).order('created_at',{ascending:false}).limit(40);databaseFailure(error);return NextResponse.json({data:data??[]});
}catch(error){return apiFailure(error);}}
export async function POST(request:Request){try{
 checkOrigin(request);const {supabase}=await apiIdentity('content.edit',true);const body=querySchema.extend({revision_id:z.string().uuid()}).strict().parse(await readJson(request));
 const {data:revision,error:readError}=await supabase.from('content_revisions').select('snapshot').eq('id',body.revision_id).eq('table_name',body.resource).eq('record_id',body.record_id).single();databaseFailure(readError);
 if(!revision?.snapshot)throw new ApiError(404,'Revisão não encontrada.');const config=resources[body.resource];
 const fields=Object.fromEntries(Object.entries(revision.snapshot as Record<string,unknown>).filter(([key])=>Object.hasOwn(config.schema.shape,key)&&!['owner_id','is_active','public_consent'].includes(key)));
 const payload=config.schema.partial().parse({...fields,status:'draft',published_at:null,...(Object.hasOwn(config.schema.shape,'is_featured')?{is_featured:false}:{})});
 const {data,error}=await supabase.from(config.table).update({...payload,deleted_at:null}).eq('id',body.record_id).select().single();databaseFailure(error);revalidatePath('/','layout');return NextResponse.json({data});
}catch(error){return apiFailure(error);}}
