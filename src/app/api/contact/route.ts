import {createHmac} from 'node:crypto';
import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {isSupabaseConfigured} from '@/lib/env';
import {contactSchema} from '@/lib/validations/content';
import {apiFailure,ApiError,checkOrigin,databaseFailure,readJson} from '@/server/api';
export async function POST(request:Request){try{
 checkOrigin(request);if(!isSupabaseConfigured)throw new ApiError(503,'O formulário ficará disponível quando o serviço de dados estiver configurado.');
 const body=contactSchema.parse(await readJson(request));
 // Supabase also applies a transactional per-address quota. The API adds a
 // one-hour network quota without persisting raw network identifiers.
 const address=request.headers.get('x-real-ip')??request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()??'unknown';
 const secret=process.env.CONTACT_HASH_SECRET;if(!secret||secret.length<32)throw new ApiError(503,'O formulário aguarda a configuração de segurança.');
 const day=new Date().toISOString().slice(0,10);const rateKey=createHmac('sha256',secret).update(`kayalami-contact:${day}:${address}`).digest('hex');
 const supabase=await createClient();const {data,error}=await supabase.rpc(body.artist_id?'submit_collaboration':'submit_contact',{...(body.artist_id?{p_artist_id:body.artist_id}:{}),p_name:body.name,p_email:body.email,p_subject:body.subject,p_message:body.message,p_consent:body.privacy_consent,p_rate_key:rateKey});
 if(error?.code==='22023'&&body.artist_id)throw new ApiError(409,'O perfil do artista já não está disponível. Actualize a página antes de enviar.');
 if(error?.code==='P0001')throw new ApiError(429,'Recebemos vários pedidos recentes. Tenta novamente mais tarde.');databaseFailure(error);
 if(!data)throw new ApiError(503,'Não foi possível confirmar a gravação da mensagem. Tenta novamente.');
 return NextResponse.json({data:{id:data},message:'A tua mensagem foi recebida.'},{status:201});
}catch(error){return apiFailure(error);}}
