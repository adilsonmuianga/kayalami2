"use client";

import React, { useState, useEffect } from "react";
import {
  Wallet,
  ArrowUpRight,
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
} from "lucide-react";
import { formatMZN, type RoyaltyStatementRecord } from "@/lib/musical-works";

interface RoyaltiesManagerProps {
  initialBalance: {
    available_mzn: number;
    total_earned_mzn: number;
    total_paid_mzn: number;
    pending_payouts_mzn: number;
  };
  bankInfo: {
    bank_name: string;
    account_holder: string;
    nib: string;
    iban: string;
  };
  records: RoyaltyStatementRecord[];
  initialPayoutRequests: Array<{ id: string; amount: number; requested_at: string; status: string; nib: string }>;
}

export function RoyaltiesManager({
  initialBalance,
  bankInfo,
  records,
  initialPayoutRequests,
}: RoyaltiesManagerProps) {
  const [balance, setBalance] = useState(initialBalance);
  const [payoutRequests, setPayoutRequests] = useState(initialPayoutRequests);
  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState<number>(initialBalance.available_mzn);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleRequestPayout(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (payoutAmount < 500) {
      setError("O valor mínimo para liquidação bancária é de 500,00 MT.");
      return;
    }

    if (payoutAmount > balance.available_mzn) {
      setError("O valor solicitado ultrapassa o saldo disponível apurado.");
      return;
    }

    setBusy(true);

    try {
      const res = await fetch("/api/artist/royalties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: payoutAmount }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao processar o levantamento.");
      }

      setMessage(data.message);
      setIsPayoutModalOpen(false);
      // Update local state
      setBalance({
        ...balance,
        available_mzn: balance.available_mzn - payoutAmount,
        pending_payouts_mzn: balance.pending_payouts_mzn + payoutAmount,
      });
      setPayoutRequests([data.payout, ...payoutRequests]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao submeter pedido.");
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
          <span className="ka-eyebrow">DIREITOS PATRIMONIAIS & COBRANÇA</span>
          <h1 style={{ fontSize: 28, margin: "6px 0 4px", color: "#075941" }}>
            Extratos & Liquidação de Royalties
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: "#66776b" }}>
            Distribuição de receitas arrecadadas de radiodifusão (RM/TVM), execução pública comercial, streaming e acordos internacionais SOMAS / SAMRO.
          </p>
        </div>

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
          <ArrowUpRight size={18} /> Solicitar Transferência Bancária
        </button>
      </div>

      {message && (
        <div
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
          gridTemplateColumns: "1.3fr 1fr 1fr",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div
          style={{
            background: "#075941",
            color: "#fff",
            borderRadius: 10,
            padding: "24px 28px",
            boxShadow: "0 6px 20px rgba(7, 89, 65, 0.2)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.08em", color: "#ead394" }}>
              Saldo Disponível para Levantamento
            </span>
            <Wallet size={20} color="#ead394" />
          </div>
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: "-0.02em" }}>
            {formatMZN(balance.available_mzn)}
          </div>
          <p style={{ margin: "10px 0 0", fontSize: 11, color: "#c9dec5" }}>
            Liquidável diretamente para o NIB {bankInfo.nib}
          </p>
        </div>

        <div
          style={{
            background: "#fff",
            borderRadius: 10,
            border: "1px solid #dfe6d8",
            padding: "20px 24px",
          }}
        >
          <span style={{ fontSize: 11, color: "#6a7b70", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 6 }}>
            Total Histórico Liquidado
          </span>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#1a2c22" }}>
            {formatMZN(balance.total_paid_mzn)}
          </div>
          <p style={{ margin: "8px 0 0", fontSize: 11, color: "#7a8a7e" }}>
            Transferido para conta bancária
          </p>
        </div>

        <div
          style={{
            background: "#fff",
            borderRadius: 10,
            border: "1px solid #dfe6d8",
            padding: "20px 24px",
          }}
        >
          <span style={{ fontSize: 11, color: "#6a7b70", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 6 }}>
            Conta Bancária Registada
          </span>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#075941", marginBottom: 4 }}>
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

      {/* Pending Payout Requests if any */}
      {payoutRequests.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: "0.06em", color: "#075941", margin: "0 0 10px" }}>
            Pedidos de Transferência Recentes
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {payoutRequests.map((req) => (
              <div
                key={req.id}
                style={{
                  background: "#fff",
                  border: "1px solid #dfe6d8",
                  borderRadius: 6,
                  padding: "12px 18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: 13,
                }}
              >
                <div>
                  <strong>{formatMZN(req.amount)}</strong>
                  <span style={{ color: "#6a7b70", marginLeft: 10, fontSize: 11 }}>
                    Solicitado em {new Date(req.requested_at).toLocaleDateString("pt-MZ")}
                  </span>
                  <div style={{ fontSize: 11, color: "#7a8a7e", marginTop: 2 }}>
                    Destino: NIB {req.nib}
                  </div>
                </div>

                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "3px 10px",
                    borderRadius: 20,
                    fontSize: 11,
                    fontWeight: 600,
                    background: req.status === "paid" ? "#e9f5ec" : "#fbf6e8",
                    color: req.status === "paid" ? "#1b7440" : "#7c5c0c",
                  }}
                >
                  <Clock size={13} /> {req.status === "paid" ? "Transferido" : "Em Processamento Bancário"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Distribution Records Table */}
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

        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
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

      {/* Payout Modal */}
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
                Transferência Bancária de Royalties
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
                O valor solicitado será creditado via transferência interbancária nacional na conta indicada na sua Ficha de Inscrição Oficial.
              </p>

              <div
                style={{
                  background: "#f7faf5",
                  border: "1px solid #dfe6d8",
                  borderRadius: 6,
                  padding: "12px 16px",
                  marginBottom: 16,
                }}
              >
                <div style={{ fontSize: 11, color: "#6a7b70" }}>Dados de Destino:</div>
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

              <label className="ka-field" style={{ marginBottom: 20 }}>
                Valor a Liquidar (MZN) *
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
                  Máximo disponível: {formatMZN(balance.available_mzn)}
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
                  disabled={busy || payoutAmount <= 0}
                  className="button button-primary button-sm"
                >
                  {busy ? <LoaderCircle className="ka-spin" size={16} /> : "Confirmar Transferência"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
