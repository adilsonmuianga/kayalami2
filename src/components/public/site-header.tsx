'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, Search, X } from 'lucide-react';
import type { NavigationItem } from '@/lib/types';
import { safeHref } from '@/lib/utils';
import { LanguageToggle } from '@/components/i18n/language-toggle';
import { useLanguage } from '@/components/i18n/language-context';
import { CommandPalette } from '@/components/public/command-palette';
import type { TranslationKey } from '@/lib/i18n';
import './site-header.css';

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
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = usePathname();
  const { t } = useLanguage();
  const links = navigation.filter(n=>n.is_active && !n.parent_id);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link className="brand" href="/" aria-label={`${name} — página inicial`} onClick={()=>setOpen(false)}>
            <img src={safeHref(logo,'/images/kayalami-logo.jpeg')} alt={name} width="255" height="94" />
          </Link>

          <nav className="desktop-nav" aria-label="Navegação principal">
            {links.slice(0,6).map(n=><Link key={n.id} href={safeHref(n.href,'/')} aria-current={pathname===n.href?'page':undefined}>{translateNavLabel(n.label, n.href, t)}</Link>)}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="header-search-btn"
              onClick={() => setSearchOpen(true)}
              aria-label="Pesquisar (Cmd+K)"
              title="Pesquisar (⌘K)"
            >
              <Search size={15} />
              <span className="header-search-text">{t('action.search', 'Pesquisar')}</span>
              <kbd className="header-search-kbd">⌘K</kbd>
            </button>

            <div className="header-lang-wrap">
              <LanguageToggle />
            </div>

            <Link className="button button-dark header-login header-login-btn" href="/entrar">
              {t('nav.artistArea', 'Área do artista')} <ArrowUpRight size={16}/>
            </Link>
          </div>

          <button
            className="mobile-menu-btn mobile-menu-button button-icon"
            onClick={()=>setOpen(!open)}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            aria-label={open?t('nav.closeMenu','Fechar menu'):t('nav.openMenu','Abrir menu')}
          >
            {open ? <X size={20}/> : <Menu size={20}/>}
          </button>
        </div>

        {open && (
          <nav id="mobile-navigation" className="mobile-nav mobile-nav-drawer" aria-label="Navegação móvel">
            <button
              type="button"
              className="mobile-search-banner"
              onClick={() => { setOpen(false); setSearchOpen(true); }}
            >
              <Search size={16} />
              <span>{t('search.placeholder', 'Pesquisar artistas, eventos, notícias…')}</span>
            </button>

            {links.map(n=>(
              <Link
                key={n.id}
                href={safeHref(n.href,'/')}
                onClick={()=>setOpen(false)}
                className="mobile-nav-link"
                aria-current={pathname===n.href?'page':undefined}
              >
                <span>{translateNavLabel(n.label, n.href, t)}</span>
                <ArrowUpRight size={17} style={{ opacity: 0.6 }} />
              </Link>
            ))}

            <div className="mobile-drawer-footer">
              <div className="mobile-lang-row">
                <span>Idioma / Language</span>
                <LanguageToggle />
              </div>
              <Link className="button button-primary" href="/entrar" onClick={()=>setOpen(false)}>
                {t('nav.artistArea', 'Área do artista')} <ArrowUpRight size={18}/>
              </Link>
            </div>
          </nav>
        )}
      </header>
      <CommandPalette isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
