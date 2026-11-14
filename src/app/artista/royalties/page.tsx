import { getIdentity } from "@/lib/auth";
import { RoyaltiesManager } from "@/components/artist/royalties-manager";
import { getMembershipData } from "@/lib/membership";
import { calculateRoyaltyLedger, type RoyaltyPayout } from "@/lib/royalties";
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

  return (
    <RoyaltiesManager
      initialBalance={result.balance}
      bankInfo={{
        bank_name: membership?.bank_name || "Millennium BIM",
        account_holder: membership?.account_holder || artist.name,
        nib: membership?.nib || membership?.account_number || "MZ59 0001 0000 0000 0000 00",
        iban: membership?.iban || "MZ59 0001 0000 0000 0000 00",
        payout_method: membership?.payout_method || "bank_transfer",
        mobile_wallet_provider: membership?.mobile_wallet_provider || null,
        mobile_wallet_number: membership?.mobile_wallet_number || null,
        mobile_wallet_holder: membership?.mobile_wallet_holder || null,
      }}
      records={result.baseRecords}
      initialPayoutRequests={result.payouts}
      initialLedger={result.ledger}
      artistId={artist.id}
    />
  );
}
