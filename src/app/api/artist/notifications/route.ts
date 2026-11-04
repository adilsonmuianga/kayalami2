import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { artistIdentity, rejectCrossOrigin, apiError } from '@/lib/artist-api';
import { revalidatePath } from 'next/cache';
export async function PATCH(request:NextRequest) {
  const rejected=rejectCrossOrigin(request);if(rejected)return rejected;
  const identity=await artistIdentity();if(!identity)return apiError('Inicia sessão.',401);
  const body=z.object({id:z.uuid()}).strict().safeParse(await request.json().catch(()=>null));
  if(!body.success)return apiError('Notificação inválida.');
  const result=await identity.supabase.from('system_notifications').update({read_at:new Date().toISOString()}).eq('id',body.data.id).eq('user_id',identity.user.id).select('id').maybeSingle();
  if(result.error||!result.data)return apiError('Não foi possível actualizar a notificação.',403);
  revalidatePath('/artista','layout');return NextResponse.json({ok:true});
}
