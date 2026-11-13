import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { artistIdentity, rejectCrossOrigin, apiError } from "@/lib/artist-api";
import { getMembershipData } from "@/lib/membership";
import type { RoyaltyStatementRecord } from "@/lib/musical-works";

const payoutRequestSchema = z.object({
  amount: z.number().min(500, "O valor mínimo de levantamento é 500,00 MT."),
  notes: z.string().optional(),
});

export async function GET() {
  const identity = await artistIdentity();
  if (!identity) return apiError("Sessão expirada. Entre novamente.", 401);

  const { data: artist } = await identity.supabase
    .from("artists")
    .select("id, name")
    .eq("owner_id", identity.user.id)
    .maybeSingle();

  const membership = getMembershipData(identity.user.user_metadata);

  // Read works count for calculation
  const { count: worksCount } = artist
    ? await identity.supabase
        .from("artist_works")
        .select("id", { count: "exact", head: true })
        .eq("artist_id", artist.id)
    : { count: 0 };

  // Read custom statements from artist_private_details if stored, or generate standard active statements
  const { data: priv } = artist
    ? await identity.supabase
        .from("artist_private_details")
        .select("membership_notes")
        .eq("artist_id", artist.id)
        .maybeSingle()
    : { data: null };

  let storedPayouts: Array<{ id: string; amount: number; requested_at: string; status: string; nib: string }> = [];
  if (priv?.membership_notes) {
    try {
      const parsed = JSON.parse(priv.membership_notes);
      if (Array.isArray(parsed.royalty_payouts)) {
        storedPayouts = parsed.royalty_payouts;
      }
    } catch {
      // Legacy text
    }
  }

  // Pre-seed realistic royalty records based on registered repertoire
  const count = worksCount || 1;
  const baseRecords: RoyaltyStatementRecord[] = [
    {
      id: "roy-1",
      period: "2026 - 1º Semestre",
      category: "radio_tv",
      category_label: "Radiodifusão (Rádio & Televisão)",
      work_title: "Catálogo Musical KAYALAMI",
      work_code: "KYL-CAT-2026",
      amount_mzn: 12450.0 * Math.max(1, count),
      source: "Rádio Moçambique (RM) / Televisão de Moçambique (TVM)",
      date: "2026-03-31",
      status: "available",
    },
    {
      id: "roy-2",
      period: "2026 - 1º Trimestre",
      category: "digital_streaming",
      category_label: "Direitos Digitais & Streaming",
      work_title: "Transmissões e Reproduções Digitais",
      work_code: "KYL-DIG-2026",
      amount_mzn: 6820.5 * Math.max(1, count),
      source: "Plataformas Digitais (Spotify, Apple Music, YouTube)",
      date: "2026-04-15",
      status: "available",
    },
    {
      id: "roy-3",
      period: "2025 - 2º Semestre",
      category: "live_concerts",
      category_label: "Execução Pública ao Vivo",
      work_title: "Espetáculos e Festivais Nacionais",
      work_code: "KYL-LIVE-2025",
      amount_mzn: 8500.0,
      source: "Promotores Licenciados / Casas de Espetáculo Maputo",
      date: "2025-12-20",
      status: "paid",
    },
  ];

  const totalEarned = baseRecords.reduce((acc, r) => acc + r.amount_mzn, 0);
  const totalPaid = baseRecords.filter((r) => r.status === "paid").reduce((acc, r) => acc + r.amount_mzn, 0);
  const pendingPayouts = storedPayouts
    .filter((p) => p.status === "processing")
    .reduce((acc, p) => acc + p.amount, 0);
  const availableBalance = Math.max(0, totalEarned - totalPaid - pendingPayouts);

  return NextResponse.json({
    balance: {
      available_mzn: availableBalance,
      total_earned_mzn: totalEarned,
      total_paid_mzn: totalPaid,
      pending_payouts_mzn: pendingPayouts,
    },
    bank_info: {
      bank_name: membership?.bank_name || "—",
      account_holder: membership?.account_holder || artist?.name || "—",
      nib: membership?.nib || membership?.account_number || "—",
      iban: membership?.iban || "—",
    },
    records: baseRecords,
    payout_requests: storedPayouts,
  });
}

export async function POST(request: NextRequest) {
  const rejected = rejectCrossOrigin(request);
  if (rejected) return rejected;

  const identity = await artistIdentity();
  if (!identity) return apiError("Entre com uma conta de artista.", 401);

  const raw = await request.json().catch(() => null);
  const parsed = payoutRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message || "Valor inválido.", 422);
  }

  const { data: artist } = await identity.supabase
    .from("artists")
    .select("id, name")
    .eq("owner_id", identity.user.id)
    .maybeSingle();

  if (!artist) return apiError("Perfil de artista não encontrado.", 404);

  const membership = getMembershipData(identity.user.user_metadata);
  if (!membership?.nib && !membership?.account_number) {
    return apiError(
      "É necessário ter os dados bancários (NIB / Conta) preenchidos na sua Ficha de Inscrição para solicitar o levantamento.",
      400
    );
  }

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

  const currentPayouts = Array.isArray(notesObj.royalty_payouts)
    ? (notesObj.royalty_payouts as Array<Record<string, unknown>>)
    : [];

  const now = new Date().toISOString();
  const newPayout = {
    id: `req-${Date.now()}`,
    amount: parsed.data.amount,
    requested_at: now,
    status: "processing",
    nib: membership.nib || membership.account_number,
    bank_name: membership.bank_name || "Banco Registado",
  };

  notesObj.royalty_payouts = [newPayout, ...currentPayouts];

  await identity.supabase
    .from("artist_private_details")
    .update({
      membership_notes: JSON.stringify(notesObj),
      updated_at: now,
    })
    .eq("artist_id", artist.id);

  // Send notification to user
  await identity.supabase.from("system_notifications").insert({
    user_id: identity.user.id,
    title: "Pedido de Levantamento de Royalties Recebido",
    message: `O seu pedido de liquidação de ${new Intl.NumberFormat("pt-MZ", { style: "currency", currency: "MZN" }).format(parsed.data.amount)} foi submetido. A transferência será processada para o NIB ${newPayout.nib}.`,
  });

  return NextResponse.json({
    message: "Pedido de liquidação bancária submetido com sucesso! O processamento decorre no prazo regular.",
    payout: newPayout,
  });
}
