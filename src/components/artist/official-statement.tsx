'use client';

import React from 'react';
import { Printer, Download, CheckCircle, ShieldCheck, FileText } from 'lucide-react';
import { KAYALAMI_OFFICIAL_LOGO_BASE64 } from '@/lib/logo-data';
import './official-statement.css';

interface StatementWork {
  id: string;
  title: string;
  description: string | null;
  created_at?: string;
  is_approved: boolean;
}

interface OfficialStatementProps {
  artistName: string;
  fullName: string;
  email: string;
  artistId: string;
  categories: string[];
  works: StatementWork[];
  issuedAt: string;
}

export function OfficialStatement({
  artistName,
  fullName,
  email,
  artistId,
  categories,
  works,
  issuedAt,
}: OfficialStatementProps) {
  const docRef = `KYL-DOC-${artistId.slice(0, 8).toUpperCase()}-${new Date().getFullYear()}`;
  const verificationHash = `${artistId.replace(/-/g, '').slice(0, 16).toUpperCase()}-${docRef}`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="ka-statement-wrapper">
      {/* Action Bar (hidden on print) */}
      <div className="ka-statement-actions no-print">
        <div>
          <h2>Declaração Oficial de Obras e Repertório</h2>
          <p>Documento autenticado digitalmente para efeitos bancários, curadoriais e direitos conexos.</p>
        </div>
        <div className="ka-statement-btns">
          <button
            type="button"
            className="button button-primary"
            onClick={handlePrint}
          >
            <Printer size={18} />
            <span>Imprimir / Descarregar PDF</span>
          </button>
        </div>
      </div>

      {/* Printable Sheet */}
      <div className="ka-printable-document" id="official-statement-document">
        {/* Document Header */}
        <div className="ka-doc-header">
          <div className="ka-doc-brand">
            <img
              src={KAYALAMI_OFFICIAL_LOGO_BASE64}
              alt="KAYALAMI — Associação de Artistas de Moçambique"
              width={180}
              height={66}
              loading="eager"
              decoding="sync"
            />
            <div>
              <p className="ka-doc-inst-title">KAYALAMI — ASSOCIAÇÃO DE ARTISTAS DE MOÇAMBIQUE</p>
              <p className="ka-doc-inst-sub">Departamento de Registo de Obras e Gestão de Repertório</p>
              <p className="ka-doc-inst-address">Av. Mao Tsé Tung, Maputo · Moçambique · info@kayalami.co.mz</p>
            </div>
          </div>
          <div className="ka-doc-stamp-box">
            <span className="ka-doc-stamp-badge">
              <ShieldCheck size={16} /> REPERTÓRIO OFICIAL
            </span>
            <small>Ref: <strong>{docRef}</strong></small>
            <small>Emissão: {issuedAt}</small>
          </div>
        </div>

        <hr className="ka-doc-divider" />

        {/* Certificate Title */}
        <div className="ka-doc-title-block">
          <h1>CERTIDÃO DE REGISTO E DECLARAÇÃO DE REPERTÓRIO</h1>
          <p className="ka-doc-validity">
            Emitido nos termos do Estatuto Orgânico da KAYALAMI para comprovação de titularidade e registo associativo.
          </p>
        </div>

        {/* Artist Identification Block */}
        <section className="ka-doc-section">
          <h2 className="ka-doc-sec-title">1. IDENTIFICAÇÃO DO TITULAR</h2>
          <div className="ka-doc-grid-2">
            <div>
              <span className="ka-doc-label">Nome Artístico:</span>
              <strong className="ka-doc-val">{artistName}</strong>
            </div>
            <div>
              <span className="ka-doc-label">Nome Civil / Representante:</span>
              <strong className="ka-doc-val">{fullName || artistName}</strong>
            </div>
            <div>
              <span className="ka-doc-label">Identificador Associativo (ID):</span>
              <span className="ka-doc-val font-mono">{artistId}</span>
            </div>
            <div>
              <span className="ka-doc-label">Correio Electrónico Associado:</span>
              <span className="ka-doc-val">{email}</span>
            </div>
            <div>
              <span className="ka-doc-label">Categoria(s) Artística(s):</span>
              <span className="ka-doc-val">{categories.length > 0 ? categories.join(', ') : 'Geral / Multidisciplinar'}</span>
            </div>
            <div>
              <span className="ka-doc-label">Estado da Inscrição:</span>
              <span className="ka-doc-status-ok">
                <CheckCircle size={14} /> Membro Verificado e Activo
              </span>
            </div>
          </div>
        </section>

        {/* Catalog of Works */}
        <section className="ka-doc-section">
          <h2 className="ka-doc-sec-title">2. RELAÇÃO DE OBRAS DECLARADAS E CATALOGADAS</h2>
          {works.length === 0 ? (
            <div className="ka-doc-empty">
              <p>Nenhuma obra registada até à presente data.</p>
            </div>
          ) : (
            <table className="ka-doc-table">
              <thead>
                <tr>
                  <th style={{ width: '12%' }}>Código Ref.</th>
                  <th style={{ width: '40%' }}>Título da Obra</th>
                  <th style={{ width: '25%' }}>Descrição / Especificação</th>
                  <th style={{ width: '13%' }}>Titularidade</th>
                  <th style={{ width: '10%' }}>Estado</th>
                </tr>
              </thead>
              <tbody>
                {works.map((w, index) => (
                  <tr key={w.id}>
                    <td className="font-mono">KYL-W{String(index + 1).padStart(3, '0')}</td>
                    <td>
                      <strong>{w.title}</strong>
                    </td>
                    <td>{w.description || 'Obra artística catalogada'}</td>
                    <td>100% (Autor)</td>
                    <td>
                      <span className={w.is_approved ? 'ka-doc-badge-pub' : 'ka-doc-badge-pen'}>
                        {w.is_approved ? 'Homologada' : 'Em análise'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Summary Block */}
        <section className="ka-doc-summary-box">
          <div>
            <span>Total de Obras Homologadas:</span>
            <strong>{works.filter((w) => w.is_approved).length} de {works.length}</strong>
          </div>
          <div>
            <span>Quota Média de Direitos:</span>
            <strong>100.00%</strong>
          </div>
          <div>
            <span>Jurisdição Principal:</span>
            <strong>República de Moçambique (SADC)</strong>
          </div>
        </section>

        {/* Legal Attestation */}
        <div className="ka-doc-attestation">
          <p>
            Para os devidos efeitos legais e perante quaisquer entidades públicas ou privadas, declara-se que os dados constantes
            neste documento correspondem com exatidão aos arquivos e registos digitais vigentes na plataforma de gestão da
            <strong> KAYALAMI — Associação de Artistas de Moçambique</strong>.
          </p>
        </div>

        {/* Signatures and Stamp */}
        <div className="ka-doc-footer">
          <div className="ka-doc-sig-block">
            <div className="ka-doc-sig-line" />
            <p className="ka-doc-sig-name">Departamento de Documentação e Cadastro</p>
            <p className="ka-doc-sig-role">KAYALAMI Moçambique</p>
          </div>

          <div className="ka-doc-seal">
            <div className="ka-doc-seal-circle">
              <span>KAYALAMI</span>
              <small>★ AUTÊNTICO ★</small>
              <span>MAPUTO</span>
            </div>
            <div className="ka-doc-hash">
              <small>Chave de Verificação:</small>
              <code className="font-mono">{verificationHash}</code>
            </div>
          </div>

          <div className="ka-doc-sig-block">
            <div className="ka-doc-sig-line" />
            <p className="ka-doc-sig-name">A Direcção Executiva</p>
            <p className="ka-doc-sig-role">Associação de Artistas de Moçambique</p>
          </div>
        </div>
      </div>
    </div>
  );
}
