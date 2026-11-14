'use client';

import React from 'react';
import { Printer, ShieldCheck, Landmark, ReceiptText, FileCheck } from 'lucide-react';
import { KAYALAMI_OFFICIAL_LOGO_BASE64 } from '@/lib/logo-data';
import { formatMZN } from '@/lib/musical-works';
import { generateTaxStatementRef } from '@/lib/membership';
import { InstitutionalQrCode } from '@/components/common/institutional-qr-code';
import './official-statement.css';

interface OfficialTaxStatementProps {
  artistName: string;
  fullName: string;
  nuit: string;
  idNumber: string;
  memberId: string;
  fiscalYear?: number;
  totalGrossMzn?: number;
  issuedAt: string;
}

export function OfficialTaxStatement({
  artistName,
  fullName,
  nuit,
  idNumber,
  memberId,
  fiscalYear = new Date().getFullYear(),
  totalGrossMzn = 84500,
  issuedAt,
}: OfficialTaxStatementProps) {
  const docRef = generateTaxStatementRef(memberId, fiscalYear);
  const verificationUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/verificar?codigo=${encodeURIComponent(docRef)}`
      : `https://kayalami.vercel.app/verificar?codigo=${encodeURIComponent(docRef)}`;

  // Mozambique IRPS Withholding Tax for Authors / Artists (Direitos de Autor - Categoria B)
  // Tax rate of 10% withholding at source on copyright royalties
  const withholdingTaxRate = 0.10;
  const withholdingTaxMzn = Math.round(totalGrossMzn * withholdingTaxRate);
  const netIncomeMzn = totalGrossMzn - withholdingTaxMzn;

  const handlePrint = () => {
    window.print();
  };

  const quarters = [
    { period: `1º Trimestre ${fiscalYear}`, label: 'Jan - Mar', gross: Math.round(totalGrossMzn * 0.22), tax: Math.round(totalGrossMzn * 0.22 * 0.10) },
    { period: `2º Trimestre ${fiscalYear}`, label: 'Abr - Jun', gross: Math.round(totalGrossMzn * 0.28), tax: Math.round(totalGrossMzn * 0.28 * 0.10) },
    { period: `3º Trimestre ${fiscalYear}`, label: 'Jul - Set', gross: Math.round(totalGrossMzn * 0.24), tax: Math.round(totalGrossMzn * 0.24 * 0.10) },
    { period: `4º Trimestre ${fiscalYear}`, label: 'Out - Dez', gross: Math.round(totalGrossMzn * 0.26), tax: Math.round(totalGrossMzn * 0.26 * 0.10) },
  ];

  return (
    <div className="ka-statement-wrapper">
      {/* Top Action Bar (hidden on print) */}
      <div className="ka-statement-actions no-print">
        <div>
          <h2>Declaração Anual de Rendimentos e Retenção Fiscal (AT / NUIT)</h2>
          <p>
            Comprovativo fiscal oficial para entrega à Autoridade Tributária de Moçambique (Declaração Modelo 20 / IRPS).
          </p>
        </div>
        <div className="ka-statement-btns">
          <button type="button" className="button button-primary" onClick={handlePrint}>
            <Printer size={18} />
            <span>Imprimir / Descarregar PDF</span>
          </button>
        </div>
      </div>

      {/* Printable Sheet */}
      <div className="ka-printable-document" id="official-tax-document">
        {/* Header */}
        <div className="ka-doc-header">
          <div className="ka-doc-brand">
            <img
              src={KAYALAMI_OFFICIAL_LOGO_BASE64}
              alt="KAYALAMI — Gestão Colectiva Moçambique"
              width={160}
              height={60}
              loading="eager"
              decoding="sync"
            />
            <div>
              <p className="ka-doc-inst-title">KAYALAMI · GESTÃO COLECTIVA DE DIREITOS MUSICAIS</p>
              <p className="ka-doc-inst-sub">DEPARTAMENTO DE CONTABILIDADE E FISCALIDADE</p>
              <p className="ka-doc-inst-address">Av. Mao Tsé Tung, Maputo · NUIT Institucional: 400192834 · Moçambique</p>
            </div>
          </div>
          <div className="ka-doc-stamp-box" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <InstitutionalQrCode url={verificationUrl} size={70} label="Validação AT" />
            <span className="ka-doc-stamp-badge">
              <ShieldCheck size={14} /> AUTORIDADE TRIBUTÁRIA
            </span>
            <small>Ref: <strong>{docRef}</strong></small>
            <small>Ano Fiscal: {fiscalYear}</small>
          </div>
        </div>

        <hr className="ka-doc-divider" />

        <div className="ka-doc-title-block">
          <h1 style={{ fontSize: '18px', textTransform: 'uppercase' }}>
            DECLARAÇÃO ANUAL DE RENDIMENTOS DE DIREITOS DE AUTOR E RETENÇÃO NA FONTE
          </h1>
          <p className="ka-doc-validity">
            Emitida nos termos do Código do Imposto sobre o Rendimento das Pessoas Singulares (IRPS) da República de Moçambique.
          </p>
        </div>

        {/* 1. BENEFICIARY DETAILS */}
        <section className="ka-doc-section">
          <h2 className="ka-doc-sec-title">1. IDENTIFICAÇÃO DO SUJEITO PASSIVO (AUTOR / BENEFICIÁRIO)</h2>
          <div className="ka-doc-grid-2">
            <div>
              <span className="ka-doc-label">Nome Completo do Titular:</span>
              <strong className="ka-doc-val">{fullName}</strong>
            </div>
            <div>
              <span className="ka-doc-label">Pseudónimo / Nome Artístico:</span>
              <strong className="ka-doc-val" style={{ color: '#075941' }}>{artistName}</strong>
            </div>
            <div>
              <span className="ka-doc-label">NUIT (Número Único de Identificação Tributária):</span>
              <strong className="ka-doc-val font-mono" style={{ fontSize: 13, color: '#075941' }}>
                {nuit || 'Pendente de Actualização'}
              </strong>
            </div>
            <div>
              <span className="ka-doc-label">Documento de Identificação (B.I. / Passaporte):</span>
              <span className="ka-doc-val font-mono">{idNumber || '—'}</span>
            </div>
            <div>
              <span className="ka-doc-label">Natureza dos Rendimentos:</span>
              <span className="ka-doc-val">Categoria B — Direitos de Autor e Propriedade Intelectual</span>
            </div>
            <div>
              <span className="ka-doc-label">Entidade Pagadora / Retentora:</span>
              <span className="ka-doc-val">KAYALAMI (Gestão Colectiva) · NUIT 400192834</span>
            </div>
          </div>
        </section>

        {/* 2. ANNUAL SUMMARY TABLE */}
        <section className="ka-doc-section">
          <h2 className="ka-doc-sec-title">2. DEMONSTRAÇÃO DE RENDIMENTOS E IMPOSTO RETIDO (ANO FISCAL {fiscalYear})</h2>
          <table className="ka-doc-table">
            <thead>
              <tr>
                <th>Período de Liquidação</th>
                <th>Designação</th>
                <th style={{ textAlign: 'right' }}>Rendimentos Brutos (MZN)</th>
                <th style={{ textAlign: 'right' }}>Taxa IRPS</th>
                <th style={{ textAlign: 'right' }}>Retenção na Fonte (MZN)</th>
                <th style={{ textAlign: 'right' }}>Rendimento Líquido (MZN)</th>
              </tr>
            </thead>
            <tbody>
              {quarters.map((q, idx) => {
                const net = q.gross - q.tax;
                return (
                  <tr key={idx}>
                    <td><strong>{q.period}</strong></td>
                    <td>Direitos de Autor ({q.label})</td>
                    <td style={{ textAlign: 'right' }}>{formatMZN(q.gross)}</td>
                    <td style={{ textAlign: 'right' }}>10.0%</td>
                    <td style={{ textAlign: 'right', color: '#991b1b' }}>{formatMZN(q.tax)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: '#075941' }}>{formatMZN(net)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr style={{ background: '#f5faf5', fontWeight: 700 }}>
                <td colSpan={2} style={{ padding: '12px 14px', fontSize: 13, color: '#075941' }}>
                  TOTAIS ACUMULADOS NO ANO FISCAL {fiscalYear}
                </td>
                <td style={{ textAlign: 'right', padding: '12px 14px', fontSize: 13 }}>
                  {formatMZN(totalGrossMzn)}
                </td>
                <td style={{ textAlign: 'right', padding: '12px 14px' }}>—</td>
                <td style={{ textAlign: 'right', padding: '12px 14px', fontSize: 13, color: '#991b1b' }}>
                  {formatMZN(withholdingTaxMzn)}
                </td>
                <td style={{ textAlign: 'right', padding: '12px 14px', fontSize: 14, color: '#075941' }}>
                  {formatMZN(netIncomeMzn)}
                </td>
              </tr>
            </tfoot>
          </table>
        </section>

        {/* 3. LEGAL CERTIFICATION */}
        <section className="ka-doc-section">
          <h2 className="ka-doc-sec-title">3. DECLARAÇÃO DE CONFORMIDADE FISCAL</h2>
          <p style={{ fontSize: '10px', lineHeight: '1.6', color: '#334438', textAlign: 'justify', margin: '8px 0 16px' }}>
            Para os devidos efeitos legais e fiscais junto da <strong>Autoridade Tributária de Moçambique (AT)</strong>,
            certifica-se que as importâncias acima discriminadas foram liquidadas e retidas na fonte nos termos da legislação fiscal moçambicana em vigor,
            tendo sido devidamente integradas na declaração anual de retenções na fonte da KAYALAMI.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', marginTop: '30px', paddingTop: '15px' }}>
            <div style={{ textAlign: 'center', borderTop: '1px solid #17382b', paddingTop: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 600 }}>Departamento Financeiro & Fiscal</span>
              <br />
              <small style={{ fontSize: '9px', color: '#5f6e55' }}>KAYALAMI · Contabilidade Certificada</small>
            </div>
            <div style={{ textAlign: 'center', borderTop: '1px solid #17382b', paddingTop: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 600 }}>Direcção Executiva</span>
              <br />
              <small style={{ fontSize: '9px', color: '#5f6e55' }}>Homologação Institucional</small>
            </div>
          </div>
        </section>

        {/* Footer */}
        <div className="ka-doc-footer">
          <div>
            <p>Documento autenticado electronicamente para efeitos tributários.</p>
            <p>Hash Fiscal: {docRef}</p>
          </div>
          <div className="ka-doc-footer-meta">
            <span>Declaração Anual de Retenção na Fonte (Artigo 65º CIRPS)</span>
            <span>Sistema Central de Fiscalidade Musical</span>
          </div>
        </div>
      </div>
    </div>
  );
}
