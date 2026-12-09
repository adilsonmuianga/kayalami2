"use client";

import React, { useState, useEffect } from "react";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Landmark,
  Radio,
  Tv,
  Music,
  Download,
  CheckCircle2,
  Clock,
  AlertCircle,
  LoaderCircle,
  ShieldCheck,
  Building,
  Printer,
  Filter,
  RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatMZN, type RoyaltyStatementRecord } from "@/lib/musical-works";
import { ToastHUD, type ToastFeedback } from "@/components/common/toast-hud";
import { useLanguage } from "@/components/i18n/language-context";
import type { RoyaltyPayout, RoyaltyLedgerEntry, RoyaltyAccountBalance } from "@/lib/royalties";

interface RoyaltiesManagerProps {
  initialBalance: RoyaltyAccountBalance;
  bankInfo: {
    bank_name: string;
    account_holder: string;
    nib: string;
    iban: string;
    payout_method?: "bank_transfer" | "mpesa" | "emola";
    mobile_wallet_provider?: string | null;
    mobile_wallet_number?: string | null;
    mobile_wallet_holder?: string | null;
  };
  records: RoyaltyStatementRecord[];
  initialPayoutRequests: RoyaltyPayout[];
  initialLedger?: RoyaltyLedgerEntry[];
  artistId?: string;
}

