"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  Printer,
  ExternalLink,
  ArrowLeft,
  Calendar,
  Building,
  User,
  CreditCard,
  FileText,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import type { ArtistMembershipData } from "@/lib/membership";
import { OfficialMembershipForm } from "./official-membership-form";

interface ApprovedMembershipViewProps {
  membership: Partial<ArtistMembershipData>;
  artistName: string;
  email: string;
  artistId: string;
}

export function ApprovedMembershipView({
  membership,
  artistName,
  email,
  artistId,
}: ApprovedMembershipViewProps) {
  const [showPdfModal, setShowPdfModal] = useState(false);

  const approvalDate = membership.approved_at
    ? new Date(membership.approved_at).toLocaleDateString("pt-MZ", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "Homologado";

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", paddingBottom: 50 }}>
      {/* Top Navigation Row */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <Link
          href="/artista"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 13,
            color: "#075941",
            fontWeight: 600,
          }}
        >
          <ArrowLeft size={16} /> Voltar ao Painel do Artista
        </Link>

        <button
          type="button"
          onClick={() => setShowPdfModal(true)}
          className="button button-sm button-primary"
          style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
        >
          <Printer size={15} /> Visualizar / Imprimir Ficha Oficial PDF
        </button>
      </div>

      {/* Main Locked Banner */}
      <div
        style={{
          background: "linear-gradient(135deg, #075941 0%, #0d4a37 100%)",
          color: "#fff",
          borderRadius: 12,
          padding: "28px 32px",
          boxShadow: "0 8px 24px rgba(7, 89, 65, 0.2)",
          marginBottom: 28,
          display: "flex",
          alignItems: "flex-start",
          gap: 20,
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            background: "rgba(234, 211, 148, 0.2)",
            border: "1.5px solid #ead394",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            color: "#ead394",
          }}
        >
          <ShieldCheck size={32} />
        </div>

        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 6 }}>
            <h1 style={{ fontSize: "clamp(20px, 2.5vw, 24px)", margin: 0, color: "#fff", fontWeight: 700 }}>
              Ficha de Inscrição Homologada & Protegida
            </h1>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "3px 10px",
                borderRadius: 20,
                background: "rgba(255, 255, 255, 0.15)",
                color: "#ead394",
                fontSize: 11,
                fontWeight: 600,
                border: "1px solid rgba(234, 211, 148, 0.4)",
              }}
            >
              <Lock size={12} /> Bloqueada para Alterações Directas
            </span>
          </div>

          <p style={{ margin: "0 0 14px", fontSize: 13, lineHeight: 1.6, color: "#d9e8de", maxWidth: 720 }}>
            A sua inscrição como membro oficial da KAYALAMI foi <strong>aprovada e homologada pela administração</strong>.
            Por razões estatutárias, fiscais e de segurança jurídica dos direitos de autor, a ficha de inscrição encontra-se bloqueada contra edições directas.
          </p>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 12px",
              background: "rgba(0, 0, 0, 0.2)",
              borderRadius: 6,
              fontSize: 12,
              color: "#c9dec5",
            }}
          >
            <HelpCircle size={15} color="#ead394" />
            <span>
              <strong>Necessita de alterar algum dado?</strong> A ficha só poderá ser editada caso a administração solicite uma actualização ou revisão técnica.
            </span>
          </div>
        </div>
      </div>

      {/* Read-Only Summary Cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {/* SECTION 1: Civil Identity */}
        <div
          style={{
            background: "#fff",
            borderRadius: 10,
            border: "1px solid #dfe6d8",
            padding: "24px 28px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div>
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#075941", display: "block" }}>
                01 / DADOS CIVIS & DE IDENTIFICAÇÃO
              </span>
              <h2 style={{ fontSize: 18, color: "#163124", margin: "2px 0 0", fontWeight: 700 }}>
                Identificação Pessoal do Membro
              </h2>
            </div>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, color: "#197a44", fontWeight: 600 }}>
              <CheckCircle2 size={14} /> Dados Verificados
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Nome Civil Completo</span>
              <strong style={{ fontSize: 13, color: "#17382b" }}>
                {membership.title} {membership.first_name} {membership.middle_name} {membership.last_name}
              </strong>
            </div>

            <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Nome Artístico / Pseudónimo</span>
              <strong style={{ fontSize: 13, color: "#075941" }}>{membership.stage_name || artistName}</strong>
            </div>

            <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>NUIT (Contribuinte)</span>
              <strong style={{ fontSize: 13, color: "#17382b", fontFamily: "monospace" }}>{membership.nuit || "—"}</strong>
            </div>

            <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Documento de Identificação</span>
              <strong style={{ fontSize: 13, color: "#17382b" }}>
                {membership.id_type?.toUpperCase()} nº {membership.id_number || "—"}
              </strong>
            </div>

            <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Data de Nascimento</span>
              <strong style={{ fontSize: 13, color: "#17382b" }}>{membership.date_of_birth || "—"}</strong>
            </div>

            <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Nacionalidade</span>
              <strong style={{ fontSize: 13, color: "#17382b" }}>{membership.nationality || "Moçambicana"}</strong>
            </div>

            <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Contacto Telefónico</span>
              <strong style={{ fontSize: 13, color: "#17382b" }}>{membership.phone || "—"}</strong>
            </div>

            <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Localização / Província</span>
              <strong style={{ fontSize: 13, color: "#17382b" }}>{membership.city}, {membership.province}</strong>
            </div>
          </div>
        </div>

        {/* SECTION 2: Professional & Rights Categories */}
        <div
          style={{
            background: "#fff",
            borderRadius: 10,
            border: "1px solid #dfe6d8",
            padding: "24px 28px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
          }}
        >
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#075941", display: "block", marginBottom: 4 }}>
            02 / CATEGORIA PROFISSIONAL & DIREITOS
          </span>
          <h2 style={{ fontSize: 18, color: "#163124", margin: "0 0 16px", fontWeight: 700 }}>
            Atribuição e Titularidade Musical
          </h2>

          <div style={{ marginBottom: 14 }}>
            <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 6 }}>
              Categorias Profissionais em que atua:
            </span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {(membership.professional_categories && membership.professional_categories.length > 0
                ? membership.professional_categories
                : ["Compositor", "Letrista"]
              ).map((cat, idx) => (
                <span
                  key={idx}
                  style={{
                    padding: "4px 12px",
                    background: "#eaf5ec",
                    border: "1px solid #c1e2ca",
                    borderRadius: 20,
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#075941",
                  }}
                >
                  ✓ {cat}
                </span>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 16 }}>
            <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Modalidade de Inscrição</span>
              <strong style={{ fontSize: 13, color: "#17382b" }}>
                {membership.member_type === "publisher" ? "Editor / Produtor (Publisher)" : "Compositor / Autor (Writer)"}
              </strong>
            </div>

            <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Território de Mandato</span>
              <strong style={{ fontSize: 13, color: "#17382b" }}>
                {membership.territory === "mocambique" ? "Moçambique" : "Mundial (Todos os países)"}
              </strong>
            </div>
          </div>
        </div>

        {/* SECTION 3: Banking Details for Royalties */}
        <div
          style={{
            background: "#fff",
            borderRadius: 10,
            border: "1px solid #dfe6d8",
            padding: "24px 28px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div>
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#075941", display: "block" }}>
                03 / DADOS BANCÁRIOS CONFIDENCIAIS
              </span>
              <h2 style={{ fontSize: 18, color: "#163124", margin: "2px 0 0", fontWeight: 700 }}>
                Conta para Pagamento de Royalties
              </h2>
            </div>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, color: "#075941", fontWeight: 600 }}>
              <Lock size={13} /> Dados Protegidos
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Instituição Bancária</span>
              <strong style={{ fontSize: 13, color: "#075941" }}>{membership.bank_name || "—"}</strong>
            </div>

            <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Titular da Conta</span>
              <strong style={{ fontSize: 13, color: "#17382b" }}>{membership.account_holder || artistName}</strong>
            </div>

            <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>NIB / Conta Bancária</span>
              <strong style={{ fontSize: 13, color: "#17382b", fontFamily: "monospace" }}>
                {membership.nib || membership.account_number || "—"}
              </strong>
            </div>

            <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>IBAN / SWIFT</span>
              <strong style={{ fontSize: 13, color: "#17382b", fontFamily: "monospace" }}>
                {membership.iban || membership.swift_bic || "—"}
              </strong>
            </div>

            {membership.mobile_wallet_number && (
              <div style={{ background: "#f0f8f3", padding: "12px 14px", borderRadius: 6, border: "1px solid #cce8d5", gridColumn: "1 / -1" }}>
                <span style={{ fontSize: 11, color: "#075941", display: "block", marginBottom: 3, fontWeight: 700 }}>
                  Carteira Móvel Nacional Homologada ({membership.mobile_wallet_provider === "mpesa" ? "Vodacom M-Pesa" : "Movitel E-Mola"})
                </span>
                <strong style={{ fontSize: 13, color: "#075941", fontFamily: "monospace" }}>
                  {membership.mobile_wallet_number}
                </strong>
                {membership.mobile_wallet_holder && (
                  <span style={{ fontSize: 11, color: "#54685c", marginLeft: 8 }}>
                    (Titular: {membership.mobile_wallet_holder})
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* SECTION 4: Attached Verification Documents */}
        <div
          style={{
            background: "#fff",
            borderRadius: 10,
            border: "1px solid #dfe6d8",
            padding: "24px 28px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
          }}
        >
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#075941", display: "block", marginBottom: 4 }}>
            04 / DOCUMENTOS DE SUPORTE
          </span>
          <h2 style={{ fontSize: 18, color: "#163124", margin: "0 0 16px", fontWeight: 700 }}>
            Comprovativos Homologados
          </h2>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 18px",
                background: "#f8faf5",
                borderRadius: 8,
                border: "1px solid #e1e8db",
              }}
            >
              <div>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#192c21", display: "block" }}>
                  Fotocópia de B.I. / Passaporte
                </span>
                <span style={{ fontSize: 11, color: "#227744", fontWeight: 600 }}>✓ Documento Homologado</span>
              </div>
              {membership.id_document_url && (
                <a
                  href={membership.id_document_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="button button-sm button-outline"
                  style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11 }}
                >
                  Consultar <ExternalLink size={12} />
                </a>
              )}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 18px",
                background: "#f8faf5",
                borderRadius: 8,
                border: "1px solid #e1e8db",
              }}
            >
              <div>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#192c21", display: "block" }}>
                  Comprovativo Bancário (NIB)
                </span>
                <span style={{ fontSize: 11, color: "#227744", fontWeight: 600 }}>✓ Comprovativo Homologado</span>
              </div>
              {membership.bank_proof_url && (
                <a
                  href={membership.bank_proof_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="button button-sm button-outline"
                  style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11 }}
                >
                  Consultar <ExternalLink size={12} />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Official PDF Modal */}
      {showPdfModal && (
        <div
          className="ka-modal-overlay ka-print-wrapper ka-membership-modal-overlay"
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
            className="ka-modal-content ka-print-modal-content ka-membership-modal-content"
            style={{
              width: "100%",
              maxWidth: 860,
              background: "#fff",
              borderRadius: 12,
              boxShadow: "0 25px 60px rgba(0,0,0,0.35)",
              overflow: "hidden",
              maxHeight: "92vh",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              className="no-print"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 24px",
                background: "#075941",
                color: "#fff",
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 600 }}>
                Ficha Oficial de Inscrição Homologada · KAYALAMI
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="button button-sm button-secondary"
                  style={{ fontSize: 11, padding: "5px 12px" }}
                >
                  <Printer size={14} /> Imprimir / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setShowPdfModal(false)}
                  style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", fontSize: 16 }}
                >
                  ✕
                </button>
              </div>
            </div>

            <div style={{ padding: "30px", overflowY: "auto" }}>
              <OfficialMembershipForm
                membership={membership}
                email={email}
                memberId={artistId}
                issuedAt={membership.approved_at || membership.updated_at || new Date().toISOString()}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
