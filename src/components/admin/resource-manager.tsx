'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import * as AlertDialog from '@radix-ui/react-alert-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ArrowLeft, ArrowRight, CheckCircle2, Copy, ExternalLink, FileImage, Filter, Inbox, LoaderCircle, MoreHorizontal, Pencil, Plus, RefreshCw, Search, ShieldCheck, Upload, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { RecordForm, maputoInput } from './admin-form';
import { type AdminModule, type AdminRecord, mayEdit, mayPublish, recordTitle, statusLabel, statusOptions } from './config';
import { useLanguage } from '@/components/i18n/language-context';

type ListResponse = { data: AdminRecord[]; count: number; page: number; pageSize: number; error?: string };
type PendingAction = { record: AdminRecord; action: string; label: string };
const dateFormatterPt = new Intl.DateTimeFormat('pt-MZ', { timeZone: 'Africa/Maputo', dateStyle: 'medium', timeStyle: 'short' });
const dateFormatterEn = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Maputo', dateStyle: 'medium', timeStyle: 'short' });

const STATUS_EN: Record<string, string> = {
  draft: 'Draft',
  pending_review: 'Pending review',
  published: 'Published',
  scheduled: 'Scheduled',
  unpublished: 'Unpublished',
  archived: 'Archived',
  disabled: 'Disabled',
  trashed: 'Trashed',
};

const LABEL_EN: Record<string, string> = {
  'Conteúdos': 'Content',
  'Website': 'Website',
  'Administração': 'Administration',
  'Artistas': 'Artists',
  'artista': 'artist',
  'Eventos': 'Events',
  'evento': 'event',
  'Projectos': 'Projects',
  'projecto': 'project',
  'Publicações': 'News & Posts',
  'publicação': 'post',
  'Oportunidades': 'Opportunities',
  'oportunidade': 'opportunity',
  'Galerias': 'Galleries',
  'galeria': 'gallery',
  'Páginas': 'Pages',
  'página': 'page',
  'Menus': 'Menus',
  'menu': 'menu',
  'Biblioteca de media': 'Media Library',
  'ficheiro': 'file',
  'Parceiros': 'Partners',
  'parceiro': 'partner',
  'Direcção e equipa': 'Board & Team',
  'membro': 'member',
  'Redes sociais': 'Social Links',
  'rede social': 'social link',
  'Mensagens de contacto': 'Contact Messages',
  'mensagem': 'message',
  'Auditoria': 'Audit Log',
  'registo': 'record',
  'Nome': 'Name',
  'Título': 'Title',
  'Estado': 'Status',
  'Especialidade': 'Specialty',
  'Localização': 'Location',
  'Local': 'Venue',
  'Data': 'Date',
  'Início': 'Start',
  'Prazo': 'Deadline',
  'Promotor': 'Promoter',
  'Categoria': 'Category',
  'Assunto': 'Subject',
  'Email': 'Email',
  'Acção': 'Action',
  'Recurso': 'Resource',
  'Registo': 'Created',
  'Identificador': 'Identifier',
  'Funções': 'Roles',
  'Ordem': 'Order',
  'Activo': 'Active',
  'Destaque': 'Featured',
  'Público': 'Public',
  'Ficheiro': 'File',
  'Cargo': 'Role',
  'Slug': 'Slug',
};

function trLabel(label: string, isEn: boolean): string {
  if (!isEn) return label;
  return LABEL_EN[label] ?? label;
}

export async function adminRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...options, cache: 'no-store', headers: { ...(options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...options?.headers } });
  const result = await response.json().catch(() => ({})) as { error?: string; message?: string };
  if (!response.ok) throw new Error(result.error || result.message || (response.status === 403 ? 'Não tem permissão para esta operação.' : 'Não foi possível concluir a operação. Tente novamente.'));
  return result as T;
}

function displayValue(value: unknown, key = '', isEn = false): string {
  if (value === null || value === undefined || value === '') return '—';
  if (key === 'status') return isEn ? (STATUS_EN[String(value)] ?? statusLabel(value)) : statusLabel(value);
  if (typeof value === 'boolean') return value ? (isEn ? 'Yes' : 'Sim') : (isEn ? 'No' : 'Não');
  if (key.endsWith('_at') || key === 'deadline') return Number.isFinite(Date.parse(String(value))) ? (isEn ? dateFormatterEn : dateFormatterPt).format(new Date(String(value))) : String(value);
  if (Array.isArray(value)) return value.map((item) => typeof item === 'object' && item ? String((item as Record<string, unknown>).role ?? (item as Record<string, unknown>).name ?? JSON.stringify(item)) : String(item)).join(', ') || '—';
  if (typeof value === 'object') return String((value as Record<string, unknown>).name ?? (value as Record<string, unknown>).title ?? (value as Record<string, unknown>).original_name ?? (value as Record<string, unknown>).text ?? JSON.stringify(value));
  return String(value);
}

