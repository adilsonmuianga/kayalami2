import {NextResponse} from 'next/server';
import {apiIdentity,apiFailure,ApiError,checkOrigin,databaseFailure} from '@/server/api';
import {getFileKind,textSchema} from '@/lib/validations/content';
import {normalizeImage} from '@/lib/validations/upload';
import {readJson} from '@/server/api';
import {z} from 'zod';
export async function POST(request:Request){try{
 checkOrigin(request);const {supabase,user}=await apiIdentity('media.edit',true);
 const limit=4*1024*1024;
 if(Number(request.headers.get('content-length')??0)>limit+65536)throw new ApiError(413,'O ficheiro excede o limite de 4 MB.');
 if(!request.body)throw new ApiError(422,'Selecciona um ficheiro.');
 const reader=request.body.getReader();const chunks:Uint8Array[]=[];let total=0;
 while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit+65536){await reader.cancel();throw new ApiError(413,'O ficheiro excede o limite de 4 MB.');}chunks.push(value);}
 const bytesBody=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytesBody.set(chunk,offset);offset+=chunk.byteLength;}
 let body:FormData;try{body=await new Request(request.url,{method:'POST',headers:request.headers,body:bytesBody}).formData();}catch{throw new ApiError(422,'Não foi possível ler o ficheiro. Selecciona-o novamente.');}
 const file=body.get('file');if(!(file instanceof File))throw new ApiError(422,'Selecciona um ficheiro.');
 if(file.size===0||file.size>limit)throw new ApiError(413,'O ficheiro deve ter entre 1 byte e 4 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());const kind=getFileKind(bytes);
 if(!kind||!kind.mime.startsWith('image/')||kind.mime!==file.type)throw new ApiError(422,'O conteúdo do ficheiro não corresponde a uma imagem permitida. Usa JPG, PNG, WebP ou AVIF.');
 const extension=file.name.split('.').pop()?.toLowerCase();const allowed:Record<string,string[]>={'image/jpeg':['jpg','jpeg'],'image/png':['png'],'image/webp':['webp'],'image/avif':['avif']};
 if(!extension||!allowed[kind.mime]?.includes(extension))throw new ApiError(422,'A extensão do ficheiro não corresponde ao seu conteúdo.');
 const normalized=await normalizeImage(bytes,kind.mime);
 const alt=textSchema.parse(body.get('alt_text')??'');const credit=textSchema.parse(body.get('credit')??'');
 if(kind.mime.startsWith('image/')&&!alt.trim())throw new ApiError(422,'Descreve a imagem no campo de texto alternativo.');
 const isPublic=body.get('is_public')==='true';const bucket=isPublic?'media-public':'media-private';
 const path=`${user.id}/${crypto.randomUUID()}.${normalized.extension}`;
 const {error:uploadError}=await supabase.storage.from(bucket).upload(path,normalized.bytes,{contentType:normalized.mime,upsert:false});databaseFailure(uploadError);
 const {data,error}=await supabase.from('media_assets').insert({owner_id:user.id,bucket,path,original_name:file.name.slice(0,255),mime_type:normalized.mime,size_bytes:normalized.bytes.byteLength,alt_text:alt,credit,is_public:isPublic}).select().single();
 // An orphaned immutable object can be collected by the documented cleanup job;
 // never report success if the catalogue transaction did not succeed.
 databaseFailure(error);
 const url=isPublic?supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl:null;
 return NextResponse.json({data:{...data,url,public_url:url}},{status:201});
}catch(error){return apiFailure(error);}}

export async function PATCH(request:Request){try{
 checkOrigin(request);const {supabase,user}=await apiIdentity('media.edit',true);
 const {id}=z.object({id:z.string().uuid(),action:z.literal('publish')}).strict().parse(await readJson(request));
 const {data:asset,error:assetError}=await supabase.from('media_assets').select('*').eq('id',id).single();databaseFailure(assetError);
 if(!asset)throw new ApiError(404,'Ficheiro não encontrado.');
 if(asset.is_public)return NextResponse.json({data:{...asset,public_url:supabase.storage.from(asset.bucket).getPublicUrl(asset.path).data.publicUrl}});
 const {data:file,error:downloadError}=await supabase.storage.from(asset.bucket).download(asset.path);databaseFailure(downloadError);if(!file)throw new ApiError(404,'Ficheiro não encontrado.');
 const normalized=await normalizeImage(new Uint8Array(await file.arrayBuffer()),asset.mime_type);
 const path=`${user.id}/${crypto.randomUUID()}.${normalized.extension}`;
 const {error:uploadError}=await supabase.storage.from('media-public').upload(path,normalized.bytes,{contentType:normalized.mime,upsert:false});databaseFailure(uploadError);
 const {data,error}=await supabase.from('media_assets').update({bucket:'media-public',path,is_public:true,mime_type:normalized.mime,size_bytes:normalized.bytes.byteLength,version:asset.version+1}).eq('id',id).eq('version',asset.version).select().single();databaseFailure(error);
 const public_url=supabase.storage.from('media-public').getPublicUrl(path).data.publicUrl;
 return NextResponse.json({data:{...data,public_url,url:public_url}});
}catch(error){return apiFailure(error);}}
