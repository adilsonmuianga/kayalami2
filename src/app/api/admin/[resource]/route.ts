import {NextResponse} from 'next/server';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {resources,hasPermission} from '@/server/resources';
import {ApiError,apiFailure,apiIdentity,checkOrigin,databaseFailure,readJson} from '@/server/api';
import {prepareArtistPhoto} from '@/server/publish-media';

type Context={params:Promise<{resource:string}>};
const actionSchema=z.object({id:z.string().uuid(),action:z.enum(['publish','unpublish','submit_review','archive','restore','duplicate','trash','disable','activate','feature','unfeature','schedule']),published_at:z.string().datetime({offset:true}).optional()}).strict();
const publicPaths=['/','/sobre','/artistas','/eventos','/projectos','/publicacoes','/oportunidades','/galeria','/contactos'];
function invalidate(){for(const path of publicPaths)revalidatePath(path,'layout');}
async function getResource(context:Context){const {resource}=await context.params; const config=resources[resource];if(!config)throw new ApiError(404,'Módulo não encontrado.');return {name:resource,...config};}
export async function GET(request:Request,context:Context){try{
 const config=await getResource(context);
 const permission=config.name==='contact_submissions'?'messages.read':config.readonly?config.permission:'admin.read';
 const {supabase}=await apiIdentity(permission);
 const params=new URL(request.url).searchParams;
 const page=Math.max(1,Math.min(10000,Number(params.get('page'))||1));
 const pageSize=Math.max(1,Math.min(100,Number(params.get('pageSize'))||30));
 const selections:Record<string,string>={contact_submissions:'*,artist:artists(name)',artist_categories:'*,artist:artists(name),category:artistic_categories(name)',event_artists:'*,event:events(title),artist:artists(name)',project_artists:'*,project:projects(title),artist:artists(name)',gallery_items:'*,gallery:galleries(title),media:media_assets(original_name)',artist_works:'*,artist:artists(name),media:media_assets(original_name)'};
 let query=supabase.from(config.table).select(selections[config.name]??'*',{count:'exact'});
 const search=params.get('search')?.trim().slice(0,120);
 if(search&&config.search)query=query.ilike(config.search,`%${search.replace(/[%_\\]/g,'\\$&')}%`);
 const status=params.get('status');
 if(status&&Object.hasOwn(config.schema.shape,'status')){const parsed=config.schema.shape.status.safeParse(status);if(parsed.success)query=query.eq('status',status);}
 if(config.softDelete && params.get('trash')!=='true'&&status!=='trashed')query=query.is('deleted_at',null);
 // Only allow explicit indexed relationship filters, never arbitrary column names.
 for(const column of ['page_id','artist_id','event_id','project_id','gallery_id','menu_id','record_id','table_name']){
  const value=params.get(column);if(value && (column==='table_name'?Object.hasOwn(resources,value):z.string().uuid().safeParse(value).success)){
   if(Object.hasOwn(config.schema.shape,column)||((config.name==='content_revisions'||config.name==='page_revisions')&&['record_id','table_name','page_id'].includes(column)))query=query.eq(column,value);
  }
 }
 const orderedBy=['artistic_categories','page_sections','navigation_items','partners','team_members','social_links','gallery_items','artist_works'].includes(config.name)?'sort_order': ['navigation_menus','artist_categories','event_artists','project_artists'].includes(config.name)?'id':config.name==='site_settings'?'updated_at':'created_at';
 const {data,error,count}=await query.order(orderedBy,{ascending:orderedBy==='sort_order'}).range((page-1)*pageSize,page*pageSize-1);
 databaseFailure(error);
 if(config.name==='media_assets'){
  const assets=await Promise.all((data??[]).map(async row=>{const asset=row as unknown as Record<string,unknown>&{bucket:string;path:string;is_public:boolean};if(asset.is_public)return {...asset,public_url:supabase.storage.from(asset.bucket).getPublicUrl(asset.path).data.publicUrl};const signed=await supabase.storage.from(asset.bucket).createSignedUrl(asset.path,60);databaseFailure(signed.error);return {...asset,signed_url:signed.data?.signedUrl??null};}));
  return NextResponse.json({data:assets,count:count??0,page,pageSize});
 }
 if(config.name==='contact_submissions'){const messages=(data??[]).map(row=>{const message=row as unknown as Record<string,unknown>&{artist:{name:string}|null};return {...message,artist_name:message.artist?.name??'Pedido geral'};});return NextResponse.json({data:messages,count:count??0,page,pageSize});}
 return NextResponse.json({data:data??[],count:count??0,page,pageSize});
}catch(error){return apiFailure(error);}}
export async function POST(request:Request,context:Context){try{
 checkOrigin(request);const config=await getResource(context);if(config.readonly||['contact_submissions','media_assets'].includes(config.name))throw new ApiError(405,'Este módulo não permite criação directa.');
 const {supabase,roles,user}=await apiIdentity(config.permission,true);const payload=config.schema.partial().parse(await readJson(request));
 if('status' in payload&&['published','scheduled'].includes(String(payload.status))&&!hasPermission(roles,'content.publish'))throw new ApiError(403,'A publicação exige autorização de publicação.');
 if(config.name==='artist_works'&&payload.media_asset_id&&payload.external_url)throw new ApiError(422,'Escolhe apenas uma opção: carregar imagem ou colocar link.');
 if(config.name==='artists')await prepareArtistPhoto(supabase,payload,{},roles,user.id);
 const {data,error}=await supabase.from(config.table).insert(payload).select().single();databaseFailure(error);invalidate();return NextResponse.json({data},{status:201});
}catch(error){return apiFailure(error);}}
export async function PATCH(request:Request,context:Context){try{
 checkOrigin(request);const config=await getResource(context);if(config.readonly)throw new ApiError(405,'Este módulo é de consulta.');
 const {supabase,roles,user}=await apiIdentity(config.permission,true);const raw=await readJson(request);
 const id=z.object({id:z.string().uuid()}).passthrough().parse(raw).id;
 let payload:Record<string,unknown>;
 if(typeof raw==='object'&&raw!==null&&'action' in raw){
  const action=actionSchema.parse(raw);if(!config.softDelete)throw new ApiError(422,'Esta acção não se aplica ao módulo.');
  if(['publish','schedule'].includes(action.action)&&!hasPermission(roles,'content.publish'))throw new ApiError(403,'A publicação exige autorização de publicação.');
  const {data:current,error:readError}=await supabase.from(config.table).select('*').eq('id',id).single();databaseFailure(readError);
  if(config.name==='artists'&&['publish','schedule'].includes(action.action)){const draft=await supabase.from('artist_profile_drafts').select('id').eq('artist_id',id).in('state',['pending_review','changes_requested']).maybeSingle();databaseFailure(draft.error);if(draft.data)throw new ApiError(409,'Use Revisões dos artistas para comparar e decidir sobre a versão submetida.');}
  if(action.action==='duplicate'){
   const copy=config.schema.partial().parse(current?Object.fromEntries(Object.entries(current).filter(([key])=>Object.hasOwn(config.schema.shape,key))):{});
   if('slug' in copy)copy.slug=`${copy.slug}-copia-${crypto.randomUUID().slice(0,6)}`;
   if('name' in copy)copy.name=`${copy.name} (cópia)`;if('title' in copy)copy.title=`${copy.title} (cópia)`;
   if('owner_id' in copy)copy.owner_id=null;if('status' in copy)copy.status='draft';if('published_at' in copy)copy.published_at=null;if('is_featured' in copy)copy.is_featured=false;
   const {data,error}=await supabase.from(config.table).insert(copy).select().single();databaseFailure(error);invalidate();return NextResponse.json({data},{status:201});
  }
  const actions:Record<string,Record<string,unknown>>={publish:{status:'published',published_at:new Date().toISOString(),deleted_at:null},unpublish:{status:'unpublished'},submit_review:{status:'pending_review'},archive:{status:'archived'},restore:{status:'draft',deleted_at:null,is_featured:false},trash:{status:'trashed',deleted_at:new Date().toISOString(),is_featured:false},disable:config.name==='artists'?{is_active:false,is_featured:false}:{status:'disabled'},activate:config.name==='artists'?{is_active:true}:{status:'draft'},feature:{is_featured:true},unfeature:{is_featured:false},schedule:{status:'scheduled',published_at:action.published_at}};
  if(['feature','unfeature'].includes(action.action)&&!Object.hasOwn(config.schema.shape,'is_featured'))throw new ApiError(422,'Este módulo não suporta destaques.');
  if(action.action==='schedule'&&(!action.published_at||new Date(action.published_at).getTime()<=Date.now()))throw new ApiError(422,'Escolhe uma data futura.');
  payload=actions[action.action];
  if(config.name==='galleries'){delete payload.is_featured;}
 }else{
  const parsed=z.object({id:z.string().uuid()}).passthrough().parse(raw);const {id:_id,...fields}=parsed;void _id;payload=config.schema.partial().parse(fields);
  if('status' in payload&&['published','scheduled'].includes(String(payload.status))&&!hasPermission(roles,'content.publish'))throw new ApiError(403,'A publicação exige autorização de publicação.');
 }
 if(Object.keys(payload).length===0)throw new ApiError(422,'Nenhuma alteração foi enviada.');
 if(config.name==='artist_works'){
  const current=await supabase.from('artist_works').select('media_asset_id,external_url').eq('id',id).single();databaseFailure(current.error);
  const imageId=payload.media_asset_id===undefined?current.data?.media_asset_id:payload.media_asset_id;
  const link=payload.external_url===undefined?current.data?.external_url:payload.external_url;
  if(imageId&&link)throw new ApiError(422,'Escolhe apenas uma opção: carregar imagem ou colocar link.');
 }
 if(config.name==='artists'){
  const current=await supabase.from('artists').select('*').eq('id',id).single();databaseFailure(current.error);
  if(!hasPermission(roles,'content.publish')&&['published','scheduled'].includes(String(current.data?.status))){
   if(typeof raw==='object'&&raw!==null&&'action' in raw&&raw.action!=='submit_review')throw new ApiError(403,'Esta acção exige permissão de publicação.');
   const profileFields=['name','biography','specialty','location','image_url','cover_url','public_consent'];
   if(Object.keys(payload).some(key=>!profileFields.includes(key)&&key!=='status'))throw new ApiError(403,'Só pode propor alterações ao conteúdo do perfil.');
   const draft=Object.fromEntries(profileFields.map(key=>[key,payload[key]===undefined?current.data?.[key]:payload[key]]));
   const saved=await supabase.from('artist_profile_drafts').upsert({...draft,artist_id:id,owner_id:current.data?.owner_id,state:'pending_review'},{onConflict:'artist_id'}).select().single();databaseFailure(saved.error);invalidate();return NextResponse.json({data:saved.data,message:'Alterações enviadas para revisão. A versão aprovada continua pública.'});
  }
  // Publishers may update approved profiles directly; artists and editors use drafts.
  if(hasPermission(roles,'content.publish'))await prepareArtistPhoto(supabase,payload,current.data??{},roles,user.id);
 }
 const {data,error}=await supabase.from(config.table).update(payload).eq('id',id).select().single();
 databaseFailure(error);
 if (config.name === 'artists' && data?.owner_id) {
  if (payload.status === 'published') {
   await supabase.from('notifications').insert({
    user_id: data.owner_id,
    title: 'Perfil Aprovado! 🎉',
    body: 'O seu perfil de artista foi aprovado e agora está publicado no directório oficial da KAYALAMI.',
    link: `/artistas/${data.slug || ''}`,
    created_at: new Date().toISOString(),
   });
  } else if (payload.status === 'unpublished') {
   await supabase.from('notifications').insert({
    user_id: data.owner_id,
    title: 'Perfil Despublicado',
    body: 'O seu perfil de artista foi despublicado temporariamente pela administração.',
    link: '/artista/perfil',
    created_at: new Date().toISOString(),
   });
  }
 }
 invalidate();
 return NextResponse.json({data});
}catch(error){return apiFailure(error);}}
export async function DELETE(request:Request,context:Context){try{
 checkOrigin(request);const config=await getResource(context);if(config.readonly||config.name==='media_assets'||config.name==='contact_submissions')throw new ApiError(405,'A eliminação deste registo requer revisão das dependências e retenção.');
 const {supabase}=await apiIdentity(config.permission,true);const {id}=z.object({id:z.string().uuid()}).strict().parse(await readJson(request));
 const query=config.softDelete?supabase.from(config.table).update({status:'trashed',deleted_at:new Date().toISOString(),...(config.name==='galleries'?{}:{is_featured:false})}):supabase.from(config.table).delete();
 const {data,error}=await query.eq('id',id).select().single();databaseFailure(error);invalidate();return NextResponse.json({data});
}catch(error){return apiFailure(error);}}
