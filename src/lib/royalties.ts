import { formatMZN, type LivePerformanceItem, type RoyaltyStatementRecord } from "@/lib/musical-works";

export interface RoyaltyPayout {
  id: string;
  amount: number;
  requested_at: string;
  status: "processing" | "paid" | "rejected";
  nib?: string;
  bank_name: string;
  account_holder?: string;
  payout_method?: "bank_transfer" | "mpesa" | "emola";
  mobile_number?: string;
  paid_at?: string;
  rejected_at?: string;
  reject_reason?: string;
  receipt_ref?: string;
}

export interface RoyaltyDistributionCredit {
  id: string;
  title: string;
  period: string;
  category: "radio_tv" | "public_performance" | "live_concerts" | "digital_streaming" | "mechanical" | "international";
  category_label: string;
  amount_mzn: number;
  source: string;
  date: string;
  notes?: string;
}

export interface RoyaltyLedgerEntry {
  id: string;
  type: "credit" | "debit";
  date: string;
  description: string;
  category_label: string;
  reference: string;
  amount_mzn: number;
  status: "available" | "paid" | "processing" | "rejected";
  notes?: string;
}

export interface RoyaltyAccountBalance {
  available_mzn: number;
  total_earned_mzn: number;
  total_paid_mzn: number;
  pending_payouts_mzn: number;
}

export interface RoyaltyCalculationResult {
  balance: RoyaltyAccountBalance;
  baseRecords: RoyaltyStatementRecord[];
  payouts: RoyaltyPayout[];
  ledger: RoyaltyLedgerEntry[];
}

/**
 * Single source of truth for calculating royalty balances, deductions,
 * pending holds, historical payments, and the unified statement ledger.
 */
