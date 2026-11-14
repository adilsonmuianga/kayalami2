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
    let membership = (metadata.membership as Partial<ArtistMembershipData>) || null;
    const memberType = metadata.member_type || membership?.member_type || "writer";

    // Also get existing artist profile if any
    const { data: artist } = await identity.supabase
      .from("artists")
      .select("id, name, specialty, location, status")
      .eq("owner_id", identity.user.id)
      .maybeSingle();

    // Check artist_private_details to see if admin updated or approved the membership
    if (artist?.id) {
      const { data: privateDetails } = await identity.supabase
        .from("artist_private_details")
        .select("membership_notes")
        .eq("artist_id", artist.id)
        .maybeSingle();

      if (privateDetails?.membership_notes) {
        try {
          const parsed = JSON.parse(privateDetails.membership_notes);
          if (parsed && typeof parsed === "object") {
            membership = parsed as Partial<ArtistMembershipData>;
          }
        } catch {
          // Keep metadata membership
        }
      }
    }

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
    
    // Check if membership is already approved and locked against direct edits
    const metadata = identity.user.user_metadata || {};
    let currentMembership = (metadata.membership as Partial<ArtistMembershipData>) || null;

    const { data: existingArtist } = await identity.supabase
      .from("artists")
      .select("id, slug, status")
      .eq("owner_id", identity.user.id)
      .maybeSingle();

    if (existingArtist?.id) {
      const { data: priv } = await identity.supabase
        .from("artist_private_details")
        .select("membership_notes")
        .eq("artist_id", existingArtist.id)
        .maybeSingle();

      if (priv?.membership_notes) {
        try {
          const parsed = JSON.parse(priv.membership_notes);
          if (parsed && typeof parsed === "object") {
            currentMembership = parsed as Partial<ArtistMembershipData>;
          }
        } catch {
          // ignore
        }
      }
    }

    const isCurrentlyApproved = currentMembership?.status === "approved" || existingArtist?.status === "published";
    const isChangesRequested = currentMembership?.status === "changes_requested";

    // Strictly enforce lock: after approved, CANNOT be edited unless changes_requested by admin!
    if (isCurrentlyApproved && !isChangesRequested) {
      return NextResponse.json(
        {
          error: "A sua ficha de inscrição já foi oficialmente homologada e aprovada pela administração e encontra-se bloqueada para alterações. Só poderá ser editada caso a administração solicite uma revisão.",
        },
        { status: 403 }
      );
    }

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

    let artistId = existingArtist?.id;

    if (!existingArtist) {
      const slug = artistSlug(stageName, identity.user.id);
      const { data: createdArtist } = await identity.supabase.from("artists").insert({
        owner_id: identity.user.id,
        name: stageName,
        slug,
        specialty: "Música",
        location,
        status: isDraft ? "draft" : "pending_review",
        biography: `Perfil de membro da KAYALAMI (${data.member_type === "publisher" ? "Editor / Produtor" : "Autor / Compositor"}).`,
        public_consent: false,
      }).select("id").maybeSingle();
      artistId = createdArtist?.id;
    } else {
      await identity.supabase.from("artists").update({
        name: stageName,
        specialty: "Música",
        location,
        status: isDraft ? existingArtist.status : (existingArtist.status === "published" ? "published" : "pending_review"),
      }).eq("id", existingArtist.id);
      artistId = existingArtist.id;
    }

    // 3. Persist private membership record in artist_private_details
    if (artistId) {
      await identity.supabase.from("artist_private_details").upsert({
        artist_id: artistId,
        email: identity.user.email || "",
        phone: data.phone,
        consent_record: JSON.stringify({
          terms_accepted: data.terms_accepted,
          submitted_at: nowIso,
          type: "Admissão e Mandato",
        }),
        membership_notes: JSON.stringify(membershipRecord),
        updated_at: nowIso,
      });
    }

    // 4. If submitted, notify the artist in-app (non-blocking)
    if (!isDraft) {
      try {
        await identity.supabase.from("system_notifications").insert({
          user_id: identity.user.id,
          title: "Inscrição de membro submetida com sucesso",
          message: "A sua Ficha de Inscrição Oficial de Membro Musical foi recebida e está sob análise da KAYALAMI. O seu painel de membro está agora activo.",
        });
      } catch {
        // Notification table trigger will handle notifications or skip if restricted
      }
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
