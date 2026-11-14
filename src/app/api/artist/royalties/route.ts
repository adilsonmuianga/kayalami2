import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { artistIdentity, rejectCrossOrigin, apiError } from "@/lib/artist-api";
import { getMembershipData } from "@/lib/membership";
import { formatMZN } from "@/lib/musical-works";
import { calculateRoyaltyLedger, type RoyaltyPayout } from "@/lib/royalties";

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

  // Read stored data from artist_private_details
  const { data: priv } = artist
    ? await identity.supabase
        .from("artist_private_details")
        .select("membership_notes")
        .eq("artist_id", artist.id)
        .maybeSingle()
    : { data: null };

  let storedPayouts: RoyaltyPayout[] = [];
  let livePerformances = [];
  let customDistributions = [];

  if (priv?.membership_notes) {
    try {
      const parsed = JSON.parse(priv.membership_notes);
      if (Array.isArray(parsed.royalty_payouts)) {
        storedPayouts = parsed.royalty_payouts;
      }
      if (Array.isArray(parsed.live_performances)) {
        livePerformances = parsed.live_performances;
      }
      if (Array.isArray(parsed.royalty_distributions)) {
        customDistributions = parsed.royalty_distributions;
      }
    } catch {
      // Legacy text
    }
  }

  const result = calculateRoyaltyLedger({
    worksCount: worksCount || 1,
    storedPayouts,
    livePerformances,
    customDistributions,
  });

  return NextResponse.json({
    balance: result.balance,
    bank_info: {
      bank_name: membership?.bank_name || "—",
      account_holder: membership?.account_holder || artist?.name || "—",
      nib: membership?.nib || membership?.account_number || "—",
      iban: membership?.iban || "—",
    },
    records: result.baseRecords,
    payout_requests: result.payouts,
    ledger: result.ledger,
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

  // Count registered works
  const { count: worksCount } = await identity.supabase
    .from("artist_works")
    .select("id", { count: "exact", head: true })
    .eq("artist_id", artist.id);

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

  const currentPayouts: RoyaltyPayout[] = Array.isArray(notesObj.royalty_payouts)
    ? (notesObj.royalty_payouts as RoyaltyPayout[])
    : [];
  const livePerformances = Array.isArray(notesObj.live_performances)
    ? (notesObj.live_performances as any[])
    : [];
  const customDistributions = Array.isArray(notesObj.royalty_distributions)
    ? (notesObj.royalty_distributions as any[])
    : [];

  // Calculate current available balance BEFORE accepting request
  const currentCalc = calculateRoyaltyLedger({
    worksCount: worksCount || 1,
    storedPayouts: currentPayouts,
    livePerformances,
    customDistributions,
  });

  const requestedAmount = parsed.data.amount;
  if (requestedAmount > currentCalc.balance.available_mzn) {
    return apiError(
      `Saldo insuficiente. O saldo disponível para levantamento bancário é de ${formatMZN(currentCalc.balance.available_mzn)}.`,
      422
    );
  }

  const now = new Date().toISOString();
  const newPayout: RoyaltyPayout = {
    id: `req-${Date.now()}`,
    amount: requestedAmount,
    requested_at: now,
    status: "processing",
    nib: membership.nib || membership.account_number || "—",
    bank_name: membership.bank_name || "Banco Registado",
    account_holder: membership.account_holder || artist.name,
  };

  const updatedPayouts = [newPayout, ...currentPayouts];
  notesObj.royalty_payouts = updatedPayouts;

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
    message: `O seu pedido de liquidação de ${formatMZN(requestedAmount)} foi submetido. A transferência será processada para o NIB ${newPayout.nib}.`,
  });

  const newCalc = calculateRoyaltyLedger({
    worksCount: worksCount || 1,
    storedPayouts: updatedPayouts,
    livePerformances,
    customDistributions,
  });

  return NextResponse.json({
    message: `Pedido de liquidação de ${formatMZN(requestedAmount)} submetido com sucesso! O valor foi retido para processamento bancário.`,
    payout: newPayout,
    balance: newCalc.balance,
    ledger: newCalc.ledger,
  });
}