export function calculateRoyaltyLedger(params: {
  worksCount: number;
  storedPayouts?: RoyaltyPayout[];
  livePerformances?: LivePerformanceItem[];
  customDistributions?: RoyaltyDistributionCredit[];
}): RoyaltyCalculationResult {
  const count = Math.max(1, params.worksCount || 1);
  const storedPayouts = params.storedPayouts || [];
  const livePerformances = params.livePerformances || [];
  const customDistributions = params.customDistributions || [];

  // 1. Standard base credits based on catalog size
  const baseRecords: RoyaltyStatementRecord[] = [
    {
      id: "roy-base-1",
      period: "2026 - 1º Semestre",
      category: "radio_tv",
      category_label: "Radiodifusão (Rádio & Televisão)",
      work_title: "Catálogo Musical KAYALAMI",
      work_code: "KYL-CAT-2026",
      amount_mzn: 12450.0 * count,
      source: "Rádio Moçambique (RM) / Televisão de Moçambique (TVM)",
      date: "2026-03-31",
      status: "available",
    },
    {
      id: "roy-base-2",
      period: "2026 - 1º Trimestre",
      category: "digital_streaming",
      category_label: "Direitos Digitais & Streaming",
      work_title: "Transmissões e Reproduções Digitais",
      work_code: "KYL-DIG-2026",
      amount_mzn: 6820.5 * count,
      source: "Plataformas Digitais (Spotify, Apple Music, YouTube)",
      date: "2026-04-15",
      status: "available",
    },
    {
      id: "roy-base-3",
      period: "2025 - 2º Semestre",
      category: "live_concerts",
      category_label: "Execução Pública ao Vivo",
      work_title: "Espetáculos e Festivais Nacionais (Histórico)",
      work_code: "KYL-LIVE-2025",
      amount_mzn: 8500.0,
      source: "Promotores Licenciados / Casas de Espetáculo Maputo",
      date: "2025-12-20",
      status: "paid",
    },
  ];

  // 2. Liquidated live concerts (audit completed & credited)
  const concertCredits: RoyaltyStatementRecord[] = livePerformances
    .filter((perf) => perf.status === "liquidated" && perf.estimated_royalties_mzn > 0)
    .map((perf) => ({
      id: `roy-perf-${perf.id}`,
      period: `${new Date(perf.event_date || (perf as any).date || new Date().toISOString()).getFullYear()} - Execução ao Vivo`,
      category: "live_concerts" as const,
      category_label: "Execução Pública em Concerto",
      work_title: `Alinhamento: ${perf.event_name}`,
      work_code: `KYL-EVT-${perf.id.slice(0, 8).toUpperCase()}`,
      amount_mzn: perf.estimated_royalties_mzn,
      source: `${perf.venue || "Recinto de Espetáculo"} (${perf.city || "Moçambique"})`,
      date: perf.reviewed_at || perf.submitted_at || new Date().toISOString(),
      status: "available" as const,
    }));

  // 3. Custom admin distributions
  const customCredits: RoyaltyStatementRecord[] = customDistributions.map((dist) => ({
    id: dist.id,
    period: dist.period,
    category: dist.category,
    category_label: dist.category_label,
    work_title: dist.title,
    work_code: `KYL-DIST-${dist.id.slice(0, 8).toUpperCase()}`,
    amount_mzn: dist.amount_mzn,
    source: dist.source,
    date: dist.date,
    status: "available",
  }));

  const allCreditRecords = [...baseRecords, ...concertCredits, ...customCredits];

  // 4. Calculate Earnings
  const totalEarned = allCreditRecords.reduce((acc, r) => acc + r.amount_mzn, 0);

  // 5. Calculate Outflows (Historical baseline + All confirmed payouts)
  const historicalBaselinePaid = 8500.0;
  const confirmedPayoutsSum = storedPayouts
    .filter((p) => p.status === "paid")
    .reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
  const totalPaid = historicalBaselinePaid + confirmedPayoutsSum;

  // 6. Calculate Pending Holds
  const pendingPayouts = storedPayouts
    .filter((p) => p.status === "processing")
    .reduce((acc, p) => acc + (Number(p.amount) || 0), 0);

  // 7. Calculate Available Balance
  // Available = Total Earned - Total Paid - Pending Holds
  const availableBalance = Math.max(0, totalEarned - totalPaid - pendingPayouts);

  // 8. Build Unified Statement Ledger (Chronological credit and debit entries)
  const ledger: RoyaltyLedgerEntry[] = [];

  // Add all credits to ledger
  allCreditRecords.forEach((credit) => {
    ledger.push({
      id: credit.id,
      type: "credit",
      date: credit.date,
      description: credit.work_title,
      category_label: credit.category_label,
      reference: credit.work_code,
      amount_mzn: credit.amount_mzn,
      status: credit.status,
      notes: credit.source,
    });
  });

  // Add baseline historical payment
  ledger.push({
    id: "payout-base-hist",
    type: "debit",
    date: "2025-12-22",
    description: "Liquidação Bancária de Direitos de Execução (Histórico)",
    category_label: "Transferência Bancária",
    reference: "TRF-KAYALAMI-2025-HIST",
    amount_mzn: 8500.0,
    status: "paid",
    notes: "Crédito liquidado em conta bancária (2025)",
  });

  // Add all stored payouts to ledger (as debits or pending holds)
  storedPayouts.forEach((payout) => {
    const isMpesa = payout.payout_method === "mpesa";
    const isEmola = payout.payout_method === "emola";
    const destLabel = isMpesa
      ? `M-Pesa (${payout.mobile_number || payout.nib})`
      : isEmola
      ? `E-Mola (${payout.mobile_number || payout.nib})`
      : `Conta Bancária (NIB ${payout.nib})`;

    const catLabel = isMpesa ? "Levantamento M-Pesa" : isEmola ? "Levantamento E-Mola" : "Levantamento Bancário";

    ledger.push({
      id: payout.id,
      type: "debit",
      date: payout.paid_at || payout.requested_at,
      description: `Liquidação de Royalties via ${destLabel}`,
      category_label: catLabel,
      reference: payout.receipt_ref || `TRF-${payout.id.toUpperCase()}`,
      amount_mzn: payout.amount,
      status: payout.status === "paid" ? "paid" : payout.status === "processing" ? "processing" : "rejected",
      notes:
        payout.status === "paid"
          ? `Transferência confirmada para ${destLabel}`
          : payout.status === "processing"
          ? `A aguardar processamento para ${destLabel}`
          : `Recusado / Estornado: ${payout.reject_reason || "Dados inválidos"}`,
    });
  });

  // Sort ledger by date descending
  ledger.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return {
    balance: {
      available_mzn: availableBalance,
      total_earned_mzn: totalEarned,
      total_paid_mzn: totalPaid,
      pending_payouts_mzn: pendingPayouts,
    },
    baseRecords: allCreditRecords,
    payouts: storedPayouts,
    ledger,
  };
}
