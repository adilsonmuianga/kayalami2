'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUpRight, ChevronRight, Disc, FileText, Globe, LayoutDashboard, LogOut, Menu, Search, Settings, ShieldCheck, Users, X } from 'lucide-react';
import { useState } from 'react';
import { NotificationCenter } from '@/components/notifications/notification-center';
import { LogoutConfirmModal } from '@/components/common/logout-confirm-modal';
import { LanguageToggle } from '@/components/i18n/language-toggle';
import { useLanguage } from '@/components/i18n/language-context';
import { adminModules } from './config';

const roleNamesPt: Record<string, string> = { super_admin: 'Super administrador', admin: 'Administrador', editor: 'Editor', publisher: 'Publicador', media_manager: 'Gestor de media', viewer: 'Consulta' };
const roleNamesEn: Record<string, string> = { super_admin: 'Super Admin', admin: 'Administrator', editor: 'Editor', publisher: 'Publisher', media_manager: 'Media Manager', viewer: 'Viewer' };

const moduleTitlesEn: Record<string, string> = {
  artistas: 'Artists',
  categorias: 'Artistic Categories',
  eventos: 'Events',
  projectos: 'Projects',
  publicacoes: 'News',
  oportunidades: 'Opportunities',
  galeria: 'Galleries',
  galerias: 'Galleries',
  paginas: 'Pages',
  menus: 'Navigation Menus',
  media: 'Media Library',
  parceiros: 'Partners',
  equipa: 'Board & Team',
  redes: 'Social Links',
  mensagens: 'Contact Messages',
  utilizadores: 'Administrators & Privileges',
  auditoria: 'Audit Log',
};

const groupNamesEn: Record<string, string> = {
  'Conteúdos': 'Content',
  'Website': 'Website',
  'Administração': 'Administration',
};

