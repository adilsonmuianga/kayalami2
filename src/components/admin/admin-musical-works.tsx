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
  Plus,
  Download,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { OfficialWorkCertificate } from "@/components/artist/official-work-certificate";
import { ToastHUD, type ToastFeedback } from "@/components/common/toast-hud";
import { useLanguage } from "@/components/i18n/language-context";
import type { MusicalWorkMetadata, LivePerformanceItem } from "@/lib/musical-works";
import { formatMZN } from "@/lib/musical-works";

interface WorkAdminItem extends MusicalWorkMetadata {
  id: string;
  artistName: string;
  artistId: string;
  ownerId?: string | null;
  is_approved?: boolean;
  created_at?: string;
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
  payout_method?: "bank_transfer" | "mpesa" | "emola";
  mobile_number?: string;
  account_holder?: string;
  nib?: string;
  bank_name?: string;
  artistName: string;
  artistId: string;
  ownerId?: string | null;
  paid_at?: string;
  receipt_ref?: string;
  reject_reason?: string;
}

function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const bom = "\uFEFF";
  const csvContent =
    bom +
    [
      headers.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(";"),
      ...rows.map((row) =>
        row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(";")
      ),
    ].join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function AdminMusicalWorks({ roles }: { roles: string[] }) {
  const { language } = useLanguage();
  const isEn = language === "en";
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
  const [reviewModalError, setReviewModalError] = useState("");
  const [toast, setToast] = useState<ToastFeedback | null>(null);

  // Distribution modal state
  const [isDistModalOpen, setIsDistModalOpen] = useState(false);
  const [distModalError, setDistModalError] = useState("");
  const [artistsList, setArtistsList] = useState<Array<{ id: string; name: string }>>([]);
  const [distArtistId, setDistArtistId] = useState("");
  const [distAmount, setDistAmount] = useState<number>(10000);
  const [distCategory, setDistCategory] = useState("radio_tv");
  const [distPeriod, setDistPeriod] = useState("2026 - 1º Semestre");
  const [distTitle, setDistTitle] = useState("Distribuição de Direitos RM / TVM");
  const [distSource, setDistSource] = useState("Rádio Moçambique e Televisão de Moçambique");
  const [distNotes, setDistNotes] = useState("");

  // Concert modal states (replaces prompt/alert)
  const [selectedConcert, setSelectedConcert] = useState<ConcertAdminItem | null>(null);
  const [liquidateModalConcert, setLiquidateModalConcert] = useState<ConcertAdminItem | null>(null);
  const [liquidateAmount, setLiquidateAmount] = useState<number>(5000);
  const [liquidateNotes, setLiquidateNotes] = useState("");
  const [liquidateModalError, setLiquidateModalError] = useState("");

  const [changesModalConcert, setChangesModalConcert] = useState<ConcertAdminItem | null>(null);
  const [changesNotes, setChangesNotes] = useState("");
  const [changesModalError, setChangesModalError] = useState("");

  // Split signing modal state (replaces confirm/alert)
  const [signModalSplit, setSignModalSplit] = useState<{
    workId: string;
    workTitle: string;
    split: { id: string; name: string; role: string; share_percentage: number };
  } | null>(null);
  const [signModalError, setSignModalError] = useState("");

  // Payout modals
  const [confirmModalPayout, setConfirmModalPayout] = useState<PayoutAdminItem | null>(null);
  const [rejectModalPayout, setRejectModalPayout] = useState<PayoutAdminItem | null>(null);
  const [payoutReceiptRef, setPayoutReceiptRef] = useState("");
  const [payoutRejectReason, setPayoutRejectReason] = useState("Dados bancários ou número de carteira móvel inválidos / inexistentes");
  const [payoutModalError, setPayoutModalError] = useState("");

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
    setReviewModalError("");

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
      setToast({
        type: "success",
        title: reviewAction === "approve" ? "Obra Homologada com Sucesso" : "Parecer de Revisão Enviado",
        message: data.message,
      });
      setReviewAction(null);
      loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao processar.";
      setReviewModalError(msg);
      setToast({ type: "error", title: "Falha na Revisão da Obra", message: msg });
    } finally {
      setBusy(false);
    }
  }

  function openLiquidateConcertModal(item: ConcertAdminItem) {
    setLiquidateModalConcert(item);
    setLiquidateAmount(item.estimated_royalties_mzn || 5000);
    setLiquidateNotes(`Liquidação auditada de direitos de execução ao vivo — ${item.event_name}`);
    setLiquidateModalError("");
  }

  async function executeLiquidateConcert() {
    if (!liquidateModalConcert) return;
    if (isNaN(liquidateAmount) || liquidateAmount <= 0) {
      setLiquidateModalError("Indique um montante válido superior a 0 MT.");
      return;
    }

    setBusy(true);
    setLiquidateModalError("");
    try {
      const res = await fetch("/api/admin/musical-works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "liquidate_concert",
          artistId: liquidateModalConcert.artistId,
          performanceId: liquidateModalConcert.id,
          royaltiesAmount: liquidateAmount,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao liquidar concerto.");

      setReviewMsg(data.message);
      setToast({
        type: "success",
        title: "Royalties de Concerto Liquidados!",
        message: data.message,
      });
      setLiquidateModalConcert(null);
      loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao liquidar concerto.";
      setLiquidateModalError(msg);
      setToast({ type: "error", title: "Falha na Liquidação", message: msg });
    } finally {
      setBusy(false);
    }
  }

  function openChangesConcertModal(item: ConcertAdminItem) {
    setChangesModalConcert(item);
    setChangesNotes("Por favor retifique o alinhamento ou anexe o comprovativo/cartaz do espetáculo.");
    setChangesModalError("");
  }

  async function executeRequestConcertChanges() {
    if (!changesModalConcert) return;
    if (!changesNotes.trim()) {
      setChangesModalError("Indique as correcções necessárias a notificar ao artista.");
      return;
    }

    setBusy(true);
    setChangesModalError("");
    try {
      const res = await fetch("/api/admin/musical-works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "request_concert_changes",
          artistId: changesModalConcert.artistId,
          performanceId: changesModalConcert.id,
          reviewNotes: changesNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao solicitar correcção.");

      setReviewMsg(data.message);
      setToast({
        type: "success",
        title: "Parecer Enviado ao Artista",
        message: data.message,
      });
      setChangesModalConcert(null);
      loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao processar parecer.";
      setChangesModalError(msg);
      setToast({ type: "error", title: "Falha no Envio", message: msg });
    } finally {
      setBusy(false);
    }
  }

  function openSignSplitModal(work: WorkAdminItem, split: { id: string; name: string; role: string; share_percentage: number }) {
    setSignModalSplit({
      workId: work.id,
      workTitle: work.title,
      split,
    });
    setSignModalError("");
  }

  async function executeSignSplitAdmin() {
    if (!signModalSplit) return;
    setBusy(true);
    setSignModalError("");
    try {
      const res = await fetch("/api/admin/musical-works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "sign_split_sheet",
          workId: signModalSplit.workId,
          splitId: signModalSplit.split.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao homologar split.");

      setReviewMsg(data.message);
      setToast({
        type: "success",
        title: "Split Sheet Homologada",
        message: data.message,
      });
      setSignModalSplit(null);
      loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao homologar quota-parte.";
      setSignModalError(msg);
      setToast({ type: "error", title: "Falha na Homologação", message: msg });
    } finally {
      setBusy(false);
    }
  }

  async function handleOpenDistModal() {
    setBusy(true);
    setDistModalError("");
    try {
      const res = await fetch("/api/admin/musical-works?type=artists");
      if (res.ok) {
        const d = await res.json();
        setArtistsList(d.data || []);
        if (d.data?.length > 0 && !distArtistId) {
          setDistArtistId(d.data[0].id);
        }
      }
    } catch {
      // ignore
    } finally {
      setBusy(false);
      setIsDistModalOpen(true);
    }
  }

  async function handleDistributeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!distArtistId || distAmount <= 0) return;
    setBusy(true);
    setDistModalError("");
    try {
      const res = await fetch("/api/admin/musical-works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "distribute_royalties",
          artistId: distArtistId,
          royaltiesAmount: distAmount,
          distributionCategory: distCategory,
          distributionTitle: distTitle,
          distributionPeriod: distPeriod,
          distributionSource: distSource,
          reviewNotes: distNotes || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao creditar royalties.");

      setReviewMsg(data.message);
      setToast({
        type: "success",
        title: "Distribuição Creditada com Sucesso!",
        message: data.message,
      });
      setIsDistModalOpen(false);
      loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao processar distribuição.";
      setDistModalError(msg);
      setToast({ type: "error", title: "Falha na Distribuição", message: msg });
    } finally {
      setBusy(false);
    }
  }

  function openConfirmPayoutModal(item: PayoutAdminItem) {
    const defaultRef =
      item.payout_method === "mpesa"
        ? `MP-${Date.now().toString(36).toUpperCase()}`
        : item.payout_method === "emola"
        ? `EM-${Date.now().toString(36).toUpperCase()}`
        : `TRF-${(item.bank_name || "BIM").slice(0, 3).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
    setPayoutReceiptRef(defaultRef);
    setPayoutModalError("");
    setConfirmModalPayout(item);
  }

  function openRejectPayoutModal(item: PayoutAdminItem) {
    setPayoutRejectReason("Dados bancários ou número de carteira móvel inválidos / inexistentes");
    setPayoutModalError("");
    setRejectModalPayout(item);
  }

  async function executeConfirmPayout() {
    if (!confirmModalPayout) return;
    setBusy(true);
    setPayoutModalError("");
    try {
      const res = await fetch("/api/admin/musical-works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "confirm_payout",
          artistId: confirmModalPayout.artistId,
          payoutId: confirmModalPayout.id,
          receiptRef: payoutReceiptRef.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao confirmar transferência.");
      setReviewMsg(data.message);
      setToast({
        type: "success",
        title: "Transferência Confirmada com Sucesso!",
        message: data.message,
      });
      setConfirmModalPayout(null);
      loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao processar.";
      setPayoutModalError(msg);
      setToast({ type: "error", title: "Falha na Confirmação", message: msg });
    } finally {
      setBusy(false);
    }
  }

  async function executeRejectPayout() {
    if (!rejectModalPayout) return;
    if (!payoutRejectReason.trim()) {
      setPayoutModalError("Indique o motivo da recusa.");
      return;
    }
    setBusy(true);
    setPayoutModalError("");
    try {
      const res = await fetch("/api/admin/musical-works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reject_payout",
          artistId: rejectModalPayout.artistId,
          payoutId: rejectModalPayout.id,
          rejectReason: payoutRejectReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao recusar liquidação.");
      setReviewMsg(data.message);
      setToast({
        type: "success",
        title: "Saque Recusado e Devolvido ao Artista",
        message: data.message,
      });
      setRejectModalPayout(null);
      loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao processar.";
      setPayoutModalError(msg);
      setToast({ type: "error", title: "Falha na Recusa", message: msg });
    } finally {
      setBusy(false);
    }
  }

  function handleExportPayoutsCsv() {
    const headers = [
      "ID Pedido",
      "Artista / Titular",
      "Montante (MZN)",
      "Método de Pagamento",
      "Destino (NIB / Celular)",
      "Titular da Conta / Carteira",
      "Instituição / Operadora",
      "Data de Solicitação",
      "Estatuto",
      "Referência Bancária",
      "Data de Liquidação",
    ];

    const rows = payouts.map((p) => {
      const methodLabel =
        p.payout_method === "mpesa"
          ? "Vodacom M-Pesa"
          : p.payout_method === "emola"
          ? "Movitel E-Mola"
          : "Transferência Bancária (NIB)";
      const destination =
        p.payout_method === "mpesa" || p.payout_method === "emola"
          ? p.mobile_number || "—"
          : p.nib || "—";
      const statusLabel =
        p.status === "paid"
          ? "Transferência Concluída"
          : p.status === "rejected"
          ? "Devolvido ao Saldo"
          : "Pendente de Transferência";

      return [
        p.id,
        p.artistName,
        p.amount,
        methodLabel,
        destination,
        p.account_holder || p.artistName,
        p.bank_name ||
          (p.payout_method === "mpesa"
            ? "Vodacom M-Pesa"
            : p.payout_method === "emola"
            ? "Movitel E-Mola"
            : "Banco Registado"),
        new Date(p.requested_at).toLocaleDateString("pt-MZ"),
        statusLabel,
        p.receipt_ref || "—",
        p.paid_at ? new Date(p.paid_at).toLocaleDateString("pt-MZ") : "—",
      ];
    });

    exportToCsv(
      `KAYALAMI_Liquidacoes_Royalties_${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows
    );
  }

  function handleExportWorksCsv() {
    const headers = [
      "Código de Registo",
      "Título da Obra",
      "Artista Principal",
      "Género Musical",
      "Ano",
      "ISWC",
      "ISRC",
      "Estatuto",
      "Data de Submissão",
    ];

    const rows = works.map((w) => [
      w.registration_code || `KYL-OBR-${(w.id || "").slice(0, 8).toUpperCase()}`,
      w.title,
      w.artistName || w.main_artist,
      w.genre || "—",
      w.creation_year || "—",
      w.iswc || "—",
      w.isrc || "—",
      w.is_approved ? "Homologada Oficial" : "Pendente de Revisão",
      w.created_at ? new Date(w.created_at).toLocaleDateString("pt-MZ") : "—",
    ]);

    exportToCsv(
      `KAYALAMI_Catalogo_Obras_${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows
    );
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
          <p className="adm-eyebrow">{isEn ? "Collective Management Society & Copyright" : "Sociedade de Gestão Colectiva & Direitos de Autor"}</p>
          <h1>{isEn ? "Repertoire, Concerts & Royalties" : "Repertório, Concertos & Royalties"}</h1>
          <p>
            {isEn
              ? "Full control over registered compositions, Split Sheet (100%) validation, live concert auditing, and bank royalty payouts."
              : "Controlo total sobre as composições inscritas, validação de Split Sheets (100%), auditoria de concertos ao vivo e liquidação de proventos bancários."}
          </p>
        </div>
        <button type="button" className="adm-button" onClick={loadData} disabled={loading}>
          <RefreshCw size={15} className={loading ? "adm-spin" : ""} /> {isEn ? "Refresh" : "Actualizar"}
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
          flexWrap: "wrap",
          gap: 10,
          borderBottom: "2px solid #dfe6d8",
          paddingBottom: 12,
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
          <Disc size={17} /> {isEn ? `Musical Works Catalog (${works.length})` : `Catálogo de Obras Musicais (${works.length})`}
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
          <Mic2 size={17} /> {isEn ? `Concerts & Setlists (${concerts.length})` : `Concertos & Setlists (${concerts.length})`}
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
          <Wallet size={17} /> {isEn ? `Royalty Payouts (${payouts.length})` : `Liquidação de Royalties (${payouts.length})`}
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
              <span>{isEn ? "Pending Approval" : "Aguardam Homologação"}</span>
            </button>

            <button
              type="button"
              className={`adm-metric adm-metric-green ${statusFilter === "registered" ? "active" : ""}`}
              onClick={() => setStatusFilter("registered")}
            >
              <ShieldCheck size={16} />
              <strong>{registeredCount}</strong>
              <span>{isEn ? "Officially Registered" : "Homologadas Oficiais"}</span>
            </button>

            <button
              type="button"
              className={`adm-metric adm-metric-red ${statusFilter === "changes_requested" ? "active" : ""}`}
              onClick={() => setStatusFilter("changes_requested")}
            >
              <AlertCircle size={16} />
              <strong>{changesCount}</strong>
              <span>{isEn ? "Changes Requested" : "Revisão Solicitada"}</span>
            </button>

            <button
              type="button"
              className={`adm-metric ${statusFilter === "all" ? "active" : ""}`}
              onClick={() => setStatusFilter("all")}
            >
              <Disc size={16} />
              <strong>{works.length}</strong>
              <span>{isEn ? "Total in Catalog" : "Total no Catálogo"}</span>
            </button>
          </div>

          <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
            <div className="adm-search" style={{ flex: 1, minWidth: 260 }}>
              <Search size={16} />
              <input
                placeholder={isEn ? "Search by title, artist, genre, or registration code…" : "Pesquisar por título, artista, gênero ou código de registo…"}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="adm-button adm-button-outline"
              onClick={handleExportWorksCsv}
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              title={isEn ? "Download catalog as CSV / Excel" : "Descarregar catálogo em ficheiro CSV / Excel"}
            >
              <Download size={15} /> {isEn ? "Export Catalog (CSV)" : "Exportar Catálogo (CSV)"}
            </button>
          </div>

          <div style={{ width: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch", borderRadius: 8, border: "1px solid #dfe6d8", background: "#fff", marginBottom: 24 }}>
            <table className="adm-table" style={{ minWidth: 780, width: "100%", margin: 0 }}>
              <thead>
                <tr>
                  <th>{isEn ? "Work / Composition" : "Obra / Composição"}</th>
                  <th>{isEn ? "Artist / Creator" : "Artista / Criador"}</th>
                  <th>{isEn ? "Genre & Duration" : "Gênero & Duração"}</th>
                  <th>{isEn ? "Ownership (Splits)" : "Titularidade (Splits)"}</th>
                  <th>{isEn ? "Registration / ISWC" : "Registo / ISWC"}</th>
                  <th>{isEn ? "Status" : "Estatuto"}</th>
                  <th style={{ textAlign: "right" }}>{isEn ? "Actions" : "Ações"}</th>
                </tr>
              </thead>
              <tbody>
                {works.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: 32, color: "#697b6f" }}>
                      {isEn ? "No works found for the selected filters." : "Nenhuma obra encontrada para os filtros selecionados."}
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
                          <div style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 11 }}>
                            {work.splits.map((s, idx) => {
                              const isSigned = s.signature_status === "signed" || !s.signature_status;
                              return (
                                <div key={idx} style={{ color: "#283b30", display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                                  <strong>{s.share_percentage}%</strong> {s.name} ({s.role})
                                  {isSigned ? (
                                    <span style={{ color: "#197a44", fontSize: 10, fontWeight: 600 }}>{isEn ? "✓ Signed" : "✓ Assinado"}</span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => work.id && openSignSplitModal(work, s)}
                                      style={{
                                        fontSize: 9,
                                        padding: "1px 5px",
                                        background: "#fef9e8",
                                        border: "1px solid #d4a72c",
                                        color: "#876000",
                                        borderRadius: 3,
                                        cursor: "pointer",
                                        fontWeight: 700,
                                      }}
                                      title={isEn ? "Approve co-author digital signature" : "Homologar assinatura digital do co-autor"}
                                    >
                                      {isEn ? "Approve Split" : "Homologar Split"}
                                    </button>
                                  )}
                                </div>
                              );
                            })}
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
                            <span style={{ color: "#8a9a8f", fontSize: 11 }}>{isEn ? "Pending" : "Pendente"}</span>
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
                              <CheckCircle2 size={12} /> {isEn ? "Approved" : "Homologada"}
                            </span>
                          )}
                          {isPending && (
                            <span className="adm-badge adm-badge-yellow">
                              <Clock size={12} /> {isEn ? "Under Review" : "Em Análise"}
                            </span>
                          )}
                          {isChanges && (
                            <span className="adm-badge adm-badge-red">
                              <AlertCircle size={12} /> {isEn ? "Correction" : "Correcção"}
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
                                title={isEn ? "View Official Certificate" : "Ver Certificado Oficial"}
                              >
                                <ShieldCheck size={14} /> {isEn ? "Certificate" : "Certidão"}
                              </button>
                            )}

                            {work.audio_url && (
                              <a
                                href={work.audio_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="adm-button adm-button-sm"
                                title={isEn ? "Listen to audio demo" : "Ouvir áudio demo"}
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
                                  <Check size={14} /> {isEn ? "Approve" : "Homologar"}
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
                                  {isEn ? "Request Changes" : "Pedir Alteração"}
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
        <div style={{ width: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch", borderRadius: 8, border: "1px solid #dfe6d8", background: "#fff", marginBottom: 24 }}>
          <table className="adm-table" style={{ minWidth: 840, width: "100%", margin: 0 }}>
            <thead>
              <tr>
                <th>{isEn ? "Artist / Group" : "Artista / Agrupamento"}</th>
                <th>{isEn ? "Event & Date" : "Evento & Data"}</th>
                <th>{isEn ? "Venue & City" : "Recinto & Cidade"}</th>
                <th>{isEn ? "Promoter" : "Promotor"}</th>
                <th>{isEn ? "Performed Works (Setlist)" : "Obras Executadas (Setlist)"}</th>
                <th>{isEn ? "Est. Royalties" : "Estimativa Royalties"}</th>
                <th>{isEn ? "Status" : "Estatuto"}</th>
                <th style={{ textAlign: "right" }}>{isEn ? "Actions" : "Ações"}</th>
              </tr>
            </thead>
            <tbody>
              {concerts.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: 32, color: "#697b6f" }}>
                    {isEn ? "No concerts declared by artists yet." : "Nenhum concerto declarado pelos artistas até ao momento."}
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
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", gap: 6 }}>
                        <button
                          type="button"
                          className="adm-button adm-button-sm"
                          onClick={() => setSelectedConcert(item)}
                          title="Consultar alinhamento de obras e comprovativo"
                        >
                          <FileText size={14} /> Ver Setlist
                        </button>
                        {canPublish && item.status !== "liquidated" && (
                          <>
                            <button
                              type="button"
                              className="adm-button adm-button-sm adm-button-primary"
                              onClick={() => openLiquidateConcertModal(item)}
                              disabled={busy}
                              title="Auditar alinhamento e creditar royalties ao artista"
                            >
                              <Check size={14} /> Liquidar
                            </button>
                            <button
                              type="button"
                              className="adm-button adm-button-sm"
                              style={{ background: "#fef2f2", color: "#991b1b", border: "1px solid #fecaca" }}
                              onClick={() => openChangesConcertModal(item)}
                              disabled={busy}
                              title="Solicitar alterações ou comprovativo do concerto"
                            >
                              Corrigir
                            </button>
                          </>
                        )}
                      </div>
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
        <>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 16,
            }}
          >
            <div>
              <h3 style={{ fontSize: 16, margin: "0 0 2px", color: "#075941" }}>
                {isEn ? "Bank Payouts & Royalty Distributions" : "Liquidações Bancárias & Lançamento de Royalties"}
              </h3>
              <p style={{ margin: 0, fontSize: 12, color: "#6a7b70" }}>
                {isEn
                  ? "Manage artist bank/mobile withdrawals and post collected royalty distributions."
                  : "Gestão de saques bancários dos artistas e lançamento de distribuições de direitos arrecadados."}
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                type="button"
                className="adm-button adm-button-outline"
                onClick={handleExportPayoutsCsv}
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                title={isEn ? "Download payouts sheet as CSV / Excel" : "Descarregar folha de liquidações para bancos em formato CSV / Excel"}
              >
                <Download size={15} /> {isEn ? "Export Payouts (CSV)" : "Exportar Liquidações (CSV)"}
              </button>
              {canPublish && (
                <button
                  type="button"
                  className="adm-button adm-button-primary"
                  onClick={handleOpenDistModal}
                  disabled={busy}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  <Plus size={16} /> {isEn ? "Post Royalty Distribution" : "Lançar Distribuição de Royalties"}
                </button>
              )}
            </div>
          </div>

          <div style={{ width: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch", borderRadius: 8, border: "1px solid #dfe6d8", background: "#fff", marginBottom: 24 }}>
            <table className="adm-table" style={{ minWidth: 760, width: "100%", margin: 0 }}>
            <thead>
              <tr>
                <th>{isEn ? "Artist / Beneficiary" : "Artista / Beneficiário"}</th>
                <th>{isEn ? "Requested Amount" : "Valor Solicitado"}</th>
                <th>{isEn ? "Destination / Wallet" : "Destino / Carteira"}</th>
                <th>{isEn ? "Request Date" : "Data do Pedido"}</th>
                <th>{isEn ? "Status" : "Estatuto"}</th>
                <th style={{ textAlign: "right" }}>{isEn ? "Actions" : "Ações"}</th>
              </tr>
            </thead>
            <tbody>
              {payouts.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "#697b6f" }}>
                    {isEn ? "No pending payout requests." : "Nenhum pedido de liquidação pendente."}
                  </td>
                </tr>
              ) : (
                payouts.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.artistName}</strong>
                      {item.account_holder && item.account_holder !== item.artistName && (
                        <div style={{ fontSize: 11, color: "#6a7b70" }}>Titular: {item.account_holder}</div>
                      )}
                    </td>
                    <td><strong style={{ fontSize: 14, color: "#075941" }}>{formatMZN(item.amount)}</strong></td>
                    <td>
                      {item.payout_method === "mpesa" ? (
                        <div>
                          <span style={{ display: "inline-block", background: "#fee2e2", color: "#b91c1c", padding: "2px 6px", borderRadius: 4, fontSize: 10, fontWeight: 700 }}>
                            M-Pesa (Vodacom)
                          </span>
                          <div style={{ fontFamily: "monospace", fontSize: 13, fontWeight: 700, color: "#991b1b", marginTop: 2 }}>
                            {item.mobile_number || "—"}
                          </div>
                        </div>
                      ) : item.payout_method === "emola" ? (
                        <div>
                          <span style={{ display: "inline-block", background: "#ffedd5", color: "#c2410c", padding: "2px 6px", borderRadius: 4, fontSize: 10, fontWeight: 700 }}>
                            E-Mola (Movitel)
                          </span>
                          <div style={{ fontFamily: "monospace", fontSize: 13, fontWeight: 700, color: "#c2410c", marginTop: 2 }}>
                            {item.mobile_number || "—"}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <span style={{ display: "inline-block", background: "#e0f2fe", color: "#0369a1", padding: "2px 6px", borderRadius: 4, fontSize: 10, fontWeight: 700 }}>
                            Conta Bancária
                          </span>
                          <div style={{ fontFamily: "monospace", fontSize: 12, marginTop: 2 }}>{item.nib || "—"}</div>
                          <div style={{ fontSize: 11, color: "#687a6e" }}>{item.bank_name || "Banco Registado"}</div>
                        </div>
                      )}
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
                            onClick={() => openConfirmPayoutModal(item)}
                            disabled={busy}
                            title="Confirmar transferência e deduzir do saldo do artista"
                          >
                            <Check size={14} /> Confirmar Pagamento
                          </button>
                          <button
                            type="button"
                            className="adm-button adm-button-sm"
                            style={{ background: "#fef2f2", color: "#991b1b", border: "1px solid #fecaca" }}
                            onClick={() => openRejectPayoutModal(item)}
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
        </>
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

      {/* Distribution Modal */}
      {isDistModalOpen && (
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
              maxWidth: 540,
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
                background: "#075941",
                color: "#fff",
              }}
            >
              <h3 style={{ fontSize: 16, margin: 0, color: "#fff" }}>
                Lançar Distribuição de Royalties
              </h3>
              <button
                type="button"
                onClick={() => setIsDistModalOpen(false)}
                style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", fontSize: 16 }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleDistributeSubmit} style={{ padding: "22px", fontSize: 13 }}>
              <div style={{ marginBottom: 14 }}>
                <label className="adm-field">
                  <span>Artista Beneficiário *</span>
                  <select
                    value={distArtistId}
                    onChange={(e) => setDistArtistId(e.target.value)}
                    disabled={busy}
                    required
                  >
                    {artistsList.map((art) => (
                      <option key={art.id} value={art.id}>
                        {art.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                <label className="adm-field">
                  <span>Categoria de Direitos *</span>
                  <select
                    value={distCategory}
                    onChange={(e) => setDistCategory(e.target.value)}
                    disabled={busy}
                  >
                    <option value="radio_tv">Radiodifusão (Rádio & TV)</option>
                    <option value="digital_streaming">Direitos Digitais & Streaming</option>
                    <option value="live_concerts">Execução Pública em Concertos</option>
                    <option value="public_performance">Execução Comercial (Hotéis/Bares)</option>
                    <option value="mechanical">Direitos Fonomecânicos</option>
                    <option value="international">Cobrança Internacional</option>
                  </select>
                </label>

                <label className="adm-field">
                  <span>Período de Referência *</span>
                  <input
                    type="text"
                    value={distPeriod}
                    onChange={(e) => setDistPeriod(e.target.value)}
                    placeholder="Ex.: 2026 - 1º Semestre"
                    disabled={busy}
                    required
                  />
                </label>
              </div>

              <div style={{ marginBottom: 14 }}>
                <label className="adm-field">
                  <span>Título da Distribuição *</span>
                  <input
                    type="text"
                    value={distTitle}
                    onChange={(e) => setDistTitle(e.target.value)}
                    placeholder="Ex.: Arrecadação Rádio Moçambique e TVM"
                    disabled={busy}
                    required
                  />
                </label>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 12, marginBottom: 14 }}>
                <label className="adm-field">
                  <span>Fonte / Entidade Pagadora *</span>
                  <input
                    type="text"
                    value={distSource}
                    onChange={(e) => setDistSource(e.target.value)}
                    placeholder="Ex.: Rádio Moçambique (RM)"
                    disabled={busy}
                    required
                  />
                </label>

                <label className="adm-field">
                  <span>Valor a Creditar (MZN) *</span>
                  <input
                    type="number"
                    min={100}
                    step={100}
                    value={distAmount}
                    onChange={(e) => setDistAmount(Number(e.target.value))}
                    disabled={busy}
                    required
                    style={{ fontWeight: 700, color: "#075941" }}
                  />
                </label>
              </div>

              <label className="adm-field" style={{ marginBottom: 20 }}>
                <span>Notas Internas / Justificação</span>
                <textarea
                  rows={2}
                  value={distNotes}
                  onChange={(e) => setDistNotes(e.target.value)}
                  placeholder="Informações para registo interno e extrato do artista..."
                  disabled={busy}
                />
              </label>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setIsDistModalOpen(false)}
                  disabled={busy}
                  className="adm-button"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy || distAmount <= 0}
                  className="adm-button adm-button-primary"
                >
                  {busy ? <LoaderCircle className="adm-spin" size={16} /> : "Creditar Saldo do Artista"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Concert Detail & Setlist Modal */}
      {selectedConcert && (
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
              maxWidth: 620,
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
                background: "#075941",
                color: "#fff",
              }}
            >
              <div>
                <span style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em", color: "#c8dfd1" }}>
                  Alinhamento & Folha de Execução (Cue Sheet)
                </span>
                <h3 style={{ fontSize: 16, margin: "2px 0 0", color: "#fff" }}>
                  {selectedConcert.event_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedConcert(null)}
                style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", fontSize: 16 }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: "22px", maxHeight: "75vh", overflowY: "auto", fontSize: 13 }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: 12,
                  background: "#f7faf5",
                  padding: "14px 18px",
                  borderRadius: 8,
                  border: "1px solid #dfe6d8",
                  marginBottom: 18,
                }}
              >
                <div>
                  <span style={{ fontSize: 11, color: "#6a7b70" }}>Artista / Grupo:</span>
                  <div style={{ fontWeight: 700, color: "#075941" }}>{selectedConcert.artistName}</div>
                </div>
                <div>
                  <span style={{ fontSize: 11, color: "#6a7b70" }}>Data do Concerto:</span>
                  <div style={{ fontWeight: 600 }}>{selectedConcert.event_date}</div>
                </div>
                <div>
                  <span style={{ fontSize: 11, color: "#6a7b70" }}>Recinto / Local:</span>
                  <div>{selectedConcert.venue}, {selectedConcert.city}</div>
                </div>
                <div>
                  <span style={{ fontSize: 11, color: "#6a7b70" }}>Promotor / Entidade:</span>
                  <div>{selectedConcert.promoter}</div>
                </div>
              </div>

              <div style={{ marginBottom: 18 }}>
                <h4 style={{ fontSize: 13, textTransform: "uppercase", letterSpacing: "0.06em", color: "#075941", margin: "0 0 8px" }}>
                  Obras Musicais Executadas ({selectedConcert.works_performed.length})
                </h4>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {selectedConcert.works_performed.map((work, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "8px 12px",
                        background: "#fff",
                        border: "1px solid #e7ede2",
                        borderRadius: 6,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: "#6a7b70", width: 20 }}>
                          #{idx + 1}
                        </span>
                        <strong>{work.title}</strong>
                      </div>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 600,
                          padding: "2px 8px",
                          borderRadius: 12,
                          background: work.is_own_work ? "#eaf5ec" : "#f1f3ee",
                          color: work.is_own_work ? "#197a44" : "#637669",
                        }}
                      >
                        {work.is_own_work ? "Obra Própria" : "Interpretação / Cover"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {selectedConcert.proof_document_url && (
                <div style={{ marginBottom: 18 }}>
                  <a
                    href={selectedConcert.proof_document_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="adm-button adm-button-sm"
                    style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                  >
                    <FileText size={14} /> Abrir Comprovativo Anexado (Cartaz / Alvará)
                  </a>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, borderTop: "1px solid #edf2e8", paddingTop: 16 }}>
                <button
                  type="button"
                  onClick={() => setSelectedConcert(null)}
                  className="adm-button"
                >
                  Fechar
                </button>
                {canPublish && selectedConcert.status !== "liquidated" && (
                  <>
                    <button
                      type="button"
                      className="adm-button"
                      style={{ background: "#fef2f2", color: "#991b1b", border: "1px solid #fecaca" }}
                      onClick={() => {
                        const target = selectedConcert;
                        setSelectedConcert(null);
                        openChangesConcertModal(target);
                      }}
                      disabled={busy}
                    >
                      Solicitar Correcções
                    </button>
                    <button
                      type="button"
                      className="adm-button adm-button-primary"
                      onClick={() => {
                        const target = selectedConcert;
                        setSelectedConcert(null);
                        openLiquidateConcertModal(target);
                      }}
                      disabled={busy}
                    >
                      <Check size={14} /> Auditar & Liquidar Royalties
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Payout Modal */}
      {confirmModalPayout && (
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
                <CheckCircle2 size={18} /> Confirmar Transferência de Royalties
              </h3>
              <button
                type="button"
                onClick={() => setConfirmModalPayout(null)}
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
                  marginBottom: 18,
                  fontSize: 13,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ color: "#166534" }}>Artista / Beneficiário:</span>
                  <strong>{confirmModalPayout.artistName}</strong>
                </div>
                {confirmModalPayout.account_holder && (
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ color: "#166534" }}>Titular da Conta / Carteira:</span>
                    <strong>{confirmModalPayout.account_holder}</strong>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ color: "#166534" }}>Destino do Pagamento:</span>
                  <strong>
                    {confirmModalPayout.payout_method === "mpesa"
                      ? `M-Pesa (Vodacom) • ${confirmModalPayout.mobile_number}`
                      : confirmModalPayout.payout_method === "emola"
                      ? `E-Mola (Movitel) • ${confirmModalPayout.mobile_number}`
                      : `NIB ${confirmModalPayout.nib || "—"} (${confirmModalPayout.bank_name || "Banco"})`}
                  </strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8, borderTop: "1px solid #dcfce7" }}>
                  <span style={{ color: "#166534", fontWeight: 700 }}>Montante a Liquidar:</span>
                  <span style={{ fontSize: 17, fontWeight: 800, color: "#166534" }}>
                    {formatMZN(confirmModalPayout.amount)}
                  </span>
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label className="adm-field">
                  <span style={{ fontWeight: 600, display: "block", marginBottom: 6, fontSize: 13 }}>
                    Referência / Comprovativo da Operação *
                  </span>
                  <input
                    type="text"
                    value={payoutReceiptRef}
                    onChange={(e) => setPayoutReceiptRef(e.target.value)}
                    placeholder="Ex: MP-ABC123XY ou TRF-BIM-987"
                    required
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 6,
                      border: "1px solid #d1d5db",
                      fontFamily: "monospace",
                      fontSize: 14,
                    }}
                  />
                  <small style={{ color: "#6b7280", marginTop: 4, display: "block", fontSize: 11 }}>
                    Código de identificação da transação bancária ou carteira móvel para arquivo contabilístico.
                  </small>
                </label>
              </div>

              {payoutModalError && (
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
                  {payoutModalError}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="adm-button"
                  onClick={() => setConfirmModalPayout(null)}
                  disabled={busy}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="adm-button adm-button-primary"
                  onClick={executeConfirmPayout}
                  disabled={busy || !payoutReceiptRef.trim()}
                >
                  {busy ? <LoaderCircle size={14} className="ka-spin" /> : <Check size={14} />} Confirmar Transferência
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Payout Modal */}
      {rejectModalPayout && (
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
                background: "#991b1b",
                color: "#fff",
              }}
            >
              <h3 style={{ fontSize: 16, margin: 0, display: "flex", alignItems: "center", gap: 8, color: "#fff" }}>
                <AlertCircle size={18} /> Recusar e Devolver ao Saldo
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalPayout(null)}
                style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", fontSize: 16 }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: 22 }}>
              <div
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  borderRadius: 8,
                  padding: 14,
                  marginBottom: 16,
                  fontSize: 13,
                  color: "#7f1d1d",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span>Artista:</span>
                  <strong>{rejectModalPayout.artistName}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span>Valor a devolver ao saldo:</span>
                  <strong style={{ fontSize: 15 }}>{formatMZN(rejectModalPayout.amount)}</strong>
                </div>
                <div style={{ fontSize: 11, color: "#991b1b", marginTop: 8 }}>
                  Ao recusar, o montante total será reposto imediatamente no saldo disponível do artista.
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <span style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 6, color: "#374151" }}>
                  Motivos Frequentes (clique para preencher):
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {[
                    "Dados bancários / NIB incorreto",
                    "Número de carteira móvel inválido",
                    "Titular não coincide com o artista",
                    "Conta bancária inativa / suspensa",
                    "Pedido duplicado ou cancelado",
                  ].map((motivo) => (
                    <button
                      key={motivo}
                      type="button"
                      onClick={() => setPayoutRejectReason(motivo)}
                      style={{
                        fontSize: 11,
                        padding: "4px 8px",
                        background: payoutRejectReason === motivo ? "#fee2e2" : "#f3f4f6",
                        color: payoutRejectReason === motivo ? "#991b1b" : "#4b5563",
                        border: `1px solid ${payoutRejectReason === motivo ? "#fca5a5" : "#e5e7eb"}`,
                        borderRadius: 4,
                        cursor: "pointer",
                      }}
                    >
                      {motivo}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label className="adm-field">
                  <span style={{ fontWeight: 600, display: "block", marginBottom: 6, fontSize: 13 }}>
                    Motivo da Recusa a Notificar ao Artista *
                  </span>
                  <textarea
                    rows={3}
                    value={payoutRejectReason}
                    onChange={(e) => setPayoutRejectReason(e.target.value)}
                    required
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #d1d5db",
                      fontSize: 13,
                    }}
                  />
                </label>
              </div>

              {payoutModalError && (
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
                  {payoutModalError}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="adm-button"
                  onClick={() => setRejectModalPayout(null)}
                  disabled={busy}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="adm-button"
                  style={{ background: "#dc2626", color: "#fff", border: "none" }}
                  onClick={executeRejectPayout}
                  disabled={busy || !payoutRejectReason.trim()}
                >
                  {busy ? <LoaderCircle size={14} className="ka-spin" /> : <X size={14} />} Recusar e Devolver ao Saldo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 1: Liquidate Concert Dialog (No browser prompts) */}
      {liquidateModalConcert && (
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
              maxWidth: 540,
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
                <CheckCircle2 size={18} /> Auditar & Liquidar Direitos de Concerto
              </h3>
              <button
                type="button"
                onClick={() => setLiquidateModalConcert(null)}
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
                  padding: 14,
                  marginBottom: 16,
                  fontSize: 13,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ color: "#166534" }}>Concerto:</span>
                  <strong>{liquidateModalConcert.event_name}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ color: "#166534" }}>Artista / Beneficiário:</span>
                  <strong>{liquidateModalConcert.artistName}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ color: "#166534" }}>Recinto / Promotor:</span>
                  <span>{liquidateModalConcert.venue} ({liquidateModalConcert.promoter})</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8, borderTop: "1px solid #dcfce7" }}>
                  <span style={{ color: "#166534" }}>Obras Declaradas:</span>
                  <span style={{ fontWeight: 700, color: "#166534" }}>{liquidateModalConcert.works_performed.length} obras no alinhamento</span>
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <label className="adm-field">
                  <span style={{ fontWeight: 600, display: "block", marginBottom: 6, fontSize: 13 }}>
                    Montante de Direitos a Creditar (MZN) *
                  </span>
                  <input
                    type="number"
                    min={100}
                    step={100}
                    value={liquidateAmount}
                    onChange={(e) => setLiquidateAmount(Number(e.target.value))}
                    disabled={busy}
                    required
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 6,
                      border: "1px solid #d1d5db",
                      fontWeight: 700,
                      fontSize: 16,
                      color: "#075941",
                    }}
                  />
                </label>
              </div>

              {/* Quick Preset Buttons */}
              <div style={{ marginBottom: 16 }}>
                <span style={{ fontSize: 11, color: "#6b7280", display: "block", marginBottom: 6 }}>
                  Valores de Referência Rápida:
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {[2500, 5000, 10000, 25000, 50000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setLiquidateAmount(val)}
                      style={{
                        padding: "4px 10px",
                        borderRadius: 4,
                        border: liquidateAmount === val ? "1.5px solid #075941" : "1px solid #e5e7eb",
                        background: liquidateAmount === val ? "#eaf5ec" : "#f9fafb",
                        color: liquidateAmount === val ? "#075941" : "#374151",
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {formatMZN(val)}
                    </button>
                  ))}
                </div>
              </div>

              {liquidateModalError && (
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
                  {liquidateModalError}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="adm-button"
                  onClick={() => setLiquidateModalConcert(null)}
                  disabled={busy}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="adm-button adm-button-primary"
                  onClick={executeLiquidateConcert}
                  disabled={busy || liquidateAmount <= 0}
                >
                  {busy ? <LoaderCircle size={14} className="adm-spin" /> : <Check size={14} />} Confirmar Liquidação de Direitos
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Request Concert Changes Dialog (No browser prompts) */}
      {changesModalConcert && (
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
              maxWidth: 540,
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
                background: "#b45309",
                color: "#fff",
              }}
            >
              <h3 style={{ fontSize: 16, margin: 0, display: "flex", alignItems: "center", gap: 8, color: "#fff" }}>
                <AlertCircle size={18} /> Solicitar Correcções / Comprovativo do Concerto
              </h3>
              <button
                type="button"
                onClick={() => setChangesModalConcert(null)}
                style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", fontSize: 16 }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: 22 }}>
              <div
                style={{
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  borderRadius: 8,
                  padding: 14,
                  marginBottom: 16,
                  fontSize: 13,
                  color: "#92400e",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span>Evento:</span>
                  <strong>{changesModalConcert.event_name}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Artista:</span>
                  <strong>{changesModalConcert.artistName}</strong>
                </div>
              </div>

              {/* Suggestions chips */}
              <div style={{ marginBottom: 14 }}>
                <span style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 6, color: "#374151" }}>
                  Correcções Frequentes (clique para preencher):
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {[
                    "Comprovativo ou cartaz oficial do espetáculo em falta.",
                    "Retificar títulos ou ordenação do alinhamento executado.",
                    "Indicar o promotor ou entidade organizadora oficial.",
                    "Anexar alvará ou borderô de bilheteira do recinto.",
                  ].map((motivo) => (
                    <button
                      key={motivo}
                      type="button"
                      onClick={() => setChangesNotes(motivo)}
                      style={{
                        fontSize: 11,
                        padding: "4px 8px",
                        background: changesNotes === motivo ? "#fef3c7" : "#f3f4f6",
                        color: changesNotes === motivo ? "#92400e" : "#4b5563",
                        border: `1px solid ${changesNotes === motivo ? "#fcd34d" : "#e5e7eb"}`,
                        borderRadius: 4,
                        cursor: "pointer",
                      }}
                    >
                      {motivo}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label className="adm-field">
                  <span style={{ fontWeight: 600, display: "block", marginBottom: 6, fontSize: 13 }}>
                    Parecer Técnico a Notificar ao Artista *
                  </span>
                  <textarea
                    rows={4}
                    value={changesNotes}
                    onChange={(e) => setChangesNotes(e.target.value)}
                    required
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #d1d5db",
                      fontSize: 13,
                    }}
                  />
                </label>
              </div>

              {changesModalError && (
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
                  {changesModalError}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="adm-button"
                  onClick={() => setChangesModalConcert(null)}
                  disabled={busy}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="adm-button"
                  style={{ background: "#b45309", color: "#fff", border: "none" }}
                  onClick={executeRequestConcertChanges}
                  disabled={busy || !changesNotes.trim()}
                >
                  {busy ? <LoaderCircle size={14} className="adm-spin" /> : <Send size={14} />} Enviar Parecer ao Artista
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Sign Split Sheet Dialog (No browser confirm/alert) */}
      {signModalSplit && (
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
                <ShieldCheck size={18} /> Homologar Titularidade na Split Sheet
              </h3>
              <button
                type="button"
                onClick={() => setSignModalSplit(null)}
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
                  <span style={{ color: "#166534" }}>Obra / Composição:</span>
                  <strong>{signModalSplit.workTitle}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ color: "#166534" }}>Co-autor / Titular:</span>
                  <strong>{signModalSplit.split.name}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ color: "#166534" }}>Função na Obra:</span>
                  <span>{signModalSplit.split.role}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8, borderTop: "1px solid #dcfce7" }}>
                  <span style={{ color: "#166534", fontWeight: 700 }}>Quota-Parte Patrimonial:</span>
                  <span style={{ fontSize: 16, fontWeight: 800, color: "#166534" }}>
                    {signModalSplit.split.share_percentage}%
                  </span>
                </div>
              </div>

              <p style={{ margin: "0 0 16px", fontSize: 12, color: "#4b5563", lineHeight: 1.5 }}>
                Como entidade de gestão de direitos de autor, ao homologar esta partilha, a quota-parte fica oficialmente reconhecida e ratificada para cálculo e distribuição de proventos de execução pública.
              </p>

              {signModalError && (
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
                  {signModalError}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="adm-button"
                  onClick={() => setSignModalSplit(null)}
                  disabled={busy}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="adm-button adm-button-primary"
                  onClick={executeSignSplitAdmin}
                  disabled={busy}
                >
                  {busy ? <LoaderCircle size={14} className="adm-spin" /> : <Check size={14} />} Confirmar Homologação
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification HUD */}
      <ToastHUD toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
