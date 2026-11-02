import {NextResponse} from 'next/server';
import {getIdentity} from '@/lib/auth';
import {isSupabaseConfigured} from '@/lib/env';
import {hasPermission} from '@/server/resources';

export class ApiError extends Error { constructor(public status:number,message:string){super(message);} }
export async function apiIdentity(permission='admin.read',write=false) {
 if(!isSupabaseConfigured) throw new ApiError(503,'O serviço de dados ainda não está configurado.');
 const identity=await getIdentity();
 if(!identity) throw new ApiError(401,'Inicia sessão para continuar.');
 if(!identity.isStaff||!hasPermission(identity.roles,permission)) throw new ApiError(403,'Não tens autorização para esta operação.');
 if(write && identity.aal!=='aal2') throw new ApiError(403,'Confirma a autenticação de dois factores antes de alterar dados.');
 return identity;
}
export function checkOrigin(request:Request) {
 const origin=request.headers.get('origin');
 if(!origin) return;
 const normalize = (url: string) => url.replace('0.0.0.0', 'localhost').replace('127.0.0.1', 'localhost');
 const reqOrigin = new URL(request.url).origin;
 if(normalize(origin) !== normalize(reqOrigin)) {
   throw new ApiError(403,'Origem do pedido não autorizada.');
 }
 const fetchSite=request.headers.get('sec-fetch-site');
 if(fetchSite==='cross-site') throw new ApiError(403,'Origem do pedido não autorizada.');
}
export async function readJson(request:Request) {
 if(!request.headers.get('content-type')?.includes('application/json')) throw new ApiError(415,'Envia dados JSON.');
 if(Number(request.headers.get('content-length')??0)>250000) throw new ApiError(413,'O conteúdo é demasiado grande.');
 const raw=await request.text();
 if(raw.length>250000) throw new ApiError(413,'O conteúdo é demasiado grande.');
 try{return JSON.parse(raw) as unknown;}catch{throw new ApiError(400,'JSON inválido.');}
}
export function apiFailure(error:unknown) {
 if(error instanceof ApiError)return NextResponse.json({error:error.message},{status:error.status});
 if(error && typeof error==='object' && 'issues' in error)return NextResponse.json({error:'Revê os campos enviados.',details:(error as {issues:unknown}).issues},{status:422});
 console.error('[KAYALAMI API]',error instanceof Error?error.message:'Operation failed');
 return NextResponse.json({error:'Não foi possível concluir a operação. Tenta novamente.'},{status:500});
}
export function databaseFailure(error:{code?:string;message?:string}|null) {
 if(!error)return;
 if(error.code==='42501')throw new ApiError(403,'A base de dados recusou esta alteração. Confirma as permissões e o MFA.');
 if(error.code==='23505')throw new ApiError(409,'Já existe um registo com estes dados.');
 if(error.code==='23503')throw new ApiError(409,'Este registo tem relações que devem ser resolvidas primeiro.');
 if(error.code==='23514'||error.code==='22023')throw new ApiError(422,'Os dados não cumprem as regras de publicação.');
 if(error.code==='PGRST116')throw new ApiError(404,'Registo não encontrado ou sem acesso.');
 throw new Error(error.message??'Database operation failed');
}