export function AdminShell({ children, email, roles }: { children: React.ReactNode; email: string; roles: string[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const { t, language } = useLanguage();
  const isEn = language === 'en';
  const roleNames = isEn ? roleNamesEn : roleNamesPt;

  const current = adminModules.find((item) => pathname === `/admin/${item.slug}`);
  const currentTitle = current ? (isEn ? (moduleTitlesEn[current.slug] ?? current.title) : current.title) : undefined;
  const routeNames: Record<string, string> = {
    '/admin': t('admin.nav.overview', 'Visão geral'),
    '/admin/configuracoes': t('admin.nav.settings', 'Configurações'),
    '/admin/seo': t('admin.nav.seo', 'SEO do website'),
    '/admin/seguranca': t('admin.nav.security', 'Segurança'),
    '/admin/revisoes-artistas': t('admin.nav.reviews', 'Revisões dos artistas'),
    '/admin/inscricoes': t('admin.nav.memberships', 'Inscrições de Membros'),
    '/admin/obras-musicais': isEn ? 'Repertoire & Musical Works' : 'Repertório & Obras Musicais',
  };
  const pageName = currentTitle ?? (routeNames[pathname] ?? t('admin.group.admin', 'Administração'));

  const navigation = <>
    <Link href="/admin" className="adm-brand" onClick={() => setOpen(false)} aria-label="KAYALAMI"><span><img src="/images/kayalami-logo-light.png" alt="KAYALAMI" width={174} height={64} /><small>{t('admin.portalKind', 'ESPAÇO DE GESTÃO')}</small></span></Link>
    <nav aria-label={t('admin.group.admin', 'Administração')} className="adm-navigation">{roles.some(role=>['super_admin','admin','editor','publisher'].includes(role))&&<>
      <Link className={pathname==='/admin/inscricoes'?'adm-nav-link active':'adm-nav-link'} href="/admin/inscricoes" onClick={()=>setOpen(false)}><ShieldCheck size={18} aria-hidden="true"/>{t('admin.nav.memberships', 'Inscrições de Membros')}</Link>
      <Link className={pathname==='/admin/obras-musicais'?'adm-nav-link active':'adm-nav-link'} href="/admin/obras-musicais" onClick={()=>setOpen(false)}><Disc size={18} aria-hidden="true"/>{t('admin.nav.works', 'Repertório & Obras')}</Link>
      <Link className={pathname==='/admin/revisoes-artistas'?'adm-nav-link active':'adm-nav-link'} href="/admin/revisoes-artistas" onClick={()=>setOpen(false)}><Users size={18} aria-hidden="true"/>{t('admin.nav.reviews', 'Revisões dos artistas')}</Link>
    </>}
      <Link className={pathname === '/admin' ? 'adm-nav-link active' : 'adm-nav-link'} href="/admin" aria-current={pathname === '/admin' ? 'page' : undefined} onClick={() => setOpen(false)}><LayoutDashboard size={18} aria-hidden="true" />{t('admin.nav.overview', 'Visão geral')}</Link>
      {(['Conteúdos', 'Website', 'Administração'] as const).map((group) => <div key={group} className="adm-nav-group"><p>{isEn ? groupNamesEn[group] : group}</p>{adminModules.filter((item) => item.group === group && !['blocos','links-menu','categorias-artistas','artistas-eventos','artistas-projectos','itens-galeria','obras'].includes(item.slug) && (item.slug !== 'utilizadores' || roles.includes('super_admin')) && (item.slug !== 'auditoria' || roles.some(role => ['super_admin','admin'].includes(role))) && (item.slug !== 'mensagens' || roles.some(role => ['super_admin','admin'].includes(role)))).map((item) => <Link key={item.slug} className={pathname === `/admin/${item.slug}` ? 'adm-nav-link active' : 'adm-nav-link'} href={`/admin/${item.slug}`} onClick={() => setOpen(false)} aria-current={pathname === `/admin/${item.slug}` ? 'page' : undefined}>{item.resource === 'users' ? <Users size={17} aria-hidden="true" /> : <FileText size={17} aria-hidden="true" />}{isEn ? (moduleTitlesEn[item.slug] ?? item.title) : item.title}</Link>)}{group === 'Website' && <><Link className={pathname === '/admin/configuracoes' ? 'adm-nav-link active' : 'adm-nav-link'} href="/admin/configuracoes" onClick={() => setOpen(false)}><Settings size={17} aria-hidden="true" />{t('admin.nav.settings', 'Configurações')}</Link><Link className={pathname === '/admin/seo' ? 'adm-nav-link active' : 'adm-nav-link'} href="/admin/seo" onClick={() => setOpen(false)}><Globe size={17} aria-hidden="true" />{t('admin.nav.seo', 'SEO do website')}</Link></>}{group === 'Administração' && <Link className={pathname === '/admin/seguranca' ? 'adm-nav-link active' : 'adm-nav-link'} href="/admin/seguranca" onClick={() => setOpen(false)}><ShieldCheck size={17} aria-hidden="true" />{t('admin.nav.security', 'Segurança')}</Link>}</div>)}
    </nav>
    <div className="adm-sidebar-bottom"><Link href="/" className="adm-nav-link"><ArrowUpRight size={17} aria-hidden="true" />{t('admin.visitWebsite', 'Visitar website')}</Link><div className="adm-account"><span className="adm-avatar" aria-hidden="true">{email.slice(0, 1).toUpperCase()}</span><div><strong title={email}>{email}</strong><small>{roles.map((role) => roleNames[role] ?? role).join(', ')}</small></div></div><div className="adm-logout-form"><button type="button" className="adm-logout-button" onClick={() => { setOpen(false); setLogoutOpen(true); }}><LogOut size={17} aria-hidden="true" /><span>{t('admin.logout', 'Terminar sessão')}</span></button></div></div>
  </>;

  return <div className="adm-app"><a href="#admin-main" className="adm-skip">{t('nav.skipToContent', 'Saltar para o conteúdo')}</a><aside className="adm-sidebar">{navigation}</aside><div className="adm-workspace"><header className="adm-topbar"><Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Trigger className="adm-icon-button adm-mobile-menu" aria-label={t('nav.openMenu', 'Abrir menu')}><Menu size={22} /></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="adm-overlay" /><Dialog.Content className="adm-mobile-sidebar"><Dialog.Title className="adm-sr-only">Menu</Dialog.Title><Dialog.Description className="adm-sr-only">Navigation</Dialog.Description><Dialog.Close className="adm-icon-button adm-mobile-close" aria-label={t('nav.closeMenu', 'Fechar menu')}><X size={22} /></Dialog.Close>{navigation}</Dialog.Content></Dialog.Portal></Dialog.Root><nav aria-label="Breadcrumb" className="adm-breadcrumb"><Link href="/admin">{t('admin.breadcrumbRoot', 'Gestão')}</Link><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{pageName}</span></nav><form action="/admin/artistas" className="adm-global-search" role="search"><Search size={17} aria-hidden="true" /><label htmlFor="admin-global-search" className="adm-sr-only">{t('admin.searchPlaceholder', 'Pesquisar artistas…')}</label><input id="admin-global-search" name="search" placeholder={t('admin.searchPlaceholder', 'Pesquisar artistas…')} /></form><LanguageToggle /><NotificationCenter /><span className="adm-session-badge"><ShieldCheck size={14} aria-hidden="true" />{t('admin.protectedSession', 'Sessão protegida')}</span><div className="adm-topbar-logout"><button type="button" className="adm-icon-button" title={t('admin.logout', 'Terminar sessão')} aria-label={t('admin.logout', 'Terminar sessão')} onClick={() => setLogoutOpen(true)}><LogOut size={18} aria-hidden="true" /></button></div></header><main id="admin-main" className="adm-main" tabIndex={-1}>{children}</main><footer className="adm-workspace-footer"><span>KAYALAMI · {t('auth.brandTagline', 'A Arte que Nos Une')}</span><span>{t('admin.timezone', 'Fuso horário: Africa/Maputo')}</span></footer></div><LogoutConfirmModal open={logoutOpen} onCancel={() => setLogoutOpen(false)} actionUrl="/auth/signout?next=/admin/login" portalLabel={isEn ? "KAYALAMI Management Portal" : "Espaço de Gestão KAYALAMI"} accountLabel={email} /></div>;
}
