'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import type { NavigationItem } from '@/lib/types';
import { safeHref } from '@/lib/utils';
import { LanguageToggle } from '@/components/i18n/language-toggle';
import { useLanguage } from '@/components/i18n/language-context';
import type { TranslationKey } from '@/lib/i18n';

function translateNavLabel(label: string, href: string, t: (k: TranslationKey, f: string) => string): string {
  if (href === '/' || label.toLowerCase() === 'início') return t('nav.home', label);
  if (href === '/artistas' || label.toLowerCase() === 'artistas') return t('nav.artists', label);
  if (href === '/eventos' || label.toLowerCase() === 'eventos') return t('nav.events', label);
  if (href === '/projectos' || label.toLowerCase() === 'projectos') return t('nav.projects', label);
  if (href === '/publicacoes' || label.toLowerCase().includes('notícia')) return t('nav.news', label);
  if (href === '/oportunidades' || label.toLowerCase() === 'oportunidades') return t('nav.opportunities', label);
  if (href === '/galeria' || label.toLowerCase() === 'galeria') return t('nav.gallery', label);
  if (href === '/sobre' || label.toLowerCase() === 'sobre') return t('nav.about', label);
  if (href === '/contactos' || label.toLowerCase() === 'contactos') return t('nav.contact', label);
  return label;
}

export function SiteHeader({logo, name, navigation}: {logo:string;name:string;navigation:NavigationItem[]}) {
  const [open,setOpen] = useState(false); const pathname = usePathname();
  const { t } = useLanguage();
  const links = navigation.filter(n=>n.is_active && !n.parent_id);
  return <header className="site-header"><div className="container header-inner">
    <Link className="brand" href="/" aria-label={`${name} — página inicial`} onClick={()=>setOpen(false)}><img src={safeHref(logo,'/images/kayalami-logo.jpeg')} alt={name} width="255" height="94" /></Link>
    <nav className="desktop-nav" aria-label="Navegação principal">{links.slice(0,6).map(n=><Link key={n.id} href={safeHref(n.href,'/')} aria-current={pathname===n.href?'page':undefined}>{translateNavLabel(n.label, n.href, t)}</Link>)}</nav>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <LanguageToggle />
      <Link className="button button-dark header-login" href="/entrar">{t('nav.artistArea', 'Área do artista')} <ArrowUpRight size={17}/></Link>
    </div>
    <button className="mobile-menu-button button button-icon" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="mobile-navigation" aria-label={open?t('nav.closeMenu','Fechar menu'):t('nav.openMenu','Abrir menu')}>{open?<X/>:<Menu/>}</button>
  </div>{open&&<nav id="mobile-navigation" className="mobile-nav" aria-label="Navegação móvel">{links.map(n=><Link key={n.id} href={safeHref(n.href,'/')} onClick={()=>setOpen(false)} aria-current={pathname===n.href?'page':undefined}>{translateNavLabel(n.label, n.href, t)}<ArrowUpRight size={18}/></Link>)}<div style={{ padding: '8px 16px' }}><LanguageToggle /></div><Link className="button button-primary" href="/entrar" onClick={()=>setOpen(false)}>{t('nav.artistArea', 'Área do artista')} <ArrowUpRight size={18}/></Link></nav>}</header>;
}
