'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/components/i18n/language-context';
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  Printer,
  Search,
  RefreshCw,
  Eye,
  ShieldCheck,
  Music,
  Landmark,
  User,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  FileText,
  ChevronDown,
  ChevronUp,
  X,
  Send,
  LoaderCircle,
  ExternalLink,
} from 'lucide-react';
import { adminRequest } from './resource-manager';
import { mayPublish } from './config';
import { createClient } from '@/lib/supabase/client';
import type { ArtistMembershipData } from '@/lib/membership';
import { OfficialMembershipForm } from '@/components/artist/official-membership-form';

interface MembershipItem {
  artist: {
    id: string;
    name: string;
    slug: string;
    specialty: string;
    location: string;
    status: string;
    owner_id: string | null;
    created_at: string;
    updated_at: string;
  };
  email: string;
  phone: string;
  membership: ArtistMembershipData | null;
  status: string;
}

interface ApiResponse {
  data: MembershipItem[];
  count: number;
  pendingCount: number;
  approvedCount: number;
  changesCount: number;
  totalCount: number;
  page: number;
  pageSize: number;
}

export function ArtistMemberships({ roles }: { roles: string[] }) {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [statusFilter, setStatusFilter] = useState('submitted');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modalItem, setModalItem] = useState<MembershipItem | null>(null);

  const canPublish = mayPublish(roles);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    adminRequest<ApiResponse>(
      `/api/admin/memberships?status=${encodeURIComponent(statusFilter)}&search=${encodeURIComponent(search)}&page=${page}`,
      { signal: controller.signal }
    )
      .then((data) => {
        setResult(data);
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Não foi possível carregar as inscrições.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [statusFilter, search, page, reload]);

  // Real-time synchronization for admin memberships
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel('admin-memberships-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'artist_private_details' },
        () => {
          setReload((n) => n + 1);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'artists' },
        () => {
          setReload((n) => n + 1);
        }
      )
      .subscribe();

    const interval = setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        setReload((n) => n + 1);
      }
    }, 4000);

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <>
      <div className="adm-page-header">
        <div>
          <p className="adm-eyebrow">{isEn ? 'Musical Membership & Copyright' : 'Filiação Musical & Direitos de Autor'}</p>
          <h1>{isEn ? 'Member Registrations' : 'Inscrições de Membros Musicais'}</h1>
          <p>
            {isEn
              ? 'Management, review, and official approval of registration forms for composers, authors, producers, and publishers.'
              : 'Gestão, revisão e homologação oficial das fichas de inscrição de compositores, autores, produtores e editoras.'}
          </p>
        </div>
        <button
          type="button"
          className="adm-button"
          onClick={() => {
            setReload((n) => n + 1);
          }}
          disabled={loading}
        >
          <RefreshCw size={15} className={loading ? 'adm-spin' : ''} /> {isEn ? 'Refresh' : 'Actualizar'}
        </button>
      </div>

      {/* Metric Counters */}
      <div className="adm-metrics" style={{ marginBottom: 24 }}>
        <button
          type="button"
          className={`adm-metric adm-metric-yellow ${statusFilter === 'submitted' ? 'active' : ''}`}
          onClick={() => {
            setStatusFilter('submitted');
            setPage(1);
          }}
          style={{ cursor: 'pointer', textAlign: 'left', background: statusFilter === 'submitted' ? '#fff9e6' : undefined }}
        >
          <div className="adm-metric-top">
            <span>{isEn ? 'Pending Review' : 'A Aguardar Revisão'}</span>
            <Clock size={20} />
          </div>
          <strong>{result?.pendingCount ?? '—'}</strong>
          <p>{isEn ? 'Submitted forms awaiting approval' : 'Fichas submetidas pendentes de homologação'}</p>
        </button>

        <button
          type="button"
          className={`adm-metric adm-metric-green ${statusFilter === 'approved' ? 'active' : ''}`}
          onClick={() => {
            setStatusFilter('approved');
            setPage(1);
          }}
          style={{ cursor: 'pointer', textAlign: 'left', background: statusFilter === 'approved' ? '#f0f9ed' : undefined }}
        >
          <div className="adm-metric-top">
            <span>{isEn ? 'Approved Members' : 'Membros Homologados'}</span>
            <ShieldCheck size={20} />
          </div>
          <strong>{result?.approvedCount ?? '—'}</strong>
          <p>{isEn ? 'Officially approved registrations' : 'Inscrições aprovadas oficialmente'}</p>
        </button>

        <button
          type="button"
          className={`adm-metric adm-metric-red ${statusFilter === 'changes_requested' ? 'active' : ''}`}
          onClick={() => {
            setStatusFilter('changes_requested');
            setPage(1);
          }}
          style={{ cursor: 'pointer', textAlign: 'left', background: statusFilter === 'changes_requested' ? '#fdf2f2' : undefined }}
        >
          <div className="adm-metric-top">
            <span>{isEn ? 'Changes Requested' : 'Alterações Pedidas'}</span>
            <AlertCircle size={20} />
          </div>
          <strong>{result?.changesCount ?? '—'}</strong>
          <p>{isEn ? 'Awaiting artist updates' : 'Aguardam correcções pelo artista'}</p>
        </button>

        <button
          type="button"
          className={`adm-metric adm-metric-blue ${statusFilter === 'all' ? 'active' : ''}`}
          onClick={() => {
            setStatusFilter('all');
            setPage(1);
          }}
          style={{ cursor: 'pointer', textAlign: 'left', background: statusFilter === 'all' ? '#eef5ff' : undefined }}
        >
          <div className="adm-metric-top">
            <span>{isEn ? 'Total Records' : 'Total de Registos'}</span>
            <FileText size={20} />
          </div>
          <strong>{result?.totalCount ?? '—'}</strong>
          <p>{isEn ? 'All member applications' : 'Todas as candidaturas de membros'}</p>
        </button>
      </div>

      {/* Search & Status Filters */}
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { id: 'submitted', label: isEn ? 'Pending' : 'Pendentes' },
            { id: 'approved', label: isEn ? 'Approved' : 'Homologadas' },
            { id: 'changes_requested', label: isEn ? 'Changes Requested' : 'Alterações Pedidas' },
            { id: 'all', label: isEn ? 'All Forms' : 'Todas as Fichas' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="adm-button"
              style={
                statusFilter === tab.id
                  ? { background: '#075941', color: '#fff', borderColor: '#075941', fontWeight: 700 }
                  : {}
              }
              onClick={() => {
                setStatusFilter(tab.id);
                setPage(1);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, minWidth: 260 }}>
          <Search size={16} color="#718274" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={isEn ? 'Search by name, tax ID, email, bank…' : 'Pesquisar por nome, NUIT, email, banco…'}
            style={{
              padding: '8px 12px',
              fontSize: '13px',
              border: '1px solid #d4dfd2',
              borderRadius: '6px',
              width: '100%',
              background: '#fff',
            }}
          />
        </div>
      </div>

      {error && (
        <div className="adm-error" role="alert">
          <p>{error}</p>
        </div>
      )}

      {loading && !result && (
        <p className="adm-loading">
          <LoaderCircle size={20} className="adm-spin" /> {isEn ? 'Loading member registrations…' : 'A carregar inscrições de membros…'}
        </p>
      )}

      {/* Items list */}
      {result && result.data.length === 0 && (
        <div className="adm-panel" style={{ padding: 36, textAlign: 'center' }}>
          <ShieldCheck size={36} color="#839987" style={{ margin: '0 auto 12px' }} />
          <h3>{isEn ? 'No registrations found in this status.' : 'Nenhuma inscrição encontrada neste estado.'}</h3>
          <p style={{ color: '#68776a', fontSize: '12px' }}>
            {statusFilter === 'submitted'
              ? (isEn ? 'All submitted registration forms have been approved.' : 'Todas as fichas de inscrição submetidas foram homologadas.')
              : (isEn ? 'No records match the selected filters.' : 'Não há registos que correspondam aos filtros seleccionados.')}
          </p>
        </div>
      )}

      {result?.data.map((item) => (
        <MembershipCard
          key={item.artist.id}
          item={item}
          isExpanded={expandedId === item.artist.id}
          onToggleExpand={() => setExpandedId((prev) => (prev === item.artist.id ? null : item.artist.id))}
          canPublish={canPublish}
          onOpenPdfModal={() => setModalItem(item)}
          onDecisionDone={() => {
            setReload((n) => n + 1);
          }}
        />
      ))}

      {/* Pagination */}
      {result && result.count > 0 && (
        <div className="adm-pagination">
          <p>
            A mostrar {result.data.length} de {result.count} inscrições · Página {page}
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="adm-button"
              disabled={page === 1}
              onClick={() => setPage((n) => Math.max(1, n - 1))}
            >
              Anterior
            </button>
            <button
              type="button"
              className="adm-button"
              disabled={page * result.pageSize >= result.count}
              onClick={() => setPage((n) => n + 1)}
            >
              Seguinte
            </button>
          </div>
        </div>
      )}

      {/* Official KAYALAMI PDF Printable Modal */}
      {modalItem && modalItem.membership && (
        <div
          className="ka-modal-overlay ka-print-wrapper ka-membership-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(0, 0, 0, 0.7)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '24px 16px',
            overflowY: 'auto',
          }}
        >
          <div
            className="ka-modal-content ka-print-modal-content ka-membership-modal-content"
            style={{
              background: '#fff',
              borderRadius: '8px',
              width: '100%',
              maxWidth: '920px',
              padding: '24px',
              position: 'relative',
              boxShadow: '0 12px 40px rgba(0,0,0,0.3)',
            }}
          >
            <button
              type="button"
              className="no-print"
              onClick={() => setModalItem(null)}
              style={{
                position: 'absolute',
                top: 16,
                right: 16,
                background: '#f1f4ee',
                border: 0,
                borderRadius: '50%',
                width: 36,
                height: 36,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
              title="Fechar"
            >
              <X size={18} />
            </button>

            <OfficialMembershipForm
              membership={modalItem.membership}
              email={modalItem.email || modalItem.membership.phone || ''}
              memberId={modalItem.artist.id}
              issuedAt={modalItem.membership.approved_at || modalItem.membership.submitted_at || new Date().toISOString()}
            />
          </div>
        </div>
      )}
    </>
  );
}

