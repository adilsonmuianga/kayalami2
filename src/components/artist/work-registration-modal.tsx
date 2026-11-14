"use client";

import React, { useState } from "react";
import {
  X,
  Music,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  FileText,
  UploadCloud,
  Send,
  Save,
  ShieldCheck,
  Disc,
} from "lucide-react";
import {
  type MusicalWorkMetadata,
  type WorkSplitItem,
  type WorkMusicianItem,
  type MusicalWorkType,
  type SplitRole,
  MUSIC_GENRES,
  WORK_TYPES,
  SPLIT_ROLES,
  calculateSplitSum,
} from "@/lib/musical-works";

interface WorkRegistrationModalProps {
  initialWork?: MusicalWorkMetadata | null;
  defaultArtistName: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function WorkRegistrationModal({
  initialWork,
  defaultArtistName,
  onClose,
  onSuccess,
}: WorkRegistrationModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState(initialWork?.title || "");
  const [alternativeTitle, setAlternativeTitle] = useState(initialWork?.alternative_title || "");
  const [genre, setGenre] = useState(initialWork?.genre || "Marrabenta");
  const [workType, setWorkType] = useState<MusicalWorkType>(initialWork?.work_type || "original");
  const [duration, setDuration] = useState(initialWork?.duration || "03:45");
  const [creationYear, setCreationYear] = useState<number>(
    initialWork?.creation_year || new Date().getFullYear()
  );
  const [isrc, setIsrc] = useState(initialWork?.isrc || "");
  const [iswc, setIswc] = useState(initialWork?.iswc || "");

  // Split sheet
  const [splits, setSplits] = useState<WorkSplitItem[]>(
    initialWork?.splits && initialWork.splits.length > 0
      ? initialWork.splits
      : [
          {
            id: "1",
            name: defaultArtistName || "Compositor",
            role: "composer",
            role_label: "Compositor",
            society: "KAYALAMI",
            share_percentage: 50,
            signature_status: "signed",
            signed_at: new Date().toISOString(),
          },
          {
            id: "2",
            name: defaultArtistName || "Autor da Letra",
            role: "author",
            role_label: "Letrista",
            society: "KAYALAMI",
            share_percentage: 50,
            signature_status: "signed",
            signed_at: new Date().toISOString(),
          },
        ]
  );

  // Technical
  const [mainArtist, setMainArtist] = useState(initialWork?.main_artist || defaultArtistName || "");
  const [featuredArtists, setFeaturedArtists] = useState(initialWork?.featured_artists || "");
  const [producer, setProducer] = useState(initialWork?.producer || "");
  const [recordingStudio, setRecordingStudio] = useState(initialWork?.recording_studio || "");

  // Files & Content
  const [audioUrl, setAudioUrl] = useState(initialWork?.audio_url || "");
  const [lyricsText, setLyricsText] = useState(initialWork?.lyrics_text || "");

  const splitSum = calculateSplitSum(splits);
  const isSplitValid = Math.abs(splitSum - 100) < 0.01;

  function addSplitRow() {
    setSplits([
      ...splits,
      {
        id: crypto.randomUUID(),
        name: "",
        role: "author",
        society: "KAYALAMI",
        share_percentage: 0,
        signature_status: "pending",
        email: "",
      },
    ]);
  }

  function removeSplitRow(id: string) {
    if (splits.length <= 1) return;
    setSplits(splits.filter((s) => s.id !== id));
  }

  function updateSplitRow(id: string, updates: Partial<WorkSplitItem>) {
    setSplits(
      splits.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
  }

  async function handleSubmit(isDraft: boolean) {
    setError("");

    if (!title.trim()) {
      setError("Introduza o título da obra musical.");
      return;
    }

    if (!isDraft && !isSplitValid) {
      setError(
        `A soma das quotas da Split Sheet deve totalizar exactamente 100%. A soma actual é de ${splitSum}%.`
      );
      return;
    }

    setBusy(true);

    try {
      const payload = {
        id: initialWork?.id,
        title: title.trim(),
        alternative_title: alternativeTitle.trim(),
        genre,
        work_type: workType,
        duration: duration.trim(),
        creation_year: Number(creationYear),
        isrc: isrc.trim() || undefined,
        iswc: iswc.trim() || undefined,
        splits,
        main_artist: mainArtist.trim() || defaultArtistName,
        featured_artists: featuredArtists.trim() || undefined,
        producer: producer.trim() || undefined,
        recording_studio: recordingStudio.trim() || undefined,
        audio_url: audioUrl.trim() || null,
        lyrics_text: lyricsText.trim() || undefined,
        is_draft: isDraft,
      };

      const res = await fetch("/api/artist/musical-works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Não foi possível submeter a obra.");
      }

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao submeter a obra.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(10, 24, 18, 0.78)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        overflowY: "auto",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 860,
          background: "#fff",
          borderRadius: 12,
          boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          maxHeight: "92vh",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "18px 26px",
            background: "#075941",
            color: "#fff",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Disc size={22} color="#ead394" />
            <div>
              <h2 style={{ fontSize: 17, margin: 0, color: "#fff" }}>
                {initialWork?.id ? "Editar Declaração de Obra Musical" : "Nova Declaração Oficial de Obra Musical"}
              </h2>
              <span style={{ fontSize: 11, color: "#c9dec5" }}>
                KAYALAMI · Normas Oficiais de Registo e Direitos
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            disabled={busy}
            style={{
              background: "transparent",
              border: "none",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Form Body */}
        <div style={{ padding: "26px", overflowY: "auto", fontSize: 13 }}>
          {error && (
            <div
              style={{
                marginBottom: 20,
                padding: "12px 16px",
                background: "#fdf2f2",
                border: "1px solid #f8d7da",
                borderRadius: 6,
                color: "#a92f29",
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {/* SECTION 1: Identification */}
          <section style={{ marginBottom: 24, paddingBottom: 20, borderBottom: "1px solid #e7ede2" }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: "#075941", textTransform: "uppercase" }}>
              01 / Identificação da Composição
            </span>
            <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 14, marginTop: 12 }}>
              <label className="ka-field">
                Título Oficial da Música *
                <input
                  type="text"
                  required
                  placeholder="Ex.: Marandza, Xidossana, Sonho Tropical"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={busy}
                />
              </label>

              <label className="ka-field">
                Título Alternativo / Versão
                <input
                  type="text"
                  placeholder="Ex.: Versão Acústica, Remix, Instrumental"
                  value={alternativeTitle}
                  onChange={(e) => setAlternativeTitle(e.target.value)}
                  disabled={busy}
                />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginTop: 12 }}>
              <label className="ka-field">
                Gênero Musical *
                <select value={genre} onChange={(e) => setGenre(e.target.value)} disabled={busy}>
                  {MUSIC_GENRES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </label>

              <label className="ka-field">
                Tipo de Obra *
                <select
                  value={workType}
                  onChange={(e) => setWorkType(e.target.value as MusicalWorkType)}
                  disabled={busy}
                >
                  {WORK_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="ka-field">
                Duração (MM:SS) *
                <input
                  type="text"
                  placeholder="03:45"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  disabled={busy}
                />
              </label>

              <label className="ka-field">
                Ano de Criação *
                <input
                  type="number"
                  min={1950}
                  max={2035}
                  value={creationYear}
                  onChange={(e) => setCreationYear(Number(e.target.value))}
                  disabled={busy}
                />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 12 }}>
              <label className="ka-field">
                Código ISRC (Gravação / Master)
                <input
                  type="text"
                  placeholder="Ex.: MZ-A12-26-00001"
                  value={isrc}
                  onChange={(e) => setIsrc(e.target.value)}
                  disabled={busy}
                />
              </label>

              <label className="ka-field">
                Código Internacional ISWC (Obra Musical)
                <input
                  type="text"
                  placeholder="Ex.: T-123.456.789-C (Se já atribuído)"
                  value={iswc}
                  onChange={(e) => setIswc(e.target.value)}
                  disabled={busy}
                />
              </label>
            </div>
          </section>

          {/* SECTION 2: Split Sheet (100%) */}
          <section style={{ marginBottom: 24, paddingBottom: 20, borderBottom: "1px solid #e7ede2" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: "#075941", textTransform: "uppercase" }}>
                  02 / Repartição de Direitos (Split Sheet — Obrigatório 100%)
                </span>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#697a6f" }}>
                  Especifique quem compôs a melodia, escreveu a letra ou detém direitos editoriais.
                </p>
              </div>

              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "4px 12px",
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 700,
                  background: isSplitValid ? "#e9f5ec" : "#fdf2f2",
                  color: isSplitValid ? "#197a44" : "#a92f29",
                  border: `1px solid ${isSplitValid ? "#bce2c7" : "#f8d7da"}`,
                }}
              >
                {isSplitValid ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                <span>Total: {splitSum}%</span>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
              {splits.map((s, idx) => (
                <div
                  key={s.id}
                  style={{
                    background: "#fbfcf9",
                    padding: "12px 14px",
                    borderRadius: 6,
                    border: "1px solid #dfe5d8",
                  }}
                >
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1.8fr 1.4fr 1fr 100px 36px",
                      gap: 10,
                      alignItems: "center",
                    }}
                  >
                    <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                      <span style={{ fontSize: 10, color: "#697a6f" }}>Nome do Titular *</span>
                      <input
                        type="text"
                        placeholder="Nome civil do autor/compositor"
                        value={s.name}
                        onChange={(e) => updateSplitRow(s.id, { name: e.target.value })}
                        disabled={busy}
                        style={{ fontSize: 12, height: 34 }}
                      />
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                      <span style={{ fontSize: 10, color: "#697a6f" }}>Papel Musical *</span>
                      <select
                        value={s.role}
                        onChange={(e) => updateSplitRow(s.id, { role: e.target.value as SplitRole })}
                        disabled={busy}
                        style={{ fontSize: 12, height: 34 }}
                      >
                        {SPLIT_ROLES.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                      <span style={{ fontSize: 10, color: "#697a6f" }}>Sociedade Gestão</span>
                      <input
                        type="text"
                        placeholder="KAYALAMI, SAMRO, SPA..."
                        value={s.society || ""}
                        onChange={(e) => updateSplitRow(s.id, { society: e.target.value })}
                        disabled={busy}
                        style={{ fontSize: 12, height: 34 }}
                      />
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                      <span style={{ fontSize: 10, color: "#697a6f" }}>Quota (%) *</span>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={s.share_percentage}
                        onChange={(e) => updateSplitRow(s.id, { share_percentage: Number(e.target.value) })}
                        disabled={busy}
                        style={{ fontSize: 12, height: 34, textAlign: "right", fontWeight: 700 }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => removeSplitRow(s.id)}
                      disabled={splits.length <= 1 || busy}
                      title="Remover titular"
                      style={{
                        marginTop: 16,
                        background: "transparent",
                        border: "none",
                        color: splits.length <= 1 ? "#ccc" : "#a92f29",
                        cursor: splits.length <= 1 ? "not-allowed" : "pointer",
                        padding: 4,
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {/* Co-author Email & Digital Split Agreement Status */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1.5fr 1fr",
                      gap: 12,
                      marginTop: 8,
                      paddingTop: 8,
                      borderTop: "1px dashed #e2e8dc",
                    }}
                  >
                    <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                      <span style={{ fontSize: 10, color: "#697a6f" }}>
                        Email / Contacto do Co-autor (para validação do Split Sheet digital)
                      </span>
                      <input
                        type="email"
                        placeholder="coautor@exemplo.com"
                        value={s.email || ""}
                        onChange={(e) => updateSplitRow(s.id, { email: e.target.value })}
                        disabled={busy}
                        style={{ fontSize: 11, height: 30 }}
                      />
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                      <span style={{ fontSize: 10, color: "#697a6f" }}>Assinatura do Acordo Digital</span>
                      <select
                        value={s.signature_status || "signed"}
                        onChange={(e) =>
                          updateSplitRow(s.id, {
                            signature_status: e.target.value as any,
                            signed_at: e.target.value === "signed" ? new Date().toISOString() : undefined,
                          })
                        }
                        disabled={busy}
                        style={{ fontSize: 11, height: 30 }}
                      >
                        <option value="signed">Assinado pelo Autor / Acordo Válido</option>
                        <option value="pending">Aguardando Validação do Co-autor</option>
                      </select>
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addSplitRow}
              disabled={busy}
              style={{
                marginTop: 12,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 14px",
                borderRadius: 4,
                border: "1px dashed #075941",
                background: "#f0f7ef",
                color: "#075941",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Plus size={15} /> Adicionar Co-autor / Editora
            </button>
          </section>

          {/* SECTION 3: Technical Sheet & Performers */}
          <section style={{ marginBottom: 24, paddingBottom: 20, borderBottom: "1px solid #e7ede2" }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: "#075941", textTransform: "uppercase" }}>
              03 / Ficha Técnica & Executantes (Direitos Conexos)
            </span>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 12 }}>
              <label className="ka-field">
                Intérprete Principal / Banda *
                <input
                  type="text"
                  value={mainArtist}
                  onChange={(e) => setMainArtist(e.target.value)}
                  disabled={busy}
                />
              </label>

              <label className="ka-field">
                Participações Especiais (Feat.)
                <input
                  type="text"
                  placeholder="Ex.: com participação de Stewart Sukuma"
                  value={featuredArtists}
                  onChange={(e) => setFeaturedArtists(e.target.value)}
                  disabled={busy}
                />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 12 }}>
              <label className="ka-field">
                Produtor Musical / Beatmaker
                <input
                  type="text"
                  placeholder="Ex.: Ellputo, Mr. Dino, Studio Maputo"
                  value={producer}
                  onChange={(e) => setProducer(e.target.value)}
                  disabled={busy}
                />
              </label>

              <label className="ka-field">
                Estúdio de Gravação / Masterização
                <input
                  type="text"
                  placeholder="Ex.: Estúdios RM Maputo, Som Livre"
                  value={recordingStudio}
                  onChange={(e) => setRecordingStudio(e.target.value)}
                  disabled={busy}
                />
              </label>
            </div>
          </section>

          {/* SECTION 4: Audio Preview & Lyrics */}
          <section style={{ marginBottom: 10 }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: "#075941", textTransform: "uppercase" }}>
              04 / Gravação Demo & Letra Oficial
            </span>

