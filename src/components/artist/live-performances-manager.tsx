"use client";

import React, { useState, useEffect } from "react";
import {
  Mic2,
  Plus,
  Calendar,
  MapPin,
  Building,
  CheckCircle2,
  Clock,
  FileText,
  AlertCircle,
  LoaderCircle,
  X,
  Trash2,
} from "lucide-react";
import type { LivePerformanceItem, MusicalWorkMetadata } from "@/lib/musical-works";
import { formatMZN } from "@/lib/musical-works";
import { ToastHUD, type ToastFeedback } from "@/components/common/toast-hud";
import { useLanguage } from "@/components/i18n/language-context";

interface LivePerformancesManagerProps {
  initialPerformances: LivePerformanceItem[];
  registeredWorks: MusicalWorkMetadata[];
  artistName: string;
}

export function LivePerformancesManager({
  initialPerformances,
  registeredWorks,
  artistName,
}: LivePerformancesManagerProps) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const [performances, setPerformances] = useState<LivePerformanceItem[]>(initialPerformances);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<ToastFeedback | null>(null);

  // Modal Form State
  const [eventName, setEventName] = useState("");
  const [eventDate, setEventDate] = useState(new Date().toISOString().split("T")[0]);
  const [venue, setVenue] = useState("");
  const [city, setCity] = useState("Maputo");
  const [promoter, setPromoter] = useState("");
  const [selectedWorks, setSelectedWorks] = useState<
    Array<{ title: string; work_id?: string; is_own_work: boolean }>
  >(
    registeredWorks.slice(0, 3).map((w) => ({
      title: w.title,
      work_id: w.id,
      is_own_work: true,
    }))
  );
  const [newWorkTitle, setNewWorkTitle] = useState("");
  const [proofDocumentUrl, setProofDocumentUrl] = useState("");
  const [notes, setNotes] = useState("");

  function addWorkToSetlist(title: string, work_id?: string) {
    if (!title.trim()) return;
    if (selectedWorks.some((w) => w.title.toLowerCase() === title.toLowerCase())) return;
    setSelectedWorks([...selectedWorks, { title: title.trim(), work_id, is_own_work: Boolean(work_id) }]);
    setNewWorkTitle("");
  }

  function removeWorkFromSetlist(title: string) {
    setSelectedWorks(selectedWorks.filter((w) => w.title !== title));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!eventName.trim() || !venue.trim() || !promoter.trim()) {
      setError("Preencha todos os campos obrigatórios do espetáculo.");
      return;
    }

    if (selectedWorks.length === 0) {
      setError("Adicione pelo menos uma música ao alinhamento (setlist) do concerto.");
      return;
    }

    setBusy(true);

    try {
      const res = await fetch("/api/artist/live-performances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_name: eventName,
          event_date: eventDate,
          venue,
          city,
          promoter,
          works_performed: selectedWorks,
          proof_document_url: proofDocumentUrl || undefined,
          notes: notes || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao submeter a folha de concerto.");
      }

      setPerformances([data.performance, ...performances.filter((p) => p.id !== data.performance.id)]);
      setToast({
        type: "success",
        title: "Folha de Concerto Registada com Sucesso!",
        message: `O concerto "${eventName}" foi declarado com ${selectedWorks.length} obras no alinhamento e aguarda auditoria de royalties.`,
      });
      setIsModalOpen(false);
      // Reset form
      setEventName("");
      setVenue("");
      setPromoter("");
      setProofDocumentUrl("");
      setNotes("");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao submeter.";
      setError(msg);
      setToast({ type: "error", title: "Falha na Declaração", message: msg });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <span className="ka-eyebrow">{isEn ? "LIVE PUBLIC PERFORMANCE RIGHTS" : "DIREITOS DE EXECUÇÃO PÚBLICA AO VIVO"}</span>
          <h1 style={{ fontSize: 28, margin: "6px 0 4px", color: "#075941" }}>
            {isEn ? "Concerts & Setlists" : "Concertos & Folhas de Execução (Setlists)"}
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: "#66776b" }}>
            {isEn
              ? "Declare live shows and performed tracks. KAYALAMI audits and collects public performance royalties from promoters on behalf of composers."
              : "Declare os espetáculos ao vivo e as músicas tocadas no palco. A KAYALAMI apura e cobra junto aos promotores os direitos de execução pública devidos aos compositores."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="button button-primary"
          style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
        >
          <Plus size={18} /> {isEn ? "Declare Concert / Setlist" : "Declarar Concerto / Setlist"}
        </button>
      </div>

      {/* List of declared performances */}
      {performances.length === 0 ? (
        <div
          style={{
            background: "#fff",
            borderRadius: 8,
            border: "1px solid #dfe6d8",
            padding: "48px 24px",
            textAlign: "center",
          }}
        >
          <Mic2 size={42} color="#075941" style={{ margin: "0 auto 14px", opacity: 0.6 }} />
          <h3 style={{ fontSize: 18, color: "#1d2e24", margin: "0 0 6px" }}>
            {isEn ? "No concerts declared yet" : "Nenhum concerto declarado ainda"}
          </h3>
          <p style={{ margin: "0 auto 20px", maxWidth: 440, fontSize: 13, color: "#6e7e73" }}>
            {isEn
              ? "Whenever you perform at a festival, concert, venue, or cultural event, submit your setlist to claim your performance royalties."
              : "Sempre que atuar num festival, concerto, sala de espetáculos ou evento cultural em Moçambique ou no estrangeiro, submeta a sua folha de execução para receber os royalties correspondentes."}
          </p>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="button button-primary button-sm"
          >
            <Plus size={16} /> {isEn ? "Declare First Concert" : "Declarar Primeiro Concerto"}
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {performances.map((perf) => (
            <div
              key={perf.id}
              style={{
                background: "#fff",
                borderRadius: 10,
                border: "1px solid #dfe6d8",
                padding: "20px 24px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12,
                  marginBottom: 14,
                }}
              >
                <div>
                  <h3 style={{ fontSize: 18, margin: "0 0 4px", color: "#075941", fontWeight: 700 }}>
                    {perf.event_name}
                  </h3>
                  <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 12, color: "#5d6e63" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <Calendar size={14} /> {perf.event_date}
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <MapPin size={14} /> {perf.venue}, {perf.city}
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <Building size={14} /> Promotor: {perf.promoter}
                    </span>
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "4px 12px",
                      borderRadius: 20,
                      fontSize: 11,
                      fontWeight: 600,
                      background: perf.status === "liquidated" ? "#e9f5ec" : "#fbf6e8",
                      color: perf.status === "liquidated" ? "#1b7440" : "#7c5c0c",
                      border: `1px solid ${perf.status === "liquidated" ? "#bfe2ca" : "#ecdca9"}`,
                    }}
                  >
                    {perf.status === "liquidated" ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                    {perf.status === "liquidated"
                      ? "Royalties Liquidados"
                      : perf.status === "in_audit"
                      ? "Em Auditoria da Associação"
                      : "Folha Submetida"}
                  </span>
                  <div style={{ fontSize: 12, color: "#6a7b70", marginTop: 4 }}>
                    Estimativa: <strong>{formatMZN(perf.estimated_royalties_mzn)}</strong>
                  </div>
                </div>
              </div>

              {/* Setlist tags */}
              <div>
                <span style={{ fontSize: 11, color: "#6e7e73", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 6 }}>
                  Músicas Executadas ({perf.works_performed.length} obras no alinhamento)
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {perf.works_performed.map((w, idx) => (
                    <span
                      key={idx}
                      style={{
                        padding: "3px 10px",
                        background: "#f4f7f2",
                        border: "1px solid #d8e2d4",
                        borderRadius: 4,
                        fontSize: 12,
                        color: "#203428",
                        fontWeight: 600,
                      }}
                    >
                      {idx + 1}. {w.title}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal to Submit Live Performance */}
      {isModalOpen && (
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
              maxWidth: 720,
              background: "#fff",
              borderRadius: 12,
              boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              maxHeight: "92vh",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "18px 24px",
                background: "#075941",
                color: "#fff",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Mic2 size={20} color="#ead394" />
                <h2 style={{ fontSize: 17, margin: 0, color: "#fff" }}>
                  Declaração de Concerto & Folha de Execução (Setlist)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: "24px", overflowY: "auto", fontSize: 13 }}>
              {error && (
                <div
                  style={{
                    marginBottom: 16,
                    padding: "10px 14px",
                    background: "#fdf2f2",
                    border: "1px solid #f8d7da",
                    borderRadius: 6,
                    color: "#a92f29",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <AlertCircle size={16} />
                  <span>{error}</span>
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 14 }}>
                <label className="ka-field">
                  Nome do Evento / Espetáculo *
                  <input
                    type="text"
                    required
                    placeholder="Ex.: Festival do Marrabenta, Concerto Acústico CCFM"
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    disabled={busy}
                  />
                </label>

                <label className="ka-field">
                  Data de Realização *
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    disabled={busy}
                  />
                </label>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 14 }}>
                <label className="ka-field">
                  Recinto / Sala de Espetáculo *
                  <input
                    type="text"
                    required
                    placeholder="Ex.: Centro Cultural Franco-Moçambicano"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    disabled={busy}
                  />
                </label>

                <label className="ka-field">
                  Cidade / Província *
                  <input
                    type="text"
                    required
                    placeholder="Ex.: Maputo"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    disabled={busy}
                  />
                </label>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label className="ka-field">
                  Entidade Promotora / Organizadora *
                  <input
                    type="text"
                    required
                    placeholder="Ex.: Drena Produções, Associação de Músicos"
                    value={promoter}
                    onChange={(e) => setPromoter(e.target.value)}
                    disabled={busy}
                  />
                </label>
              </div>

              {/* Setlist Section */}
              <div style={{ marginBottom: 16, background: "#f8faf6", padding: "14px 18px", borderRadius: 8, border: "1px solid #dfe6d8" }}>
                <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", color: "#075941", textTransform: "uppercase", display: "block", marginBottom: 8 }}>
                  Alinhamento de Obras Executadas no Palco (Setlist)
                </span>

                {/* Quick add from registered catalog */}
                {registeredWorks.length > 0 && (
                  <div style={{ marginBottom: 12 }}>
                    <span style={{ fontSize: 11, color: "#6b7c70", display: "block", marginBottom: 4 }}>
                      Adicionar do seu catálogo de obras registadas:
                    </span>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {registeredWorks.map((rw) => (
                        <button
                          key={rw.id}
                          type="button"
                          onClick={() => addWorkToSetlist(rw.title, rw.id)}
                          style={{
                            padding: "3px 10px",
                            borderRadius: 4,
                            border: "1px solid #c9dec5",
                            background: "#fff",
                            fontSize: 11,
                            fontWeight: 600,
                            color: "#075941",
                            cursor: "pointer",
                          }}
                        >
                          + {rw.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Manual work input */}
                <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                  <input
                    type="text"
                    placeholder="Ou digite o nome de outra música executada..."
                    value={newWorkTitle}
                    onChange={(e) => setNewWorkTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addWorkToSetlist(newWorkTitle);
                      }
                    }}
                    style={{ flex: 1, fontSize: 12, height: 36 }}
                    disabled={busy}
                  />
                  <button
                    type="button"
                    onClick={() => addWorkToSetlist(newWorkTitle)}
                    className="button button-outline button-sm"
                  >
                    Adicionar
                  </button>
                </div>

                {/* Selected works list */}
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {selectedWorks.map((w, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "6px 12px",
                        background: "#fff",
                        borderRadius: 4,
                        border: "1px solid #dfe5d8",
                        fontSize: 12,
                      }}
                    >
                      <span>
                        <strong>{idx + 1}.</strong> {w.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeWorkFromSetlist(w.title)}
                        style={{ background: "transparent", border: "none", color: "#a92f29", cursor: "pointer" }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={busy}
                  className="button button-outline button-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy || selectedWorks.length === 0}
                  className="button button-primary button-sm"
                >
                  {busy ? <LoaderCircle className="ka-spin" size={16} /> : "Submeter Folha de Concerto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Toast Notification HUD */}
      <ToastHUD toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