function MembershipCard({
  item,
  isExpanded,
  onToggleExpand,
  canPublish,
  onOpenPdfModal,
  onDecisionDone,
}: {
  item: MembershipItem;
  isExpanded: boolean;
  onToggleExpand: () => void;
  canPublish: boolean;
  onOpenPdfModal: () => void;
  onDecisionDone: () => void;
}) {
  const mem = item.membership;
  const [comment, setComment] = useState('');
  const [showCommentBox, setShowCommentBox] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const stageName = mem?.stage_name || item.artist.name;
  const fullName = mem ? `${mem.first_name} ${mem.last_name}`.trim() : item.artist.name;
  const isPublisher = mem?.member_type === 'publisher';

  const isApproved = item.status === 'approved';
  const isChangesRequested = item.status === 'changes_requested';
  const isPending = item.status === 'submitted' || item.status === 'under_review';

  async function handleDecision(decision: 'approve' | 'request_changes') {
    setActionError('');
    setActionSuccess('');

    if (decision === 'request_changes' && comment.trim().length < 3) {
      setActionError('Por favor, indique as correcções que o artista deve efectuar.');
      return;
    }

    setBusy(true);
    try {
      await adminRequest('/api/admin/memberships', {
        method: 'POST',
        body: JSON.stringify({
          artist_id: item.artist.id,
          decision,
          comment: comment.trim(),
        }),
      });

      setActionSuccess(
        decision === 'approve'
          ? 'Membro homologado com sucesso! O artista foi notificado e o perfil está publicado.'
          : 'Pedido de alterações enviado para o portal do artista.'
      );
      setShowCommentBox(false);
      setComment('');
      onDecisionDone();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Falha ao guardar a decisão.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article
      className="adm-panel"
      style={{
        padding: '24px',
        marginBottom: '20px',
        borderLeft: isApproved
          ? '4px solid #178248'
          : isPending
          ? '4px solid #d49a18'
          : isChangesRequested
          ? '4px solid #ab2b2d'
          : '4px solid #cad2c5',
      }}
    >
      {/* Header */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 16,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: 20, margin: 0, fontWeight: 700 }}>{stageName}</h2>
            {fullName !== stageName && (
              <span style={{ fontSize: 13, color: '#68776a' }}>({fullName})</span>
            )}
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '11px',
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: '4px',
                background: isPublisher ? '#e6f0fa' : '#ebf5e9',
                color: isPublisher ? '#1b5b9e' : '#1c6630',
              }}
            >
              {isPublisher ? <Landmark size={13} /> : <Music size={13} />}
              {isPublisher ? 'Editor / Produtor (Publisher)' : 'Compositor / Autor (Writer)'}
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '11px',
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: '4px',
                background: isApproved ? '#e2f4df' : isPending ? '#fdf4db' : '#fdeaea',
                color: isApproved ? '#1d7335' : isPending ? '#946608' : '#9c2424',
              }}
            >
              {isApproved && <CheckCircle2 size={13} />}
              {isPending && <Clock size={13} />}
              {isChangesRequested && <AlertCircle size={13} />}
              {isApproved
                ? 'Homologado Oficialmente'
                : isPending
                ? 'Submetido · A Aguardar Homologação'
                : isChangesRequested
                ? 'Alterações Solicitadas'
                : 'Incompleto'}
            </span>
          </div>
          <p style={{ margin: '6px 0 0', fontSize: '11px', color: '#6a786d' }}>
            Submetido em:{' '}
            <strong>
              {mem?.submitted_at
                ? new Date(mem.submitted_at).toLocaleDateString('pt-MZ', { day: '2-digit', month: 'long', year: 'numeric' })
                : new Date(item.artist.created_at).toLocaleDateString('pt-MZ')}
            </strong>
            {mem?.approved_at && (
              <>
                {' '}
                · Homologado em: <strong>{new Date(mem.approved_at).toLocaleDateString('pt-MZ')}</strong>
              </>
            )}
          </p>
        </div>

        {/* Top Actions */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {mem && (
            <button
              type="button"
              className="adm-button adm-button-small"
              onClick={onOpenPdfModal}
              title="Visualizar e Imprimir Ficha Oficial em Formato PDF"
            >
              <Printer size={14} /> Ficha Oficial PDF
            </button>
          )}

          <Link
            href={`/artistas/${item.artist.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="adm-button adm-button-small"
          >
            Perfil Público <ExternalLink size={13} />
          </Link>

          <button
            type="button"
            className="adm-button adm-button-small"
            onClick={onToggleExpand}
            style={{ fontWeight: 600 }}
          >
            {isExpanded ? (
              <>
                Menos Detalhes <ChevronUp size={14} />
              </>
            ) : (
              <>
                Mais Detalhes <ChevronDown size={14} />
              </>
            )}
          </button>
        </div>
      </header>

      {/* Quick Summary Pill Bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 12,
          padding: '12px 16px',
          background: '#f8faf6',
          borderRadius: 6,
          border: '1px solid #e1e7dc',
          fontSize: '12px',
        }}
      >
        <div>
          <span style={{ color: '#6d7b6f', fontSize: '10px', display: 'block' }}>NUIT</span>
          <strong>{mem?.nuit || '—'}</strong>
        </div>
        <div>
          <span style={{ color: '#6d7b6f', fontSize: '10px', display: 'block' }}>Documento</span>
          <strong>
            {mem?.id_type?.toUpperCase() || 'BI'}: {mem?.id_number || '—'}
          </strong>
        </div>
        <div>
          <span style={{ color: '#6d7b6f', fontSize: '10px', display: 'block' }}>Localização</span>
          <strong>
            {mem?.city || item.artist.location || '—'}
            {mem?.province ? `, ${mem.province}` : ''}
          </strong>
        </div>
        <div>
          <span style={{ color: '#6d7b6f', fontSize: '10px', display: 'block' }}>Instituição Bancária</span>
          <strong>{mem?.bank_name?.split('(')[0] || '—'}</strong>
        </div>
        <div>
          <span style={{ color: '#6d7b6f', fontSize: '10px', display: 'block' }}>NIB para Royalties</span>
          <strong style={{ fontFamily: 'monospace', letterSpacing: '0.05em' }}>{mem?.nib || '—'}</strong>
        </div>
      </div>

      {/* Expanded Details Drawer */}
      {isExpanded && (
        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px dashed #dbe3d7' }}>
          {/* Section 1: Civil Identification */}
          <div style={{ marginBottom: 18 }}>
            <h4 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#075941', margin: '0 0 10px' }}>
              01 / Dados Civis e Identificação Legal
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, fontSize: '12px' }}>
              <div>
                <span style={{ color: '#6d7b6f' }}>Nome Civil:</span> <strong>{mem ? `${mem.title || ''} ${mem.first_name} ${mem.middle_name || ''} ${mem.last_name}`.trim() : fullName}</strong>
              </div>
              <div>
                <span style={{ color: '#6d7b6f' }}>Nome Artístico:</span> <strong>{stageName}</strong>
              </div>
              <div>
                <span style={{ color: '#6d7b6f' }}>Data de Nascimento:</span> <strong>{mem?.date_of_birth || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6d7b6f' }}>Nacionalidade:</span> <strong>{mem?.nationality || 'Moçambicana'}</strong>
              </div>
              <div>
                <span style={{ color: '#6d7b6f' }}>Documento:</span> <strong>{mem?.id_type?.toUpperCase() || 'BI'}: {mem?.id_number || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6d7b6f' }}>Validade:</span> <strong>{mem?.id_expiry_date || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6d7b6f' }}>NUIT:</span> <strong>{mem?.nuit || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6d7b6f' }}>Morada:</span> <strong>{mem?.address || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6d7b6f' }}>Cidade / Província:</span> <strong>{mem?.city || '—'}, {mem?.province || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6d7b6f' }}>Contacto Telefónico / WhatsApp:</span> <strong>{mem?.phone || item.phone || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6d7b6f' }}>Email:</span> <strong>{item.email || '—'}</strong>
              </div>
            </div>
          </div>

          {/* Section 2: Musical Rights & Categories */}
          <div style={{ marginBottom: 18 }}>
            <h4 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#075941', margin: '0 0 10px' }}>
              02 / Atribuição e Titularidade Musical
            </h4>
            <div style={{ fontSize: '12px' }}>
              <p style={{ margin: '0 0 8px', color: '#6d7b6f' }}>Categorias Profissionais em que atua:</p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                {mem?.professional_categories && mem.professional_categories.length > 0 ? (
                  mem.professional_categories.map((cat) => (
                    <span
                      key={cat}
                      style={{
                        padding: '4px 10px',
                        background: '#e9f2e7',
                        border: '1px solid #c9dec5',
                        color: '#075941',
                        borderRadius: 4,
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    >
                      {cat}
                    </span>
                  ))
                ) : (
                  <span style={{ color: '#778879' }}>Nenhuma categoria especificada.</span>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
                <div>
                  <span style={{ color: '#6d7b6f' }}>Categoria de Titular de Direitos:</span>{' '}
                  <strong>{mem?.rights_category || 'Autor / Compositor'}</strong>
                </div>
                <div>
                  <span style={{ color: '#6d7b6f' }}>Território de Representação:</span>{' '}
                  <strong>{mem?.territory === 'mocambique' ? 'Apenas Moçambique' : 'Mundial (Todos os países)'}</strong>
                </div>
                {mem?.other_society_enrolled && (
                  <div>
                    <span style={{ color: '#6d7b6f' }}>Inscrito noutra sociedade:</span>{' '}
                    <strong>{mem.other_society_name} ({mem.other_society_territory})</strong>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Banking Details for Royalties */}
          <div style={{ marginBottom: 18, background: '#f5f7ee', padding: 14, borderRadius: 6, border: '1px solid #dce4d5' }}>
            <h4 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#075941', margin: '0 0 10px' }}>
              03 / Dados Bancários Confidenciais para Royalties
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, fontSize: '12px' }}>
              <div>
                <span style={{ color: '#6d7b6f' }}>Banco:</span> <strong>{mem?.bank_name || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6d7b6f' }}>Titular da Conta:</span> <strong>{mem?.account_holder || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6d7b6f' }}>Número de Conta:</span> <strong>{mem?.account_number || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6d7b6f' }}>NIB (21 dígitos):</span> <strong style={{ fontFamily: 'monospace' }}>{mem?.nib || '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6d7b6f' }}>IBAN (MZ59...):</span> <strong style={{ fontFamily: 'monospace' }}>{mem?.iban || '—'}</strong>
              </div>
              {mem?.swift_bic && (
                <div>
                  <span style={{ color: '#6d7b6f' }}>SWIFT / BIC:</span> <strong>{mem.swift_bic}</strong>
                </div>
              )}
            </div>
          </div>

          {/* Section 4: Attached Documents */}
          {(mem?.id_document_url || mem?.bank_proof_url || mem?.nuit_proof_url) && (
            <div style={{ marginBottom: 18 }}>
              <h4 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#075941', margin: '0 0 10px' }}>
                04 / Documentos de Suporte Anexados
              </h4>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 12 }}>
                {mem?.id_document_url && (
                  <a
                    href={mem.id_document_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="adm-button adm-button-small"
                  >
                    <FileText size={14} /> Fotocópia de B.I. / Passaporte ↗
                  </a>
                )}
                {mem?.bank_proof_url && (
                  <a
                    href={mem.bank_proof_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="adm-button adm-button-small"
                  >
                    <Landmark size={14} /> Comprovativo Bancário (NIB) ↗
                  </a>
                )}
                {mem?.nuit_proof_url && (
                  <a
                    href={mem.nuit_proof_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="adm-button adm-button-small"
                  >
                    <CreditCard size={14} /> Comprovativo de NUIT ↗
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Review comment history if any */}
          {mem?.review_notes && (
            <div style={{ padding: 12, background: '#fcf8ec', border: '1px solid #ebd9a2', borderRadius: 6, fontSize: 12, color: '#775712', marginBottom: 14 }}>
              <strong>Nota da equipa:</strong> {mem.review_notes}
            </div>
          )}
        </div>
      )}

      {/* Decision feedback */}
      {actionError && <p className="adm-error" style={{ margin: '14px 0 0' }}>{actionError}</p>}
      {actionSuccess && <p className="adm-success" style={{ margin: '14px 0 0' }}>{actionSuccess}</p>}

      {/* Action Footer */}
      <footer
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
          flexWrap: 'wrap',
          marginTop: 16,
          paddingTop: 14,
          borderTop: '1px solid #e5ebe1',
        }}
      >
        <div style={{ fontSize: 11, color: '#68776a' }}>
          Estado do perfil no catálogo: <strong>{item.artist.status}</strong>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {!isApproved && canPublish && (
            <button
              type="button"
              className="adm-button adm-button-primary"
              disabled={busy}
              onClick={() => handleDecision('approve')}
              style={{ background: '#075941', borderColor: '#075941' }}
            >
              <CheckCircle2 size={16} /> {busy ? 'A homologar…' : 'Homologar & Aprovar Membro'}
            </button>
          )}

          {!showCommentBox ? (
            <button
              type="button"
              className="adm-button"
              disabled={busy}
              onClick={() => setShowCommentBox(true)}
            >
              Pedir Alterações
            </button>
          ) : (
            <button
              type="button"
              className="adm-button"
              onClick={() => {
                setShowCommentBox(false);
                setComment('');
              }}
            >
              Cancelar
            </button>
          )}
        </div>
      </footer>

      {/* Comment Input Box for Changes Requested */}
      {showCommentBox && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleDecision('request_changes');
          }}
          style={{ marginTop: 14, padding: 16, background: '#fafaf8', borderRadius: 6, border: '1px solid #dededc' }}
        >
          <label style={{ display: 'block', marginBottom: 8, fontSize: 12, fontWeight: 600 }}>
            Explique ao artista o que precisa de corrigir (o artista recebe esta mensagem no seu portal):
          </label>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            disabled={busy}
            placeholder="Ex.: Por favor anexe uma foto nítida do documento de identificação ou confirme o número de NIB da conta bancária."
            style={{ width: '100%', padding: '10px 12px', fontSize: 13, border: '1px solid #d4ded3', borderRadius: 6, boxSizing: 'border-box' }}
            required
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
            <button
              type="button"
              className="adm-button"
              disabled={busy}
              onClick={() => setShowCommentBox(false)}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="adm-button adm-button-danger"
              disabled={busy || comment.trim().length < 3}
            >
              <Send size={15} /> {busy ? 'A enviar…' : 'Enviar Pedido de Alterações'}
            </button>
          </div>
        </form>
      )}
    </article>
  );
}
