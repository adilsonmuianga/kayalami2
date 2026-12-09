"use client";

import React, { useState, useEffect } from "react";
import {
  Music,
  Plus,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  Printer,
  ExternalLink,
  Edit,
  Trash2,
  Disc,
  Headphones,
  Search,
  Filter,
  RefreshCw,
  Share2,
} from "lucide-react";
import type { MusicalWorkMetadata } from "@/lib/musical-works";
import { WorkRegistrationModal } from "./work-registration-modal";
import { OfficialWorkCertificate } from "./official-work-certificate";
import { ToastHUD, type ToastFeedback } from "@/components/common/toast-hud";
import { useLanguage } from "@/components/i18n/language-context";

interface MusicalWorksManagerProps {
  initialWorks: MusicalWorkMetadata[];
  artistName: string;
}

export function MusicalWorksManager({
  initialWorks,
  artistName,
}: MusicalWorksManagerProps) {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [works, setWorks] = useState<MusicalWorkMetadata[]>(initialWorks);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWork, setEditingWork] = useState<MusicalWorkMetadata | null>(null);
  const [certificateWork, setCertificateWork] = useState<MusicalWorkMetadata | null>(null);
  const [viewingLyricsWork, setViewingLyricsWork] = useState<MusicalWorkMetadata | null>(null);

  // Split signing dialog states (replaces browser confirm/alert)
  const [signingSplitModal, setSigningSplitModal] = useState<{
    workId: string;
    workTitle: string;
    split: { id: string; name: string; role: string; share_percentage: number };
  } | null>(null);
  const [signingSplitError, setSigningSplitError] = useState("");
  const [busySign, setBusySign] = useState(false);
  const [toast, setToast] = useState<ToastFeedback | null>(null);

  async function fetchWorks() {
    try {
      setLoading(true);
      const res = await fetch("/api/artist/musical-works", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.works)) {
        setWorks(data.works);
      }
    } catch {
      // Non-blocking
    } finally {
      setLoading(false);
    }
  }

  // Real-time synchronization interval
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState !== "hidden") {
        fetchWorks();
      }
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const filteredWorks = works.filter((w) => {
    if (filter === "submitted") {
      if (w.status !== "submitted" && w.status !== "under_review") return false;
    } else if (filter !== "all" && w.status !== filter) {
      return false;
    }
    if (search) {
      const q = search.toLowerCase();
      const matchTitle = w.title.toLowerCase().includes(q);
      const matchGenre = (w.genre || "").toLowerCase().includes(q);
      const matchCode = (w.registration_code || "").toLowerCase().includes(q);
      return matchTitle || matchGenre || matchCode;
    }
    return true;
  });

  function openSignSplitModal(work: MusicalWorkMetadata, split: { id: string; name: string; role: string; share_percentage: number }) {
    if (!work.id) return;
    setSigningSplitModal({
      workId: work.id,
      workTitle: work.title,
      split,
    });
    setSigningSplitError("");
  }

  async function executeSignSplit() {
    if (!signingSplitModal) return;
    setBusySign(true);
    setSigningSplitError("");
    const { workId, split } = signingSplitModal;

    try {
      const res = await fetch("/api/artist/musical-works", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workId, splitId: split.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao assinar split.");

      setWorks((prev) =>
        prev.map((w) => {
          if (w.id === workId) {
            return {
              ...w,
              splits: w.splits.map((s) =>
                s.id === split.id ? { ...s, signature_status: "signed", signed_at: new Date().toISOString() } : s
              ),
            };
          }
          return w;
        })
      );

      setToast({
        type: "success",
        title: "Split Sheet Assinada com Sucesso!",
        message: `A sua quota-parte de ${split.share_percentage}% na obra "${signingSplitModal.workTitle}" foi ratificada e registada digitalmente.`,
      });
      setSigningSplitModal(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao processar assinatura digital.";
      setSigningSplitError(msg);
      setToast({ type: "error", title: "Falha na Assinatura", message: msg });
    } finally {
      setBusySign(false);
    }
  }

  const registeredCount = works.filter((w) => w.status === "registered").length;
  const underReviewCount = works.filter((w) => w.status === "submitted" || w.status === "under_review").length;
  const changesCount = works.filter((w) => w.status === "changes_requested").length;

  return (
    <div>
      {/* Top Header */}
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
          <span className="ka-eyebrow">{isEn ? "COPYRIGHT & MUSICAL REPERTOIRE" : "DIREITOS DE AUTOR & REPERTÓRIO MUSICAL"}</span>
          <h1 style={{ fontSize: 28, margin: "6px 0 4px", color: "#075941" }}>
            {isEn ? "Musical Works" : "Obras Musicais"}
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: "#66776b" }}>
            {isEn
              ? "Official list of your registered musical works and ownership declarations. Approved works are eligible for public performance collection and royalty distribution."
              : "Listagem oficial das tuas obras musicais registadas e declarações de titularidade. As obras homologadas são elegíveis para cobrança de execução pública e distribuição de royalties."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingWork(null);
            setIsModalOpen(true);
          }}
          className="button button-primary"
          style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
        >
          <Plus size={18} /> {isEn ? "Register New Musical Work" : "Declarar Nova Obra Musical"}
        </button>
      </div>

      {/* Metrics Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div
          style={{
            background: "#fff",
            padding: "16px 20px",
            borderRadius: 8,
            border: "1px solid #dfe6d8",
          }}
        >
          <span style={{ fontSize: 11, color: "#6e7e73", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            {isEn ? "Works in Catalog" : "Obras no Catálogo"}
          </span>
          <div style={{ fontSize: 26, fontWeight: 700, color: "#075941", marginTop: 4 }}>
            {works.length}
          </div>
        </div>

        <div
          style={{
            background: "#eaf5ec",
            padding: "16px 20px",
            borderRadius: 8,
            border: "1px solid #bfe2ca",
          }}
        >
          <span style={{ fontSize: 11, color: "#19663b", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            {isEn ? "Approved & Registered" : "Homologadas & Registadas"}
          </span>
          <div style={{ fontSize: 26, fontWeight: 700, color: "#115730", marginTop: 4 }}>
            {registeredCount}
          </div>
        </div>

        <div
          style={{
            background: "#fbf6e8",
            padding: "16px 20px",
            borderRadius: 8,
            border: "1px solid #ecdca9",
          }}
        >
          <span style={{ fontSize: 11, color: "#7a5c10", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            {isEn ? "Under Technical Review" : "Em Análise Técnica"}
          </span>
          <div style={{ fontSize: 26, fontWeight: 700, color: "#7a5c10", marginTop: 4 }}>
            {underReviewCount}
          </div>
        </div>

        <div
          style={{
            background: "#fcf2f2",
            padding: "16px 20px",
            borderRadius: 8,
            border: "1px solid #f6cfcf",
          }}
        >
          <span style={{ fontSize: 11, color: "#8b241e", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            {isEn ? "Changes Requested" : "Alterações Solicitadas"}
          </span>
          <div style={{ fontSize: 26, fontWeight: 700, color: "#8b241e", marginTop: 4 }}>
            {changesCount}
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          background: "#fff",
          padding: "12px 18px",
          borderRadius: 8,
          border: "1px solid #dfe6d8",
          marginBottom: 20,
        }}
      >
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[
            { id: "all", label: isEn ? `All Works (${works.length})` : `Todas as Obras (${works.length})` },
            { id: "registered", label: isEn ? `Registered (${registeredCount})` : `Registadas (${registeredCount})` },
            { id: "submitted", label: isEn ? `Under Review (${underReviewCount})` : `Em Análise (${underReviewCount})` },
            { id: "changes_requested", label: isEn ? `Feedback (${changesCount})` : `Comentadas (${changesCount})` },
            { id: "draft", label: isEn ? "Drafts" : "Rascunhos" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              style={{
                padding: "6px 14px",
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
                background: filter === tab.id ? "#075941" : "#f0f4ee",
                color: filter === tab.id ? "#fff" : "#283b30",
                transition: "all 0.15s ease",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#f7faf5",
              border: "1px solid #d8e2d4",
              borderRadius: 6,
              padding: "6px 12px",
              minWidth: 220,
            }}
          >
            <Search size={15} color="#6d7d72" />
            <input
              type="text"
              placeholder={isEn ? "Search by title, genre…" : "Pesquisar por título, gênero..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                border: "none",
                background: "transparent",
                fontSize: 12,
                outline: "none",
                width: "100%",
                padding: 0,
              }}
            />
          </div>

          <button
            type="button"
            onClick={fetchWorks}
            disabled={loading}
            title="Actualizar em tempo real"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 34,
              height: 34,
              borderRadius: 6,
              border: "1px solid #d8e2d4",
              background: "#fff",
              cursor: "pointer",
            }}
          >
            <RefreshCw size={14} className={loading ? "ka-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Works Catalog List */}
      {filteredWorks.length === 0 ? (
        <div
          style={{
            background: "#fff",
            borderRadius: 8,
            border: "1px solid #dfe6d8",
            padding: "48px 24px",
            textAlign: "center",
          }}
        >
          <Disc size={42} color="#075941" style={{ margin: "0 auto 14px", opacity: 0.6 }} />
          <h3 style={{ fontSize: 18, color: "#1d2e24", margin: "0 0 6px" }}>
            {isEn ? "No works found" : "Nenhuma obra encontrada"}
          </h3>
          <p style={{ margin: "0 auto 20px", maxWidth: 440, fontSize: 13, color: "#6e7e73" }}>
            {isEn
              ? "Register your musical compositions and protect your creations with official certificates recognized by copyright societies."
              : "Registe as suas composições musicais e proteja as suas criações com certificados oficiais reconhecidos por associações e entidades de direitos de autor."}
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingWork(null);
              setIsModalOpen(true);
            }}
            className="button button-primary button-sm"
          >
            <Plus size={16} /> {isEn ? "Register First Musical Work" : "Registar Primeira Obra Musical"}
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {filteredWorks.map((work) => {
            const isRegistered = work.status === "registered";
            const isChanges = work.status === "changes_requested";
            const isDraft = work.status === "draft";

            return (
              <div
                key={work.id}
                style={{
                  background: "#fff",
                  borderRadius: 10,
                  border: `1.5px solid ${
                    isRegistered ? "#c3e2cb" : isChanges ? "#f6cfcf" : "#dfe6d8"
                  }`,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                  padding: "20px 24px",
                  transition: "transform 0.15s ease",
                }}
              >
                {/* Header Row */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 12,
                    marginBottom: 12,
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                      <h3 style={{ fontSize: 19, margin: 0, color: "#075941", fontWeight: 700 }}>
                        {work.title}
                      </h3>
                      {work.alternative_title && (
                        <span style={{ fontSize: 12, color: "#687a6e", fontStyle: "italic" }}>
                          ({work.alternative_title})
                        </span>
                      )}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 12, color: "#55675c" }}>
                      <span><strong>Gênero:</strong> {work.genre}</span>
                      <span>•</span>
                      <span><strong>Duração:</strong> {work.duration || "03:30"}</span>
                      <span>•</span>
                      <span><strong>Ano:</strong> {work.creation_year}</span>
                      {work.registration_code && (
                        <>
                          <span>•</span>
                          <span
                            style={{
                              fontFamily: "monospace",
                              fontWeight: 700,
                              background: "#eaf5ec",
                              padding: "2px 8px",
                              borderRadius: 4,
                              color: "#075941",
                            }}
                          >
                            {work.registration_code}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div>
                    {isRegistered && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "5px 12px",
                          borderRadius: 20,
                          fontSize: 11,
                          fontWeight: 700,
                          background: "#e8f5ec",
                          color: "#187a43",
                          border: "1px solid #bfe2ca",
                        }}
                      >
                        <ShieldCheck size={14} /> Homologada · Oficial KAYALAMI
                      </span>
                    )}

                    {!isRegistered && !isChanges && !isDraft && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "5px 12px",
                          borderRadius: 20,
                          fontSize: 11,
                          fontWeight: 600,
                          background: "#fbf6e8",
                          color: "#83610e",
                          border: "1px solid #ebdca7",
                        }}
                      >
                        <Clock size={14} /> Em Análise Técnica
                      </span>
                    )}

                    {isChanges && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "5px 12px",
                          borderRadius: 20,
                          fontSize: 11,
                          fontWeight: 700,
                          background: "#fdf2f2",
                          color: "#a92f29",
                          border: "1px solid #f6cfcf",
                        }}
                      >
                        <AlertCircle size={14} /> Revisão Necessária
                      </span>
                    )}

                    {isDraft && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "5px 12px",
                          borderRadius: 20,
                          fontSize: 11,
                          fontWeight: 600,
                          background: "#f3f5f1",
                          color: "#6b7c70",
                          border: "1px solid #e2e8df",
                        }}
                      >
                        Rascunho
                      </span>
                    )}
                  </div>
                </div>

                {/* Changes Requested Banner */}
                {isChanges && work.review_notes && (
                  <div
                    style={{
                      background: "#fff9f9",
                      border: "1px solid #f5caca",
                      borderRadius: 6,
                      padding: "10px 14px",
                      marginBottom: 14,
                      fontSize: 12,
                      color: "#8d231d",
                    }}
                  >
                    <strong>Parecer Técnico da Associação:</strong> {work.review_notes}
                  </div>
                )}

                {/* Split Sheet Preview */}
                <div style={{ marginBottom: 14 }}>
                  <span style={{ fontSize: 11, color: "#6b7c70", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 6 }}>
                    Partilha de Direitos (Split Sheet)
                  </span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {work.splits.map((s, idx) => {
                      const isSigned = s.signature_status === "signed" || !s.signature_status;
                      return (
                        <div
                          key={idx}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "4px 10px",
                            borderRadius: 6,
                            background: isSigned ? "#f7faf5" : "#fefbf2",
                            border: `1px solid ${isSigned ? "#dfe5d8" : "#f2dfa2"}`,
                            fontSize: 11,
                          }}
                        >
                          <strong>{s.name}</strong>
                          <span style={{ color: "#697b6f" }}>
                            ({s.role === "author" ? "Letra" : s.role === "composer" ? "Música" : s.role}):
                          </span>
                          <span style={{ fontWeight: 700, color: "#075941" }}>{s.share_percentage}%</span>
                          {isSigned ? (
                            <span
                              style={{
                                color: "#197a44",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 2,
                                fontSize: 10,
                                fontWeight: 600,
                              }}
                            >
                              <CheckCircle2 size={12} /> Assinado
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openSignSplitModal(work, s)}
                              style={{
                                background: "#fff",
                                border: "1px solid #d4a72c",
                                color: "#876000",
                                borderRadius: 4,
                                padding: "1px 6px",
                                fontSize: 10,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                              title="Ratificar assinatura digital do split"
                            >
                              ✍️ Assinar Split
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Actions Row */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    borderTop: "1px solid #edf2e8",
                    paddingTop: 12,
                    marginTop: 6,
                  }}
                >
                  <div style={{ display: "flex", gap: 10 }}>
                    {isRegistered && (
                      <button
                        type="button"
                        onClick={() => setCertificateWork(work)}
                        className="button button-sm button-secondary"
                        style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                      >
                        <ShieldCheck size={14} /> Certificado Oficial (PDF)
                      </button>
                    )}

                    {work.lyrics_text && (
                      <button
                        type="button"
                        onClick={() => setViewingLyricsWork(work)}
                        className="button button-sm button-outline"
                        style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                      >
                        <FileText size={14} /> Ver Letra
                      </button>
                    )}

                    {work.audio_url && (
                      <a
                        href={work.audio_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="button button-sm button-outline"
                        style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                      >
                        <Headphones size={14} /> Ouvir Demo <ExternalLink size={12} />
                      </a>
                    )}
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingWork(work);
                        setIsModalOpen(true);
                      }}
                      className="button button-sm button-outline"
                      style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                    >
                      <Edit size={14} /> Editar / Corrigir
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Registration / Edit Modal */}
      {isModalOpen && (
        <WorkRegistrationModal
          initialWork={editingWork}
          defaultArtistName={artistName}
          onClose={() => {
            setIsModalOpen(false);
            setEditingWork(null);
          }}
          onSuccess={() => {
            setIsModalOpen(false);
            setEditingWork(null);
            fetchWorks();
          }}
        />
      )}

      {/* Official Certificate Viewer Modal */}
      {certificateWork && (
        <OfficialWorkCertificate
          work={certificateWork}
          artistName={artistName}
          onClose={() => setCertificateWork(null)}
        />
      )}

      {/* Lyrics Viewer Modal */}
      {viewingLyricsWork && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(10, 24, 18, 0.75)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 10,
              width: "100%",
              maxWidth: 600,
              maxHeight: "80vh",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "16px 20px",
                background: "#075941",
                color: "#fff",
              }}
            >
              <h3 style={{ fontSize: 16, margin: 0, color: "#fff" }}>
                Letra Oficial: {viewingLyricsWork.title}
              </h3>
              <button
                type="button"
                onClick={() => setViewingLyricsWork(null)}
                style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>
            <div
              style={{
                padding: "24px",
                overflowY: "auto",
                whiteSpace: "pre-wrap",
                fontFamily: "var(--font-body), Georgia, serif",
                fontSize: 14,
                lineHeight: 1.8,
                color: "#1d2e24",
              }}
            >
              {viewingLyricsWork.lyrics_text}
            </div>
          </div>
        </div>
      )}

      {/* Split Signing Modal (Replaces browser confirm/alert) */}
      {signingSplitModal && (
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
            padding: 16,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 520,
              background: "#fff",
              borderRadius: 12,
              boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "16px 20px",
                background: "#075941",
                color: "#fff",
              }}
            >
              <h3 style={{ fontSize: 16, margin: 0, display: "flex", alignItems: "center", gap: 8, color: "#fff" }}>
                <ShieldCheck size={18} /> Ratificar & Assinar Split Sheet
              </h3>
              <button
                type="button"
                onClick={() => setSigningSplitModal(null)}
                style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", fontSize: 16 }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: 22 }}>
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: 8,
                  padding: 16,
                  marginBottom: 16,
                  fontSize: 13,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ color: "#166534" }}>Obra Musical:</span>
                  <strong>{signingSplitModal.workTitle}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ color: "#166534" }}>Titular / Co-autor:</span>
                  <strong>{signingSplitModal.split.name}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ color: "#166534" }}>Contribuição Artística:</span>
                  <span>{signingSplitModal.split.role}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8, borderTop: "1px solid #dcfce7" }}>
                  <span style={{ color: "#166534", fontWeight: 700 }}>Percentagem de Titularidade:</span>
                  <span style={{ fontSize: 16, fontWeight: 800, color: "#166534" }}>
                    {signingSplitModal.split.share_percentage}%
                  </span>
                </div>
              </div>

              <p style={{ margin: "0 0 16px", fontSize: 12, color: "#4b5563", lineHeight: 1.5 }}>
                Declaro, para os devidos efeitos legais e perante a KAYALAMI (Sociedade de Gestão Colectiva), que reconheço e aceito de boa fé a partilha patrimonial estipulada nesta Split Sheet sobre a presente composição musical.
              </p>

              {signingSplitError && (
                <div
                  style={{
                    background: "#fef2f2",
                    color: "#991b1b",
                    padding: "10px 14px",
                    borderRadius: 6,
                    fontSize: 12,
                    marginBottom: 16,
                  }}
                >
                  {signingSplitError}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="button button-outline button-sm"
                  onClick={() => setSigningSplitModal(null)}
                  disabled={busySign}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="button button-primary button-sm"
                  onClick={executeSignSplit}
                  disabled={busySign}
                >
                  {busySign ? "A assinar digitalmente..." : "Assinar Digitalmente"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification HUD */}
      <ToastHUD toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