export function RoyaltiesManager({
  initialBalance,
  bankInfo,
  records: initialRecords,
  initialPayoutRequests,
  initialLedger = [],
}: RoyaltiesManagerProps) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const [balance, setBalance] = useState(initialBalance);
  const [records, setRecords] = useState(initialRecords);
  const [payoutRequests, setPayoutRequests] = useState<RoyaltyPayout[]>(initialPayoutRequests);
  const [ledger, setLedger] = useState<RoyaltyLedgerEntry[]>(initialLedger);

  const [activeTab, setActiveTab] = useState<"ledger" | "categories">("ledger");
  const [ledgerFilter, setLedgerFilter] = useState<"all" | "credit" | "debit">("all");

  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState<number>(initialBalance.available_mzn);
  const [payoutMethod, setPayoutMethod] = useState<"bank_transfer" | "mpesa" | "emola">(
    bankInfo.payout_method || "bank_transfer"
  );
  const [mobileNumber, setMobileNumber] = useState<string>(
    bankInfo.mobile_wallet_number || ""
  );
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState<ToastFeedback | null>(null);

  // Real-time synchronization
  async function refreshData(showIndicator = false) {
    if (showIndicator) setRefreshing(true);
    try {
      const res = await fetch("/api/artist/royalties", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.balance) {
          setBalance(data.balance);
        }
        if (Array.isArray(data.payout_requests)) {
          setPayoutRequests(data.payout_requests);
        }
        if (Array.isArray(data.ledger)) {
          setLedger(data.ledger);
        }
        if (Array.isArray(data.records)) {
          setRecords(data.records);
        }
      }
    } catch {
      // Background retry
    } finally {
      if (showIndicator) setRefreshing(false);
    }
  }

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("artist-royalties-realtime-channel")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "artist_private_details",
        },
        () => {
          refreshData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "system_notifications",
        },
        () => {
          refreshData();
        }
      )
      .subscribe();

    const interval = setInterval(() => {
      if (document.visibilityState !== "hidden") {
        refreshData();
      }
    }, 4000);

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, []);

  async function handleRequestPayout(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (payoutAmount < 500) {
      const msg = "O valor mínimo para liquidação é de 500,00 MT.";
      setError(msg);
      setToast({ type: "error", title: "Montante Inválido", message: msg });
      return;
    }

    if (payoutAmount > balance.available_mzn) {
      const msg = `O valor solicitado ultrapassa o saldo disponível actual (${formatMZN(balance.available_mzn)}).`;
      setError(msg);
      setToast({ type: "error", title: "Saldo Insuficiente", message: msg });
      return;
    }

    if (payoutMethod === "mpesa") {
      const clean = (mobileNumber || "").replace(/\D/g, "");
      if (clean.length !== 9 || (!clean.startsWith("84") && !clean.startsWith("85"))) {
        const msg = "O número M-Pesa deve conter 9 dígitos válidos da Vodacom (iniciados por 84 ou 85).";
        setError(msg);
        setToast({ type: "error", title: "Número M-Pesa Inválido", message: msg });
        return;
      }
    }

    if (payoutMethod === "emola") {
      const clean = (mobileNumber || "").replace(/\D/g, "");
      if (clean.length !== 9 || (!clean.startsWith("86") && !clean.startsWith("87"))) {
        const msg = "O número E-Mola deve conter 9 dígitos válidos da Movitel (iniciados por 86 ou 87).";
        setError(msg);
        setToast({ type: "error", title: "Número E-Mola Inválido", message: msg });
        return;
      }
    }

    setBusy(true);

    try {
      const res = await fetch("/api/artist/royalties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: payoutAmount,
          payout_method: payoutMethod,
          mobile_number: payoutMethod !== "bank_transfer" ? mobileNumber.trim() : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao processar o levantamento.");
      }

      setMessage(data.message);
      setToast({
        type: "success",
        title: "Levantamento Solicitado!",
        message: data.message,
      });
      setIsPayoutModalOpen(false);

      // Directly apply calculated balances from server
      if (data.balance) {
        setBalance(data.balance);
        setPayoutAmount(data.balance.available_mzn);
      }
      if (data.ledger) {
        setLedger(data.ledger);
      }
      if (data.payout) {
        setPayoutRequests((prev) => [data.payout, ...prev]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao submeter pedido.";
      setError(msg);
      setToast({ type: "error", title: "Falha no Pedido", message: msg });
    } finally {
      setBusy(false);
    }
  }

  const filteredLedger = ledger.filter((entry) => {
    if (ledgerFilter === "credit") return entry.type === "credit";
    if (ledgerFilter === "debit") return entry.type === "debit";
    return true;
  });

  return (
    <div>
      {/* Top Header */}
      <div
        className="no-print"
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
          <span className="ka-eyebrow">{isEn ? "PROPERTY RIGHTS & COLLECTION" : "DIREITOS PATRIMONIAIS & COBRANÇA"}</span>
          <h1 style={{ fontSize: 28, margin: "6px 0 4px", color: "#075941" }}>
            {isEn ? "Statements & Royalty Payouts" : "Extratos & Liquidação de Royalties"}
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: "#66776b" }}>
            {isEn
              ? "Distribution of revenues collected from broadcasting (RM/TVM), commercial public performance, streaming, and live concerts."
              : "Distribuição de receitas arrecadadas de radiodifusão (RM/TVM), execução pública comercial, streaming e concertos."}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => refreshData(true)}
            disabled={refreshing}
            className="button button-outline button-sm"
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            title={isEn ? "Refresh data in real time" : "Atualizar dados em tempo real"}
          >
            <RefreshCw size={14} className={refreshing ? "ka-spin" : ""} />
            <span>{refreshing ? (isEn ? "Syncing..." : "A sincronizar...") : (isEn ? "Sync" : "Sincronizar")}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="button button-outline button-sm"
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <Printer size={15} /> {isEn ? "Print / PDF" : "Imprimir / PDF"}
          </button>

          <button
            type="button"
            onClick={() => {
              setPayoutAmount(balance.available_mzn);
              setIsPayoutModalOpen(true);
            }}
            disabled={balance.available_mzn <= 0}
            className="button button-primary"
            style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
          >
            <ArrowUpRight size={18} /> {isEn ? "Request Withdrawal (Bank / M-Pesa / E-Mola)" : "Solicitar Levantamento (Banco / M-Pesa / E-Mola)"}
          </button>
        </div>
      </div>

      {message && (
        <div
          className="no-print"
          style={{
            marginBottom: 20,
            padding: "14px 18px",
            background: "#eaf5ec",
            border: "1.5px solid #208751",
            borderRadius: 8,
            color: "#075941",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <CheckCircle2 size={20} />
          <span style={{ fontSize: 13, fontWeight: 600 }}>{message}</span>
        </div>
      )}

      {/* Main Balance Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        {/* Card 1: Saldo Disponível */}
        <div
          style={{
            background: "#075941",
            color: "#fff",
            borderRadius: 10,
            padding: "24px 28px",
            boxShadow: "0 6px 20px rgba(7, 89, 65, 0.2)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "#ead394", fontWeight: 700 }}>
              {isEn ? "Available Balance for Withdrawal" : "Saldo Disponível para Levantamento"}
            </span>
            <Wallet size={20} color="#ead394" />
          </div>
          <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-0.02em" }}>
            {formatMZN(balance.available_mzn)}
          </div>
          <p style={{ margin: "10px 0 0", fontSize: 11, color: "#c9dec5" }}>
            {isEn ? "Ready for immediate payout to your registered account." : "Pronto para liquidação imediata para o NIB registado."}
          </p>
        </div>

        {/* Card 2: Total Liquidado */}
        <div
          style={{
            background: "#fff",
            borderRadius: 10,
            border: "1px solid #dfe6d8",
            padding: "20px 24px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
            <span style={{ fontSize: 11, color: "#6a7b70", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600 }}>
              {isEn ? "Total Paid Out" : "Total Histórico Liquidado"}
            </span>
            <ArrowDownRight size={18} color="#1b7440" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#1a2c22" }}>
            {formatMZN(balance.total_paid_mzn)}
          </div>
          <p style={{ margin: "8px 0 0", fontSize: 11, color: "#7a8a7e" }}>
            {isEn ? "Total already transferred to your account" : "Total já transferido para a sua conta bancária"}
          </p>
        </div>

        {/* Card 3: Total Ganho / Arrecadado */}
        <div
          style={{
            background: "#fff",
            borderRadius: 10,
            border: "1px solid #dfe6d8",
            padding: "20px 24px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
            <span style={{ fontSize: 11, color: "#6a7b70", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600 }}>
              {isEn ? "Total Earned" : "Total Geral Arrecadado"}
            </span>
            <ShieldCheck size={18} color="#075941" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#075941" }}>
            {formatMZN(balance.total_earned_mzn)}
          </div>
          <p style={{ margin: "8px 0 0", fontSize: 11, color: "#7a8a7e" }}>
            {isEn ? "Sum of airplay, streaming, and concerts" : "Somatório de execuções, streaming e concertos"}
          </p>
        </div>

        {/* Card 4: Conta Bancária */}
        <div
          style={{
            background: "#fff",
            borderRadius: 10,
            border: "1px solid #dfe6d8",
            padding: "20px 24px",
          }}
        >
          <span style={{ fontSize: 11, color: "#6a7b70", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 6, fontWeight: 600 }}>
            {isEn ? "Registered Bank Account" : "Conta Bancária Registada"}
          </span>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#075941", marginBottom: 2 }}>
            {bankInfo.bank_name}
          </div>
          <p style={{ margin: 0, fontSize: 12, fontFamily: "monospace", color: "#33443a" }}>
            NIB: {bankInfo.nib}
          </p>
          <p style={{ margin: "4px 0 0", fontSize: 11, color: "#7a8a7e" }}>
            Titular: {bankInfo.account_holder}
          </p>
        </div>
      </div>

      {/* Pending Payout Banner if any */}
      {balance.pending_payouts_mzn > 0 && (
        <div
          style={{
            background: "#fef9e8",
            border: "1.5px solid #e1b434",
            borderRadius: 8,
            padding: "14px 20px",
            marginBottom: 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Clock size={20} color="#b27f04" />
            <div>
              <strong style={{ color: "#775000", fontSize: 13, display: "block" }}>
                Retenção Bancária em Processamento: {formatMZN(balance.pending_payouts_mzn)}
              </strong>
              <span style={{ color: "#8a6616", fontSize: 12 }}>
                O montante foi deduzido do seu saldo disponível e está a aguardar confirmação da transferência interbancária.
              </span>
            </div>
          </div>
          <span style={{ fontSize: 11, fontWeight: 600, color: "#775000", background: "#fef1cb", padding: "4px 10px", borderRadius: 12 }}>
            Aguardando Transferência
          </span>
        </div>
      )}

      {/* Tab Selector & Controls */}
      <div
        className="no-print"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "2px solid #dfe6d8",
          marginBottom: 18,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setActiveTab("ledger")}
            style={{
              padding: "10px 18px",
              background: "transparent",
              border: "none",
              borderBottom: activeTab === "ledger" ? "3px solid #075941" : "3px solid transparent",
              fontWeight: activeTab === "ledger" ? 700 : 500,
              color: activeTab === "ledger" ? "#075941" : "#5a6e62",
              cursor: "pointer",
              fontSize: 13,
              marginBottom: -2,
            }}
          >
            {isEn ? `Integrated Transaction Ledger (${ledger.length})` : `Extrato Integrado de Movimentos (${ledger.length})`}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("categories")}
            style={{
              padding: "10px 18px",
              background: "transparent",
              border: "none",
              borderBottom: activeTab === "categories" ? "3px solid #075941" : "3px solid transparent",
              fontWeight: activeTab === "categories" ? 700 : 500,
              color: activeTab === "categories" ? "#075941" : "#5a6e62",
              cursor: "pointer",
              fontSize: 13,
              marginBottom: -2,
            }}
          >
            {isEn ? `Breakdown by Rights Category (${records.length})` : `Apuramento por Categoria de Direitos (${records.length})`}
          </button>
        </div>

        {activeTab === "ledger" && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, paddingBottom: 6, flexWrap: "wrap" }}>
            <Filter size={14} color="#6a7b70" />
            <button
              type="button"
              onClick={() => setLedgerFilter("all")}
              className={`button button-sm ${ledgerFilter === "all" ? "button-primary" : "button-outline"}`}
              style={{ fontSize: 11, padding: "3px 10px" }}
            >
              {isEn ? "All" : "Todos"}
            </button>
            <button
              type="button"
              onClick={() => setLedgerFilter("credit")}
              className={`button button-sm ${ledgerFilter === "credit" ? "button-primary" : "button-outline"}`}
              style={{ fontSize: 11, padding: "3px 10px" }}
            >
              {isEn ? "Credits Only (+)" : "Apenas Créditos (+)"}
            </button>
            <button
              type="button"
              onClick={() => setLedgerFilter("debit")}
              className={`button button-sm ${ledgerFilter === "debit" ? "button-primary" : "button-outline"}`}
              style={{ fontSize: 11, padding: "3px 10px" }}
            >
              {isEn ? "Debits / Payouts (-)" : "Apenas Débitos / Saques (-)"}
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: INTEGRATED LEDGER */}
      {activeTab === "ledger" && (
        <div
          style={{
            background: "#fff",
            borderRadius: 10,
            border: "1px solid #dfe6d8",
            padding: "24px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 16, margin: 0, color: "#075941", fontWeight: 700 }}>
                {isEn ? "Financial Statement & Payout History" : "Extrato Financeiro e Histórico de Liquidações"}
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#6a7b70" }}>
                {isEn
                  ? "Official chronological history of credited royalties and withdrawn amounts."
                  : "Histórico cronológico oficial de direitos creditados e valores levantados para conta bancária."}
              </p>
            </div>
          </div>

          <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch", width: "100%" }}>
            <table style={{ minWidth: 720, width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ background: "#f5f8f3", color: "#163124", textAlign: "left" }}>
                  <th style={{ padding: "10px 14px", borderBottom: "1px solid #dfe6d8" }}>{isEn ? "Type" : "Natureza"}</th>
                  <th style={{ padding: "10px 14px", borderBottom: "1px solid #dfe6d8" }}>{isEn ? "Date" : "Data"}</th>
                  <th style={{ padding: "10px 14px", borderBottom: "1px solid #dfe6d8" }}>{isEn ? "Description / Reference" : "Descrição / Referência"}</th>
                  <th style={{ padding: "10px 14px", borderBottom: "1px solid #dfe6d8" }}>{isEn ? "Category" : "Categoria"}</th>
                  <th style={{ padding: "10px 14px", borderBottom: "1px solid #dfe6d8", textAlign: "right" }}>{isEn ? "Amount (MZN)" : "Montante (MZN)"}</th>
                  <th style={{ padding: "10px 14px", borderBottom: "1px solid #dfe6d8", textAlign: "center" }}>{isEn ? "Status" : "Estatuto"}</th>
                </tr>
              </thead>
              <tbody>
                {filteredLedger.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: 32, textAlign: "center", color: "#6a7b70" }}>
                      Nenhum movimento encontrado para o filtro selecionado.
                    </td>
                  </tr>
                ) : (
                  filteredLedger.map((item) => (
                    <tr key={item.id} style={{ borderBottom: "1px solid #edf2e8" }}>
                      <td style={{ padding: "12px 14px" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            padding: "3px 8px",
                            borderRadius: 4,
                            fontSize: 10,
                            fontWeight: 700,
                            background: item.type === "credit" ? "#eaf5ec" : "#fef2f2",
                            color: item.type === "credit" ? "#197a44" : "#991b1b",
                          }}
                        >
                          {item.type === "credit" ? <ArrowDownRight size={12} /> : <ArrowUpRight size={12} />}
                          {item.type === "credit" ? "CRÉDITO (+)" : "DÉBITO (-)"}
                        </span>
                      </td>
                      <td style={{ padding: "12px 14px", color: "#374c40", whiteSpace: "nowrap" }}>
                        {new Date(item.date).toLocaleDateString("pt-MZ")}
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <strong style={{ color: "#192c21", display: "block" }}>{item.description}</strong>
                        <span style={{ fontSize: 10, fontFamily: "monospace", color: "#6a7b70" }}>
                          Ref: {item.reference}
                        </span>
                        {item.notes && (
                          <div style={{ fontSize: 11, color: "#6a7b70", marginTop: 2 }}>{item.notes}</div>
                        )}
                      </td>
                      <td style={{ padding: "12px 14px", color: "#54685c" }}>{item.category_label}</td>
                      <td
                        style={{
                          padding: "12px 14px",
                          textAlign: "right",
                          fontWeight: 700,
                          fontSize: 13,
                          color: item.type === "credit" ? "#075941" : "#991b1b",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {item.type === "credit" ? `+ ${formatMZN(item.amount_mzn)}` : `- ${formatMZN(item.amount_mzn)}`}
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "center" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "2px 8px",
                            borderRadius: 12,
                            fontSize: 10,
                            fontWeight: 600,
                            background:
                              item.status === "paid" || item.status === "available"
                                ? "#e9f5ec"
                                : item.status === "processing"
                                ? "#fef9e8"
                                : "#fef2f2",
                            color:
                              item.status === "paid" || item.status === "available"
                                ? "#197a44"
                                : item.status === "processing"
                                ? "#8c6000"
                                : "#991b1b",
                          }}
                        >
                          {item.status === "paid"
                            ? "Liquidado / Pago"
                            : item.status === "available"
                            ? "Disponível"
                            : item.status === "processing"
                            ? "Em Processamento"
                            : "Estornado / Recusado"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: CATEGORY BREAKDOWN */}
      {activeTab === "categories" && (
        <div
          style={{
            background: "#fff",
            borderRadius: 10,
            border: "1px solid #dfe6d8",
            padding: "24px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 16, margin: 0, color: "#075941", fontWeight: 700 }}>
                Detalhamento de Direitos Arrecadados por Categoria
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#6a7b70" }}>
                Apuramentos oficiais de execução e radiodifusão em território moçambicano e internacional.
              </p>
            </div>
          </div>

          <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch", width: "100%" }}>
            <table style={{ minWidth: 640, width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ background: "#f5f8f3", color: "#163124", textAlign: "left" }}>
                  <th style={{ padding: "10px 14px", borderBottom: "1px solid #dfe6d8" }}>Período</th>
                  <th style={{ padding: "10px 14px", borderBottom: "1px solid #dfe6d8" }}>Origem / Emissora</th>
                  <th style={{ padding: "10px 14px", borderBottom: "1px solid #dfe6d8" }}>Categoria de Direitos</th>
                  <th style={{ padding: "10px 14px", borderBottom: "1px solid #dfe6d8", textAlign: "right" }}>Valor (MZN)</th>
                  <th style={{ padding: "10px 14px", borderBottom: "1px solid #dfe6d8", textAlign: "center" }}>Estatuto</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} style={{ borderBottom: "1px solid #edf2e8" }}>
                    <td style={{ padding: "12px 14px", fontWeight: 600, color: "#172d22" }}>{r.period}</td>
                    <td style={{ padding: "12px 14px", color: "#374c40" }}>{r.source}</td>
                    <td style={{ padding: "12px 14px", color: "#54685c" }}>{r.category_label}</td>
                    <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: 700, color: "#075941" }}>
                      {formatMZN(r.amount_mzn)}
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "center" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "2px 8px",
                          borderRadius: 12,
                          fontSize: 10,
                          fontWeight: 600,
                          background: r.status === "available" ? "#e9f5ec" : "#f1f3ee",
                          color: r.status === "available" ? "#197a44" : "#627568",
                        }}
                      >
                        {r.status === "available" ? "Disponível" : "Liquidado"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payout Request Modal */}
      {isPayoutModalOpen && (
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
                padding: "16px 22px",
                background: "#075941",
                color: "#fff",
              }}
            >
              <h3 style={{ fontSize: 16, margin: 0, color: "#fff" }}>
                Solicitar Levantamento de Royalties
              </h3>
              <button
                type="button"
                onClick={() => setIsPayoutModalOpen(false)}
                style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRequestPayout} style={{ padding: "22px", fontSize: 13 }}>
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

              <p style={{ margin: "0 0 16px", color: "#54685c", lineHeight: 1.5 }}>
                Escolha o método de recepção dos seus royalties arrecadados em Moçambique:
              </p>

              {/* Method Selector Tabs */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: 10,
                  marginBottom: 16,
                }}
              >
                <button
                  type="button"
                  onClick={() => setPayoutMethod("bank_transfer")}
                  style={{
                    padding: "10px 8px",
                    borderRadius: 8,
                    border: payoutMethod === "bank_transfer" ? "2px solid #075941" : "1px solid #dfe6d8",
                    background: payoutMethod === "bank_transfer" ? "#eaf5ec" : "#fff",
                    color: payoutMethod === "bank_transfer" ? "#075941" : "#44554b",
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: "pointer",
                    textAlign: "center",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Landmark size={18} />
                  <span>Conta Bancária</span>
                  <span style={{ fontSize: 10, fontWeight: 500, color: "#6a7b70" }}>NIB Interbancário</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPayoutMethod("mpesa")}
                  style={{
                    padding: "10px 8px",
                    borderRadius: 8,
                    border: payoutMethod === "mpesa" ? "2px solid #e60000" : "1px solid #dfe6d8",
                    background: payoutMethod === "mpesa" ? "#fff1f1" : "#fff",
                    color: payoutMethod === "mpesa" ? "#cc0000" : "#44554b",
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: "pointer",
                    textAlign: "center",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Wallet size={18} />
                  <span>M-Pesa (Vodacom)</span>
                  <span style={{ fontSize: 10, fontWeight: 500, color: "#cc0000" }}>84 / 85</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPayoutMethod("emola")}
                  style={{
                    padding: "10px 8px",
                    borderRadius: 8,
                    border: payoutMethod === "emola" ? "2px solid #ff6600" : "1px solid #dfe6d8",
                    background: payoutMethod === "emola" ? "#fff7f0" : "#fff",
                    color: payoutMethod === "emola" ? "#d95300" : "#44554b",
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: "pointer",
                    textAlign: "center",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Wallet size={18} />
                  <span>E-Mola (Movitel)</span>
                  <span style={{ fontSize: 10, fontWeight: 500, color: "#d95300" }}>86 / 87</span>
                </button>
              </div>

              {/* Destination Details Box */}
              {payoutMethod === "bank_transfer" ? (
                <div
                  style={{
                    background: "#f7faf5",
                    border: "1px solid #dfe6d8",
                    borderRadius: 6,
                    padding: "12px 16px",
                    marginBottom: 16,
                  }}
                >
                  <div style={{ fontSize: 11, color: "#6a7b70" }}>Conta de Destino Homologada:</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#075941", marginTop: 2 }}>
                    {bankInfo.bank_name}
                  </div>
                  <div style={{ fontSize: 12, fontFamily: "monospace", color: "#192c21" }}>
                    NIB: {bankInfo.nib}
                  </div>
                  <div style={{ fontSize: 11, color: "#7a8a7e" }}>
                    Titular: {bankInfo.account_holder}
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    background: payoutMethod === "mpesa" ? "#fffafa" : "#fffbf8",
                    border: `1px solid ${payoutMethod === "mpesa" ? "#fecaca" : "#fed7aa"}`,
                    borderRadius: 6,
                    padding: "12px 16px",
                    marginBottom: 16,
                  }}
                >
                  <label className="ka-field" style={{ marginBottom: 8 }}>
                    Número de Celular {payoutMethod === "mpesa" ? "M-Pesa (Vodacom)" : "E-Mola (Movitel)"} *
                    <input
                      type="tel"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      placeholder={payoutMethod === "mpesa" ? "Ex.: 841234567 ou 851234567" : "Ex.: 861234567 ou 871234567"}
                      maxLength={12}
                      required
                      disabled={busy}
                      style={{ fontSize: 14, fontFamily: "monospace" }}
                    />
                    <small style={{ color: "#6a7b70" }}>
                      Deve ser uma conta activa registada em seu nome ({payoutMethod === "mpesa" ? "Vodacom Moçambique" : "Movitel Moçambique"}).
                    </small>
                  </label>
                  <div style={{ fontSize: 11, color: "#7a8a7e" }}>
                    Titular Registado: <strong>{bankInfo.mobile_wallet_holder || bankInfo.account_holder}</strong>
                  </div>
                </div>
              )}

              <label className="ka-field" style={{ marginBottom: 20 }}>
                Valor a Levantar (MZN) *
                <input
                  type="number"
                  min={500}
                  max={balance.available_mzn}
                  step={50}
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(Number(e.target.value))}
                  disabled={busy}
                  style={{ fontSize: 16, fontWeight: 700, color: "#075941" }}
                />
                <small style={{ color: "#6a7b70" }}>
                  Saldo disponível actual: <strong>{formatMZN(balance.available_mzn)}</strong> (mínimo 500,00 MT)
                </small>
              </label>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setIsPayoutModalOpen(false)}
                  disabled={busy}
                  className="button button-outline button-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy || payoutAmount <= 0 || payoutAmount > balance.available_mzn}
                  className="button button-primary button-sm"
                >
                  {busy ? <LoaderCircle className="ka-spin" size={16} /> : `Confirmar Levantamento (${payoutMethod === "bank_transfer" ? "Banco" : payoutMethod === "mpesa" ? "M-Pesa" : "E-Mola"})`}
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
