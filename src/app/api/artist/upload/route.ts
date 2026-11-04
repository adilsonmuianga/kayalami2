import { NextRequest, NextResponse } from "next/server";
import { artistIdentity, rejectCrossOrigin, apiError } from "@/lib/artist-api";
import { inspectImage } from "@/lib/artist-validation";
import { normalizeImage } from "@/lib/validations/upload";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  const rejected = rejectCrossOrigin(request); if (rejected) return rejected;
  const identity = await artistIdentity(); if (!identity) return apiError("Entre com uma conta de artista para continuar.", 401);
  const limit = 4 * 1024 * 1024;
  if (Number(request.headers.get("content-length")) > limit + 65536) return apiError("A imagem deve ter até 4 MB.", 413);
  // Bound streamed bodies too: Content-Length alone is not a trustworthy size limit.
  let form: FormData | null = null;
  if (request.body) {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > limit + 65536) { await reader.cancel(); return apiError("A imagem deve ter até 4 MB.", 413); }
        chunks.push(value);
      }
      const body = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
      form = await new Request(request.url, { method: "POST", headers: request.headers, body }).formData();
    } catch { return apiError("Não foi possível ler o ficheiro. Volte a seleccioná-lo."); }
  }
  const file = form?.get("file");
  if (!(file instanceof File) || !file.size || file.size > limit) return apiError("Seleccione uma imagem até 4 MB.", 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = inspectImage(bytes);
  const extension = file.name.split(".").at(-1)?.toLowerCase();
  if (!detected || detected.mime !== file.type || ![detected.extension, ...(detected.extension === "jpg" ? ["jpeg"] : [])].includes(extension ?? "")) return apiError("O ficheiro não é uma imagem JPEG, PNG ou WebP válida.");
  let cleanImage: Buffer;
  try {
    // Decode, resize and re-encode to strip appended payloads, EXIF and unsafe metadata.
    cleanImage = (await normalizeImage(bytes, detected.mime)).bytes;
    if (cleanImage.length > limit) return apiError("A imagem processada ultrapassa 4 MB. Reduza as dimensões e volte a tentar.", 413);
  } catch { return apiError("A imagem está danificada ou tem dimensões excessivas. Exporte uma nova imagem JPEG, PNG ou WebP."); }
  // A per-owner storage budget limits accidental abuse; native Auth limits protect authentication.
  const { count, error: countError } = await identity.supabase.from("media_assets").select("id", { count: "exact", head: true }).eq("owner_id", identity.user.id);
  if (countError) return apiError("Não foi possível verificar a biblioteca. Tente novamente.", 503);
  if ((count ?? 0) >= 100) return apiError("A sua biblioteca atingiu 100 ficheiros. Contacte a equipa para gerir o espaço.", 429);
  const isPublic = form?.get("is_public") === "true" || form?.get("bucket") === "media-public";
  const bucket = isPublic ? "media-public" : "media-private";
  const path = `${identity.user.id}/${crypto.randomUUID()}.webp`;
  const { error: uploadError } = await identity.supabase.storage.from(bucket).upload(path, cleanImage, { contentType: "image/webp", upsert: false, cacheControl: "3600" });
  if (uploadError) return apiError("Não foi possível carregar a imagem. Tente novamente.", 503);
  const { data, error: assetError } = await identity.supabase.from("media_assets").insert({ owner_id: identity.user.id, bucket, path, original_name: file.name.slice(0, 240), mime_type: "image/webp", size_bytes: cleanImage.length, alt_text: String(form?.get("alt_text") ?? "").trim().slice(0, 500), credit: String(form?.get("credit") ?? "").trim().slice(0, 200), is_public: isPublic }).select("id").single();
  if (assetError || !data) {
    await identity.supabase.storage.from(bucket).remove([path]);
    return apiError("O ficheiro não ficou registado. Volte a carregá-lo.", 503);
  }
  if (isPublic) {
    const { data: pubUrl } = identity.supabase.storage.from(bucket).getPublicUrl(path);
    return NextResponse.json({ id: data.id, url: pubUrl?.publicUrl ?? null, message: "Imagem carregada com sucesso." }, { status: 201 });
  }
  const { data: signed } = await identity.supabase.storage.from(bucket).createSignedUrl(path, 900);
  return NextResponse.json({ id: data.id, url: signed?.signedUrl ?? null, message: "Imagem carregada em privado. A equipa fará a revisão antes de a publicar." }, { status: 201 });
}
