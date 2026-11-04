import 'server-only';
import type { createClient } from '@/lib/supabase/server';
import { normalizeImage } from '@/lib/validations/upload';
import { ApiError, databaseFailure } from '@/server/api';
import { hasPermission } from '@/server/resources';
import { referencedMediaId } from '@/lib/media-reference';

export async function prepareArtistPhoto(supabase: Awaited<ReturnType<typeof createClient>>, payload: Record<string, unknown>, current: Record<string, unknown>, roles: string[], actorId: string) {
  if (!['published', 'scheduled'].includes(String(payload.status ?? current.status))) return;
  for(const key of ['image_url','cover_url']) {
  const image = payload[key] === undefined ? current[key] : payload[key];
  const id = referencedMediaId(image);
  if (!id) continue;
  if (!(payload.public_consent ?? current.public_consent)) throw new ApiError(422, 'O artista precisa de autorizar a publicação do perfil e da fotografia.');
  const asset = await supabase.from('media_assets').select('is_public,bucket').eq('id', id).single();
  databaseFailure(asset.error);
  if (asset.data?.is_public && asset.data.bucket === 'media-public') continue;
  if (!hasPermission(roles, 'media.edit')) throw new ApiError(403, 'A fotografia precisa de ser publicada por um administrador ou gestor de media antes da aprovação do perfil.');
  await publishMedia(supabase, id, actorId);
  }
}

export async function publishMedia(supabase: Awaited<ReturnType<typeof createClient>>, id: string, actorId: string) {
  const { data: asset, error } = await supabase.from('media_assets').select('*').eq('id', id).single();
  databaseFailure(error);
  if (!asset) throw new ApiError(404, 'Ficheiro não encontrado.');
  if (asset.is_public && asset.bucket === 'media-public') return asset;
  const { data: file, error: downloadError } = await supabase.storage.from(asset.bucket).download(asset.path);
  databaseFailure(downloadError);
  if (!file) throw new ApiError(404, 'Ficheiro não encontrado.');
  const clean = await normalizeImage(new Uint8Array(await file.arrayBuffer()), asset.mime_type);
  const path = `${actorId}/${crypto.randomUUID()}.${clean.extension}`;
  const uploaded = await supabase.storage.from('media-public').upload(path, clean.bytes, { contentType: clean.mime, upsert: false });
  databaseFailure(uploaded.error);
  const result = await supabase.from('media_assets').update({ bucket: 'media-public', path, is_public: true, mime_type: clean.mime, size_bytes: clean.bytes.byteLength, version: asset.version + 1 }).eq('id', id).eq('version', asset.version).select().single();
  databaseFailure(result.error);
  if (!result.data) throw new ApiError(409, 'O ficheiro foi alterado. Actualize a página.');
  return result.data;
}
