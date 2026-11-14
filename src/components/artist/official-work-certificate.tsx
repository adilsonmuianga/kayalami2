"use client";

import React from "react";
import {
  Printer,
  X,
  ShieldCheck,
  Music,
  CheckCircle2,
  Calendar,
  Building,
  User,
  Hash,
} from "lucide-react";
import "./official-statement.css";
import type { MusicalWorkMetadata } from "@/lib/musical-works";
import { formatMZN, generateWorkRegistrationCode } from "@/lib/musical-works";
import { InstitutionalQrCode } from "@/components/common/institutional-qr-code";
import { KAYALAMI_OFFICIAL_LOGO_BASE64 } from "@/lib/logo-data";

interface OfficialWorkCertificateProps {
  work: MusicalWorkMetadata;
  artistName: string;
  onClose?: () => void;
}

export function OfficialWorkCertificate({
  work,
  artistName,
  onClose,
}: OfficialWorkCertificateProps) {
  const issueDate = work.registered_at
    ? new Date(work.registered_at).toLocaleDateString("pt-MZ", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : new Date().toLocaleDateString("pt-MZ", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });

  const regCode =
    work.registration_code ||
    (work.id ? generateWorkRegistrationCode(work.id) : `KYL-OBR-${new Date().getFullYear()}-0001`);
  const verificationUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/verificar?codigo=${encodeURIComponent(regCode)}`
      : `https://kayalami.vercel.app/verificar?codigo=${encodeURIComponent(regCode)}`;

  return (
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
        padding: "20px",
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
          display: "flex",
          flexDirection: "column",
          maxHeight: "92vh",
        }}
      >
        {/* Top Control Bar (Hidden on Print) */}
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
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600 }}>
            <ShieldCheck size={18} color="#ead394" />
            <span>Certificado Oficial de Obra Musical · KAYALAMI</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 14px",
                background: "#ead394",
                color: "#163124",
                border: "none",
                borderRadius: 4,
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Printer size={15} /> Imprimir / PDF
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#fff",
                  cursor: "pointer",
                  padding: 4,
                }}
              >
                <X size={20} />
              </button>
            )}
          </div>
        </div>

        {/* Printable Certificate Sheet */}
        <div
          className="ka-printable-document"
          id="official-work-certificate-document"
          style={{
            padding: "40px 48px",
            overflowY: "auto",
            background: "#fff",
            fontFamily: "var(--font-body), Arial, sans-serif",
            color: "#1c2922",
            lineHeight: 1.5,
          }}
        >
          {/* Header */}
          <div
            className="ka-doc-header"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "2px solid #075941",
              paddingBottom: 20,
              marginBottom: 24,
            }}
          >
            <div className="ka-doc-brand" style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <img
                src={KAYALAMI_OFFICIAL_LOGO_BASE64}
                alt="KAYALAMI - Associação de Artistas de Moçambique"
                width={180}
                height={58}
                style={{ objectFit: "contain", height: 58, width: "auto" }}
                loading="eager"
                decoding="sync"
              />
              <div>
                <p
                  className="ka-doc-inst-title"
                  style={{
                    fontSize: 12,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: "#075941",
                    fontWeight: 800,
                    margin: 0,
                  }}
                >
                  KAYALAMI · Moçambique
                </p>
                <p
                  style={{
                    fontSize: 10,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    color: "#2c3e35",
                    fontWeight: 700,
                    margin: "2px 0 0",
                  }}
                >
                  Sociedade de Gestão Colectiva e Protecção de Direitos Musicais
                </p>
                <p style={{ fontSize: 9, color: "#697d73", margin: "2px 0 0" }}>
                  Av. Mao Tsé Tung, Maputo · Registo Geral de Obras Protegidas
                </p>
              </div>
            </div>

            <div style={{ textAlign: "right" }}>
              <div
                style={{
                  display: "inline-block",
                  padding: "4px 10px",
                  background: "#eaf3e7",
                  border: "1px solid #c7dec2",
                  borderRadius: 4,
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#075941",
                  fontFamily: "monospace",
                }}
              >
                Nº REGISTO: {regCode}
              </div>
              <p style={{ fontSize: 11, color: "#6c7b70", margin: "4px 0 0" }}>
                Moçambique · Maputo
              </p>
            </div>
          </div>

          {/* Certificate Title */}
          <div style={{ textAlign: "center", margin: "20px 0 28px" }}>
            <h1
              style={{
                fontSize: 24,
                color: "#075941",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                margin: "0 0 6px",
                fontWeight: 700,
              }}
            >
              Certidão Oficial de Registo de Obra Musical
            </h1>
            <p style={{ fontSize: 12, color: "#5d6d62", margin: 0, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Declaração de Repertório e Titularidade de Direitos de Autor e Conexos
            </p>
          </div>

          {/* Certificate Main Text */}
          <div style={{ fontSize: 13, color: "#2b3b32", marginBottom: 24, lineHeight: 1.7 }}>
            <p style={{ margin: "0 0 12px" }}>
              Certifica-se, nos termos da Lei dos Direitos de Autor de Moçambique e dos regulamentos da Associação
              KAYALAMI, que a obra musical abaixo identificada encontra-se
              devidamente inscrita, catalogada e homologada no Catálogo Geral de Obras Protegidas.
            </p>
          </div>

          {/* Work Summary Box */}
          <div
            style={{
              background: "#f8faf6",
              border: "1px solid #dfe6d8",
              borderRadius: 8,
              padding: "18px 22px",
              marginBottom: 24,
              display: "grid",
              gridTemplateColumns: "1.2fr 1fr",
              gap: 16,
            }}
          >
            <div>
              <span style={{ fontSize: 11, color: "#6f7e73", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Título Oficial da Obra
              </span>
              <h2 style={{ fontSize: 20, color: "#075941", margin: "2px 0 6px", fontWeight: 700 }}>
                {work.title}
              </h2>
              {work.alternative_title && (
                <p style={{ fontSize: 12, color: "#54665a", margin: 0, fontStyle: "italic" }}>
                  Subtítulo / Alt: {work.alternative_title}
                </p>
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: 12 }}>
              <div>
                <span style={{ color: "#6f7e73", display: "block", fontSize: 10 }}>Gênero Musical</span>
                <strong style={{ color: "#1c2b22" }}>{work.genre}</strong>
              </div>
              <div>
                <span style={{ color: "#6f7e73", display: "block", fontSize: 10 }}>Duração</span>
                <strong style={{ color: "#1c2b22" }}>{work.duration || "03:30"} min</strong>
              </div>
              <div>
                <span style={{ color: "#6f7e73", display: "block", fontSize: 10 }}>Ano de Criação</span>
                <strong style={{ color: "#1c2b22" }}>{work.creation_year}</strong>
              </div>
              <div>
                <span style={{ color: "#6f7e73", display: "block", fontSize: 10 }}>ISWC / ISRC</span>
                <strong style={{ color: "#1c2b22", fontFamily: "monospace" }}>
                  {work.iswc || work.isrc || "Em Atribuição"}
                </strong>
              </div>
            </div>
          </div>

          {/* Split Sheet (Distribution of Shares) */}
          <div style={{ marginBottom: 24 }}>
            <h3
              style={{
                fontSize: 13,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: "#075941",
                margin: "0 0 10px",
                borderBottom: "1px solid #e1e8db",
                paddingBottom: 4,
              }}
            >
              Divisão Oficial de Titularidade (Split Sheet 100%)
            </h3>

            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 12,
                textAlign: "left",
              }}
            >
              <thead>
                <tr style={{ background: "#edf3ea", color: "#163124" }}>
                  <th style={{ padding: "8px 12px", border: "1px solid #d9e2d6" }}>Titular / Criador</th>
                  <th style={{ padding: "8px 12px", border: "1px solid #d9e2d6" }}>Função / Categoria</th>
                  <th style={{ padding: "8px 12px", border: "1px solid #d9e2d6" }}>Sociedade / CAE</th>
                  <th style={{ padding: "8px 12px", border: "1px solid #d9e2d6", textAlign: "right" }}>Quota (%)</th>
                </tr>
              </thead>
              <tbody>
                {work.splits.map((s, idx) => (
                  <tr key={idx} style={{ borderBottom: "1px solid #e5ede3" }}>
                    <td style={{ padding: "8px 12px", border: "1px solid #e5ede3", fontWeight: 600 }}>
                      {s.name}
                    </td>
                    <td style={{ padding: "8px 12px", border: "1px solid #e5ede3", color: "#485b50" }}>
                      {s.role === "author"
                        ? "Letrista (Lyrics / Author)"
                        : s.role === "composer"
                        ? "Compositor (Music / Composer)"
                        : s.role === "arranger"
                        ? "Arranjador Musical"
                        : "Editora (Publisher)"}
                    </td>
                    <td style={{ padding: "8px 12px", border: "1px solid #e5ede3", color: "#485b50" }}>
                      {s.society || "KAYALAMI"} {s.ipi_number ? `· ${s.ipi_number}` : ""}
                    </td>
                    <td
                      style={{
                        padding: "8px 12px",
                        border: "1px solid #e5ede3",
                        textAlign: "right",
                        fontWeight: 700,
                        color: "#075941",
                      }}
                    >
                      {s.share_percentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Technical Sheet / Performers */}
          <div style={{ marginBottom: 28 }}>
            <h3
              style={{
                fontSize: 13,
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: "#075941",
                margin: "0 0 10px",
                borderBottom: "1px solid #e1e8db",
                paddingBottom: 4,
              }}
            >
              Ficha Técnica de Gravação & Executantes (Direitos Conexos)
            </h3>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
                fontSize: 12,
                background: "#fbfcf9",
                padding: "12px 16px",
                borderRadius: 6,
                border: "1px solid #e8ede3",
              }}
            >
              <div>
                <span style={{ color: "#6f7e73" }}>Artista / Intérprete Principal:</span>{" "}
                <strong>{work.main_artist || artistName}</strong>
              </div>
              <div>
                <span style={{ color: "#6f7e73" }}>Produtor Musical / Beatmaker:</span>{" "}
                <strong>{work.producer || "KAYALAMI Studio"}</strong>
              </div>
              {work.featured_artists && (
                <div>
                  <span style={{ color: "#6f7e73" }}>Participações (Feat.):</span>{" "}
                  <strong>{work.featured_artists}</strong>
                </div>
              )}
              {work.recording_studio && (
                <div>
                  <span style={{ color: "#6f7e73" }}>Estúdio de Captação:</span>{" "}
                  <strong>{work.recording_studio}</strong>
                </div>
              )}
            </div>

            {work.musicians && work.musicians.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <span style={{ fontSize: 11, color: "#6f7e73", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 700, display: "block", marginBottom: 6 }}>
                  Músicos Executantes & Instrumentistas de Sessão:
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {work.musicians.map((m) => (
                    <span
                      key={m.id}
                      style={{
                        fontSize: 11,
                        background: "#edf5ea",
                        border: "1px solid #c9dec5",
                        borderRadius: 4,
                        padding: "3px 8px",
                        color: "#163124",
                      }}
                    >
                      <strong>{m.name}</strong> ({m.instrument}){m.is_guest ? " · Convidado" : ""}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Lyrics / Registered Poetry Section */}
          {work.lyrics_text && work.lyrics_text.trim().length > 0 && (
            <div className="ka-doc-section" style={{ marginBottom: 28 }}>
              <h3
                style={{
                  fontSize: 13,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "#075941",
                  margin: "0 0 10px",
                  borderBottom: "1px solid #e1e8db",
                  paddingBottom: 4,
                }}
              >
                Letra Oficial Catalogada / Registo Poético
              </h3>
              <div
                style={{
                  fontSize: 11,
                  fontFamily: "monospace",
                  whiteSpace: "pre-wrap",
                  background: "#fbfcf9",
                  border: "1px solid #e5ede0",
                  borderRadius: 6,
                  padding: "12px 16px",
                  lineHeight: 1.6,
                  color: "#28382f",
                }}
              >
                {work.lyrics_text}
              </div>
            </div>
          )}

          {/* Signatures & Seal */}
          <div
            className="ka-doc-footer"
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              paddingTop: 20,
              borderTop: "1px solid #d9e2d6",
              marginTop: 30,
            }}
          >
            <div style={{ textAlign: "center", width: 220 }}>
              <div style={{ height: 40, borderBottom: "1px solid #163124", marginBottom: 6 }} />
              <span style={{ fontSize: 11, color: "#163124", fontWeight: 700, display: "block" }}>
                {artistName}
              </span>
              <small style={{ fontSize: 10, color: "#697b6f" }}>Assinatura do Autor / Titular</small>
            </div>

            <div style={{ textAlign: "center", padding: "0 10px" }}>
              <InstitutionalQrCode
                url={verificationUrl}
                size={82}
                label="Verificar Obra"
              />
              <small style={{ fontSize: 9, color: "#697b6f", display: "block", marginTop: 2 }}>
                Autenticado via QR Central
              </small>
            </div>

            <div style={{ textAlign: "center", width: 220 }}>
              <div style={{ height: 40, borderBottom: "1px solid #163124", marginBottom: 6 }} />
              <span style={{ fontSize: 11, color: "#163124", fontWeight: 700, display: "block" }}>
                Direcção de Documentação & Registo
              </span>
              <small style={{ fontSize: 10, color: "#697b6f" }}>
                KAYALAMI · Data: {issueDate}
              </small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
