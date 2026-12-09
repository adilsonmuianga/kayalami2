'use client';

import Link from 'next/link';
import { ArrowRight, CalendarDays, CheckCircle2, FileText, FolderKanban, Inbox, LoaderCircle, Palette, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminRequest } from './resource-manager';
import { useLanguage } from '@/components/i18n/language-context';

type Overview = { artists: number; activeArtists: number; inactiveArtists: number; events: number; upcomingEvents: number; projects: number; publishedPosts: number; pendingArtists?: number; pendingMemberships?: number; drafts: number; unansweredMessages: number | null };
type Activity = { id: string; action: string; table_name?: string; resource?: string; created_at: string };
const resourceNamesPt: Record<string, string> = { artists: 'Artistas', events: 'Eventos', projects: 'Projectos', posts: 'Publicações', pages: 'Páginas', site_settings: 'Configurações', media_assets: 'Media', user_roles: 'Permissões' };
const resourceNamesEn: Record<string, string> = { artists: 'Artists', events: 'Events', projects: 'Projects', posts: 'Posts', pages: 'Pages', site_settings: 'Settings', media_assets: 'Media', user_roles: 'Permissions' };
const actionNamesPt: Record<string, string> = { INSERT: 'Criação', UPDATE: 'Actualização', DELETE: 'Eliminação', insert: 'Criação', update: 'Actualização', delete: 'Eliminação' };
const actionNamesEn: Record<string, string> = { INSERT: 'Created', UPDATE: 'Updated', DELETE: 'Deleted', insert: 'Created', update: 'Updated', delete: 'Deleted' };

