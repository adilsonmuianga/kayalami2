import { getIdentity } from "@/lib/auth";
import { LivePerformancesManager } from "@/components/artist/live-performances-manager";
import { parseWorkMetadata, type LivePerformanceItem, type MusicalWorkMetadata } from "@/lib/musical-works";
import Link from "next/link";

export const metadata = { title: "Concertos & Folhas de Execução (Setlists) | KAYALAMI" };

export default async function ArtistConcertsPage() {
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
          Para declarar concertos ao vivo, complete a sua inscrição na associação.
        </p>
        <Link href="/artista/completar-perfil" className="button button-primary">
          Preencher Ficha de Inscrição
        </Link>
      </div>
    );
  }

  // Read registered works to allow fast setlist selection
  const { data: rows } = await identity.supabase
    .from("artist_works")
    .select("id, title, description, is_approved")
    .eq("artist_id", artist.id);

  const registeredWorks: MusicalWorkMetadata[] = (rows || []).map((row) => {
    const meta = parseWorkMetadata(row.description);
    return (
      meta || {
        kind: "musical_work" as const,
        version: 1 as const,
        id: row.id,
        title: row.title,
        genre: "Marrabenta",
        work_type: "original" as const,
        duration: "03:30",
        creation_year: 2026,
        splits: [],
        main_artist: artist.name,
        status: row.is_approved ? ("registered" as const) : ("submitted" as const),
      }
    );
  });

  // Read stored performances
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

  return (
    <LivePerformancesManager
      initialPerformances={storedPerformances}
      registeredWorks={registeredWorks}
      artistName={artist.name}
    />
  );
}
