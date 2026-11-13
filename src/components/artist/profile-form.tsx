"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Save, LoaderCircle } from "lucide-react";
import { ImageSourceField } from "@/components/media/image-source-field";
import { artistProfileSchema } from "@/lib/artist-validation";

export type EditableArtist = { name: string; biography: string; specialty: string; location: string; public_consent: boolean; status: string; image_url?: string | null; cover_url?: string | null; version?: number; review_comment?: string; live?: boolean };
export function ArtistProfileForm({ artist }: { artist?: EditableArtist | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState(artist?.image_url ?? "");
  const [coverUrl, setCoverUrl] = useState(artist?.cover_url ?? '');
  const [version, setVersion] = useState(artist?.version ?? 0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    if (uploading) { setError("Aguarda o carregamento da fotografia antes de guardar."); return; }
    const form = new FormData(event.currentTarget);
    const intent = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    const parsed = artistProfileSchema.safeParse({
      name: String(form.get("name") ?? ""),
      biography: String(form.get("biography") ?? ""),
      specialty: String(form.get("specialty") ?? ""),
      location: String(form.get("location") ?? ""),
      image_url: imageUrl || null,
      cover_url: coverUrl || null,
      version,
      public_consent: form.get("public_consent") === "on",
      submit: intent === "submit"
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Verifique os campos."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/artist/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data) });
      const result = await response.json();
      if (!response.ok) { setError(result.error ?? "Não foi possível guardar."); return; }
      setVersion(result.profile.version); setMessage(result.message); router.refresh();
    } catch { setError("A ligação falhou. Os seus dados permanecem no formulário; tente novamente."); } finally { setBusy(false); }
  }
  return <form className="ka-profile-form" onSubmit={submit} aria-busy={busy} noValidate>
    {artist?.live && <div className="ka-portal-notice">A versão aprovada continua na montra enquanto preparas e submetes alterações. Retirar a autorização de publicação oculta o perfil imediatamente.</div>}
    {artist?.status === 'changes_requested' && <div className="ka-portal-notice" role="status"><strong>Precisa de alterações</strong><p style={{whiteSpace:'pre-wrap'}}>{artist.review_comment}</p><p>Corrige o rascunho e submete-o novamente para revisão.</p></div>}
    <section className="ka-form-card">
      <span className="ka-eyebrow">01 / IDENTIDADE ARTÍSTICA</span>
      <h2>Como te conhece o mundo?</h2>

      <ImageSourceField label="Fotografia de perfil" value={imageUrl} onChange={setImageUrl} artist disabled={busy || uploading} altText={`Retrato de ${artist?.name || "artista"}`} onBusyChange={setUploading} />
      <ImageSourceField label="Fotografia de capa" value={coverUrl} onChange={setCoverUrl} artist disabled={busy || uploading} altText={`Capa de ${artist?.name || 'artista'}`} onBusyChange={setUploading} />

      <div className="ka-artist-fields">
        <label className="ka-field">Nome artístico <span aria-hidden="true">*</span><input name="name" defaultValue={artist?.name ?? ""} required minLength={2} maxLength={120} autoComplete="name" placeholder="O nome que assina a tua arte" disabled={busy || uploading}/></label>
        <label className="ka-field">Área / Género musical <span aria-hidden="true">*</span><input name="specialty" defaultValue={artist?.specialty ?? "Música"} required minLength={2} maxLength={120} list="artistic-fields" placeholder="Ex.: Marrabenta, Pandza, Afrobeat, Hip-Hop" disabled={busy || uploading}/><datalist id="artistic-fields">{["Música", "Marrabenta", "Pandza", "Afrobeat", "Amapiano", "Kizomba & Zouk", "Hip-Hop & Rap", "R&B & Soul", "Música Tradicional Moçambicana", "Gospel", "Jazz & Blues", "Produção Musical / Beatmaking", "Instrumentista", "Composição Musical"].map((field) => <option key={field} value={field}/>)}</datalist></label>
        <label className="ka-field">Localização<input name="location" defaultValue={artist?.location ?? ""} maxLength={160} autoComplete="address-level2" placeholder="Cidade ou província" disabled={busy || uploading}/><small>Partilha apenas uma localização geral; evita o teu endereço privado.</small></label>
      </div>
    </section>
    <section className="ka-form-card"><span className="ka-eyebrow">02 / O TEU PERCURSO</span><h2>Cada artista tem uma história.</h2><label className="ka-field">Biografia <span aria-hidden="true">*</span><textarea name="biography" defaultValue={artist?.biography ?? ""} rows={8} required minLength={20} maxLength={10000} placeholder="Conta-nos sobre a tua arte, as tuas inspirações e o teu percurso…" disabled={busy || uploading}/><small>Entre 20 e 10 000 caracteres. Este texto será apresentado no teu perfil público após aprovação.</small></label></section>
    <section className="ka-form-card"><span className="ka-eyebrow">03 / A TUA AUTORIZAÇÃO</span><h2>Tu decides o que partilhas.</h2><label className="ka-checkbox"><input name="public_consent" type="checkbox" defaultChecked={artist?.public_consent ?? false} disabled={busy || uploading}/><span>Autorizo a KAYALAMI a apresentar o meu nome artístico, a biografia, a área artística, a localização geral e as obras que submeti, após revisão. Confirmo que tenho autorização para partilhar os conteúdos.</span></label><p className="ka-field-help">Podes retirar esta autorização a qualquer momento, desmarcando a opção e guardando o perfil. O perfil deixará de estar publicado.</p></section>
    {error && <p className="ka-form-error" role="alert">{error}</p>}{message && <p className="ka-portal-notice ka-success" role="status">{message}</p>}
    <div className="ka-form-actions"><button className="ka-portal-button secondary" type="submit" name="intent" value="draft" disabled={busy || uploading}>{busy ? <LoaderCircle className="ka-spin" size={17}/> : <Save size={17}/>} Guardar rascunho</button><button className="ka-portal-button" type="submit" name="intent" value="submit" disabled={busy || uploading}><Send size={17}/> Submeter para revisão</button></div>
  </form>;
}
