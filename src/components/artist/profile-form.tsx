"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Save, LoaderCircle, Upload, Camera, Trash2 } from "lucide-react";
import { artistProfileSchema } from "@/lib/artist-validation";

export type EditableArtist = { name: string; biography: string; specialty: string; location: string; public_consent: boolean; status: string; image_url?: string | null };
export function ArtistProfileForm({ artist }: { artist?: EditableArtist | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState(artist?.image_url ?? "");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handlePhotoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError("A fotografia deve ter até 4 MB.");
      event.target.value = "";
      return;
    }
    setError("");
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("is_public", "true");
      body.append("alt_text", `Retrato de ${artist?.name || "artista"}`);
      const response = await fetch("/api/artist/upload", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Não foi possível carregar a fotografia.");
        return;
      }
      setImageUrl(data.url ?? "");
      setMessage("Fotografia carregada com sucesso! Não te esqueças de guardar o perfil.");
    } catch {
      setError("O carregamento falhou. Tente novamente.");
    } finally {
      setUploading(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    const form = new FormData(event.currentTarget);
    const intent = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    const parsed = artistProfileSchema.safeParse({
      name: String(form.get("name") ?? ""),
      biography: String(form.get("biography") ?? ""),
      specialty: String(form.get("specialty") ?? ""),
      location: String(form.get("location") ?? ""),
      image_url: imageUrl || null,
      public_consent: form.get("public_consent") === "on",
      submit: intent === "submit"
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Verifique os campos."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/artist/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data) });
      const result = await response.json();
      if (!response.ok) { setError(result.error ?? "Não foi possível guardar."); return; }
      setMessage(result.message); router.refresh();
    } catch { setError("A ligação falhou. Os seus dados permanecem no formulário; tente novamente."); } finally { setBusy(false); }
  }
  return <form className="ka-profile-form" onSubmit={submit} aria-busy={busy}>
    {(artist?.status === "published" || artist?.status === "pending_review") && <div className="ka-portal-notice">Ao guardar alterações, o perfil sai temporariamente da montra pública e volta a passar pela revisão da equipa.</div>}
    <section className="ka-form-card">
      <span className="ka-eyebrow">01 / IDENTIDADE ARTÍSTICA</span>
      <h2>Como te conhece o mundo?</h2>

      <div className="ka-avatar-upload-wrap" style={{ display: "flex", gap: "24px", alignItems: "center", margin: "20px 0 28px", padding: "16px", background: "var(--cream, #f7f9f6)", borderRadius: "8px", border: "1px dashed #cbd5c8" }}>
        <div style={{ position: "relative", width: "110px", height: "110px", borderRadius: "50%", overflow: "hidden", background: "#e5ece2", display: "grid", placeItems: "center", flexShrink: 0, border: "3px solid #fff", boxShadow: "0 2px 8px rgba(0,0,0,0.08)" }}>
          {imageUrl ? (
            <img src={imageUrl} alt="Fotografia de perfil" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <Camera size={36} style={{ color: "#7a8a76" }} />
          )}
          {uploading && (
            <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)", display: "grid", placeItems: "center", color: "#fff" }}>
              <LoaderCircle className="ka-spin" size={28} />
            </div>
          )}
        </div>
        <div style={{ flex: 1 }}>
          <strong style={{ display: "block", fontSize: "14px", marginBottom: "4px", color: "var(--ink, #192b23)" }}>Fotografia de Perfil / Retrato</strong>
          <p style={{ margin: "0 0 10px", fontSize: "12px", color: "var(--muted, #667065)", lineHeight: 1.4 }}>Esta imagem será o teu rosto no directório público de artistas da KAYALAMI (JPEG, PNG ou WebP até 4 MB).</p>
          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            <label className="ka-portal-button secondary" style={{ fontSize: "12px", padding: "7px 14px", cursor: uploading || busy ? "not-allowed" : "pointer" }}>
              <Upload size={14} style={{ marginRight: "6px" }} />
              {imageUrl ? "Substituir fotografia" : "Carregar fotografia"}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} disabled={uploading || busy} style={{ display: "none" }} />
            </label>
            {imageUrl && (
              <button type="button" onClick={() => setImageUrl("")} disabled={busy || uploading} style={{ background: "transparent", border: "none", color: "#a92f29", fontSize: "12px", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                <Trash2 size={13} /> Remover
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="ka-artist-fields">
        <label className="ka-field">Nome artístico <span aria-hidden="true">*</span><input name="name" defaultValue={artist?.name ?? ""} required minLength={2} maxLength={120} autoComplete="name" placeholder="O nome que assina a tua arte" disabled={busy}/></label>
        <label className="ka-field">Área artística <span aria-hidden="true">*</span><input name="specialty" defaultValue={artist?.specialty ?? ""} required minLength={2} maxLength={120} list="artistic-fields" placeholder="Ex.: Música, Pintura, Dança" disabled={busy}/><datalist id="artistic-fields">{["Música", "Artes visuais", "Dança", "Teatro", "Literatura", "Fotografia", "Cinema", "Artesanato", "Arte multidisciplinar"].map((field) => <option key={field} value={field}/>)}</datalist></label>
        <label className="ka-field">Localização<input name="location" defaultValue={artist?.location ?? ""} maxLength={160} autoComplete="address-level2" placeholder="Cidade ou província" disabled={busy}/><small>Partilha apenas uma localização geral; evita o teu endereço privado.</small></label>
      </div>
    </section>
    <section className="ka-form-card"><span className="ka-eyebrow">02 / O TEU PERCURSO</span><h2>Cada artista tem uma história.</h2><label className="ka-field">Biografia <span aria-hidden="true">*</span><textarea name="biography" defaultValue={artist?.biography ?? ""} rows={8} required minLength={20} maxLength={10000} placeholder="Conta-nos sobre a tua arte, as tuas inspirações e o teu percurso…" disabled={busy}/><small>Entre 20 e 10 000 caracteres. Este texto será apresentado no teu perfil público após aprovação.</small></label></section>
    <section className="ka-form-card"><span className="ka-eyebrow">03 / A TUA AUTORIZAÇÃO</span><h2>Tu decides o que partilhas.</h2><label className="ka-checkbox"><input name="public_consent" type="checkbox" defaultChecked={artist?.public_consent ?? false} disabled={busy}/><span>Autorizo a KAYALAMI a apresentar o meu nome artístico, a biografia, a área artística, a localização geral e as obras que submeti, após revisão. Confirmo que tenho autorização para partilhar os conteúdos.</span></label><p className="ka-field-help">Podes retirar esta autorização a qualquer momento, desmarcando a opção e guardando o perfil. O perfil deixará de estar publicado.</p></section>
    {error && <p className="ka-form-error" role="alert">{error}</p>}{message && <p className="ka-portal-notice ka-success" role="status">{message}</p>}
    <div className="ka-form-actions"><button className="ka-portal-button secondary" type="submit" name="intent" value="draft" disabled={busy}>{busy ? <LoaderCircle className="ka-spin" size={17}/> : <Save size={17}/>} Guardar rascunho</button><button className="ka-portal-button" type="submit" name="intent" value="submit" disabled={busy}><Send size={17}/> Submeter para revisão</button></div>
  </form>;
}
