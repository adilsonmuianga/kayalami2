"use client";

import React, { useState } from "react";
import {
  FileCheck2,
  Film,
  Building,
  Tv,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  X,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import type { Artist } from "@/lib/types";
import { formatMZN } from "@/lib/musical-works";

interface CommercialLicensingModalProps {
  artist: Artist;
  works?: { id: string; title: string }[];
}

export function CommercialLicensingModal({
  artist,
  works = [],
}: CommercialLicensingModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedWork, setSelectedWork] = useState(works.length > 0 ? works[0].title : "Todo o Repertório / Obra Específica");
  const [usageType, setUsageType] = useState("Publicidade Comercial (TV, Rádio & Digital)");
  const [territory, setTerritory] = useState("Moçambique (Nacional)");
  const [duration, setDuration] = useState("1 Ano");
  const [proposedBudget, setProposedBudget] = useState<number>(75000);
  const [projectDescription, setProjectDescription] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const formattedMessage = [
        `PROPOSTA DE LICENCIAMENTO COMERCIAL & SINCRONIZAÇÃO`,
        `--------------------------------------------------`,
        `Empresa / Requerente: ${companyName}`,
        `Responsável: ${contactName}`,
        `E-mail de Contacto: ${email}`,
        `Telefone / WhatsApp: ${phone}`,
        `Obra Pretendida: ${selectedWork}`,
        `Tipo de Uso: ${usageType}`,
        `Território: ${territory}`,
        `Duração da Licença: ${duration}`,
        `Proposta Orçamental: ${formatMZN(proposedBudget)}`,
        `--------------------------------------------------`,
        `Descrição e Contexto do Projecto:`,
        projectDescription,
      ].join("\n");

      const payload = {
        artist_id: artist.id,
        name: `${companyName} (${contactName})`,
        email: email.trim(),
        subject: `[PROPOSTA DE LICENCIAMENTO COMERCIAL] ${selectedWork} — ${formatMZN(proposedBudget)}`,
        message: formattedMessage,
        privacy_consent: true,
      };

      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Não foi possível enviar a proposta. Tente novamente.");
      }

      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar a proposta.");
    } finally {
      setBusy(false);
    }
  }

  function handleReset() {
    setIsOpen(false);
    setSuccess(false);
    setError("");
    setCompanyName("");
    setContactName("");
    setEmail("");
    setPhone("");
    setProjectDescription("");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="button button-outline"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          border: "1.5px solid #075941",
          color: "#075941",
          fontWeight: 700,
        }}
      >
        <Film size={17} />
        <span>Licenciar Obras / Sincronização</span>
      </button>

      {isOpen && (
        <div
          className="ka-modal-backdrop"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(10, 24, 18, 0.78)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            overflowY: "auto",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 620,
              background: "#fff",
              borderRadius: 12,
              boxShadow: "0 25px 60px rgba(0,0,0,0.35)",
              overflow: "hidden",
              maxHeight: "92vh",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Header */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "18px 24px",
                background: "linear-gradient(135deg, #075941 0%, #0d4a37 100%)",
                color: "#fff",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Film size={20} color="#ead394" />
                <div>
                  <h3 style={{ fontSize: 16, margin: 0, color: "#fff", fontWeight: 700 }}>
                    Pedido de Licenciamento & Sincronização
                  </h3>
                  <small style={{ color: "#d9e8de", fontSize: 11 }}>
                    Artista: <strong>{artist.name}</strong>
                  </small>
                </div>
              </div>
              <button
                type="button"
                onClick={handleReset}
                style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div style={{ padding: "24px", overflowY: "auto", fontSize: 13 }}>
              {success ? (
                <div style={{ textAlign: "center", padding: "24px 12px" }}>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: "50%",
                      background: "#eaf5ec",
                      color: "#1b7440",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto 16px",
                    }}
                  >
                    <CheckCircle2 size={32} />
                  </div>
                  <h4 style={{ fontSize: 18, color: "#075941", margin: "0 0 8px", fontWeight: 700 }}>
                    Proposta Submetida com Sucesso!
                  </h4>
                  <p style={{ color: "#54685c", fontSize: 13, lineHeight: 1.6, maxWidth: 440, margin: "0 auto 20px" }}>
                    A sua proposta orçamental no valor de <strong>{formatMZN(proposedBudget)}</strong> foi enviada diretamente para a área privada de <strong>{artist.name}</strong> e para a gestão da KAYALAMI.
                  </p>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="button button-primary"
                  >
                    Concluir
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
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
                    Preencha os termos pretendidos para licenciamento de uso comercial em publicidade, cinema, televisão ou eventos corporativos.
                  </p>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
                    <label className="ka-field">
                      Empresa ou Agência Solicitante *
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Ex.: Vodacom / Agência Dentsu"
                        required
                        disabled={busy}
                      />
                    </label>

                    <label className="ka-field">
                      Pessoa de Contacto *
                      <input
                        type="text"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Ex.: Carlos Mondlane"
                        required
                        disabled={busy}
                      />
                    </label>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
                    <label className="ka-field">
                      E-mail Corporativo *
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="contacto@empresa.co.mz"
                        required
                        disabled={busy}
                      />
                    </label>

                    <label className="ka-field">
                      Telefone / WhatsApp *
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+258 84 123 4567"
                        required
                        disabled={busy}
                      />
                    </label>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
                    <label className="ka-field">
                      Obra Musical Pretendida *
                      {works.length > 0 ? (
                        <select
                          value={selectedWork}
                          onChange={(e) => setSelectedWork(e.target.value)}
                          disabled={busy}
                        >
                          {works.map((w) => (
                            <option key={w.id} value={w.title}>
                              {w.title}
                            </option>
                          ))}
                          <option value="Todo o Catálogo / Trilha Sonora Exclusiva">
                            Outra / Criação de Trilha Original
                          </option>
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={selectedWork}
                          onChange={(e) => setSelectedWork(e.target.value)}
                          placeholder="Título da Obra ou Projecto"
                          required
                          disabled={busy}
                        />
                      )}
                    </label>

                    <label className="ka-field">
                      Finalidade / Meio de Difusão *
                      <select
                        value={usageType}
                        onChange={(e) => setUsageType(e.target.value)}
                        disabled={busy}
                      >
                        <option value="Publicidade Comercial (TV, Rádio & Digital)">Publicidade Comercial (TV, Rádio, Digital)</option>
                        <option value="Filme / Longa-Metragem / Cinema">Filme / Longa-Metragem / Cinema</option>
                        <option value="Série de TV ou Plataforma de Streaming">Série de TV / Streaming</option>
                        <option value="Campanha Digital e Redes Sociais">Campanha Digital / Redes Sociais</option>
                        <option value="Evento Corporativo / Desfile">Evento Corporativo / Apresentação</option>
                      </select>
                    </label>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
                    <label className="ka-field">
                      Território da Campanha *
                      <select
                        value={territory}
                        onChange={(e) => setTerritory(e.target.value)}
                        disabled={busy}
                      >
                        <option value="Moçambique (Nacional)">Apenas Moçambique</option>
                        <option value="África Austral (SADC)">África Austral (SADC)</option>
                        <option value="PALOP (Países Lusófonos)">Países PALOP</option>
                        <option value="Global (Mundial)">Global (Todos os Países)</option>
                      </select>
                    </label>

                    <label className="ka-field">
                      Duração da Licença *
                      <select
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        disabled={busy}
                      >
                        <option value="3 Meses">3 Meses</option>
                        <option value="6 Meses">6 Meses</option>
                        <option value="1 Ano">1 Ano</option>
                        <option value="2 Anos">2 Anos</option>
                        <option value="Perpétua / Definitiva">Perpétua</option>
                      </select>
                    </label>
                  </div>

                  <label className="ka-field" style={{ marginBottom: 12 }}>
                    Proposta Orçamental (MZN) *
                    <input
                      type="number"
                      min={10000}
                      step={5000}
                      value={proposedBudget}
                      onChange={(e) => setProposedBudget(Number(e.target.value))}
                      required
                      disabled={busy}
                      style={{ fontSize: 16, fontWeight: 700, color: "#075941" }}
                    />
                    <small style={{ color: "#6a7b70" }}>
                      Montante de remuneração proposto: <strong>{formatMZN(proposedBudget)}</strong>
                    </small>
                  </label>

                  <label className="ka-field" style={{ marginBottom: 20 }}>
                    Descrição do Projecto & Contexto de Utilização
                    <textarea
                      rows={3}
                      value={projectDescription}
                      onChange={(e) => setProjectDescription(e.target.value)}
                      placeholder="Descreva a cena, a mensagem da campanha ou o roteiro no qual a música será inserida..."
                      disabled={busy}
                    />
                  </label>

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                    <button
                      type="button"
                      onClick={handleReset}
                      disabled={busy}
                      className="button button-outline button-sm"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={busy || !companyName || !email}
                      className="button button-primary button-sm"
                    >
                      {busy ? <LoaderCircle className="ka-spin" size={16} /> : "Enviar Proposta ao Artista"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
