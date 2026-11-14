"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  ShieldCheck,
  AlertCircle,
  FileText,
  FileSignature,
  ArrowUpRight,
  ExternalLink,
  Edit3,
  CheckCircle2,
  Lock,
  Printer,
  ChevronRight,
  Info,
} from "lucide-react";
import type { ArtistMembershipData } from "@/lib/membership";
import { OfficialMembershipForm } from "./official-membership-form";

interface PendingMembershipViewProps {
  membership: Partial<ArtistMembershipData>;
  artistName: string;
  email: string;
  artistId: string;
}

export function PendingMembershipView({
  membership,
  artistName,
  email,
  artistId,
}: PendingMembershipViewProps) {
  const router = useRouter();
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [liveMembership, setLiveMembership] = useState(membership);
  const [justApproved, setJustApproved] = useState(false);

  useEffect(() => {
    setLiveMembership(membership);
  }, [membership]);

  useEffect(() => {
    let active = true;

    async function poll() {
      if (!active || document.visibilityState === "hidden") return;
      try {
        const res = await fetch("/api/artist/membership", {
          cache: "no-store",
          headers: { "Cache-Control": "no-cache" },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data.membership) {
          if (data.membership.status === "approved" && liveMembership.status !== "approved") {
            setJustApproved(true);
            router.refresh();
          } else if (
            data.membership.status !== liveMembership.status ||
            data.membership.review_notes !== liveMembership.review_notes
          ) {
            setLiveMembership(data.membership);
            router.refresh();
          }
        }
      } catch {
        // Non-blocking
      }
    }

    const interval = setInterval(poll, 2000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [liveMembership, router]);

  const isChangesRequested = liveMembership.status === "changes_requested";

  return (
    <div style={{ maxWidth: 880, margin: "0 auto", paddingBottom: 40 }}>
      {justApproved && (
        <div
          style={{
            marginBottom: 28,
            padding: "20px 24px",
            background: "#e8f5ec",
            border: "1.5px solid #208751",
            borderRadius: 10,
            display: "flex",
            alignItems: "center",
            gap: 14,
            boxShadow: "0 6px 18px rgba(7, 89, 65, 0.15)",
          }}
        >
          <ShieldCheck size={32} color="#075941" />
          <div>
            <h2 style={{ fontSize: 18, color: "#075941", margin: "0 0 4px" }}>
              Parabéns! A sua Filiação foi Homologada e Aprovada!
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#17382b" }}>
              A actualizar o seu painel completo em tempo real…
            </p>
          </div>
        </div>
      )}

      {/* Changes Requested Banner */}
      {isChangesRequested && (
        <div
          style={{
            marginBottom: 28,
            padding: "20px 24px",
            background: "#fff9eb",
            border: "1.5px solid #d99a14",
            borderRadius: 10,
            boxShadow: "0 4px 12px rgba(217, 154, 20, 0.08)",
          }}
        >
          <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
            <AlertCircle size={28} color="#b37c09" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <span
                style={{
                  background: "#fef0d2",
                  color: "#8a5800",
                  padding: "3px 8px",
                  borderRadius: 4,
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                Atenção · Alterações Solicitadas
              </span>
              <h2 style={{ fontSize: 18, color: "#593c02", margin: "8px 0 6px" }}>
                A Direcção solicitou correções na sua Ficha de Inscrição
              </h2>
              <p
                style={{
                  fontSize: 13,
                  lineHeight: 1.6,
                  color: "#4f3702",
                  margin: "0 0 16px",
                  whiteSpace: "pre-wrap",
                  background: "#fff",
                  padding: "12px 14px",
                  borderRadius: 6,
                  border: "1px solid #ebd49f",
                }}
              >
                {liveMembership.review_notes || "Por favor, reveja as informações prestadas e os documentos de suporte."}
              </p>
              <Link
                href="/artista/completar-perfil"
                className="button button-primary"
                style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, padding: "8px 18px" }}
              >
                <Edit3 size={15} /> Corrigir e Re-submeter Ficha de Inscrição
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Status Header */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e1e8db",
          borderRadius: 10,
          padding: "28px 30px",
          marginBottom: 24,
          boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: isChangesRequested ? "#fde8e8" : "#e8f4ec",
                color: isChangesRequested ? "#9b1c1c" : "#075941",
                padding: "6px 12px",
                borderRadius: 20,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.05em",
              }}
            >
              {isChangesRequested ? (
                <>
                  <AlertCircle size={14} /> ALTERAÇÕES PENDENTES
                </>
              ) : (
                <>
                  <Clock size={14} /> FICHA SUBMETIDA · A AGUARDAR HOMOLOGAÇÃO
                </>
              )}
            </span>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => setShowPdfModal(true)}
              className="button button-sm button-outline"
              style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Printer size={14} /> Ver Ficha Oficial PDF
            </button>
            <Link
              href="/artista/completar-perfil"
              className="button button-sm button-outline"
              style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Edit3 size={14} /> Actualizar Dados
            </Link>
          </div>
        </div>

        <h1 style={{ fontSize: "clamp(24px, 3vw, 32px)", fontWeight: 600, color: "#142c22", margin: "0 0 10px" }}>
          Olá, {liveMembership.first_name || artistName}
        </h1>
        <p style={{ fontSize: 14, color: "#58695d", lineHeight: 1.6, margin: 0, maxWidth: 680 }}>
          {isChangesRequested
            ? "A sua candidatura foi revista pela comissão da KAYALAMI e necessita de pequenos ajustes para poder ser homologada. Consulte a nota acima e atualize a sua ficha."
            : "A sua Ficha de Inscrição Oficial foi submetida com sucesso e está a ser avaliada pela Direcção e Comissão de Repertório da KAYALAMI. O seu painel completo de artista (portefólio de obras, perfil público e serviços) será desbloqueado assim que a sua filiação for homologada pelo Administrador."}
        </p>

        {/* Feature Lock Notice */}
        <div
          style={{
            marginTop: 20,
            padding: "12px 16px",
            background: "#f7f9f4",
            border: "1px dashed #cdd8c5",
            borderRadius: 6,
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontSize: 12,
            color: "#4a5a4e",
          }}
        >
          <Lock size={18} color="#075941" style={{ flexShrink: 0 }} />
          <span>
            <strong>Acesso condicionado:</strong> As restantes opções do menu (Perfil, Portefólio, Propostas e Extratos) estão temporariamente bloqueadas até à homologação da sua filiação.
          </span>
        </div>
      </div>

      {/* Summary of Submitted Membership Details */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e1e8db",
          borderRadius: 10,
          padding: "24px 28px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
        }}
      >
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#075941", display: "block", marginBottom: 6 }}>
          REGISTO OFICIAL DE MEMBRO
        </span>
        <h2 style={{ fontSize: 18, color: "#17382b", margin: "0 0 18px" }}>
          Resumo dos Dados Submetidos
        </h2>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
          <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
            <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Nome Civil Completo</span>
            <strong style={{ fontSize: 13, color: "#17382b" }}>
              {liveMembership.title} {liveMembership.first_name} {liveMembership.middle_name} {liveMembership.last_name}
            </strong>
          </div>

          <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
            <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Nome Artístico / Pseudónimo</span>
            <strong style={{ fontSize: 13, color: "#075941" }}>{liveMembership.stage_name || "—"}</strong>
          </div>

          <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
            <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>NUIT (Contribuinte)</span>
            <strong style={{ fontSize: 13, color: "#17382b", fontFamily: "monospace" }}>{liveMembership.nuit || "—"}</strong>
          </div>

          <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
            <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Documento de Identificação</span>
            <strong style={{ fontSize: 13, color: "#17382b" }}>
              {liveMembership.id_type?.toUpperCase()} nº {liveMembership.id_number || "—"}
            </strong>
          </div>

          <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
            <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Modalidade de Membro</span>
            <strong style={{ fontSize: 13, color: "#17382b" }}>
              {liveMembership.member_type === "publisher" ? "Editor / Produtor (Publisher)" : "Compositor / Autor (Writer)"}
            </strong>
          </div>

          <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
            <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Território de Representação</span>
            <strong style={{ fontSize: 13, color: "#17382b" }}>
              {liveMembership.territory === "mocambique" ? "Moçambique" : "Mundial (Todos os países)"}
            </strong>
          </div>

          <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
            <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>Banco para Royalties</span>
            <strong style={{ fontSize: 13, color: "#17382b" }}>{liveMembership.bank_name || "—"}</strong>
          </div>

          <div style={{ background: "#f8faf5", padding: "12px 14px", borderRadius: 6, border: "1px solid #e7ede2" }}>
            <span style={{ fontSize: 11, color: "#697b6f", display: "block", marginBottom: 3 }}>NIB / Conta</span>
            <strong style={{ fontSize: 13, color: "#17382b", fontFamily: "monospace" }}>{liveMembership.nib || liveMembership.account_number || "—"}</strong>
          </div>
        </div>

        {/* Uploaded Documents Status */}
        <div style={{ marginTop: 20, paddingTop: 18, borderTop: "1px solid #eaefe5" }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#17382b", display: "block", marginBottom: 10 }}>
            Documentos Anexados para Homologação:
          </span>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: "#f8faf5", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <div>
                <span style={{ fontSize: 12, fontWeight: 600, color: "#22392c", display: "block" }}>Fotocópia de B.I. / Passaporte</span>
                <small style={{ fontSize: 11, color: liveMembership.id_document_url ? "#2d6323" : "#a92f29" }}>
                  {liveMembership.id_document_url ? "✓ Ficheiro anexado" : "✗ Pendente"}
                </small>
              </div>
              {liveMembership.id_document_url && (
                <a
                  href={liveMembership.id_document_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="button button-sm button-outline"
                  style={{ fontSize: 11, padding: "4px 8px", minHeight: 28 }}
                >
                  <ExternalLink size={12} /> Ver Ficheiro
                </a>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: "#f8faf5", borderRadius: 6, border: "1px solid #e7ede2" }}>
              <div>
                <span style={{ fontSize: 12, fontWeight: 600, color: "#22392c", display: "block" }}>Comprovativo Bancário (NIB)</span>
                <small style={{ fontSize: 11, color: liveMembership.bank_proof_url ? "#2d6323" : "#a92f29" }}>
                  {liveMembership.bank_proof_url ? "✓ Ficheiro anexado" : "✗ Pendente"}
                </small>
              </div>
              {liveMembership.bank_proof_url && (
                <a
                  href={liveMembership.bank_proof_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="button button-sm button-outline"
                  style={{ fontSize: 11, padding: "4px 8px", minHeight: 28 }}
                >
                  <ExternalLink size={12} /> Ver Ficheiro
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Official KAYALAMI PDF Modal */}
      {showPdfModal && (
        <div
          className="ka-modal-overlay ka-print-wrapper ka-membership-modal-overlay"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0, 0, 0, 0.7)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            padding: "24px 16px",
            overflowY: "auto",
          }}
          onClick={() => setShowPdfModal(false)}
        >
          <div
            className="ka-modal-content ka-print-modal-content ka-membership-modal-content"
            style={{
              background: "#fff",
              borderRadius: "8px",
              width: "100%",
              maxWidth: "920px",
              padding: "24px",
              position: "relative",
              boxShadow: "0 12px 40px rgba(0,0,0,0.3)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="no-print"
              onClick={() => setShowPdfModal(false)}
              style={{
                position: "absolute",
                top: 16,
                right: 16,
                background: "#f1f4ee",
                border: 0,
                borderRadius: "50%",
                width: 36,
                height: 36,
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
              title="Fechar"
            >
              ✕
            </button>

            <OfficialMembershipForm
              membership={membership}
              email={email}
              memberId={artistId}
              issuedAt={membership.submitted_at || new Date().toISOString()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
