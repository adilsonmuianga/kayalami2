import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { artistIdentity, rejectCrossOrigin, apiError } from "@/lib/artist-api";
import { artistProfileSchema } from "@/lib/artist-validation";
import { artistSlug } from "@/lib/auth-helpers";

export async function POST(request: NextRequest) {
  const rejected = rejectCrossOrigin(request); if (rejected) return rejected;
  const identity = await artistIdentity(); if (!identity) return apiError("Entre com uma conta de artista para continuar.", 401);
  const parsed = artistProfileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? "Verifique os campos.");
  const { submit, ...values } = parsed.data;
  const { data: existing, error: readError } = await identity.supabase.from("artists").select("id,slug,status").eq("owner_id", identity.user.id).maybeSingle();
  if (readError) return apiError("Não foi possível consultar o perfil. Tente novamente.", 503);
  const payload = { ...values, status: submit ? "pending_review" : "draft" };
  const operation = existing
    ? identity.supabase.from("artists").update(payload).eq("id", existing.id).eq("owner_id", identity.user.id)
    : identity.supabase.from("artists").insert({ ...payload, owner_id: identity.user.id, slug: artistSlug(values.name, identity.user.id) });
  const { data, error } = await operation.select("id,slug,status").single();
  if (error || !data) return apiError("Não foi possível guardar o perfil. Os seus dados continuam no formulário; tente novamente.", 503);
  revalidatePath("/artista"); revalidatePath("/artistas");
  if (existing?.slug) revalidatePath(`/artistas/${existing.slug}`);
  return NextResponse.json({ message: submit ? "Perfil submetido para revisão. A equipa irá avaliar os seus conteúdos antes da publicação." : "Rascunho guardado. Submeta-o para revisão quando estiver pronto.", profile: data });
}