            <div style={{ marginTop: 12 }}>
              <label className="ka-field">
                Ligação para Áudio Demo ou Prévia (SoundCloud, YouTube, Drive ou Stream URL)
                <input
                  type="url"
                  placeholder="https://..."
                  value={audioUrl}
                  onChange={(e) => setAudioUrl(e.target.value)}
                  disabled={busy}
                />
              </label>
            </div>

            <div style={{ marginTop: 12 }}>
              <label className="ka-field">
                Letra Completa da Obra (Lyrics)
                <textarea
                  rows={5}
                  placeholder="Insira a letra completa da composição com estrofes e refrão..."
                  value={lyricsText}
                  onChange={(e) => setLyricsText(e.target.value)}
                  disabled={busy}
                />
              </label>
            </div>
          </section>
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: "16px 26px",
            background: "#f8faf5",
            borderTop: "1px solid #dfe5d8",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="button button-outline button-sm"
          >
            Cancelar
          </button>

          <div style={{ display: "flex", gap: 12 }}>
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              disabled={busy}
              className="button button-outline button-sm"
            >
              <Save size={15} /> Guardar Rascunho
            </button>

            <button
              type="button"
              onClick={() => handleSubmit(false)}
              disabled={busy || !isSplitValid || !title.trim()}
              className="button button-primary button-sm"
            >
              {busy ? (
                <>
                  <LoaderCircle className="ka-spin" size={16} /> A Submeter…
                </>
              ) : (
                <>
                  <Send size={15} /> Submeter para Homologação
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
