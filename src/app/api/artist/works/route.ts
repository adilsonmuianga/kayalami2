import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { artistIdentity, rejectCrossOrigin, apiError } from "@/lib/artist-api";
import { artistWorkSchema } from "@/lib/artist-validation";

export async function POST(request: NextRequest) {
  const rejected = rejectCrossOrigin(request); if (rejected) return rejected;
  const identity = await artistIdentity(); if (!identity) return apiError("Entre com uma conta de artista para continuar.", 401);
  const parsed = artistWorkSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? "Verifique a obra.");
  const { data: artist } = await identity.supabase.from("artists").select("id").eq("owner_id", identity.user.id).maybeSingle();
  if (!artist) return apiError("Guarde primeiro o seu perfil artístico.");
  if (parsed.data.media_asset_id) {
    const { data: asset } = await identity.supabase.from("media_assets").select("id").eq("id", parsed.data.media_asset_id).eq("owner_id", identity.user.id).maybeSingle();
    if (!asset) return apiError("A imagem não pertence à sua conta.", 403);
  }
  const { error } = await identity.supabase.from("artist_works").insert({ ...parsed.data, external_url: parsed.data.external_url || null, artist_id: artist.id });
  if (error) return apiError("Não foi possível guardar a obra. Tente novamente.", 503);
  revalidatePath("/artista"); revalidatePath("/artistas");
  return NextResponse.json({ message: "Obra guardada. As alterações ao portefólio passam por revisão antes da publicação." });
}

export async function DELETE(request: NextRequest) {
  const rejected = rejectCrossOrigin(request); if (rejected) return rejected;
  const identity = await artistIdentity(); if (!identity) return apiError("Sessão inválida.", 401);
  const parsed = z.object({ id: z.uuid() }).strict().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("Obra inválida.");
  const { data: artist } = await identity.supabase.from("artists").select("id").eq("owner_id", identity.user.id).maybeSingle();
  if (!artist) return apiError("Perfil não encontrado.", 404);
  const { data, error } = await identity.supabase.from("artist_works").delete().eq("id", parsed.data.id).eq("artist_id", artist.id).select("id").maybeSingle();
  if (error || !data) return apiError("Não foi possível remover a obra.", 403);
  revalidatePath("/artista"); revalidatePath("/artistas");
  return NextResponse.json({ message: "Obra removida do portefólio. O ficheiro original permanece preservado na biblioteca." });
}
