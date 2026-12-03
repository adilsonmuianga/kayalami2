import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { artistIdentity, rejectCrossOrigin, apiError } from "@/lib/artist-api";
import {
  type MusicalWorkMetadata,
  parseWorkMetadata,
  serializeWorkMetadata,
  calculateSplitSum,
} from "@/lib/musical-works";

const splitItemSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(2, "O nome do titular é obrigatório."),
  role: z.enum(["author", "composer", "arranger", "publisher", "sub_publisher"]),
  role_label: z.string().optional(),
  ipi_number: z.string().trim().optional(),
  society: z.string().trim().optional(),
  share_percentage: z.number().min(1, "A percentagem mínima por titular é 1%.").max(100),
  email: z.string().trim().optional(),
  signature_status: z.enum(["pending", "signed", "rejected"]).optional(),
  signed_at: z.string().optional(),
});

const musicianItemSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(2),
  instrument: z.string().trim().min(2),
  is_guest: z.boolean().optional(),
});

const musicalWorkInputSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2, "O título da obra é obrigatório.").max(200),
  alternative_title: z.string().trim().max(200).optional(),
  genre: z.string().trim().min(2, "Selecione o gênero musical."),
  work_type: z.enum(["original", "arrangement", "soundtrack", "jingle"]).default("original"),
  duration: z.string().trim().regex(/^\d{1,2}:\d{2}$/, "A duração deve estar no formato MM:SS (ex: 03:45)."),
  creation_year: z.number().min(1900).max(new Date().getFullYear() + 1),
  isrc: z.string().trim().optional(),
  iswc: z.string().trim().optional(),
  splits: z.array(splitItemSchema).min(1, "Deve incluir pelo menos um titular de direitos."),
  main_artist: z.string().trim().min(2, "Indique o artista / intérprete principal."),
  featured_artists: z.string().trim().optional(),
  producer: z.string().trim().optional(),
  recording_studio: z.string().trim().optional(),
  musicians: z.array(musicianItemSchema).optional(),
  audio_url: z.string().trim().optional().nullable(),
  lyrics_text: z.string().trim().optional(),
  sheet_music_url: z.string().trim().optional().nullable(),
  is_draft: z.boolean().optional(),
});

export async function GET() {
  const identity = await artistIdentity();
  if (!identity) return apiError("Sessão expirada. Entre novamente.", 401);

  const { data: artist, error: artistError } = await identity.supabase
    .from("artists")
    .select("id, name")
    .eq("owner_id", identity.user.id)
    .maybeSingle();

  if (artistError || !artist) {
    return NextResponse.json({ works: [] });
  }

  const { data: rows, error } = await identity.supabase
    .from("artist_works")
    .select("id, title, description, external_url, media_asset_id, is_approved, pending_removal, created_at")
    .eq("artist_id", artist.id)
    .order("created_at", { ascending: false });

  if (error) {
    return apiError("Erro ao carregar o repertório de obras.", 500);
  }

  const works = (rows || []).map((row) => {
    const meta = parseWorkMetadata(row.description);
    if (meta) {
      return {
        ...meta,
        id: row.id,
        status: row.is_approved && meta.status !== "registered" ? ("registered" as const) : meta.status,
        is_approved: row.is_approved,
        pending_removal: row.pending_removal,
        created_at: row.created_at,
        media_asset_id: row.media_asset_id,
        external_url: row.external_url || meta.audio_url,
      };
    }

    // Default representation for unmigrated or simple portfolio items
    return {
      kind: "musical_work" as const,
      version: 1 as const,
      id: row.id,
      title: row.title,
      alternative_title: "",
      genre: "Marrabenta",
      work_type: "original" as const,
      duration: "03:30",
      creation_year: new Date(row.created_at || Date.now()).getFullYear(),
      splits: [
        {
          id: "1",
          name: artist.name,
          role: "composer" as const,
          role_label: "Compositor",
          share_percentage: 100,
          society: "KAYALAMI",
        },
      ],
      main_artist: artist.name,
      audio_url: row.external_url,
      lyrics_text: row.description || "",
      status: row.is_approved ? ("registered" as const) : ("under_review" as const),
      is_approved: row.is_approved,
      pending_removal: row.pending_removal,
      created_at: row.created_at,
    };
  });

  return NextResponse.json({ works });
}

