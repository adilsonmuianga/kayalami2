import { NextResponse } from "next/server";
import { getIdentity } from "@/lib/auth";
import { checkOrigin, apiFailure } from "@/server/api";
import { membershipFormSchema, type ArtistMembershipData } from "@/lib/membership";
import { artistSlug } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const identity = await getIdentity();
    if (!identity) {
      return NextResponse.json({ error: "Sessão não autorizada." }, { status: 401 });
    }

    const metadata = identity.user.user_metadata || {};
    const membership = (metadata.membership as Partial<ArtistMembershipData>) || null;
    const memberType = metadata.member_type || membership?.member_type || "writer";

    // Also get existing artist profile if any
    const { data: artist } = await identity.supabase
      .from("artists")
      .select("id, name, specialty, location, status")
      .eq("owner_id", identity.user.id)
      .maybeSingle();

    return NextResponse.json({
      membership,
      member_type: memberType,
      full_name: metadata.full_name || "",
      email: identity.user.email || "",
      artist,
    });
  } catch (error) {
    return apiFailure(error);
  }
}

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const identity = await getIdentity();
    if (!identity) {
      return NextResponse.json({ error: "Sessão não autorizada." }, { status: 401 });
    }

    const body = await request.json();
    const isDraft = Boolean(body.is_draft);
    
    // Validate payload
    const parsed = membershipFormSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Verifique os campos da ficha de inscrição.", issues: parsed.error.issues },
        { status: 422 }
      );
    }

    const data = parsed.data;
    const newStatus = isDraft ? "incomplete" : "submitted";
    const nowIso = new Date().toISOString();

    const membershipRecord: ArtistMembershipData = {
      ...data,
      status: newStatus,
      submitted_at: isDraft ? undefined : nowIso,
      updated_at: nowIso,
    };

    // 1. Update user metadata in Supabase Auth
    const { error: userError } = await identity.supabase.auth.updateUser({
      data: {
        membership: membershipRecord,
        full_name: `${data.first_name} ${data.last_name}`.trim(),
        member_type: data.member_type,
      },
    });

    if (userError) {
      return NextResponse.json(
        { error: "Não foi possível gravar os dados de inscrição. Tente novamente." },
        { status: 500 }
      );
    }

    // 2. Synchronize with public.artists table
    const stageName = data.stage_name.trim() || `${data.first_name} ${data.last_name}`.trim();
    const location = `${data.city}, ${data.province}`.trim();

    const { data: existingArtist } = await identity.supabase
      .from("artists")
      .select("id, slug")
      .eq("owner_id", identity.user.id)
      .maybeSingle();

    if (!existingArtist) {
      const slug = artistSlug(stageName, identity.user.id);
      await identity.supabase.from("artists").insert({
        owner_id: identity.user.id,
        name: stageName,
        slug,
        specialty: "Música",
        location,
        status: "draft",
        biography: `Perfil de membro da KAYALAMI (${data.member_type === "publisher" ? "Editor / Produtor" : "Autor / Compositor"}).`,
        public_consent: false,
      });
    } else {
      await identity.supabase.from("artists").update({
        name: stageName,
        specialty: "Música",
        location,
      }).eq("id", existingArtist.id);
    }

    // 3. If submitted, notify the artist in-app
    if (!isDraft) {
      await identity.supabase.from("system_notifications").insert({
        user_id: identity.user.id,
        title: "Inscrição de membro submetida com sucesso",
        message: "A sua Ficha de Inscrição Oficial de Membro Musical foi recebida e está sob análise da KAYALAMI. O seu painel de membro está agora activo.",
      });
    }

    return NextResponse.json({
      success: true,
      status: newStatus,
      message: isDraft
        ? "Rascunho da ficha de inscrição guardado com sucesso."
        : "Ficha de inscrição de membro submetida com sucesso! Bem-vindo à KAYALAMI.",
      membership: membershipRecord,
    });
  } catch (error) {
    return apiFailure(error);
  }
}
