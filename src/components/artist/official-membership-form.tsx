'use client';

import React from 'react';
import { Printer, ShieldCheck, Music } from 'lucide-react';
import { type ArtistMembershipData, generateMemberRef } from '@/lib/membership';
import { KAYALAMI_OFFICIAL_LOGO_BASE64 } from '@/lib/logo-data';
import { InstitutionalQrCode } from '@/components/common/institutional-qr-code';
import './official-statement.css';

interface OfficialMembershipFormProps {
  membership: Partial<ArtistMembershipData>;
  email: string;
  memberId: string;
  issuedAt: string;
}

export function OfficialMembershipForm({
  membership,
  email,
  memberId,
  issuedAt,
}: OfficialMembershipFormProps) {
  const docRef = generateMemberRef(memberId);
  const verificationUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/verificar?codigo=${encodeURIComponent(docRef)}`
      : `https://kayalami.vercel.app/verificar?codigo=${encodeURIComponent(docRef)}`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="ka-statement-wrapper">
      {/* Action Bar (hidden on print) */}
      <div className="ka-statement-actions no-print">
        <div>
          <h2>Ficha Oficial de Inscrição de Membro (KAYALAMI)</h2>
          <p>Ficha de filiação e titularidade de direitos musicais para comprovação institucional e bancária.</p>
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
      <div className="ka-printable-document" id="official-membership-document">
        {/* Document Header */}
        <div className="ka-doc-header">
          <div className="ka-doc-brand">
            <img
              src={KAYALAMI_OFFICIAL_LOGO_BASE64}
              alt="KAYALAMI — Associação de Artistas de Moçambique"
              width={160}
              height={60}
              loading="eager"
              decoding="sync"
            />
            <div>
              <p className="ka-doc-inst-title">KAYALAMI · GESTÃO COLECTIVA</p>
              <p className="ka-doc-inst-sub">FICHA OFICIAL DE INSCRIÇÃO DE MEMBRO MUSICAL</p>
              <p className="ka-doc-inst-address">Av. Mao Tsé Tung, Maputo · Moçambique · contacto@kayalami.co.mz</p>
            </div>
          </div>
          <div className="ka-doc-stamp-box" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <InstitutionalQrCode url={verificationUrl} size={70} label="Autenticação QR" />
            <span className="ka-doc-stamp-badge">
              <ShieldCheck size={14} /> FILIAÇÃO OFICIAL
            </span>
            <small>Ref: <strong>{docRef}</strong></small>
            <small>Data: {issuedAt}</small>
          </div>
        </div>

        <hr className="ka-doc-divider" />

        <div className="ka-doc-title-block">
          <h1 style={{ fontSize: '18px', textTransform: 'uppercase' }}>
            FICHA DE INSCRIÇÃO DE MEMBRO · TITULAR DE DIREITOS MUSICAIS
          </h1>
          <p className="ka-doc-validity">
            Registo nos termos estatutários para salvaguarda de direitos de autor, representação e distribuição de receitas.
          </p>
        </div>

        {/* 1. DADOS CIVIS E DE IDENTIFICAÇÃO */}
        <section className="ka-doc-section">
          <h2 className="ka-doc-sec-title">1. IDENTIFICAÇÃO DO MEMBRO</h2>
          <div className="ka-doc-grid-2">
            <div>
              <span className="ka-doc-label">Nome Completo:</span>
              <strong className="ka-doc-val">{membership.title} {membership.first_name} {membership.middle_name} {membership.last_name}</strong>
            </div>
            <div>
              <span className="ka-doc-label">Pseudónimo / Nome Artístico (Stage Name):</span>
              <strong className="ka-doc-val" style={{ color: '#075941' }}>{membership.stage_name || '—'}</strong>
            </div>
            <div>
              <span className="ka-doc-label">Data de Nascimento:</span>
              <span className="ka-doc-val">{membership.date_of_birth || '—'}</span>
            </div>
            <div>
              <span className="ka-doc-label">Nacionalidade:</span>
              <span className="ka-doc-val">{membership.nationality || 'Moçambicana'}</span>
            </div>
            <div>
              <span className="ka-doc-label">Documento ({membership.id_type?.toUpperCase()}):</span>
              <strong className="ka-doc-val">{membership.id_number || '—'}</strong>
            </div>
            <div>
              <span className="ka-doc-label">NUIT (Número de Contribuinte):</span>
              <strong className="ka-doc-val">{membership.nuit || '—'}</strong>
            </div>
            <div>
              <span className="ka-doc-label">Contacto Telefónico:</span>
              <span className="ka-doc-val">{membership.phone || '—'}</span>
            </div>
            <div>
              <span className="ka-doc-label">Correio Electrónico (Email):</span>
              <span className="ka-doc-val">{email}</span>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <span className="ka-doc-label">Morada Residencial:</span>
              <span className="ka-doc-val">{membership.address || '—'}, {membership.city || '—'}, {membership.province || '—'}</span>
            </div>
          </div>
        </section>

        {/* 2. CATEGORIA PROFISSIONAL E DIREITOS */}
        <section className="ka-doc-section">
          <h2 className="ka-doc-sec-title">2. CATEGORIA PROFISSIONAL & TITULARIDADE DE DIREITOS</h2>
          <div className="ka-doc-grid-2">
            <div>
              <span className="ka-doc-label">Modalidade de Membro:</span>
              <strong className="ka-doc-val">
                {membership.member_type === 'publisher' ? 'EDITOR / PRODUTOR (PUBLISHER)' : 'AUTOR / COMPOSITOR (WRITER)'}
              </strong>
            </div>
            <div>
              <span className="ka-doc-label">Categoria de Titular de Direitos:</span>
              <span className="ka-doc-val" style={{ textTransform: 'capitalize' }}>
                {membership.rights_category?.replace('_', ' ') || 'Autor Compositor'}
              </span>
            </div>
            <div>
              <span className="ka-doc-label">Categorias Profissionais:</span>
              <span className="ka-doc-val">
                {membership.professional_categories?.join(', ') || 'Compositor, Letrista'}
              </span>
            </div>
            <div>
              <span className="ka-doc-label">Território de Representação:</span>
              <strong className="ka-doc-val" style={{ textTransform: 'capitalize' }}>
                {membership.territory === 'mocambique' ? 'Apenas Moçambique' : 'Mundial (Todos os Territórios)'}
              </strong>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <span className="ka-doc-label">Inscrição noutra Sociedade de Gestão Colectiva:</span>
              <span className="ka-doc-val">
                {membership.other_society_enrolled
                  ? `Sim (${membership.other_society_name || 'Sociedade'} — Território: ${membership.other_society_territory || 'Global'})`
                  : 'Não está inscrito noutra sociedade de gestão colectiva.'}
              </span>
            </div>
          </div>
        </section>

        {/* 3. DADOS BANCÁRIOS (Flows cleanly onto Page 2 on Print) */}
        <section className="ka-doc-section ka-page-break-before">
          <h2 className="ka-doc-sec-title">3. DADOS BANCÁRIOS E FINANCEIROS PARA ROYALTIES</h2>
          <div className="ka-doc-grid-2">
            <div>
              <span className="ka-doc-label">Instituição Bancária:</span>
              <strong className="ka-doc-val">{membership.bank_name || '—'}</strong>
            </div>
            <div>
              <span className="ka-doc-label">Titular da Conta:</span>
              <span className="ka-doc-val">{membership.account_holder || '—'}</span>
            </div>
            <div>
              <span className="ka-doc-label">Número de Conta:</span>
              <strong className="ka-doc-val font-mono">{membership.account_number || '—'}</strong>
            </div>
            <div>
              <span className="ka-doc-label">NIB (21 dígitos):</span>
              <strong className="ka-doc-val font-mono">{membership.nib || '—'}</strong>
            </div>
            <div>
              <span className="ka-doc-label">IBAN:</span>
              <strong className="ka-doc-val font-mono">{membership.iban || '—'}</strong>
            </div>
            <div>
              <span className="ka-doc-label">SWIFT / BIC:</span>
              <span className="ka-doc-val font-mono">{membership.swift_bic || '—'}</span>
            </div>
            {membership.mobile_wallet_number && (
              <div style={{ gridColumn: '1 / -1', background: '#f5faf5', border: '1px solid #d4e8da', padding: '6px 10px', borderRadius: 4, marginTop: 4 }}>
                <span className="ka-doc-label">Carteira Móvel Nacional Homologada:</span>
                <strong className="ka-doc-val font-mono" style={{ color: '#075941' }}>
                  {membership.mobile_wallet_provider === 'mpesa' ? 'Vodacom M-Pesa' : 'Movitel E-Mola'}: {membership.mobile_wallet_number}
                  {membership.mobile_wallet_holder ? ` (Titular: ${membership.mobile_wallet_holder})` : ''}
                </strong>
              </div>
            )}
          </div>
        </section>

        {/* 4. DECLARAÇÃO E ASSINATURA */}
        <section className="ka-doc-section">
          <h2 className="ka-doc-sec-title">4. DECLARAÇÃO DE ADMISSÃO E MANDATO</h2>
          <p style={{ fontSize: '10px', lineHeight: '1.6', color: '#334438', textAlign: 'justify', margin: '8px 0 16px' }}>
            Eu, <strong>{membership.first_name} {membership.last_name}</strong> ({membership.stage_name}), portador(a) do documento nº {membership.id_number},
            NUIT {membership.nuit}, solicito a minha admissão como Membro da KAYALAMI para os fins constantes nos Estatutos.
            Concedo os poderes relativos à gestão, proteção e cobrança dos direitos de autor e conexos sobre as minhas obras presentes e futuras,
            para os territórios acordados, declarando sob compromisso de honra que todas as informações acima prestadas são verdadeiras.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', marginTop: '30px', paddingTop: '15px' }}>
            <div style={{ textAlign: 'center', borderTop: '1px solid #17382b', paddingTop: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 600 }}>Assinatura do Membro Titular</span>
              <br />
              <small style={{ fontSize: '9px', color: '#5f6e55' }}>({membership.first_name} {membership.last_name})</small>
            </div>
            <div style={{ textAlign: 'center', borderTop: '1px solid #17382b', paddingTop: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 600 }}>Pela Direção · KAYALAMI</span>
              <br />
              <small style={{ fontSize: '9px', color: '#5f6e55' }}>Homologação e Validação Associativa</small>
            </div>
          </div>
        </section>

        {/* Footer */}
        <div className="ka-doc-footer">
          <div>
            <p>Documento autenticado electronicamente pela KAYALAMI.</p>
            <p>Hash de Segurança: {docRef}</p>
          </div>
          <div className="ka-doc-footer-meta">
            <span>Ficha Oficial Certificada</span>
            <span>Sistema Central de Registo Musical</span>
          </div>
        </div>
      </div>
    </div>
  );
}
