"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, ImagePlus, LoaderCircle, Plus, Trash2 } from "lucide-react";

import { ImageSourceField } from "@/components/media/image-source-field";
import { referencedMediaId } from "@/lib/media-reference";

export type ArtistWork = { id: string; title: string; description: string; external_url: string | null; preview_url: string | null; is_approved?: boolean; pending_removal?: boolean };
export function PortfolioManager({ works, hasProfile }: { works: ArtistWork[]; hasProfile: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageSource, setImageSource] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  async function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (uploading) return; setError(""); setMessage(""); setBusy(true);
    const form = event.currentTarget;
    const fields = new FormData(form);
    try {
      const response = await fetch("/api/artist/works", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: fields.get("title"), description: fields.get("description"), external_url: referencedMediaId(imageSource) ? "" : imageSource, media_asset_id: referencedMediaId(imageSource) }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "Não foi possível adicionar a obra."); return; }
      setMessage(data.message); setImageSource(""); form.reset(); router.refresh();
    } catch { setError("A ligação falhou. Tente novamente."); } finally { setBusy(false); }
  }
  async function remove(id: string) {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/artist/works", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      const data = await response.json();
      if (!response.ok) { setError(data.error ?? "Não foi possível remover a obra."); return; }
      setMessage(data.message); setDeleting(null); router.refresh();
    } catch { setError("Não foi possível remover a obra. Tente novamente."); } finally { setBusy(false); }
  }
  return <>
    {!hasProfile && <div className="ka-portal-notice">Começa por guardar o teu perfil artístico. Depois poderás adicionar as tuas obras.</div>}
    <div className="ka-portfolio-layout"><section><h2 className="ka-section-label">As minhas obras <span>{works.length}</span></h2>{works.length ? <div className="ka-works-grid">{works.map((work) => <article className="ka-work-card" key={work.id}>{work.preview_url ? <img src={work.preview_url} alt={work.title} width={400} height={280}/> : <div className="ka-work-placeholder"><ImagePlus size={34}/><span>Obra com ligação externa</span></div>}<div className="ka-work-card-body"><h3>{work.title}</h3><p>{work.pending_removal ? "Remoção em revisão" : work.is_approved ? "Versão aprovada" : "A aguardar revisão"}</p><p>{work.description}</p>{work.external_url && <a href={work.external_url} target="_blank" rel="noopener noreferrer">Abrir ligação <ArrowUpRight size={15}/></a>}{deleting === work.id ? <div className="ka-confirm-delete" role="alert"><p>Remover esta obra do teu portefólio?</p><div><button disabled={busy} onClick={() => remove(work.id)}>Sim, remover</button><button disabled={busy} onClick={() => setDeleting(null)}>Cancelar</button></div></div> : <button className="ka-remove-work" disabled={busy || work.pending_removal} onClick={() => setDeleting(work.id)}><Trash2 size={15}/> Remover obra</button>}</div></article>)}</div> : <div className="ka-empty-works"><ImagePlus size={42}/><h3>A tua primeira obra começa aqui.</h3><p>Adiciona uma imagem ou uma ligação para mostrar o teu trabalho. Este espaço é teu.</p></div>}</section><aside className="ka-form-card ka-add-work"><span className="ka-eyebrow">DÁ ESPAÇO À TUA ARTE</span><h2>Adicionar obra</h2><form className="ka-form" onSubmit={add} aria-busy={busy || uploading}><label className="ka-field">Título da obra<input name="title" required minLength={2} maxLength={200} placeholder="Dá um nome à tua criação" disabled={busy || !hasProfile}/></label><label className="ka-field">Descrição<textarea name="description" rows={3} maxLength={2000} placeholder="Técnica, ano, contexto…" disabled={busy || !hasProfile}/></label><ImageSourceField label="Imagem ou ligação da obra" linkLabel="Link da obra" value={imageSource} onChange={setImageSource} artist previewLinks={false} disabled={busy || !hasProfile} onBusyChange={setUploading} /><button className="ka-portal-button" disabled={busy || uploading || !hasProfile}>{busy ? <LoaderCircle className="ka-spin" size={16}/> : <Plus size={18}/>} Adicionar ao portefólio</button><p className="ka-field-help">Ao adicionar uma obra, confirmas que tens os direitos ou a autorização para a partilhar.</p></form></aside></div>
    {error && <p className="ka-form-error" role="alert">{error}</p>}{message && <p className="ka-portal-notice ka-success" role="status">{message}</p>}
    <p className="ka-portal-privacy-note">Os ficheiros são carregados em privado. Apenas a equipa autorizada pode aprovar a sua publicação. Não carregues documentos pessoais.</p>
  </>;
}
