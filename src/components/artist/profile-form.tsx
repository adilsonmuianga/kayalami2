"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Save, LoaderCircle } from "lucide-react";
import { artistProfileSchema } from "@/lib/artist-validation";

export type EditableArtist = { name: string; biography: string; specialty: string; location: string; public_consent: boolean; status: string };
export function ArtistProfileForm({ artist }: { artist?: EditableArtist | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    const form = new FormData(event.currentTarget);
    const intent = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    const parsed = artistProfileSchema.safeParse({ name: String(form.get("name") ?? ""), biography: String(form.get("biography") ?? ""), specialty: String(form.get("specialty") ?? ""), location: String(form.get("location") ?? ""), public_consent: form.get("public_consent") === "on", submit: intent === "submit" });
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
    <section className="ka-form-card"><span className="ka-eyebrow">01 / IDENTIDADE ARTÍSTICA</span><h2>Como te conhece o mundo?</h2><div className="ka-artist-fields"><label className="ka-field">Nome artístico <span aria-hidden="true">*</span><input name="name" defaultValue={artist?.name ?? ""} required minLength={2} maxLength={120} autoComplete="name" placeholder="O nome que assina a tua arte" disabled={busy}/></label><label className="ka-field">Área artística <span aria-hidden="true">*</span><input name="specialty" defaultValue={artist?.specialty ?? ""} required minLength={2} maxLength={120} list="artistic-fields" placeholder="Ex.: Música, Pintura, Dança" disabled={busy}/><datalist id="artistic-fields">{["Música", "Artes visuais", "Dança", "Teatro", "Literatura", "Fotografia", "Cinema", "Artesanato", "Arte multidisciplinar"].map((field) => <option key={field} value={field}/>)}</datalist></label><label className="ka-field">Localização<input name="location" defaultValue={artist?.location ?? ""} maxLength={160} autoComplete="address-level2" placeholder="Cidade ou província" disabled={busy}/><small>Partilha apenas uma localização geral; evita o teu endereço privado.</small></label></div></section>
    <section className="ka-form-card"><span className="ka-eyebrow">02 / O TEU PERCURSO</span><h2>Cada artista tem uma história.</h2><label className="ka-field">Biografia <span aria-hidden="true">*</span><textarea name="biography" defaultValue={artist?.biography ?? ""} rows={8} required minLength={20} maxLength={10000} placeholder="Conta-nos sobre a tua arte, as tuas inspirações e o teu percurso…" disabled={busy}/><small>Entre 20 e 10 000 caracteres. Este texto será apresentado no teu perfil público após aprovação.</small></label></section>
    <section className="ka-form-card"><span className="ka-eyebrow">03 / A TUA AUTORIZAÇÃO</span><h2>Tu decides o que partilhas.</h2><label className="ka-checkbox"><input name="public_consent" type="checkbox" defaultChecked={artist?.public_consent ?? false} disabled={busy}/><span>Autorizo a KAYALAMI a apresentar o meu nome artístico, a biografia, a área artística, a localização geral e as obras que submeti, após revisão. Confirmo que tenho autorização para partilhar os conteúdos.</span></label><p className="ka-field-help">Podes retirar esta autorização a qualquer momento, desmarcando a opção e guardando o perfil. O perfil deixará de estar publicado.</p></section>
    {error && <p className="ka-form-error" role="alert">{error}</p>}{message && <p className="ka-portal-notice ka-success" role="status">{message}</p>}
    <div className="ka-form-actions"><button className="ka-portal-button secondary" type="submit" name="intent" value="draft" disabled={busy}>{busy ? <LoaderCircle className="ka-spin" size={17}/> : <Save size={17}/>} Guardar rascunho</button><button className="ka-portal-button" type="submit" name="intent" value="submit" disabled={busy}><Send size={17}/> Submeter para revisão</button></div>
  </form>;
}