function StatusBadge({ status, isEn = false }: { status: unknown; isEn?: boolean }) {
  return <span className={`adm-status adm-status-${String(status)}`}>{isEn ? (STATUS_EN[String(status)] ?? statusLabel(status)) : statusLabel(status)}</span>;
}

function UploadForm({ onComplete, onCancel }: { onComplete: () => void; onCancel: () => void }) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  return <form onSubmit={async (event) => {
    event.preventDefault(); setError('');
    const data = new FormData(event.currentTarget);
    const file = data.get('file');
    if (!(file instanceof File) || !file.size) { setError('Seleccione um ficheiro.'); return; }
    if (file.size > 4 * 1024 * 1024) { setError('O ficheiro deve ter no máximo 4 MB.'); return; }
    data.set('is_public', data.get('is_public') ? 'true' : 'false'); setSaving(true);
    try { await adminRequest('/api/admin/media', { method: 'POST', body: data }); onComplete(); } catch (error) { setError(error instanceof Error ? error.message : 'Não foi possível carregar o ficheiro.'); } finally { setSaving(false); }
  }}><div className="adm-form-scroll"><label className="adm-upload-zone"><Upload size={30} aria-hidden="true" /><strong>Escolha um ficheiro</strong><span>JPEG, PNG, WebP ou AVIF · até 4 MB</span><input type="file" name="file" accept="image/jpeg,image/png,image/webp,image/avif" required disabled={saving} /></label><label className="adm-field"><span>Texto alternativo</span><input name="alt_text" maxLength={1000} disabled={saving} /><small>Descreva o que aparece na imagem, sem começar por “imagem de”.</small></label><label className="adm-field"><span>Créditos e autoria</span><input name="credit" maxLength={500} disabled={saving} /></label><label className="adm-checkbox-label"><input type="checkbox" name="is_public" disabled={saving} /><span>Disponibilizar publicamente. Confirmo a autorização para publicar este ficheiro.</span></label>{error && <p className="adm-error" role="alert">{error}</p>}</div><div className="adm-dialog-footer"><button className="adm-button" type="button" onClick={onCancel} disabled={saving}>Cancelar</button><button className="adm-button adm-button-primary" type="submit" disabled={saving}>{saving ? <LoaderCircle className="adm-spin" size={17} aria-hidden="true" /> : <Upload size={17} aria-hidden="true" />}{saving ? 'A carregar…' : 'Carregar ficheiro'}</button></div></form>;
}

function RevisionHistory({ resource, record, onRestored, canRestore }: { resource: string; record: AdminRecord; onRestored: () => void; canRestore: boolean }) {
  const [revisions, setRevisions] = useState<AdminRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [restoring, setRestoring] = useState('');
  const [selected, setSelected] = useState<AdminRecord | null>(null);
  useEffect(() => { const controller = new AbortController(); adminRequest<{ data: AdminRecord[] }>(`/api/admin/revisions?resource=${resource}&record_id=${record.id}`, { signal: controller.signal }).then((result) => setRevisions(result.data)).catch((error) => { if (!controller.signal.aborted) setError(error.message); }).finally(() => setLoading(false)); return () => controller.abort(); }, [resource, record.id]);
  return <div className="adm-form-scroll">{loading ? <p className="adm-loading"><LoaderCircle className="adm-spin" size={20} aria-hidden="true" />A consultar versões…</p> : revisions.length ? <div className="adm-revisions">{revisions.map((revision) => <article key={revision.id}><div><strong>{displayValue(revision.created_at, 'created_at')}</strong><p className="adm-hint">Responsável: {String(revision.created_by ?? revision.actor_id ?? 'registado na auditoria')}</p></div><button type="button" className="adm-button adm-button-small" onClick={() => setSelected(revision)}>Comparar</button>{canRestore && <AlertDialog.Root><AlertDialog.Trigger className="adm-button adm-button-small" disabled={!!restoring}>Recuperar</AlertDialog.Trigger><AlertDialog.Portal><AlertDialog.Overlay className="adm-overlay" /><AlertDialog.Content className="adm-confirm"><AlertDialog.Title>Recuperar esta versão?</AlertDialog.Title><AlertDialog.Description>O conteúdo actual será substituído pelos dados desta revisão. A operação ficará registada na auditoria.</AlertDialog.Description><div className="adm-dialog-footer"><AlertDialog.Cancel className="adm-button">Cancelar</AlertDialog.Cancel><AlertDialog.Action className="adm-button adm-button-primary" onClick={async (event) => { event.preventDefault(); setRestoring(revision.id); setError(''); try { await adminRequest('/api/admin/revisions', { method: 'POST', body: JSON.stringify({ resource, record_id: record.id, revision_id: revision.id }) }); onRestored(); } catch (error) { setError(error instanceof Error ? error.message : 'Não foi possível recuperar a versão.'); } finally { setRestoring(''); } }}>{restoring ? 'A recuperar…' : 'Recuperar versão'}</AlertDialog.Action></div></AlertDialog.Content></AlertDialog.Portal></AlertDialog.Root>}</article>)}</div> : <p className="adm-empty-inline">Este registo ainda não tem versões anteriores.</p>}{selected && <div className="adm-comparison"><h3>Comparação de versões</h3><div><section><h4>Actual</h4><pre>{JSON.stringify(record, null, 2)}</pre></section><section><h4>Versão seleccionada</h4><pre>{JSON.stringify(selected.data ?? selected.snapshot ?? selected, null, 2)}</pre></section></div></div>}{error && <p className="adm-error" role="alert">{error}</p>}</div>;
}

