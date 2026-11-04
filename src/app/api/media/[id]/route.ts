import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getIdentity } from '@/lib/auth';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie' };
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json({ error: 'Ficheiro não encontrado.' }, { status: 404, headers });
  const supabase = await createClient();
  const { data: asset, error } = await supabase.from('media_assets').select('bucket,path,is_public').eq('id', parsed.data).maybeSingle();
  if (error || !asset) return NextResponse.json({ error: 'Ficheiro não encontrado.' }, { status: 404, headers });
  if (asset.is_public && asset.bucket === 'media-public') return NextResponse.redirect(supabase.storage.from(asset.bucket).getPublicUrl(asset.path).data.publicUrl, { headers });
  const identity = await getIdentity();
  if (!identity || (identity.isStaff && identity.aal !== 'aal2')) return NextResponse.json({ error: 'Acesso reservado.' }, { status: 403, headers });
  // Storage policies check ownership and media permissions again.
  const signed = await supabase.storage.from(asset.bucket).createSignedUrl(asset.path, 60);
  if (signed.error || !signed.data?.signedUrl) return NextResponse.json({ error: 'Ficheiro não encontrado.' }, { status: 404, headers });
  return NextResponse.redirect(signed.data.signedUrl, { headers });
}
