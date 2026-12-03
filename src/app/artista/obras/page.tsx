import { getIdentity } from "@/lib/auth";
import { MusicalWorksManager } from "@/components/artist/musical-works-manager";
import { parseWorkMetadata, type MusicalWorkMetadata } from "@/lib/musical-works";
import Link from "next/link";

export const metadata = { title: "Obras Musicais | KAYALAMI" };

export default async function ArtistMusicalWorksPage() {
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
          Para registar obras musicais, é necessário completar a sua ficha de inscrição oficial.
        </p>
        <Link href="/artista/completar-perfil" className="button button-primary">
          Preencher Ficha de Inscrição
        </Link>
      </div>
    );
  }

  const { data: rows } = await identity.supabase
    .from("artist_works")
    .select("id, title, description, external_url, media_asset_id, is_approved, pending_removal, created_at")
    .eq("artist_id", artist.id)
    .order("created_at", { ascending: false });

  const works: MusicalWorkMetadata[] = (rows || []).map((row) => {
    const meta = parseWorkMetadata(row.description);
    if (meta) {
      return {
        ...meta,
        id: row.id,
        status: row.is_approved && meta.status !== "registered" ? ("registered" as const) : meta.status,
        is_approved: row.is_approved,
        pending_removal: row.pending_removal,
        created_at: row.created_at,
        external_url: row.external_url || meta.audio_url,
      };
    }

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
      status: row.is_approved ? ("registered" as const) : ("submitted" as const),
      is_approved: row.is_approved,
      pending_removal: row.pending_removal,
      created_at: row.created_at,
    };
  });

  return <MusicalWorksManager initialWorks={works} artistName={artist.name} />;
}
