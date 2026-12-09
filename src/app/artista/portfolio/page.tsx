import { getIdentity } from "@/lib/auth";
import { PortfolioManager, type ArtistWork } from "@/components/artist/portfolio-manager";
import { getServerLanguage } from "@/lib/i18n-server";
export const metadata = { title: "O meu portefólio" };
type WorkRow = { id: string; title: string; description: string | null; external_url: string | null; media_asset_id: string | null; is_approved: boolean; pending_removal: boolean };
export default async function ArtistPortfolioPage() {
  const identity = await getIdentity(); if (!identity) return null;
  const isEn = (await getServerLanguage()) === "en";
  const { data: artist, error: artistError } = await identity.supabase.from("artists").select("id").eq("owner_id", identity.user.id).maybeSingle();
  const { data, error } = artist ? await identity.supabase.from("artist_works").select("id,title,description,external_url,media_asset_id,is_approved,pending_removal").eq("artist_id", artist.id).order("sort_order").order("created_at", { ascending: false }) : { data: [], error: null };
  const rows = (data ?? []) as WorkRow[];
  const assetIds = [...new Set(rows.flatMap((work) => work.media_asset_id ? [work.media_asset_id] : []))];
  const { data: assetRows, error: assetError } = assetIds.length ? await identity.supabase.from("media_assets").select("id,bucket,path").in("id", assetIds) : { data: [], error: null };
  const assets = new Map((assetRows ?? []).map((asset: { id: string; bucket: string; path: string }) => [asset.id, asset]));
  const works: ArtistWork[] = await Promise.all(rows.map(async (work) => {
    let preview_url: string | null = null;
    if (work.media_asset_id) {
      const asset = assets.get(work.media_asset_id);
      if (asset) { const { data: url } = await identity.supabase.storage.from(asset.bucket).createSignedUrl(asset.path, 900); preview_url = url?.signedUrl ?? null; }
    }
    return { id: work.id, title: work.title, description: work.description ?? "", external_url: work.external_url, preview_url, is_approved: work.is_approved, pending_removal: work.pending_removal };
  }));
  return <><div className="ka-portal-heading"><div><span className="ka-eyebrow">{isEn ? "MY PORTFOLIO" : "O MEU PORTEFÓLIO"}</span><h1>{isEn ? <>What you create <em>tells who you are.</em></> : <>O que crias <em>conta quem és.</em></>}</h1><p>{isEn ? "A living collection of your artistic expression." : "Uma colecção viva da tua expressão artística."}</p></div></div>{error || artistError || assetError ? <p className="ka-form-error" role="alert">{isEn ? "Could not load portfolio. Refresh the page and try again." : "Não foi possível carregar o portefólio. Actualize a página e tente novamente."}</p> : <PortfolioManager works={works} hasProfile={Boolean(artist)}/>}</>;
}
