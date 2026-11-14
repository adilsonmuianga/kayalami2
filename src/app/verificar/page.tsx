import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Search,
  FileCheck,
  Music,
  User,
  Calendar,
  Building,
  ArrowLeft,
  Printer,
  ExternalLink,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { parseWorkMetadata, generateWorkRegistrationCode } from "@/lib/musical-works";
import { generateMemberRef, generateTaxStatementRef } from "@/lib/membership";
import { InstitutionalQrCode } from "@/components/common/institutional-qr-code";

export const metadata = {
  title: "Portal Público de Verificação & Autenticidade | KAYALAMI",
  description:
    "Verificação pública em tempo real de certidões de obras musicais e fichas de membros da KAYALAMI Moçambique.",
};

export default async function PublicVerificationPage({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string }>;
}) {
  const { codigo = "" } = await searchParams;
  const cleanCode = codigo.trim().toUpperCase();

  let verifiedWork: any = null;
  let verifiedMember: any = null;
  let isSearched = cleanCode.length > 0;
  let notFound = false;

  if (cleanCode) {
    const supabase = await createClient();

    // 1. Check if it's a work code or ID
    const isWorkQuery = cleanCode.startsWith("KYL-OBR") || cleanCode.includes("OBR");

    // Try finding in artist_works
    const { data: allWorks } = await supabase
      .from("artist_works")
      .select("id, title, description, created_at, is_approved, artist:artists(id, name, slug)")
      .order("created_at", { ascending: false });

    if (allWorks && allWorks.length > 0) {
      for (const row of allWorks) {
        const meta = parseWorkMetadata(row.description);
        const dynamicCode = generateWorkRegistrationCode(row.id);
        const legacyCode = `KYL-OBR-${row.id.slice(0, 8).toUpperCase()}`;
        const storedCode = meta?.registration_code?.toUpperCase();

        const cleanRowId = row.id.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
        const rowToken = cleanRowId.length >= 10 ? `${cleanRowId.slice(0, 4)}${cleanRowId.slice(-6)}` : cleanRowId.slice(0, 8);

        const isMatch =
          (storedCode && cleanCode === storedCode) ||
          cleanCode === dynamicCode ||
          cleanCode === legacyCode ||
          cleanCode === row.id.toUpperCase() ||
          cleanCode.replace(/[^a-zA-Z0-9]/g, "") === cleanRowId ||
          (cleanCode.startsWith("KYL-OBR") && (cleanCode.endsWith(rowToken) || cleanCode.includes(rowToken)));

        if (isMatch) {
          const artistObj = row.artist as any;
          verifiedWork = {
            id: row.id,
            title: meta?.title || row.title,
            main_artist: meta?.main_artist || artistObj?.name || "Artista KAYALAMI",
            registration_code: storedCode || dynamicCode,
            iswc: meta?.iswc || "Em atribuição",
            isrc: meta?.isrc || "—",
            genre: meta?.genre || "Música Moçambicana",
            recording_year: meta?.creation_year || new Date(row.created_at).getFullYear(),
            is_approved: row.is_approved,
            created_at: row.created_at,
            splits: meta?.splits || [],
            producer: meta?.producer,
          };
          break;
        }
      }
    }

    // 2. If no work matched, check if it's a membership code, artist ID, or artist name/slug
    if (!verifiedWork) {
      const { data: allArtists } = await supabase
        .from("artists")
        .select("id, name, slug, specialty, status, created_at, owner_id")
        .order("created_at", { ascending: true }); // Original artist accounts first

      if (allArtists) {
        const loadArtistRecord = async (art: any) => {
          const { data: priv } = await supabase
            .from("artist_private_details")
            .select("membership_notes")
            .eq("artist_id", art.id)
            .maybeSingle();

          let memberData: any = {};
          if (priv?.membership_notes) {
            try {
              memberData = JSON.parse(priv.membership_notes);
            } catch {
              // ignore
            }
          }

          return {
            id: art.id,
            member_ref: generateMemberRef(art.id, new Date(art.created_at).getFullYear()),
            stage_name: art.name,
            full_name: memberData?.first_name
              ? `${memberData.first_name} ${memberData.last_name || ""}`.trim()
              : art.name,
            member_type: memberData?.member_type === "publisher" ? "Editor / Publisher" : "Autor / Compositor Musical",
            status: memberData?.status || (art.status === "published" ? "approved" : "under_review"),
            created_at: art.created_at,
            territory: memberData?.territory === "mocambique" ? "Moçambique" : "Mundial",
          };
        };

        // PASS 1: Exact unique match (token, full UUID, slug, name, or full reference)
        for (const art of allArtists) {
          const cleanArtId = art.id.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
          const artToken = cleanArtId.length >= 10 ? `${cleanArtId.slice(0, 4)}${cleanArtId.slice(-6)}` : cleanArtId.slice(0, 8);
          const modernMemRef = generateMemberRef(art.id, new Date(art.created_at).getFullYear());
          const modernAtRef = generateTaxStatementRef(art.id, new Date().getFullYear());

          const isDirectMatch =
            cleanCode === art.id.toUpperCase() ||
            cleanCode.replace(/[^a-zA-Z0-9]/g, "") === cleanArtId ||
            cleanCode === modernMemRef ||
            cleanCode === modernAtRef ||
            cleanCode.startsWith(`KYL-MEM-${artToken}`) ||
            cleanCode.startsWith(`KYL-AT-${artToken}`) ||
            cleanCode.startsWith(`KYL-FISC-${artToken}`) ||
            cleanCode === art.name.toUpperCase() ||
            cleanCode === art.slug.toUpperCase();

          if (isDirectMatch) {
            verifiedMember = await loadArtistRecord(art);
            break;
          }
        }

        // PASS 2: Legacy fallback prefix (e.g. KYL-MEM-B0000000-2026)
        if (!verifiedMember) {
          for (const art of allArtists) {
            const legacyPrefix = `KYL-MEM-${art.id.slice(0, 8).toUpperCase()}`;
            const legacyAtPrefix = `KYL-AT-${art.id.slice(0, 8).toUpperCase()}`;
            const legacyFiscPrefix = `KYL-FISC-${art.id.slice(0, 8).toUpperCase()}`;

            if (
              cleanCode.startsWith(legacyPrefix) ||
              cleanCode.startsWith(legacyAtPrefix) ||
              cleanCode.startsWith(legacyFiscPrefix)
            ) {
              verifiedMember = await loadArtistRecord(art);
              break;
            }
          }
        }
      }
    }

    if (!verifiedWork && !verifiedMember) {
      notFound = true;
    }
  }

  const currentUrl = cleanCode ? `https://kayalami.vercel.app/verificar?codigo=${cleanCode}` : "";

  return (
    <div style={{ minHeight: "85vh", background: "#f8faf6", padding: "40px 16px 80px" }}>
      <div style={{ maxWidth: 840, margin: "0 auto" }}>
        {/* Navigation & Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 13,
              fontWeight: 600,
              color: "#075941",
            }}
          >
            <ArrowLeft size={16} /> Página Inicial (KAYALAMI)
          </Link>

          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "#075941",
              background: "#eaf5ec",
              padding: "4px 10px",
              borderRadius: 20,
              border: "1px solid #cce5d4",
            }}
          >
            Validação Pública Central
          </span>
        </div>

        {/* Portal Hero Card */}
        <div
          style={{
            background: "linear-gradient(135deg, #075941 0%, #0d4a37 100%)",
            color: "#fff",
            borderRadius: 12,
            padding: "32px 36px",
            boxShadow: "0 10px 30px rgba(7, 89, 65, 0.2)",
            marginBottom: 32,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <ShieldCheck size={28} color="#ead394" />
            <span style={{ fontSize: 12, fontWeight: 700, color: "#ead394", letterSpacing: "0.1em", textTransform: "uppercase" }}>
              Autenticação & Validação Institucional
            </span>
          </div>
          <h1 style={{ fontSize: "clamp(22px, 3vw, 28px)", margin: "0 0 10px", color: "#fff", fontWeight: 700 }}>
            Portal de Verificação de Autenticidade
          </h1>
          <p style={{ margin: "0 0 24px", fontSize: 14, color: "#d9e8de", lineHeight: 1.6, maxWidth: 680 }}>
            Consulte a validade e homologação jurídica de <strong>Certidões de Obras Musicais</strong> e{" "}
            <strong>Fichas Oficiais de Membro</strong> emitidas pela KAYALAMI para instituições bancárias, entidades fiscais, rádios, televisões e organizadores de eventos em Moçambique.
          </p>

          {/* Search Box */}
          <form
            action="/verificar"
            method="GET"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              background: "#fff",
              padding: 6,
              borderRadius: 8,
              boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", flex: "1 1 260px", paddingLeft: 12, gap: 10, minHeight: 42 }}>
              <Search size={18} color="#075941" />
              <input
                type="text"
                name="codigo"
                defaultValue={codigo}
                placeholder="Introduza o Código de Registo (ex.: KYL-OBR-... ou KYL-MEM-...)"
                required
                style={{
                  width: "100%",
                  border: "none",
                  outline: "none",
                  fontSize: 14,
                  fontWeight: 600,
                  color: "#163124",
                }}
              />
            </div>
            <button
              type="submit"
              className="button button-primary"
              style={{ padding: "10px 22px", fontSize: 13, fontWeight: 700, borderRadius: 6, flexShrink: 0 }}
            >
              Verificar Autenticidade
            </button>
          </form>
        </div>

        {/* RESULT CASE 1: WORK FOUND */}
        {verifiedWork && (
          <div
            style={{
              background: "#fff",
              borderRadius: 12,
              border: "1.5px solid #208751",
              boxShadow: "0 8px 24px rgba(32, 135, 81, 0.12)",
              padding: "32px",
              marginBottom: 32,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, borderBottom: "1px solid #dfe6d8", paddingBottom: 20, marginBottom: 24 }}>
              <div>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "4px 12px",
                    borderRadius: 20,
                    background: verifiedWork.is_approved ? "#eaf5ec" : "#fef9e8",
                    color: verifiedWork.is_approved ? "#1b7440" : "#92400e",
                    fontSize: 12,
                    fontWeight: 700,
                    marginBottom: 10,
                  }}
                >
                  <CheckCircle2 size={16} />
                  {verifiedWork.is_approved ? "DOCUMENTO HOMOLOGADO & AUTÊNTICO" : "EM PROCESSO DE HOMOLOGAÇÃO"}
                </span>
                <h2 style={{ fontSize: 24, margin: "0 0 6px", color: "#075941", fontWeight: 700 }}>
                  {verifiedWork.title}
                </h2>
                <p style={{ margin: 0, fontSize: 14, color: "#4f6356" }}>
                  Artista / Intérprete Principal: <strong>{verifiedWork.main_artist}</strong>
                </p>
              </div>

              {currentUrl && (
                <InstitutionalQrCode url={currentUrl} size={84} label="Validado QR" />
              )}
            </div>

            {/* Details Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: 16,
                marginBottom: 24,
              }}
            >
              <div style={{ background: "#f8faf5", padding: "12px 16px", borderRadius: 6, border: "1px solid #e1e8db" }}>
                <span style={{ fontSize: 11, color: "#6a7b70", display: "block" }}>Código Central de Registo</span>
                <strong style={{ fontSize: 13, fontFamily: "monospace", color: "#075941" }}>
                  {verifiedWork.registration_code}
                </strong>
              </div>

              <div style={{ background: "#f8faf5", padding: "12px 16px", borderRadius: 6, border: "1px solid #e1e8db" }}>
                <span style={{ fontSize: 11, color: "#6a7b70", display: "block" }}>Código Internacional ISWC</span>
                <strong style={{ fontSize: 13, fontFamily: "monospace", color: "#192c21" }}>
                  {verifiedWork.iswc}
                </strong>
              </div>

              <div style={{ background: "#f8faf5", padding: "12px 16px", borderRadius: 6, border: "1px solid #e1e8db" }}>
                <span style={{ fontSize: 11, color: "#6a7b70", display: "block" }}>Gênero & Ano</span>
                <strong style={{ fontSize: 13, color: "#192c21" }}>
                  {verifiedWork.genre} ({verifiedWork.recording_year})
                </strong>
              </div>

              <div style={{ background: "#f8faf5", padding: "12px 16px", borderRadius: 6, border: "1px solid #e1e8db" }}>
                <span style={{ fontSize: 11, color: "#6a7b70", display: "block" }}>Data de Inscrição Oficial</span>
                <strong style={{ fontSize: 13, color: "#192c21" }}>
                  {new Date(verifiedWork.created_at).toLocaleDateString("pt-MZ", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })}
                </strong>
              </div>
            </div>

            {/* Split Sheet Table */}
            {verifiedWork.splits && verifiedWork.splits.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <h4 style={{ fontSize: 13, textTransform: "uppercase", letterSpacing: "0.06em", color: "#075941", margin: "0 0 10px", fontWeight: 700 }}>
                  Titularidade de Direitos de Autor (Split Sheet Oficial)
                </h4>
                <div style={{ width: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch", borderRadius: 6, border: "1px solid #dfe6d8" }}>
                  <table style={{ width: "100%", minWidth: 460, borderCollapse: "collapse", fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: "#f5f8f3", color: "#163124", textAlign: "left" }}>
                        <th style={{ padding: "8px 12px", borderBottom: "1px solid #dfe6d8" }}>Titular / Co-autor</th>
                        <th style={{ padding: "8px 12px", borderBottom: "1px solid #dfe6d8" }}>Função Artística</th>
                        <th style={{ padding: "8px 12px", borderBottom: "1px solid #dfe6d8", textAlign: "right" }}>Quota-Parte</th>
                        <th style={{ padding: "8px 12px", borderBottom: "1px solid #dfe6d8", textAlign: "center" }}>Estatuto</th>
                      </tr>
                    </thead>
                    <tbody>
                      {verifiedWork.splits.map((s: any, idx: number) => (
                        <tr key={idx} style={{ borderBottom: "1px solid #edf2e8" }}>
                          <td style={{ padding: "8px 12px", fontWeight: 600 }}>{s.name}</td>
                          <td style={{ padding: "8px 12px", color: "#55675c" }}>{s.role}</td>
                          <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 700, color: "#075941" }}>{s.share_percentage}%</td>
                          <td style={{ padding: "8px 12px", textAlign: "center", color: "#197a44", fontWeight: 600, fontSize: 11 }}>✓ Homologado</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Institutional Seal Footnote */}
            <div
              style={{
                background: "#f0f8f3",
                border: "1px solid #c9dec5",
                borderRadius: 8,
                padding: "16px 20px",
                display: "flex",
                alignItems: "center",
                gap: 14,
              }}
            >
              <ShieldCheck size={28} color="#075941" />
              <div style={{ fontSize: 12, color: "#1f3a2c", lineHeight: 1.5 }}>
                <strong>Autenticidade Certificada pela KAYALAMI</strong> — Esta composição musical está devidamente inscrita na base de dados de gestão colectiva de Moçambique. Todos os direitos de execução pública, radiodifusão e reprodução mecânica encontram-se protegidos por lei.
              </div>
            </div>
          </div>
        )}

        {/* RESULT CASE 2: MEMBER FOUND */}
        {verifiedMember && (
          <div
            style={{
              background: "#fff",
              borderRadius: 12,
              border: "1.5px solid #208751",
              boxShadow: "0 8px 24px rgba(32, 135, 81, 0.12)",
              padding: "32px",
              marginBottom: 32,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, borderBottom: "1px solid #dfe6d8", paddingBottom: 20, marginBottom: 24 }}>
              <div>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "4px 12px",
                    borderRadius: 20,
                    background: verifiedMember.status === "approved" ? "#eaf5ec" : "#fef9e8",
                    color: verifiedMember.status === "approved" ? "#1b7440" : "#92400e",
                    fontSize: 12,
                    fontWeight: 700,
                    marginBottom: 10,
                  }}
                >
                  <CheckCircle2 size={16} />
                  {verifiedMember.status === "approved"
                    ? "MEMBRO HOMOLOGADO & TITULAR DE DIREITOS"
                    : "FICHA EM REVISÃO DOCUMENTAL"}
                </span>
                <h2 style={{ fontSize: 24, margin: "0 0 6px", color: "#075941", fontWeight: 700 }}>
                  {verifiedMember.stage_name}
                </h2>
                <p style={{ margin: 0, fontSize: 14, color: "#4f6356" }}>
                  Nome Civil Completo: <strong>{verifiedMember.full_name}</strong>
                </p>
              </div>

              {currentUrl && (
                <InstitutionalQrCode url={currentUrl} size={84} label="Membro QR" />
              )}
            </div>

            {/* Details Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: 16,
                marginBottom: 24,
              }}
            >
              <div style={{ background: "#f8faf5", padding: "12px 16px", borderRadius: 6, border: "1px solid #e1e8db" }}>
                <span style={{ fontSize: 11, color: "#6a7b70", display: "block" }}>Referência de Inscrição</span>
                <strong style={{ fontSize: 13, fontFamily: "monospace", color: "#075941" }}>
                  {verifiedMember.member_ref}
                </strong>
              </div>

              <div style={{ background: "#f8faf5", padding: "12px 16px", borderRadius: 6, border: "1px solid #e1e8db" }}>
                <span style={{ fontSize: 11, color: "#6a7b70", display: "block" }}>Qualificação Associativa</span>
                <strong style={{ fontSize: 13, color: "#192c21" }}>
                  {verifiedMember.member_type}
                </strong>
              </div>

              <div style={{ background: "#f8faf5", padding: "12px 16px", borderRadius: 6, border: "1px solid #e1e8db" }}>
                <span style={{ fontSize: 11, color: "#6a7b70", display: "block" }}>Território de Mandato</span>
                <strong style={{ fontSize: 13, color: "#192c21" }}>
                  {verifiedMember.territory}
                </strong>
              </div>

              <div style={{ background: "#f8faf5", padding: "12px 16px", borderRadius: 6, border: "1px solid #e1e8db" }}>
                <span style={{ fontSize: 11, color: "#6a7b70", display: "block" }}>Data de Homologação</span>
                <strong style={{ fontSize: 13, color: "#192c21" }}>
                  {new Date(verifiedMember.created_at).toLocaleDateString("pt-MZ", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })}
                </strong>
              </div>
            </div>

            <div
              style={{
                background: "#f0f8f3",
                border: "1px solid #c9dec5",
                borderRadius: 8,
                padding: "16px 20px",
                display: "flex",
                alignItems: "center",
                gap: 14,
              }}
            >
              <ShieldCheck size={28} color="#075941" />
              <div style={{ fontSize: 12, color: "#1f3a2c", lineHeight: 1.5 }}>
                <strong>Filiação Reconhecida</strong> — O membro encontra-se inscrito nos termos dos estatutos da KAYALAMI, gozando de legitimidade para a cobrança e distribuição de direitos de autor e conexos em território nacional e internacional.
              </div>
            </div>
          </div>
        )}

        {/* RESULT CASE 3: NOT FOUND */}
        {isSearched && notFound && (
          <div
            style={{
              background: "#fff",
              borderRadius: 12,
              border: "1.5px solid #e02424",
              boxShadow: "0 8px 24px rgba(224, 36, 36, 0.08)",
              padding: "32px",
              textAlign: "center",
              marginBottom: 32,
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: "50%",
                background: "#fdf2f2",
                color: "#e02424",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
              }}
            >
              <AlertCircle size={32} />
            </div>
            <h2 style={{ fontSize: 20, color: "#9b1c1c", margin: "0 0 8px" }}>
              Registo Não Localizado no Sistema Central
            </h2>
            <p style={{ margin: "0 auto 20px", color: "#66776b", fontSize: 14, maxWidth: 540, lineHeight: 1.6 }}>
              Não foi encontrado nenhum certificado oficial ou ficha de membro com o código{" "}
              <strong style={{ fontFamily: "monospace", color: "#163124" }}>{cleanCode}</strong>. Verifique se o código foi digitado corretamente ou se o documento ainda se encontra em fase de submissão.
            </p>
            <p style={{ margin: 0, fontSize: 12, color: "#7a8a7e" }}>
              Dúvidas ou suspeita de falsificação documental? Contacte a Direcção da KAYALAMI: <strong>contacto@kayalami.co.mz</strong>
            </p>
          </div>
        )}

        {/* Institutional Authority Statement */}
        <div
          style={{
            background: "#fff",
            borderRadius: 10,
            border: "1px solid #dfe6d8",
            padding: "24px 28px",
            fontSize: 12,
            color: "#607468",
            lineHeight: 1.6,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, color: "#075941", fontWeight: 700 }}>
            <Building size={16} />
            <span>KAYALAMI · GESTÃO COLECTIVA E PROTECÇÃO DE DIREITOS MUSICAIS</span>
          </div>
          <p style={{ margin: 0 }}>
            Este portal de autenticação emite validações em tempo real a partir da base oficial de dados criptografada. Certidões que não validem positivamente nesta página não possuem validade para efeitos de comprovação bancária, liberação de alfândegas ou licenciamento de espectáculos públicos em Moçambique.
          </p>
        </div>
      </div>
    </div>
  );
}