export async function POST(request: NextRequest) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const identity = await artistIdentity();
  if (!identity) return apiError("Entre com uma conta de artista para registar a obra.", 401);

  const rawBody = await request.json().catch(() => null);
  const parsed = musicalWorkInputSchema.safeParse(rawBody);

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || "Verifique os dados da obra.";
    return apiError(message, 422);
  }

  const data = parsed.data;

  // Validate split sheet sum if not a draft
  if (!data.is_draft) {
    const totalSplit = calculateSplitSum(data.splits);
    if (Math.abs(totalSplit - 100) > 0.01) {
      return apiError(
        `A soma das quotas de titularidade (Split Sheet) deve ser exactamente 100%. A soma actual é ${totalSplit}%.`,
        422
      );
    }
  }

  const { data: artist, error: artistError } = await identity.supabase
    .from("artists")
    .select("id, name")
    .eq("owner_id", identity.user.id)
    .maybeSingle();

  if (artistError || !artist) {
    return apiError("Perfil de artista não encontrado. Complete primeiro a sua inscrição.", 404);
  }

  const now = new Date().toISOString();
  const status = data.is_draft ? "draft" : "submitted";

  const metadata: MusicalWorkMetadata = {
    kind: "musical_work",
    version: 1,
    id: data.id,
    title: data.title,
    alternative_title: data.alternative_title || "",
    genre: data.genre,
    work_type: data.work_type,
    duration: data.duration,
    creation_year: data.creation_year,
    isrc: data.isrc || undefined,
    iswc: data.iswc || undefined,
    splits: data.splits,
    main_artist: data.main_artist,
    featured_artists: data.featured_artists || undefined,
    producer: data.producer || undefined,
    recording_studio: data.recording_studio || undefined,
    musicians: data.musicians || [],
    audio_url: data.audio_url || null,
    lyrics_text: data.lyrics_text || "",
    sheet_music_url: data.sheet_music_url || null,
    status,
    submitted_at: data.is_draft ? undefined : now,
    created_at: now,
    updated_at: now,
  };

  const serialized = serializeWorkMetadata(metadata);

  if (data.id) {
    // Update existing work
    const { error: updateError } = await identity.supabase
      .from("artist_works")
      .update({
        title: data.title,
        description: serialized,
        external_url: data.audio_url || null,
        is_approved: false,
      })
      .eq("id", data.id)
      .eq("artist_id", artist.id);

    if (updateError) {
      return apiError("Não foi possível actualizar a obra musical. Tente novamente.", 500);
    }

    revalidatePath("/artista/obras");
    revalidatePath("/artista/declaracoes");
    revalidatePath("/admin/obras");

    return NextResponse.json({
      message: data.is_draft ? "Rascunho guardado com sucesso." : "Obra submetida para homologação técnica oficial.",
      workId: data.id,
    });
  } else {
    // Insert new musical work
    const { data: newRow, error: insertError } = await identity.supabase
      .from("artist_works")
      .insert({
        artist_id: artist.id,
        title: data.title,
        description: serialized,
        external_url: data.audio_url || null,
        is_approved: false,
        sort_order: 0,
      })
      .select("id")
      .single();

    if (insertError || !newRow) {
      return apiError("Não foi possível registar a obra musical. Tente novamente.", 500);
    }

    // Insert system notification for user
    await identity.supabase.from("system_notifications").insert({
      user_id: identity.user.id,
      title: "Declaração de Obra Musical Submetida",
      message: `A sua obra "${data.title}" foi submetida com sucesso ao registo oficial e aguarda análise técnica de titularidade.`,
    });

    revalidatePath("/artista/obras");
    revalidatePath("/artista/declaracoes");
    revalidatePath("/admin/obras");

    return NextResponse.json({
      message: "Obra musical registada e submetida com sucesso para homologação oficial.",
      workId: newRow.id,
    });
  }
}

export async function PATCH(request: NextRequest) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const identity = await artistIdentity();
  if (!identity) return apiError("Entre com uma conta de artista.", 401);

  const raw = await request.json().catch(() => null);
  const workId = raw?.workId;
  const splitId = raw?.splitId;

  if (!workId) return apiError("Identificador da obra em falta.", 400);

  const { data: row } = await identity.supabase
    .from("artist_works")
    .select("id, description, artist_id")
    .eq("id", workId)
    .maybeSingle();

  if (!row) return apiError("Obra não encontrada.", 404);

  const meta = parseWorkMetadata(row.description);
  if (!meta) return apiError("Metadados inválidos.", 400);

  meta.splits = meta.splits.map((s) => {
    if (!splitId || s.id === splitId) {
      return {
        ...s,
        signature_status: "signed",
        signed_at: new Date().toISOString(),
      };
    }
    return s;
  });

  const serialized = serializeWorkMetadata(meta);
  await identity.supabase
    .from("artist_works")
    .update({ description: serialized })
    .eq("id", workId);

  revalidatePath("/artista/obras");
  revalidatePath("/admin/obras-musicais");
  return NextResponse.json({ message: "Split sheet assinado digitalmente com sucesso!" });
}
