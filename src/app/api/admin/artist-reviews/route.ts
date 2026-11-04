import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { apiIdentity, apiFailure, checkOrigin, readJson, databaseFailure, ApiError } from '@/server/api';
import { prepareArtistPhoto, publishMedia } from '@/server/publish-media';
import { hasPermission } from '@/server/resources';

export async function GET(request: Request) {
  try {
    const {supabase} = await apiIdentity('content.edit');
    const params = new URL(request.url).searchParams;
    const page = Math.max(1,Math.min(1000,Number(params.get('page'))||1));
    const state = params.get('state') === 'changes_requested' ? 'changes_requested' : 'pending_review';
    const result = await supabase.from('artist_profile_drafts').select('*,artist:artists(name,status,slug,biography,specialty,location,image_url,cover_url,public_consent,deleted_at)',{count:'exact'}).eq('state',state).order('updated_at').range((page-1)*20,page*20-1);
    databaseFailure(result.error);
    const ids = (result.data??[]).map(d=>d.artist_id);
    const works = ids.length ? await supabase.from('artist_works').select('*,media:media_assets(is_public)').in('artist_id',ids).order('sort_order') : {data:[],error:null};
    databaseFailure(works.error);
    return NextResponse.json({data:result.data??[],works:works.data??[],count:result.count??0,page});
  } catch(error) { return apiFailure(error); }
}

const decisionSchema = z.object({id:z.uuid(),version:z.number().int().positive(),decision:z.enum(['approve','request_changes']),comment:z.string().trim().max(4000)}).strict();
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const {supabase,roles,user} = await apiIdentity('content.edit',true);
    const body = decisionSchema.parse(await readJson(request));
    if (body.decision==='request_changes' && body.comment.length<3) throw new ApiError(422,'Explique ao artista o que precisa de alterar.');
    if (body.decision==='approve') {
      if (!hasPermission(roles,'content.publish')) throw new ApiError(403,'A aprovação exige permissão de publicação.');
      const draft = await supabase.from('artist_profile_drafts').select('*').eq('id',body.id).single();
      databaseFailure(draft.error);
      if (draft.data?.version!==body.version || draft.data?.state!=='pending_review') throw new ApiError(409,'O rascunho mudou. Actualize a revisão antes de decidir.');
      for (const key of ['image_url','cover_url']) {
        await prepareArtistPhoto(supabase,{status:'published',public_consent:draft.data.public_consent,image_url:draft.data[key]},{},roles,user.id);
      }
      const works = await supabase.from('artist_works').select('media_asset_id,media:media_assets(is_public)').eq('artist_id',draft.data.artist_id).eq('pending_removal',false);
      databaseFailure(works.error);
      for (const work of works.data??[]) {
        if (!work.media_asset_id) continue;
        const media = work.media as unknown as {is_public:boolean}|null;
        if (media?.is_public) continue;
        if (!hasPermission(roles,'media.edit')) throw new ApiError(403,'A equipa de media deve publicar as imagens das obras antes da aprovação.');
        await publishMedia(supabase,work.media_asset_id,user.id);
      }
    }
    const result = await supabase.rpc('review_artist_profile',{p_draft_id:body.id,p_version:body.version,p_decision:body.decision,p_comment:body.comment});
    if (result.error?.code==='40001') throw new ApiError(409,'O rascunho mudou. Actualize a revisão antes de decidir.');
    databaseFailure(result.error);
    revalidatePath('/','layout');
    return NextResponse.json({message:body.decision==='approve'?'Versão aprovada e artista notificado no portal.':'Pedido de alterações enviado para as notificações do artista.'});
  } catch(error) { return apiFailure(error); }
}
