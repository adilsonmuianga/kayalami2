"use client";

import React, { useState, useEffect } from "react";
import {
  Disc,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  Search,
  RefreshCw,
  ExternalLink,
  Headphones,
  Check,
  Send,
  LoaderCircle,
  X,
  Mic2,
  Wallet,
  Calendar,
  Building,
  MapPin,
  ArrowUpRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { OfficialWorkCertificate } from "@/components/artist/official-work-certificate";
import type { MusicalWorkMetadata, LivePerformanceItem } from "@/lib/musical-works";
import { formatMZN } from "@/lib/musical-works";

interface WorkAdminItem extends MusicalWorkMetadata {
  artistName: string;
  artistId: string;
  ownerId?: string | null;
}

interface ConcertAdminItem extends LivePerformanceItem {
  artistName: string;
  artistId: string;
  ownerId?: string | null;
}

interface PayoutAdminItem {
  id: string;
  amount: number;
  requested_at: string;
  status: string;
  nib: string;
  bank_name?: string;
  artistName: string;
  artistId: string;
  ownerId?: string | null;
  paid_at?: string;
  receipt_ref?: string;
  reject_reason?: string;
}

export function AdminMusicalWorks({ roles }: { roles: string[] }) {
  const [activeTab, setActiveTab] = useState<"works" | "concerts" | "payouts">("works");
  const [works, setWorks] = useState<WorkAdminItem[]>([]);
  const [concerts, setConcerts] = useState<ConcertAdminItem[]>([]);
  const [payouts, setPayouts] = useState<PayoutAdminItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedWork, setSelectedWork] = useState<WorkAdminItem | null>(null);
  const [certificateWork, setCertificateWork] = useState<WorkAdminItem | null>(null);

  // Review Modal State
  const [reviewAction, setReviewAction] = useState<"approve" | "request_changes" | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [iswcInput, setIswcInput] = useState("");
  const [regCodeInput, setRegCodeInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [reviewMsg, setReviewMsg] = useState("");

  const canPublish = roles.some((r) => ["super_admin", "admin", "publisher", "editor"].includes(r));

  async function loadData() {
    setLoading(true);
    try {
      if (activeTab === "works") {
        const res = await fetch(
          `/api/admin/musical-works?status=${statusFilter}&search=${encodeURIComponent(search)}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.data)) setWorks(data.data);
        }
      } else if (activeTab === "concerts") {
        const res = await fetch(
          `/api/admin/musical-works?type=concerts&search=${encodeURIComponent(search)}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.data)) setConcerts(data.data);
        }
      } else if (activeTab === "payouts") {
        const res = await fetch(`/api/admin/musical-works?type=payouts`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.data)) setPayouts(data.data);
        }
      }
    } catch {
      // Non-blocking
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    const supabase = createClient();
    const channel = supabase
      .channel("admin-musical-hub-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "artist_works" }, () => {
        loadData();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "artist_private_details" }, () => {
        loadData();
      })
      .subscribe();

    const interval = setInterval(() => {
      if (document.visibilityState !== "hidden") {
        loadData();
      }
    }, 4000);

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [activeTab, statusFilter, search]);

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedWork || !reviewAction) return;
    setBusy(true);
    setReviewMsg("");

    try {
      const res = await fetch("/api/admin/musical-works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workId: selectedWork.id,
          action: reviewAction,
          iswc: iswcInput.trim() || undefined,
          registrationCode: regCodeInput.trim() || undefined,
          reviewNotes: reviewNotes.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao processar acção.");

      setReviewMsg(data.message);
      setReviewAction(null);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erro.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLiquidateConcert(item: ConcertAdminItem) {
    if (!confirm(`Confirmar liquidação e distribuição de direitos para o concerto "${item.event_name}"?`)) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/musical-works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "liquidate_concert",
          artistId: item.artistId,
          performanceId: item.id,
          royaltiesAmount: item.estimated_royalties_mzn || 5000,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao liquidar.");
      setReviewMsg(data.message);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erro ao processar.");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmPayout(item: PayoutAdminItem) {
    const defaultRef = `TRF-${(item.bank_name || "BIM").slice(0, 3).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
    const ref = prompt(
      `Confirmar que a transferência de ${formatMZN(item.amount)} para o NIB ${item.nib} foi executada.\n\nIndique a referência / comprovativo bancário (opcional):`,
      defaultRef
    );
    if (ref === null) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/musical-works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "confirm_payout",
          artistId: item.artistId,
          payoutId: item.id,
          receiptRef: ref.trim() || defaultRef,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao confirmar.");
      setReviewMsg(data.message);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erro ao processar.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRejectPayout(item: PayoutAdminItem) {
    const reason = prompt(
      `Motivo da recusa para a devolução do montante de ${formatMZN(item.amount)} ao saldo do artista:`,
      "Dados bancários / NIB inválidos"
    );
    if (!reason) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/musical-works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reject_payout",
          artistId: item.artistId,
          payoutId: item.id,
          rejectReason: reason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao recusar.");
      setReviewMsg(data.message);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erro ao processar.");
    } finally {
      setBusy(false);
    }
  }

  const submittedCount = works.filter((w) => w.status === "submitted" || w.status === "under_review").length;
  const registeredCount = works.filter((w) => w.status === "registered").length;
  const changesCount = works.filter((w) => w.status === "changes_requested").length;
  const pendingPayoutsCount = payouts.filter((p) => p.status === "processing").length;
  const pendingConcertsCount = concerts.filter((c) => c.status !== "liquidated").length;

  return (
    <>
      <div className="adm-page-header">
        <div>
          <p className="adm-eyebrow">Sociedade de Gestão Colectiva & Direitos de Autor</p>
          <h1>Repertório, Concertos & Royalties</h1>
          <p>
            Controlo total sobre as composições inscritas, validação de Split Sheets (100%), auditoria de concertos ao vivo e liquidação de proventos bancários.
          </p>
        </div>
        <button type="button" className="adm-button" onClick={loadData} disabled={loading}>
          <RefreshCw size={15} className={loading ? "adm-spin" : ""} /> Actualizar
        </button>
      </div>

      {reviewMsg && (
        <div
          style={{
            marginBottom: 20,
            padding: "12px 18px",
            background: "#e9f5ec",
            border: "1.5px solid #208751",
            borderRadius: 6,
            color: "#075941",
            fontSize: 13,
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <CheckCircle2 size={18} />
          <span>{reviewMsg}</span>
        </div>
      )}

      {/* Main Switcher Tabs */}
      <div
        style={{
          display: "flex",
          gap: 10,
          borderBottom: "2px solid #dfe6d8",
          paddingBottom: 10,
          marginBottom: 20,
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab("works")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "10px 18px",
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 700,
            border: "none",
            cursor: "pointer",
            background: activeTab === "works" ? "#075941" : "#edf2e8",
            color: activeTab === "works" ? "#fff" : "#283b30",
          }}
        >
          <Disc size={17} /> Catálogo de Obras Musicais ({works.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("concerts")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "10px 18px",
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 700,
            border: "none",
            cursor: "pointer",
            background: activeTab === "concerts" ? "#075941" : "#edf2e8",
            color: activeTab === "concerts" ? "#fff" : "#283b30",
          }}
        >
          <Mic2 size={17} /> Concertos & Setlists ({concerts.length})
          {pendingConcertsCount > 0 && (
            <span style={{ background: "#ead394", color: "#163124", padding: "1px 6px", borderRadius: 10, fontSize: 11 }}>
              {pendingConcertsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("payouts")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "10px 18px",
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 700,
            border: "none",
            cursor: "pointer",
            background: activeTab === "payouts" ? "#075941" : "#edf2e8",
            color: activeTab === "payouts" ? "#fff" : "#283b30",
          }}
        >
          <Wallet size={17} /> Liquidação de Royalties ({payouts.length})
          {pendingPayoutsCount > 0 && (
            <span style={{ background: "#a92f29", color: "#fff", padding: "1px 6px", borderRadius: 10, fontSize: 11 }}>
              {pendingPayoutsCount}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: MUSICAL WORKS */}
      {activeTab === "works" && (
        <>
          <div className="adm-metrics" style={{ marginBottom: 24 }}>
            <button
              type="button"
              className={`adm-metric adm-metric-yellow ${statusFilter === "submitted" ? "active" : ""}`}
              onClick={() => setStatusFilter("submitted")}
            >
              <Clock size={16} />
              <strong>{submittedCount}</strong>
              <span>Aguardam Homologação</span>
            </button>

            <button
              type="button"
              className={`adm-metric adm-metric-green ${statusFilter === "registered" ? "active" : ""}`}
              onClick={() => setStatusFilter("registered")}
            >
              <ShieldCheck size={16} />
              <strong>{registeredCount}</strong>
              <span>Homologadas Oficiais</span>
            </button>

            <button
              type="button"
              className={`adm-metric adm-metric-red ${statusFilter === "changes_requested" ? "active" : ""}`}
              onClick={() => setStatusFilter("changes_requested")}
            >
              <AlertCircle size={16} />
              <strong>{changesCount}</strong>
              <span>Revisão Solicitada</span>
            </button>

            <button
              type="button"
              className={`adm-metric ${statusFilter === "all" ? "active" : ""}`}
              onClick={() => setStatusFilter("all")}
            >
              <Disc size={16} />
              <strong>{works.length}</strong>
              <span>Total no Catálogo</span>
            </button>
          </div>

          <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
            <div className="adm-search" style={{ flex: 1 }}>
              <Search size={16} />
              <input
                placeholder="Pesquisar por título, artista, gênero ou código de registo…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="adm-panel" style={{ padding: 0, overflow: "hidden" }}>
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Obra / Composição</th>
                  <th>Artista / Criador</th>
                  <th>Gênero & Duração</th>
                  <th>Titularidade (Splits)</th>
                  <th>Registo / ISWC</th>
                  <th>Estatuto</th>
                  <th style={{ textAlign: "right" }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {works.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: 32, color: "#697b6f" }}>
                      Nenhuma obra encontrada para os filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  works.map((work) => {
                    const isRegistered = work.status === "registered";
                    const isPending = work.status === "submitted" || work.status === "under_review";
                    const isChanges = work.status === "changes_requested";

                    return (
                      <tr key={work.id}>
                        <td>
                          <strong style={{ color: "#075941", fontSize: 13 }}>{work.title}</strong>
                          {work.alternative_title && (
                            <div style={{ fontSize: 11, color: "#687a6e", fontStyle: "italic" }}>
                              {work.alternative_title}
                            </div>
                          )}
                        </td>
                        <td>
                          <strong>{work.artistName}</strong>
                          {work.main_artist !== work.artistName && (
                            <div style={{ fontSize: 11, color: "#687a6e" }}>Intérprete: {work.main_artist}</div>
                          )}
                        </td>
                        <td>
                          <span>{work.genre}</span>
                          <div style={{ fontSize: 11, color: "#687a6e" }}>
                            {work.duration || "03:30"} · {work.creation_year}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 11 }}>
                            {work.splits.map((s, idx) => (
                              <div key={idx} style={{ color: "#283b30" }}>
                                <strong>{s.share_percentage}%</strong> {s.name} ({s.role})
                              </div>
                            ))}
                          </div>
                        </td>
                        <td>
                          {work.registration_code ? (
                            <span
                              style={{
                                fontFamily: "monospace",
                                fontWeight: 700,
                                color: "#075941",
                                background: "#eaf5ec",
                                padding: "2px 6px",
                                borderRadius: 4,
                                fontSize: 11,
                              }}
                            >
                              {work.registration_code}
                            </span>
                          ) : (
                            <span style={{ color: "#8a9a8f", fontSize: 11 }}>Pendente</span>
                          )}
                          {work.iswc && (
                            <div style={{ fontSize: 10, color: "#687a6e", fontFamily: "monospace" }}>
                              ISWC: {work.iswc}
                            </div>
                          )}
                        </td>
                        <td>
                          {isRegistered && (
                            <span className="adm-badge adm-badge-green">
                              <CheckCircle2 size={12} /> Homologada
                            </span>
                          )}
                          {isPending && (
                            <span className="adm-badge adm-badge-yellow">
                              <Clock size={12} /> Em Análise
                            </span>
                          )}
                          {isChanges && (
                            <span className="adm-badge adm-badge-red">
                              <AlertCircle size={12} /> Correcção
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <div style={{ display: "inline-flex", gap: 6 }}>
                            {isRegistered && (
                              <button
                                type="button"
                                className="adm-button adm-button-sm"
                                onClick={() => setCertificateWork(work)}
                                title="Ver Certificado Oficial"
                              >
                                <ShieldCheck size={14} /> Certidão
                              </button>
                            )}

                            {work.audio_url && (
                              <a
                                href={work.audio_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="adm-button adm-button-sm"
                                title="Ouvir áudio demo"
                              >
                                <Headphones size={14} />
                              </a>
                            )}

                            {canPublish && (
                              <>
                                <button
                                  type="button"
                                  className="adm-button adm-button-sm adm-button-primary"
                                  onClick={() => {
                                    setSelectedWork(work);
                                    setRegCodeInput(work.registration_code || "");
                                    setIswcInput(work.iswc || "");
                                    setReviewAction("approve");
                                  }}
                                >
                                  <Check size={14} /> Homologar
                                </button>

                                <button
                                  type="button"
                                  className="adm-button adm-button-sm"
                                  onClick={() => {
                                    setSelectedWork(work);
                                    setReviewNotes(work.review_notes || "");
                                    setReviewAction("request_changes");
                                  }}
                                >
                                  Pedir Alteração
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* TAB 2: LIVE CONCERTS & SETLISTS */}
      {activeTab === "concerts" && (
        <div className="adm-panel" style={{ padding: 0, overflow: "hidden" }}>
          <table className="adm-table">
            <thead>
              <tr>
                <th>Artista / Agrupamento</th>
                <th>Evento & Data</th>
                <th>Recinto & Cidade</th>
                <th>Promotor</th>
                <th>Obras Executadas (Setlist)</th>
                <th>Estimativa Royalties</th>
                <th>Estatuto</th>
                <th style={{ textAlign: "right" }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {concerts.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: 32, color: "#697b6f" }}>
                    Nenhum concerto declarado pelos artistas até ao momento.
                  </td>
                </tr>
              ) : (
                concerts.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.artistName}</strong></td>
                    <td>
                      <strong>{item.event_name}</strong>
                      <div style={{ fontSize: 11, color: "#687a6e" }}>{item.event_date}</div>
                    </td>
                    <td>{item.venue}, {item.city}</td>
                    <td>{item.promoter}</td>
                    <td>
                      <span style={{ fontWeight: 700, color: "#075941" }}>
                        {item.works_performed.length} obras
                      </span>
                      <div style={{ fontSize: 11, color: "#687a6e" }}>
                        {item.works_performed.map((w) => w.title).slice(0, 2).join(", ")}
                        {item.works_performed.length > 2 ? "..." : ""}
                      </div>
                    </td>
                    <td><strong>{formatMZN(item.estimated_royalties_mzn)}</strong></td>
                    <td>
                      <span
                        className={`adm-badge ${
                          item.status === "liquidated" ? "adm-badge-green" : "adm-badge-yellow"
                        }`}
                      >
                        {item.status === "liquidated" ? "Liquidado" : "Aguardando Auditoria"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {canPublish && item.status !== "liquidated" && (
                        <button
                          type="button"
                          className="adm-button adm-button-sm adm-button-primary"
                          onClick={() => handleLiquidateConcert(item)}
                          disabled={busy}
                        >
                          <Check size={14} /> Auditar & Liquidar
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: ROYALTIES PAYOUTS */}
      {activeTab === "payouts" && (
        <div className="adm-panel" style={{ padding: 0, overflow: "hidden" }}>
          <table className="adm-table">
            <thead>
              <tr>
                <th>Artista / Beneficiário</th>
                <th>Valor Solicitado</th>
                <th>NIB de Destino</th>
                <th>Data do Pedido</th>
                <th>Estatuto</th>
                <th style={{ textAlign: "right" }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {payouts.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "#697b6f" }}>
                    Nenhum pedido de liquidação bancária pendente.
                  </td>
                </tr>
              ) : (
                payouts.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.artistName}</strong></td>
                    <td><strong style={{ fontSize: 14, color: "#075941" }}>{formatMZN(item.amount)}</strong></td>
                    <td>
                      <span style={{ fontFamily: "monospace", fontSize: 12 }}>{item.nib}</span>
                      <div style={{ fontSize: 11, color: "#687a6e" }}>{item.bank_name || "Banco Registado"}</div>
                    </td>
                    <td>{new Date(item.requested_at).toLocaleDateString("pt-MZ")}</td>
                    <td>
                      {item.status === "paid" ? (
                        <div>
                          <span className="adm-badge adm-badge-green">Transferência Concluída</span>
                          {item.receipt_ref && (
                            <div style={{ fontSize: 10, fontFamily: "monospace", color: "#1b7440", marginTop: 3 }}>
                              Ref: {item.receipt_ref}
                            </div>
                          )}
                          {item.paid_at && (
                            <div style={{ fontSize: 10, color: "#6a7b70" }}>
                              Pago em {new Date(item.paid_at).toLocaleDateString("pt-MZ")}
                            </div>
                          )}
                        </div>
                      ) : item.status === "rejected" ? (
                        <div>
                          <span className="adm-badge" style={{ background: "#fde8e8", color: "#9b1c1c" }}>
                            Devolvido ao Saldo
                          </span>
                          {item.reject_reason && (
                            <div style={{ fontSize: 10, color: "#9b1c1c", marginTop: 3 }}>
                              {item.reject_reason}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="adm-badge adm-badge-yellow">Pendente de Transferência</span>
                      )}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {canPublish && item.status !== "paid" && item.status !== "rejected" && (
                        <div style={{ display: "inline-flex", gap: 6 }}>
                          <button
                            type="button"
                            className="adm-button adm-button-sm adm-button-primary"
                            onClick={() => handleConfirmPayout(item)}
                            disabled={busy}
                            title="Confirmar transferência e deduzir do saldo do artista"
                          >
                            <Check size={14} /> Confirmar Pagamento
                          </button>
                          <button
                            type="button"
                            className="adm-button adm-button-sm"
                            style={{ background: "#fef2f2", color: "#991b1b", border: "1px solid #fecaca" }}
                            onClick={() => handleRejectPayout(item)}
                            disabled={busy}
                            title="Recusar e devolver o montante ao saldo disponível do artista"
                          >
                            Recusar / Devolver
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Review / Approval Modal */}
      {reviewAction && selectedWork && (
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
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 580,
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
                padding: "16px 22px",
                background: reviewAction === "approve" ? "#075941" : "#a92f29",
                color: "#fff",
              }}
            >
              <h3 style={{ fontSize: 16, margin: 0, color: "#fff" }}>
                {reviewAction === "approve" ? "Homologar & Registar Obra Oficial" : "Solicitar Alterações na Obra"}
              </h3>
              <button
                type="button"
                onClick={() => setReviewAction(null)}
                style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} style={{ padding: "22px", fontSize: 13 }}>
              <div style={{ marginBottom: 16 }}>
                <span style={{ color: "#6a7b70", fontSize: 11, display: "block" }}>Obra:</span>
                <strong style={{ fontSize: 16, color: "#075941" }}>{selectedWork.title}</strong>
                <div style={{ fontSize: 12, color: "#374c40", marginTop: 2 }}>
                  Artista: {selectedWork.artistName} · Gênero: {selectedWork.genre}
                </div>
              </div>

              {reviewAction === "approve" ? (
                <>
                  <p style={{ margin: "0 0 16px", color: "#54685c", lineHeight: 1.5 }}>
                    Ao homologar, a obra recebe o estatuto de <strong>Registada Oficialmente</strong>, o Certificado Oficial KAYALAMI fica disponível para o artista e as notificações são disparadas em tempo real.
                  </p>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                    <label className="adm-field">
                      <span>Código de Registo Oficial</span>
                      <input
                        type="text"
                        placeholder="Ex.: KYL-OBR-2026-0042"
                        value={regCodeInput}
                        onChange={(e) => setRegCodeInput(e.target.value)}
                        disabled={busy}
                      />
                    </label>

                    <label className="adm-field">
                      <span>Código Internacional ISWC</span>
                      <input
                        type="text"
                        placeholder="Ex.: T-123.456.789-C"
                        value={iswcInput}
                        onChange={(e) => setIswcInput(e.target.value)}
                        disabled={busy}
                      />
                    </label>
                  </div>
                </>
              ) : (
                <>
                  <p style={{ margin: "0 0 14px", color: "#54685c", lineHeight: 1.5 }}>
                    Indique as notas técnicas ou correcções necessárias (ex.: ajustar percentagens da Split Sheet para totalizar 100%, rever grafia do nome dos co-autores, etc.). O artista receberá este parecer de imediato.
                  </p>

                  <label className="adm-field" style={{ marginBottom: 16 }}>
                    <span>Parecer Técnico / Correcções Exigidas *</span>
                    <textarea
                      rows={4}
                      required
                      placeholder="Indique as correcções necessárias..."
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      disabled={busy}
                    />
                  </label>
                </>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  onClick={() => setReviewAction(null)}
                  disabled={busy}
                  className="adm-button"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className={`adm-button ${reviewAction === "approve" ? "adm-button-primary" : "adm-button-danger"}`}
                >
                  {busy ? <LoaderCircle className="adm-spin" size={16} /> : reviewAction === "approve" ? "Confirmar Homologação" : "Enviar Parecer ao Artista"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Certificate Viewer Modal */}
      {certificateWork && (
        <OfficialWorkCertificate
          work={certificateWork}
          artistName={certificateWork.artistName}
          onClose={() => setCertificateWork(null)}
        />
      )}
    </>
  );
}
