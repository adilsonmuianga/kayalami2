'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { ArrowUpRight, Menu, Search, X } from 'lucide-react';
import type { NavigationItem } from '@/lib/types';
import { safeHref } from '@/lib/utils';
import { LanguageToggle } from '@/components/i18n/language-toggle';
import { useLanguage } from '@/components/i18n/language-context';
import { CommandPalette } from '@/components/public/command-palette';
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
  const [open,setOpen] = useState(false);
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="button button-icon"
              onClick={() => setSearchOpen(true)}
              aria-label="Pesquisar (Cmd+K)"
              title="Pesquisar (⌘K)"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: '20px',
                background: 'rgba(0,0,0,0.05)',
                border: '1px solid rgba(0,0,0,0.1)',
                fontSize: '12px',
                color: 'inherit',
                cursor: 'pointer',
              }}
            >
              <Search size={14} />
              <span className="desktop-only" style={{ opacity: 0.7 }}>Pesquisar</span>
              <kbd style={{ fontSize: '10px', background: 'rgba(0,0,0,0.08)', padding: '1px 4px', borderRadius: '3px' }}>⌘K</kbd>
            </button>
            <LanguageToggle />
            <Link className="button button-dark header-login" href="/entrar">{t('nav.artistArea', 'Área do artista')} <ArrowUpRight size={17}/></Link>
          </div>
          <button className="mobile-menu-button button button-icon" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="mobile-navigation" aria-label={open?t('nav.closeMenu','Fechar menu'):t('nav.openMenu','Abrir menu')}>{open?<X/>:<Menu/>}</button>
        </div>
        {open && (
          <nav id="mobile-navigation" className="mobile-nav" aria-label="Navegação móvel">
            {links.map(n=><Link key={n.id} href={safeHref(n.href,'/')} onClick={()=>setOpen(false)} aria-current={pathname===n.href?'page':undefined}>{translateNavLabel(n.label, n.href, t)}<ArrowUpRight size={18}/></Link>)}
            <div style={{ padding: '8px 16px', display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="button button-small button-outline"
                onClick={() => { setOpen(false); setSearchOpen(true); }}
                style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <Search size={15} /> Pesquisar
              </button>
              <LanguageToggle />
            </div>
            <Link className="button button-primary" href="/entrar" onClick={()=>setOpen(false)}>{t('nav.artistArea', 'Área do artista')} <ArrowUpRight size={18}/></Link>
          </nav>
        )}
      </header>
      <CommandPalette isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
