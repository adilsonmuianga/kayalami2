import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { artistIdentity, rejectCrossOrigin, apiError } from '@/lib/artist-api';
import { artistProfileSchema } from '@/lib/artist-validation';
import { artistSlug } from '@/lib/auth-helpers';
import { referencedMediaId } from '@/lib/media-reference';

export async function POST(request: NextRequest) {
  const rejected = rejectCrossOrigin(request); if (rejected) return rejected;
  const identity = await artistIdentity(); if (!identity) return apiError('Entre com uma conta de artista para continuar.', 401);
  const parsed = artistProfileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Verifique os campos.');
  const { submit, version, ...values } = parsed.data;
  const db = identity.supabase;
  const existingResult = await db.from('artists').select('id,slug,status,image_url,cover_url').eq('owner_id', identity.user.id).maybeSingle();
  if (existingResult.error) return apiError('Não foi possível consultar o perfil.', 503);
  let existing = existingResult.data;
  if (existing && ['trashed','archived','disabled'].includes(existing.status)) return apiError('Contacta a equipa para reactivar o perfil.', 403);
  for (const key of ['image_url','cover_url'] as const) {
    const value = values[key];
    if (!value || value === existing?.[key]) continue;
    const assetId = referencedMediaId(value);
    if (assetId) {
      const asset = await db.from('media_assets').select('id').eq('id', assetId).eq('owner_id', identity.user.id).maybeSingle();
      if (asset.error || !asset.data) return apiError('A fotografia não pertence à tua biblioteca.', 403);
    } else if (!value.startsWith('https://')) return apiError('Usa um link HTTPS para a fotografia.');
  }
  if (!existing) {
    // An unpublished anchor lets an incomplete draft own its future portfolio.
    const created = await db.from('artists').insert({ owner_id: identity.user.id, name: values.name.length >= 2 ? values.name : 'Perfil em preparação', slug: artistSlug(values.name || 'artista', identity.user.id), status: 'draft' }).select('id,slug,status,image_url,cover_url').single();
    if (created.error?.code === '23505') {
      const raced = await db.from('artists').select('id,slug,status,image_url,cover_url').eq('owner_id', identity.user.id).maybeSingle();
      existing = raced.data;
    } else existing = created.data;
    if (!existing) return apiError('Não foi possível preparar o rascunho. Tenta novamente.', 503);
  }
  const current = await db.from('artist_profile_drafts').select('id,version').eq('artist_id', existing.id).maybeSingle();
  if (current.error) return apiError('Não foi possível consultar o rascunho.', 503);
  if ((current.data?.version ?? 0) !== version) return apiError('O perfil foi alterado noutro separador. Actualiza a página antes de guardar.', 409);
  const payload = { ...values, cover_url: values.cover_url === undefined ? existing.cover_url : values.cover_url, state: submit ? 'pending_review' : 'draft' };
  const operation = current.data
    ? db.from('artist_profile_drafts').update(payload).eq('id', current.data.id).eq('version', version)
    : db.from('artist_profile_drafts').insert({ ...payload, artist_id: existing.id, owner_id: identity.user.id });
  const saved = await operation.select('id,artist_id,state,version').single();
  if (saved.error || !saved.data) return apiError(saved.error?.code === 'PGRST116' ? 'O rascunho mudou. Actualiza a página.' : 'Não foi possível guardar. Os dados continuam no formulário.', saved.error?.code === 'PGRST116' ? 409 : 503);
  revalidatePath('/artista', 'layout'); revalidatePath('/artistas', 'layout'); revalidatePath('/');
  return NextResponse.json({ message: submit ? 'Perfil submetido para revisão. A versão aprovada continua visível enquanto a equipa analisa as alterações.' : 'Rascunho guardado. Podes continuar mais tarde e submeter quando estiver pronto.', profile: saved.data });
}
