'use client';

import React, { useState } from 'react';
import {
  Mail,
  Reply,
  Calendar,
  ChevronDown,
  ChevronUp,
  User,
  Clock,
  CheckCircle,
  Film,
  Sparkles,
  Check,
  MessageSquareQuote,
  X,
} from 'lucide-react';
import { useLanguage } from '@/components/i18n/language-context';

export interface CollaborationInquiry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

export function InboxManager({ inquiries }: { inquiries: CollaborationInquiry[] }) {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [expandedId, setExpandedId] = useState<string | null>(
    inquiries.length > 0 ? inquiries[0].id : null
  );

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  if (inquiries.length === 0) {
    return (
      <div className="ka-portal-card" style={{ padding: '48px 24px', textAlign: 'center' }}>
        <Mail size={42} style={{ color: '#008751', opacity: 0.5, marginBottom: '16px' }} />
        <h2 style={{ fontSize: '1.25rem', marginBottom: '8px' }}>{isEn ? 'No messages yet' : 'Sem mensagens por agora'}</h2>
        <p style={{ color: '#697d73', maxWidth: '480px', margin: '0 auto 20px' }}>
          {isEn
            ? 'When curators, promoters, or brands send collaboration proposals through your public profile, they will appear here.'
            : 'Quando curadores, promotores ou marcas enviarem propostas de colaboração através do seu perfil público, elas aparecerão aqui.'}
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '8px',
        }}
      >
        <span style={{ fontSize: '0.85rem', color: '#697d73' }}>
          Total de propostas recebidas: <strong>{inquiries.length}</strong>
        </span>
      </div>

      {inquiries.map((inq) => {
        const isExpanded = expandedId === inq.id;
        const dateStr = new Date(inq.created_at).toLocaleDateString('pt-MZ', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });

        const isLicensing =
          inq.subject.includes('[PROPOSTA DE LICENCIAMENTO') ||
          inq.subject.toLowerCase().includes('licenciamento') ||
          inq.subject.toLowerCase().includes('sincronização');

        const budgetMatch =
          inq.subject.match(/—\s*([0-9\.,\s]+MT)/i) ||
          inq.message.match(/Proposta Orçamental:\s*([^\n\r]+)/i);
        const extractedBudget = budgetMatch ? budgetMatch[1].trim() : null;

        const replySubject = encodeURIComponent(`Re: ${inq.subject} — KAYALAMI`);
        const mailtoUrl = `mailto:${inq.email}?subject=${replySubject}`;

        const acceptSubject = encodeURIComponent(`Aceitação de Proposta de Licenciamento: ${inq.subject}`);
        const acceptBody = encodeURIComponent(
          `Exmo(a)s,\n\nAgradecemos a proposta de licenciamento comercial enviada através da KAYALAMI.\nConfirmamos a aceitação preliminar dos termos propostos. Por favor enviem os detalhes da minuta contratual e os dados para formalização.\n\nCom os melhores cumprimentos,\n`
        );
        const acceptMailto = `mailto:${inq.email}?subject=${acceptSubject}&body=${acceptBody}`;

        const negotiateSubject = encodeURIComponent(`Negociação / Ajuste de Termos: ${inq.subject}`);
        const negotiateBody = encodeURIComponent(
          `Exmo(a)s,\n\nAgradecemos a vossa proposta de licenciamento comercial.\nTemos interesse na colaboração, contudo gostaríamos de propor um ajuste nos termos orçamentais e na duração da licença pretendida.\n\nCom os melhores cumprimentos,\n`
        );
        const negotiateMailto = `mailto:${inq.email}?subject=${negotiateSubject}&body=${negotiateBody}`;

        return (
          <div
            key={inq.id}
            className="ka-portal-card"
            style={{
              padding: '20px 24px',
              border: isLicensing ? '1.5px solid #075941' : '1px solid #e1e7e3',
              borderRadius: '12px',
              boxShadow: isLicensing ? '0 4px 14px rgba(7, 89, 65, 0.08)' : undefined,
              transition: 'box-shadow 0.15s ease',
            }}
          >
            {/* Header row */}
            <div
              onClick={() => toggleExpand(inq.id)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                cursor: 'pointer',
                gap: '16px',
              }}
            >
              <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background: isLicensing ? '#eaf5ec' : '#e8f5ee',
                    color: isLicensing ? '#075941' : '#008751',
                    border: isLicensing ? '1.5px solid #208751' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    fontWeight: 700,
                  }}
                >
                  {isLicensing ? <Film size={18} /> : inq.name.charAt(0).toUpperCase()}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '1.05rem', color: '#121815' }}>{inq.name}</strong>
                    <span style={{ fontSize: '0.82rem', color: '#697d73' }}>&lt;{inq.email}&gt;</span>
                    {isLicensing && (
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          background: '#075941',
                          color: '#ead394',
                          padding: '2px 8px',
                          borderRadius: '12px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <Sparkles size={11} /> Licenciamento Comercial
                      </span>
                    )}
                    {extractedBudget && (
                      <span
                        style={{
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          background: '#eaf5ec',
                          color: '#075941',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          border: '1px solid #c9dec5',
                        }}
                      >
                        Orçamento: {extractedBudget}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '0.92rem', fontWeight: 600, color: isLicensing ? '#075941' : '#008751' }}>
                    {inq.subject}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                <span style={{ fontSize: '0.78rem', color: '#8c9e94', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={13} /> {dateStr}
                </span>
                <button
                  type="button"
                  style={{ background: 'none', border: 'none', color: '#697d73', cursor: 'pointer' }}
                  aria-label={isExpanded ? 'Recolher mensagem' : 'Expandir mensagem'}
                >
                  {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
              </div>
            </div>

            {/* Message Body (when expanded) */}
            {isExpanded && (
              <div
                style={{
                  marginTop: '16px',
                  paddingTop: '16px',
                  borderTop: '1px solid #f0f4f1',
                  animation: 'kaDocFadeIn 0.15s ease',
                }}
              >
                <div
                  style={{
                    background: isLicensing ? '#fcfdfb' : '#f9fbf9',
                    padding: '16px 20px',
                    borderRadius: '8px',
                    border: isLicensing ? '1px solid #dbe5db' : '1px solid #e1e7e3',
                    fontSize: '0.92rem',
                    lineHeight: '1.6',
                    color: '#2c3e35',
                    whiteSpace: 'pre-wrap',
                    fontFamily: isLicensing ? 'monospace' : 'inherit',
                  }}
                >
                  {inq.message}
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    flexWrap: 'wrap',
                    gap: '10px',
                    marginTop: '16px',
                  }}
                >
                  {isLicensing ? (
                    <>
                      <a
                        href={negotiateMailto}
                        className="button button-outline"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '0.82rem',
                          textDecoration: 'none',
                        }}
                      >
                        <MessageSquareQuote size={15} />
                        <span>Negociar Proposta</span>
                      </a>
                      <a
                        href={acceptMailto}
                        className="button button-primary"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '0.82rem',
                          textDecoration: 'none',
                        }}
                      >
                        <Check size={15} />
                        <span>Aceitar & Formalizar</span>
                      </a>
                    </>
                  ) : (
                    <a
                      href={mailtoUrl}
                      className="button button-primary"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        textDecoration: 'none',
                      }}
                    >
                      <Reply size={16} />
                      <span>Responder por E-mail</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
