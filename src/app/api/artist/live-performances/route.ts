import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { artistIdentity, rejectCrossOrigin, apiError } from "@/lib/artist-api";
import type { LivePerformanceItem } from "@/lib/musical-works";

const livePerformanceSchema = z.object({
  id: z.string().optional(),
  event_name: z.string().trim().min(2, "O nome do evento ou espetáculo é obrigatório."),
  event_date: z.string().min(8, "A data do evento é obrigatória."),
  venue: z.string().trim().min(2, "Indique a sala ou recinto do concerto."),
  city: z.string().trim().min(2, "Indique a cidade."),
  promoter: z.string().trim().min(2, "Indique a entidade promotora ou organizador."),
  works_performed: z
    .array(
      z.object({
        title: z.string().trim().min(1, "O título da obra é obrigatório."),
        work_id: z.string().optional(),
        is_own_work: z.boolean().default(true),
      })
    )
    .min(1, "Adicione pelo menos uma obra musical executada no alinhamento / setlist."),
  proof_document_url: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional(),
});

export async function GET() {
  const identity = await artistIdentity();
  if (!identity) return apiError("Sessão expirada. Entre novamente.", 401);

  const { data: artist } = await identity.supabase
    .from("artists")
    .select("id")
    .eq("owner_id", identity.user.id)
    .maybeSingle();

  if (!artist) return NextResponse.json({ performances: [] });

  const { data: priv } = await identity.supabase
    .from("artist_private_details")
    .select("membership_notes")
    .eq("artist_id", artist.id)
    .maybeSingle();

  let storedPerformances: LivePerformanceItem[] = [];
  if (priv?.membership_notes) {
    try {
      const parsed = JSON.parse(priv.membership_notes);
      if (Array.isArray(parsed.live_performances)) {
        storedPerformances = parsed.live_performances;
      }
    } catch {
      // Legacy text
    }
  }

  return NextResponse.json({ performances: storedPerformances });
}

export async function POST(request: NextRequest) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const identity = await artistIdentity();
  if (!identity) return apiError("Entre com uma conta de artista.", 401);

  const raw = await request.json().catch(() => null);
  const parsed = livePerformanceSchema.safeParse(raw);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message || "Verifique os dados do concerto.", 422);
  }

  const { data: artist } = await identity.supabase
    .from("artists")
    .select("id, name")
    .eq("owner_id", identity.user.id)
    .maybeSingle();

  if (!artist) return apiError("Complete primeiro o seu perfil de artista.", 404);

  const { data: priv } = await identity.supabase
    .from("artist_private_details")
    .select("membership_notes")
    .eq("artist_id", artist.id)
    .maybeSingle();

  let notesObj: Record<string, unknown> = {};
  if (priv?.membership_notes) {
    try {
      notesObj = JSON.parse(priv.membership_notes);
    } catch {
      notesObj = { legacy: priv.membership_notes };
    }
  }

  const currentList = Array.isArray(notesObj.live_performances)
    ? (notesObj.live_performances as LivePerformanceItem[])
    : [];

  const now = new Date().toISOString();
  const newItem: LivePerformanceItem = {
    id: parsed.data.id || crypto.randomUUID(),
    event_name: parsed.data.event_name,
    event_date: parsed.data.event_date,
    venue: parsed.data.venue,
    city: parsed.data.city,
    promoter: parsed.data.promoter,
    works_performed: parsed.data.works_performed,
    proof_document_url: parsed.data.proof_document_url || null,
    notes: parsed.data.notes || "",
    status: "submitted",
    estimated_royalties_mzn: parsed.data.works_performed.length * 1500, // Estimativa de base para cálculo
    submitted_at: now,
  };

  const updatedList = [newItem, ...currentList.filter((item) => item.id !== newItem.id)];
  notesObj.live_performances = updatedList;

  const { error } = await identity.supabase
    .from("artist_private_details")
    .update({
      membership_notes: JSON.stringify(notesObj),
      updated_at: now,
    })
    .eq("artist_id", artist.id);

  if (error) {
    return apiError("Não foi possível registar o alinhamento do concerto.", 500);
  }

  // Add system notification
  await identity.supabase.from("system_notifications").insert({
    user_id: identity.user.id,
    title: "Declaração de Espetáculo Submetida",
    message: `A folha de execução ao vivo para o evento "${newItem.event_name}" (${newItem.works_performed.length} obras) foi submetida com sucesso para auditoria e cobrança de direitos.`,
  });

  return NextResponse.json({
    message: "Folha de concerto (Setlist) submetida para apuramento de direitos de execução pública.",
    performance: newItem,
  });
}