export function ResourceManager({ config, roles }: { config: AdminModule; roles: string[] }) {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const moduleTitle = trLabel(config.title, isEn);
  const moduleSingular = trLabel(config.singular, isEn);
  const moduleGroup = trLabel(config.group, isEn);
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const search = params.get('search') ?? '';
  const status = params.get('status') ?? '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [rows, setRows] = useState<AdminRecord[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reload, setReload] = useState(0);
  const [editor, setEditor] = useState<{ record: AdminRecord | null } | null>(() => params.get('new') === '1' && mayEdit(roles, config.resource) && !config.readOnly ? { record: null } : null);
  const [detail, setDetail] = useState<AdminRecord | null>(null);
  const [history, setHistory] = useState<AdminRecord | null>(null);
  const [upload, setUpload] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [scheduleDate, setScheduleDate] = useState('');
  const [roleRecord, setRoleRecord] = useState<AdminRecord | null>(null);
  const [selectedRole, setSelectedRole] = useState('viewer');
  const [roleAction, setRoleAction] = useState('grant');
  const editable = mayEdit(roles, config.resource) && !config.readOnly;
  const publisher = mayPublish(roles);
  const pageSize = 12;
  const parentFilters = Object.fromEntries(['page_id','menu_id','artist_id','event_id','project_id','gallery_id'].flatMap(key => params.get(key) && config.fields.some(field => field.key === key) ? [[key, params.get(key)!]] : []));
  const parentQuery = new URLSearchParams(parentFilters).toString();

  function query(changes: Record<string, string>) { const next = new URLSearchParams(params.toString()); for (const [key, value] of Object.entries(changes)) { if (value) next.set(key, value); else next.delete(key); } router.replace(`${pathname}?${next.toString()}`, { scroll: false }); }
  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true); setError('');
    const query = new URLSearchParams({ search, status, page: String(page), pageSize: String(pageSize) });
    for (const [key, value] of new URLSearchParams(parentQuery)) query.set(key, value);
    try { const result = await adminRequest<ListResponse>(`/api/admin/${config.resource}?${query}`, { signal }); setRows(result.data); setCount(result.count); } catch (error) { if (!signal.aborted) setError(error instanceof Error ? error.message : 'Não foi possível carregar os dados.'); } finally { if (!signal.aborted) setLoading(false); }
  }, [config.resource, search, status, page, parentQuery]);
  useEffect(() => { const controller = new AbortController(); void load(controller.signal); return () => controller.abort(); }, [load, reload]);
  function refreshed(message: string) { setSuccess(message); setReload((value) => value + 1); }
  async function action(record: AdminRecord, action: string, label: string) {
    setSaving(true); setFormError(''); setError('');
    try { await adminRequest(config.resource === 'media_assets' && action === 'publish' ? '/api/admin/media' : `/api/admin/${config.resource}`, { method: !config.editorial && action === 'trash' ? 'DELETE' : 'PATCH', body: JSON.stringify({ id: record.id, ...(!config.editorial && action === 'trash' ? {} : { action }), ...(action === 'schedule' ? { published_at: new Date(`${scheduleDate}+02:00`).toISOString() } : {}) }) }); setPendingAction(null); refreshed(`${label}: operação confirmada.`); } catch (error) { const message = error instanceof Error ? error.message : 'Não foi possível concluir a operação.'; if (pendingAction) setFormError(message); else setError(message); } finally { setSaving(false); }
  }
  function openAction(record: AdminRecord, actionName: string, label: string) { setFormError(''); setScheduleDate(''); setPendingAction({ record, action: actionName, label }); }
  function rowMenu(record: AdminRecord) {
    return <DropdownMenu.Root><DropdownMenu.Trigger className="adm-icon-button" aria-label={`Mais acções para ${recordTitle(record)}`}><MoreHorizontal size={19} /></DropdownMenu.Trigger><DropdownMenu.Portal><DropdownMenu.Content className="adm-dropdown" align="end" sideOffset={6}>
      <DropdownMenu.Item className="adm-dropdown-item" onSelect={() => setDetail(record)}>Ver detalhes</DropdownMenu.Item>
      {config.editorial && <><DropdownMenu.Item asChild className="adm-dropdown-item"><Link href={`/preview/${config.resource}/${record.id}`} target="_blank" rel="noreferrer">Pré-visualização privada<ExternalLink size={14} /></Link></DropdownMenu.Item>{roles.some(role => ['super_admin','admin','editor','publisher'].includes(role)) && <DropdownMenu.Item className="adm-dropdown-item" onSelect={() => setHistory(record)}>Histórico de versões</DropdownMenu.Item>}</>}
      {config.resource === 'artists' && <><DropdownMenu.Item asChild className="adm-dropdown-item"><Link href={`/admin/categorias-artistas?artist_id=${record.id}`}>Gerir categorias do artista</Link></DropdownMenu.Item><DropdownMenu.Item asChild className="adm-dropdown-item"><Link href={`/admin/obras?artist_id=${record.id}`}>Gerir obras e portefólio</Link></DropdownMenu.Item></>}
      {config.resource === 'events' && <DropdownMenu.Item asChild className="adm-dropdown-item"><Link href={`/admin/artistas-eventos?event_id=${record.id}`}>Gerir artistas participantes</Link></DropdownMenu.Item>}
      {config.resource === 'projects' && <DropdownMenu.Item asChild className="adm-dropdown-item"><Link href={`/admin/artistas-projectos?project_id=${record.id}`}>Gerir artistas envolvidos</Link></DropdownMenu.Item>}
      {config.resource === 'galleries' && <DropdownMenu.Item asChild className="adm-dropdown-item"><Link href={`/admin/itens-galeria?gallery_id=${record.id}`}>Gerir itens da galeria</Link></DropdownMenu.Item>}
      {config.resource === 'pages' && <DropdownMenu.Item asChild className="adm-dropdown-item"><Link href={`/admin/blocos?page_id=${record.id}`}>Gerir blocos da página</Link></DropdownMenu.Item>}
      {config.resource === 'navigation_menus' && <DropdownMenu.Item asChild className="adm-dropdown-item"><Link href={`/admin/links-menu?menu_id=${record.id}`}>Gerir ligações do menu</Link></DropdownMenu.Item>}
      {config.resource === 'media_assets' && !!(record.public_url || record.url) && <DropdownMenu.Item className="adm-dropdown-item" onSelect={async () => { try { await navigator.clipboard.writeText(String(record.public_url ?? record.url)); setSuccess('Ligação copiada.'); } catch { setError('Não foi possível copiar. Consulte a ligação nos detalhes do ficheiro.'); } }}><Copy size={14} />Copiar ligação pública</DropdownMenu.Item>}
      {editable && <><DropdownMenu.Separator className="adm-dropdown-separator" />{config.editorial && <>{publisher && record.status !== 'published' && !['trashed','archived','disabled'].includes(String(record.status)) && <DropdownMenu.Item className="adm-dropdown-item" disabled={saving} onSelect={() => openAction(record, 'publish', 'Publicar')}>Publicar</DropdownMenu.Item>}{record.status === 'draft' && <DropdownMenu.Item className="adm-dropdown-item" disabled={saving} onSelect={() => void action(record, 'submit_review', 'Enviar para revisão')}>Enviar para revisão</DropdownMenu.Item>}{publisher && record.status === 'published' && <DropdownMenu.Item className="adm-dropdown-item" onSelect={() => openAction(record, 'unpublish', 'Despublicar')}>Despublicar</DropdownMenu.Item>}{publisher && ['draft','pending_review','unpublished'].includes(String(record.status)) && <DropdownMenu.Item className="adm-dropdown-item" onSelect={() => openAction(record, 'schedule', 'Agendar publicação')}>Agendar publicação</DropdownMenu.Item>}{config.fields.some((field) => field.key === 'is_featured') && <DropdownMenu.Item className="adm-dropdown-item" disabled={saving} onSelect={() => void action(record, record.is_featured ? 'unfeature' : 'feature', record.is_featured ? 'Retirar destaque' : 'Destacar')}>{record.is_featured ? 'Retirar destaque' : 'Destacar'}</DropdownMenu.Item>}<DropdownMenu.Item className="adm-dropdown-item" disabled={saving} onSelect={() => void action(record, 'duplicate', 'Duplicar')}>Duplicar como rascunho</DropdownMenu.Item>{['archived','trashed','disabled'].includes(String(record.status)) ? <DropdownMenu.Item className="adm-dropdown-item" disabled={saving} onSelect={() => void action(record, 'restore', 'Restaurar para rascunho')}>Restaurar para rascunho</DropdownMenu.Item> : <><DropdownMenu.Item className="adm-dropdown-item" onSelect={() => openAction(record, 'archive', 'Arquivar')}>Arquivar</DropdownMenu.Item>{config.resource === 'artists' && (record.is_active === false ? <DropdownMenu.Item className="adm-dropdown-item" disabled={saving} onSelect={() => void action(record, 'activate', 'Activar artista')}>Activar artista</DropdownMenu.Item> : <DropdownMenu.Item className="adm-dropdown-item" onSelect={() => openAction(record, 'disable', 'Desactivar artista')}>Desactivar artista</DropdownMenu.Item>)}</>}</>}{!['contact_submissions','media_assets'].includes(config.resource) && <DropdownMenu.Item className="adm-dropdown-item adm-danger-text" onSelect={() => openAction(record, 'trash', config.resource === 'media_assets' ? 'Eliminar ficheiro' : 'Mover para o lixo')}>{config.resource === 'media_assets' ? 'Eliminar ficheiro' : 'Mover para o lixo'}</DropdownMenu.Item>}</>}
      {config.resource === 'media_assets' && editable && !record.is_public && <DropdownMenu.Item className="adm-dropdown-item" onSelect={() => openAction(record, 'publish', 'Aprovar publicação do ficheiro')}>Aprovar publicação do ficheiro</DropdownMenu.Item>}
      {config.resource === 'users' && roles.includes('super_admin') && <DropdownMenu.Item className="adm-dropdown-item" onSelect={() => { setRoleRecord(record); setFormError(''); }}>Gerir permissões</DropdownMenu.Item>}
    </DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root>;
  }

  return <><div className="adm-page-header"><div><p className="adm-eyebrow">{moduleGroup}</p><h1>{moduleTitle}</h1><p>{isEn ? `Manage ${moduleTitle.toLowerCase()} in the KAYALAMI platform.` : config.description}</p></div>{editable && config.resource !== 'contact_submissions' && <button className="adm-button adm-button-primary" onClick={() => { setFormError(''); if (config.resource === 'media_assets') setUpload(true); else setEditor({ record: null }); }}>{config.resource === 'media_assets' ? <Upload size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}{config.resource === 'media_assets' ? (isEn ? 'Upload file' : 'Carregar ficheiro') : (isEn ? `Create ${moduleSingular}` : `Criar ${config.singular}`)}</button>}</div>
    {success && <div className="adm-success" role="status"><CheckCircle2 size={18} aria-hidden="true" /><span>{success}</span><button className="adm-icon-button" aria-label="Close" onClick={() => setSuccess('')}><X size={16} /></button></div>}
    {parentQuery && <p className="adm-filter-context">{isEn ? 'Showing records linked to current selection.' : 'A mostrar registos associados à selecção actual.'} <Link href={pathname}>{isEn ? 'Show all' : 'Mostrar todos'}</Link></p>}
    <section className="adm-panel" aria-label={moduleTitle}><div className="adm-table-toolbar"><form className="adm-resource-search" role="search" onSubmit={(event) => { event.preventDefault(); query({ search: String(new FormData(event.currentTarget).get('search') ?? ''), page: '' }); }}><Search size={18} aria-hidden="true" /><label className="adm-sr-only" htmlFor="resource-search">{isEn ? `Search ${moduleTitle.toLowerCase()}` : `Pesquisar ${config.title.toLowerCase()}`}</label><input id="resource-search" placeholder={isEn ? `Search ${moduleTitle.toLowerCase()}…` : `Pesquisar ${config.title.toLowerCase()}…`} name="search" key={search} defaultValue={search} /><button type="submit" className="adm-button adm-button-small">{isEn ? 'Search' : 'Pesquisar'}</button></form><div className="adm-filter-controls">{config.editorial && <label className="adm-status-filter"><Filter size={16} aria-hidden="true" /><span className="adm-sr-only">{isEn ? 'Filter by status' : 'Filtrar por estado'}</span><select value={status} onChange={(event) => query({ status: event.target.value, page: '' })}><option value="">{isEn ? 'All statuses' : 'Todos os estados'}</option>{statusOptions.map((option) => <option key={option.value} value={option.value}>{isEn ? (STATUS_EN[option.value] ?? option.label) : option.label}</option>)}</select></label>}<button className="adm-icon-button" aria-label={isEn ? 'Refresh list' : 'Actualizar lista'} disabled={loading} onClick={() => setReload((value) => value + 1)}><RefreshCw size={18} className={loading ? 'adm-spin' : ''} /></button></div></div>
      {config.editorial && <div className="adm-quick-filter-tabs" style={{ display: "flex", gap: "8px", margin: "14px 20px 8px", flexWrap: "wrap", alignItems: "center" }}><span style={{ fontSize: "11px", fontWeight: 700, color: "var(--adm-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>{isEn ? 'Filter:' : 'Filtrar:'}</span><button type="button" className={`adm-button adm-button-small ${!status ? 'adm-button-primary' : ''}`} onClick={() => query({ status: '', page: '' })} style={{ minHeight: "30px", padding: "3px 12px", fontSize: "11px" }}>{isEn ? 'All' : 'Todos'}</button><button type="button" className={`adm-button adm-button-small ${status === 'pending_review' ? 'adm-button-primary' : ''}`} onClick={() => query({ status: 'pending_review', page: '' })} style={{ minHeight: "30px", padding: "3px 12px", fontSize: "11px", ...(status === 'pending_review' ? {} : { borderColor: "#f2c34d", background: "#fdf8ec", color: "#8a5800", fontWeight: 600 }) }}>⏳ {isEn ? 'Pending approval' : 'Aguardam aprovação'}</button><button type="button" className={`adm-button adm-button-small ${status === 'published' ? 'adm-button-primary' : ''}`} onClick={() => query({ status: 'published', page: '' })} style={{ minHeight: "30px", padding: "3px 12px", fontSize: "11px" }}>{isEn ? 'Published' : 'Publicados'}</button><button type="button" className={`adm-button adm-button-small ${status === 'draft' ? 'adm-button-primary' : ''}`} onClick={() => query({ status: 'draft', page: '' })} style={{ minHeight: "30px", padding: "3px 12px", fontSize: "11px" }}>{isEn ? 'Drafts' : 'Rascunhos'}</button></div>}
      {error ? <div className="adm-resource-error" role="alert"><h2>{isEn ? 'Could not load records' : 'Não foi possível carregar os registos'}</h2><p>{error}</p><button className="adm-button" onClick={() => setReload((value) => value + 1)}>{isEn ? 'Try again' : 'Tentar novamente'}</button></div> : loading ? <div className="adm-table-loading" role="status"><LoaderCircle className="adm-spin" size={24} aria-hidden="true" /><span>{isEn ? `Loading ${moduleTitle.toLowerCase()}…` : `A carregar ${config.title.toLowerCase()}…`}</span></div> : rows.length === 0 ? <div className="adm-empty"><span className="adm-empty-icon"><Inbox size={30} aria-hidden="true" /></span><h2>{search || status ? (isEn ? 'No results found' : 'Nenhum resultado encontrado') : (isEn ? `No ${moduleTitle.toLowerCase()} yet` : `Ainda não há ${config.title.toLowerCase()}`)}</h2><p>{search || status ? (isEn ? 'Try another search or clear filters.' : 'Experimente outra pesquisa ou remova os filtros.') : (isEn ? 'Records you create will appear here.' : `Os registos que criar vão aparecer aqui. ${config.editorial ? 'Comece com um rascunho e publique quando estiver pronto.' : ''}`)}</p>{(search || status) && <button className="adm-button" onClick={() => query({ search: '', status: '', page: '' })}>{isEn ? 'Clear filters' : 'Limpar filtros'}</button>}</div> : <><div className="adm-table-wrap"><table className="adm-table"><thead><tr>{config.columns.map((column) => <th scope="col" key={column.key}>{trLabel(column.label, isEn)}</th>)}<th scope="col" className="adm-actions-column"><span className="adm-sr-only">{isEn ? 'Actions' : 'Acções'}</span></th></tr></thead><tbody>{rows.map((record) => <tr key={record.id}>{config.columns.map((column, index) => <td key={column.key} data-label={trLabel(column.label, isEn)}>{column.key === 'status' && config.editorial ? <StatusBadge status={record.status} isEn={isEn} /> : index === 0 ? <div className="adm-record-name">{config.resource === 'media_assets' && (record.signed_url || record.public_url) && String(record.mime_type).startsWith('image/') ? <img className="adm-media-thumbnail" src={String(record.signed_url ?? record.public_url)} alt={String(record.alt_text ?? '')} width={42} height={42} /> : config.resource === 'media_assets' ? <FileImage size={21} aria-hidden="true" /> : null}<div><button className="adm-text-button" onClick={() => { setFormError(''); if (editable) setEditor({ record }); else setDetail(record); }}>{displayValue(record[column.key], column.key, isEn)}</button>{config.editorial && !!record.is_featured && <small className="adm-featured-label">{isEn ? 'Featured' : 'Em destaque'}</small>}</div></div> : <span className="adm-cell-value">{displayValue(record[column.key], column.key, isEn)}</span>}</td>)}<td className="adm-row-actions">{editable && publisher && record.status === 'pending_review' && <button type="button" className="adm-button adm-button-small" style={{ background: "#17663e", color: "#fff", border: "none", padding: "4px 10px", fontSize: "11px", display: "inline-flex", alignItems: "center", gap: "5px", borderRadius: "4px", fontWeight: 600 }} title={isEn ? "Approve and publish" : "Aprovar e publicar imediatamente"} disabled={saving} onClick={() => void action(record, 'publish', isEn ? 'Approve' : 'Aprovar artista')}><CheckCircle2 size={13} aria-hidden="true" /><span>{isEn ? 'Approve' : 'Aprovar'}</span></button>}{editable && <button className="adm-icon-button" aria-label={isEn ? `Edit ${recordTitle(record)}` : `Editar ${recordTitle(record)}`} onClick={() => { setFormError(''); setEditor({ record }); }}><Pencil size={17} /></button>}{rowMenu(record)}</td></tr>)}</tbody></table></div><div className="adm-pagination"><p>{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, count)} {isEn ? 'of' : 'de'} {count} {isEn ? 'records' : 'registos'}</p><div><button className="adm-button adm-button-small" disabled={page <= 1} onClick={() => query({ page: String(page - 1) })}><ArrowLeft size={16} aria-hidden="true" />{isEn ? 'Previous' : 'Anterior'}</button><span aria-live="polite">{isEn ? 'Page' : 'Página'} {page} {isEn ? 'of' : 'de'} {Math.max(1, Math.ceil(count / pageSize))}</span><button className="adm-button adm-button-small" disabled={page * pageSize >= count} onClick={() => query({ page: String(page + 1) })}>{isEn ? 'Next' : 'Seguinte'}<ArrowRight size={16} aria-hidden="true" /></button></div></div></>}
    </section>
    <Dialog.Root open={!!editor} onOpenChange={(open) => { if (!open && !saving) setEditor(null); }}><Dialog.Portal><Dialog.Overlay className="adm-overlay" /><Dialog.Content className="adm-dialog adm-dialog-wide" onInteractOutside={(event) => { if (saving) event.preventDefault(); }}><div className="adm-dialog-header"><div><Dialog.Title>{editor?.record ? `Editar ${config.singular}` : `Criar ${config.singular}`}</Dialog.Title><Dialog.Description>{editor?.record ? recordTitle(editor.record) : 'Preencha os campos e confirme para guardar na base de dados.'}</Dialog.Description></div><Dialog.Close className="adm-icon-button" aria-label="Fechar editor" disabled={saving}><X size={20} /></Dialog.Close></div>{editor && <RecordForm key={editor.record?.id ?? 'new'} config={config} record={editor.record} defaults={parentFilters} saving={saving} error={formError} onCancel={() => setEditor(null)} onSubmit={async (values) => { setSaving(true); setFormError(''); try { await adminRequest(`/api/admin/${config.resource}`, { method: editor.record ? 'PATCH' : 'POST', body: JSON.stringify({ ...(editor.record ? { id: editor.record.id } : {}), ...values }) }); const wasEdit = !!editor.record; setEditor(null); refreshed(wasEdit ? 'Alterações guardadas e confirmadas.' : `${config.singular.charAt(0).toUpperCase()}${config.singular.slice(1)} criado e confirmado.`); } catch (error) { setFormError(error instanceof Error ? error.message : 'Não foi possível guardar.'); } finally { setSaving(false); } }} />}</Dialog.Content></Dialog.Portal></Dialog.Root>
    <Dialog.Root open={!!detail} onOpenChange={(open) => { if (!open) setDetail(null); }}><Dialog.Portal><Dialog.Overlay className="adm-overlay" /><Dialog.Content className="adm-dialog"><div className="adm-dialog-header"><div><Dialog.Title>Detalhes do registo</Dialog.Title><Dialog.Description>{detail ? recordTitle(detail) : ''}</Dialog.Description></div><Dialog.Close className="adm-icon-button" aria-label="Fechar detalhes"><X size={20} /></Dialog.Close></div><div className="adm-form-scroll"><dl className="adm-detail-list">{detail && Object.entries(detail).map(([key, value]) => <div key={key}><dt>{config.fields.find((field) => field.key === key)?.label ?? config.columns.find((column) => column.key === key)?.label ?? key}</dt><dd>{displayValue(value, key)}</dd></div>)}</dl></div></Dialog.Content></Dialog.Portal></Dialog.Root>
    <Dialog.Root open={upload} onOpenChange={setUpload}><Dialog.Portal><Dialog.Overlay className="adm-overlay" /><Dialog.Content className="adm-dialog"><div className="adm-dialog-header"><div><Dialog.Title>Carregar ficheiro</Dialog.Title><Dialog.Description>Apenas ficheiros autorizados. O servidor valida formato, conteúdo e permissões.</Dialog.Description></div><Dialog.Close className="adm-icon-button" aria-label="Fechar carregamento"><X size={20} /></Dialog.Close></div><UploadForm onCancel={() => setUpload(false)} onComplete={() => { setUpload(false); refreshed('Ficheiro carregado e confirmado.'); }} /></Dialog.Content></Dialog.Portal></Dialog.Root>
    <Dialog.Root open={!!history} onOpenChange={(open) => { if (!open) setHistory(null); }}><Dialog.Portal><Dialog.Overlay className="adm-overlay" /><Dialog.Content className="adm-dialog adm-dialog-wide"><div className="adm-dialog-header"><div><Dialog.Title>Histórico de versões</Dialog.Title><Dialog.Description>{history ? recordTitle(history) : ''}</Dialog.Description></div><Dialog.Close className="adm-icon-button" aria-label="Fechar histórico"><X size={20} /></Dialog.Close></div>{history && <RevisionHistory resource={config.resource} record={history} canRestore={editable} onRestored={() => { setHistory(null); refreshed('Versão recuperada e confirmada.'); }} />}</Dialog.Content></Dialog.Portal></Dialog.Root>
    <AlertDialog.Root open={!!pendingAction} onOpenChange={(open) => { if (!open && !saving) setPendingAction(null); }}><AlertDialog.Portal><AlertDialog.Overlay className="adm-overlay" /><AlertDialog.Content className="adm-confirm"><AlertDialog.Title>{pendingAction?.label}?</AlertDialog.Title><AlertDialog.Description>{pendingAction?.action === 'publish' ? config.resource === 'media_assets' ? 'O ficheiro ficará acessível publicamente. Confirme a autorização do artista ou do titular dos direitos antes de aprovar.' : 'O conteúdo ficará disponível no website público, se cumprir os requisitos de publicação e autorização.' : pendingAction?.action === 'schedule' ? 'A publicação acontecerá na data definida. Introduza a hora de Maputo.' : pendingAction?.action === 'trash' && config.resource === 'media_assets' ? 'O servidor verifica se este ficheiro está em utilização antes de permitir a eliminação.' : !config.editorial && pendingAction?.action === 'trash' ? 'Este registo será eliminado. O servidor verifica as dependências. Esta operação não pode ser anulada pelo painel.' : 'O conteúdo deixa de estar visível publicamente. Os dados e relações históricas serão preservados.'}<br /><strong>{pendingAction ? recordTitle(pendingAction.record) : ''}</strong></AlertDialog.Description>{pendingAction?.action === 'schedule' && <label className="adm-field"><span>Data e hora da publicação (Maputo)</span><input type="datetime-local" value={scheduleDate} min={maputoInput(new Date().toISOString())} onChange={(event) => setScheduleDate(event.target.value)} /></label>}{formError && <p className="adm-error" role="alert">{formError}</p>}<div className="adm-dialog-footer"><AlertDialog.Cancel className="adm-button" disabled={saving}>Cancelar</AlertDialog.Cancel><AlertDialog.Action className={`adm-button ${['publish','schedule'].includes(pendingAction?.action ?? '') ? 'adm-button-primary' : 'adm-button-danger'}`} disabled={saving || (pendingAction?.action === 'schedule' && (!scheduleDate || Date.parse(`${scheduleDate}+02:00`) <= Date.now()))} onClick={(event) => { event.preventDefault(); if (pendingAction) void action(pendingAction.record, pendingAction.action, pendingAction.label); }}>{saving ? 'A confirmar…' : pendingAction?.label}</AlertDialog.Action></div></AlertDialog.Content></AlertDialog.Portal></AlertDialog.Root>
    <Dialog.Root open={!!roleRecord} onOpenChange={(open) => { if (!open && !saving) setRoleRecord(null); }}><Dialog.Portal><Dialog.Overlay className="adm-overlay" /><Dialog.Content className="adm-dialog"><div className="adm-dialog-header"><div><Dialog.Title>Gerir permissões</Dialog.Title><Dialog.Description>Esta operação exige a função Super Admin e MFA e fica registada na auditoria.</Dialog.Description></div><Dialog.Close className="adm-icon-button" aria-label="Fechar permissões" disabled={saving}><X size={20} /></Dialog.Close></div><form onSubmit={async (event) => { event.preventDefault(); if (!roleRecord) return; setSaving(true); setFormError(''); try { await adminRequest('/api/admin/users', { method: 'PATCH', body: JSON.stringify({ user_id: roleRecord.user_id ?? roleRecord.id, role: selectedRole, action: roleAction }) }); setRoleRecord(null); refreshed('Permissão actualizada e confirmada.'); } catch (error) { setFormError(error instanceof Error ? error.message : 'Não foi possível alterar a permissão.'); } finally { setSaving(false); } }}><div className="adm-form-scroll"><p><strong>{roleRecord ? recordTitle(roleRecord) : ''}</strong></p><label className="adm-field"><span>Função</span><select value={selectedRole} onChange={(event) => setSelectedRole(event.target.value)}>{[{ value: 'viewer', label: 'Consulta' }, { value: 'media_manager', label: 'Gestor de media' }, { value: 'editor', label: 'Editor' }, { value: 'publisher', label: 'Publicador' }, { value: 'admin', label: 'Administrador' }, { value: 'super_admin', label: 'Super administrador' }].map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}</select></label><label className="adm-field"><span>Operação</span><select value={roleAction} onChange={(event) => setRoleAction(event.target.value)}><option value="grant">Atribuir função</option><option value="revoke">Retirar função</option></select></label>{formError && <p className="adm-error" role="alert">{formError}</p>}</div><div className="adm-dialog-footer"><button className="adm-button" type="button" disabled={saving} onClick={() => setRoleRecord(null)}>Cancelar</button><button className="adm-button adm-button-primary" type="submit" disabled={saving}><ShieldCheck size={17} aria-hidden="true" />{saving ? 'A confirmar…' : 'Confirmar permissão'}</button></div></form></Dialog.Content></Dialog.Portal></Dialog.Root>
  </>;
}