export function AdminDashboard() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const resourceNames = isEn ? resourceNamesEn : resourceNamesPt;
  const actionNames = isEn ? actionNamesEn : actionNamesPt;

  const [data, setData] = useState<Overview | null>(null);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    adminRequest<{ data: Overview; activity: Activity[] }>('/api/admin/overview', { signal: controller.signal })
      .then((result) => {
        setData(result.data);
        setActivity(result.activity);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reload]);

  const metrics = [
    { title: isEn ? 'Artists' : 'Artistas', value: data?.artists, detail: data ? (isEn ? `${data.activeArtists} active · ${data.inactiveArtists} inactive` : `${data.activeArtists} activos · ${data.inactiveArtists} inactivos`) : '', icon: Palette, href: '/admin/artistas', className: 'adm-metric-green' },
    { title: isEn ? 'Events' : 'Eventos', value: data?.events, detail: data ? (isEn ? `${data.upcomingEvents} upcoming` : `${data.upcomingEvents} com data futura`) : '', icon: CalendarDays, href: '/admin/eventos', className: 'adm-metric-yellow' },
    { title: isEn ? 'Projects' : 'Projectos', value: data?.projects, detail: isEn ? 'Registered initiatives' : 'Iniciativas registadas', icon: FolderKanban, href: '/admin/projectos', className: 'adm-metric-blue' },
    { title: isEn ? 'Published news' : 'Notícias publicadas', value: data?.publishedPosts, detail: isEn ? 'Live on website' : 'Disponíveis no website', icon: FileText, href: '/admin/publicacoes', className: 'adm-metric-red' },
  ];

  return (
    <>
      <div className="adm-page-header">
        <div>
          <p className="adm-eyebrow">{isEn ? 'Association workspace' : 'O espaço da associação'}</p>
          <h1>{isEn ? 'Making room for art.' : 'Vamos dar espaço à arte.'}</h1>
          <p>{isEn ? 'An overview of the community, content, and items needing your attention.' : 'Uma visão da comunidade, dos conteúdos e do que precisa da sua atenção.'}</p>
        </div>
        <Link href="/admin/publicacoes?new=1" className="adm-button adm-button-primary">
          <Plus size={18} aria-hidden="true" />{isEn ? 'Create post' : 'Criar publicação'}
        </Link>
      </div>

      {error && (
        <div className="adm-error" role="alert">
          <strong>{isEn ? 'Could not load overview.' : 'Não foi possível consultar o resumo.'}</strong>
          <p>{error}</p>
          <button className="adm-button adm-button-small" onClick={() => { setLoading(true); setError(''); setReload((value) => value + 1); }}>
            <RefreshCw size={15} aria-hidden="true" />{isEn ? 'Try again' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <div className="adm-metrics" aria-busy={loading}>
        {metrics.map((metric) => (
          <Link key={metric.title} className={`adm-metric ${metric.className}`} href={metric.href}>
            <div className="adm-metric-top">
              <span>{metric.title}</span>
              <metric.icon size={21} aria-hidden="true" />
            </div>
            <strong>{loading ? <span aria-label={isEn ? 'Loading' : 'A carregar'}>—</span> : metric.value ?? '—'}</strong>
            <p>{loading ? (isEn ? 'Querying database…' : 'A consultar a base de dados…') : metric.detail}</p>
            <ArrowRight className="adm-metric-arrow" size={19} aria-hidden="true" />
          </Link>
        ))}
      </div>

      <div className="adm-dashboard-columns">
        <section className="adm-panel">
          <div className="adm-panel-heading">
            <div>
              <p className="adm-eyebrow">{isEn ? 'Work in progress' : 'O trabalho continua'}</p>
              <h2>{isEn ? 'Needs attention' : 'A precisar de atenção'}</h2>
            </div>
            <span className="adm-panel-dot" aria-hidden="true" />
          </div>
          {loading ? (
            <p className="adm-loading"><LoaderCircle size={19} className="adm-spin" aria-hidden="true" />{isEn ? 'Checking tasks…' : 'A consultar tarefas…'}</p>
          ) : data ? (
            <div className="adm-task-list">
              {!!data.pendingMemberships && data.pendingMemberships > 0 && (
                <Link href="/admin/inscricoes" style={{ background: '#f0f8f4', borderColor: '#075941' }}>
                  <span className="adm-task-icon" style={{ background: '#075941', color: '#fff' }}><ShieldCheck size={21} aria-hidden="true" /></span>
                  <div>
                    <h3 style={{ color: '#075941' }}>{isEn ? 'Pending member registrations' : 'Inscrições de membros pendentes'}</h3>
                    <p>{isEn ? 'Official musical member forms awaiting approval.' : 'Fichas oficiais de membros musicais para homologação.'}</p>
                  </div>
                  <strong style={{ background: '#075941', color: '#fff', padding: '4px 10px', borderRadius: '12px', fontSize: '13px' }}>{data.pendingMemberships}</strong>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              )}
              {!!data.pendingArtists && data.pendingArtists > 0 && (
                <Link href="/admin/revisoes-artistas" style={{ background: '#fdf8ec', borderColor: '#f2c34d' }}>
                  <span className="adm-task-icon" style={{ background: '#f4b400', color: '#192b23' }}><Palette size={21} aria-hidden="true" /></span>
                  <div>
                    <h3 style={{ color: '#8a5800' }}>{isEn ? 'Artists awaiting approval' : 'Artistas a aguardar aprovação'}</h3>
                    <p>{isEn ? 'New profiles submitted for review and publishing.' : 'Novos perfis submetidos para revisão e publicação.'}</p>
                  </div>
                  <strong style={{ background: '#f4b400', color: '#192b23', padding: '4px 10px', borderRadius: '12px', fontSize: '13px' }}>{data.pendingArtists}</strong>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              )}
              <Link href="/admin/publicacoes">
                <span className="adm-task-icon"><FileText size={21} aria-hidden="true" /></span>
                <div>
                  <h3>{isEn ? 'Drafts & content under review' : 'Rascunhos e conteúdos em revisão'}</h3>
                  <p>{isEn ? 'Open editorial modules to continue.' : 'Consulte os módulos editoriais para continuar.'}</p>
                </div>
                <strong>{data.drafts}</strong>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              {data.unansweredMessages !== null && (
                <Link href="/admin/mensagens">
                  <span className="adm-task-icon"><Inbox size={21} aria-hidden="true" /></span>
                  <div>
                    <h3>{isEn ? 'Unanswered messages' : 'Mensagens por responder'}</h3>
                    <p>{isEn ? 'Follow up on community inquiries.' : 'Acompanhe os pedidos da comunidade.'}</p>
                  </div>
                  <strong>{data.unansweredMessages}</strong>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              )}
              {!data.pendingMemberships && !data.pendingArtists && data.drafts === 0 && (data.unansweredMessages === 0 || data.unansweredMessages === null) && (
                <p className="adm-all-clear">
                  <CheckCircle2 size={18} aria-hidden="true" />
                  {data.unansweredMessages === null
                    ? (isEn ? 'No pending drafts or reviews.' : 'Sem rascunhos ou revisões pendentes.')
                    : (isEn ? 'No pending drafts, reviews, or messages.' : 'Sem rascunhos, revisões ou mensagens por responder.')}
                </p>
              )}
            </div>
          ) : (
            <p className="adm-empty-inline">{isEn ? 'Summary will appear once loading completes.' : 'O resumo estará disponível quando a consulta for concluída.'}</p>
          )}
        </section>

        <section className="adm-panel adm-quick-panel">
          <div className="adm-panel-heading">
            <div>
              <p className="adm-eyebrow">{isEn ? 'Start here' : 'Começar por aqui'}</p>
              <h2>{isEn ? 'Quick shortcuts' : 'Atalhos úteis'}</h2>
            </div>
          </div>
          <div className="adm-shortcuts">
            {[
              { href: '/admin/artistas?new=1', icon: Palette, title: isEn ? 'Register artist' : 'Registar artista', text: isEn ? 'Grow the community' : 'Faça crescer a comunidade' },
              { href: '/admin/eventos?new=1', icon: CalendarDays, title: isEn ? 'Create event' : 'Criar evento', text: isEn ? 'Share the next gathering' : 'Partilhe o próximo encontro' },
              { href: '/admin/media', icon: FolderKanban, title: isEn ? 'Upload media' : 'Carregar media', text: isEn ? 'Photos, works & documents' : 'Fotografias, obras e documentos' },
            ].map((item) => (
              <Link key={item.href} href={item.href}>
                <item.icon size={21} aria-hidden="true" />
                <div><strong>{item.title}</strong><small>{item.text}</small></div>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section className="adm-panel adm-activity-panel">
        <div className="adm-panel-heading">
          <div>
            <p className="adm-eyebrow">{isEn ? 'Platform activity' : 'Movimento na plataforma'}</p>
            <h2>{isEn ? 'Recent activity' : 'Actividade recente'}</h2>
          </div>
          <Link href="/admin/auditoria" className="adm-text-link">
            {isEn ? 'View audit log' : 'Consultar auditoria'}<ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        {loading ? (
          <p className="adm-loading"><LoaderCircle size={19} className="adm-spin" aria-hidden="true" />{isEn ? 'Loading activity…' : 'A consultar actividade…'}</p>
        ) : activity.length ? (
          <ol className="adm-activity-list">
            {activity.slice(0, 6).map((item) => (
              <li key={item.id}>
                <span className="adm-activity-mark" aria-hidden="true"><FileText size={17} /></span>
                <div>
                  <strong>{actionNames[item.action] ?? item.action}</strong>
                  <p>{resourceNames[item.table_name ?? item.resource ?? ''] ?? item.table_name ?? item.resource ?? (isEn ? 'Content' : 'Conteúdo')}</p>
                </div>
                <time dateTime={item.created_at}>
                  {new Intl.DateTimeFormat(isEn ? 'en-GB' : 'pt-MZ', { timeZone: 'Africa/Maputo', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.created_at))}
                </time>
              </li>
            ))}
          </ol>
        ) : (
          <p className="adm-empty-inline">{isEn ? 'No activity available for this account yet.' : 'Ainda não há actividade disponível para esta conta.'}</p>
        )}
      </section>

      <p className="adm-data-note">
        {isEn
          ? 'Metrics are queried directly from the database. Editorial statuses are independent from event dates.'
          : 'Os indicadores são consultados directamente na base de dados. Os estados editoriais são independentes da data de realização dos eventos.'}
      </p>
    </>
  );
}
