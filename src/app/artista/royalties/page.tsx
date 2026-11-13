import { getIdentity } from "@/lib/auth";
import { RoyaltiesManager } from "@/components/artist/royalties-manager";
import { getMembershipData } from "@/lib/membership";
import type { RoyaltyStatementRecord } from "@/lib/musical-works";
import Link from "next/link";

export const metadata = { title: "Extratos & Royalties | KAYALAMI" };

export default async function ArtistRoyaltiesPage() {
  const identity = await getIdentity();
  if (!identity) return null;

  const { data: artist } = await identity.supabase
    .from("artists")
    .select("id, name")
    .eq("owner_id", identity.user.id)
    .maybeSingle();

  if (!artist) {
    return (
      <div className="ka-portal-card" style={{ padding: 32, textAlign: "center", background: "#fff", borderRadius: 8, border: "1px solid #dfe6d5" }}>
        <h2>Perfil Artístico Não Encontrado</h2>
        <p style={{ margin: "12px 0 24px", color: "#697d73" }}>
          Para aceder aos extratos de direitos de autor e royalties, complete a sua inscrição.
        </p>
        <Link href="/artista/completar-perfil" className="button button-primary">
          Preencher Ficha de Inscrição
        </Link>
      </div>
    );
  }

  const membership = getMembershipData(identity.user.user_metadata);

  const { count: worksCount } = await identity.supabase
    .from("artist_works")
    .select("id", { count: "exact", head: true })
    .eq("artist_id", artist.id);

  const { data: priv } = await identity.supabase
    .from("artist_private_details")
    .select("membership_notes")
    .eq("artist_id", artist.id)
    .maybeSingle();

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

  return (
    <RoyaltiesManager
      initialBalance={{
        available_mzn: availableBalance,
        total_earned_mzn: totalEarned,
        total_paid_mzn: totalPaid,
        pending_payouts_mzn: pendingPayouts,
      }}
      bankInfo={{
        bank_name: membership?.bank_name || "Millennium BIM",
        account_holder: membership?.account_holder || artist.name,
        nib: membership?.nib || membership?.account_number || "MZ59 0001 0000 0000 0000 00",
        iban: membership?.iban || "MZ59 0001 0000 0000 0000 00",
      }}
      records={baseRecords}
      initialPayoutRequests={storedPayouts}
    />
  );
}
