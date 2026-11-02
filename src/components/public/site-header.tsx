'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import type { NavigationItem } from '@/lib/types';
import { safeHref } from '@/lib/utils';

export function SiteHeader({logo, name, navigation}: {logo:string;name:string;navigation:NavigationItem[]}) {
  const [open,setOpen] = useState(false); const pathname = usePathname();
  const links = navigation.filter(n=>n.is_active && !n.parent_id);
  return <header className="site-header"><div className="container header-inner">
    <Link className="brand" href="/" aria-label={`${name} — página inicial`} onClick={()=>setOpen(false)}><img src={safeHref(logo,'/images/kayalami-logo.jpeg')} alt={name} width="255" height="94" /></Link>
    <nav className="desktop-nav" aria-label="Navegação principal">{links.slice(0,6).map(n=><Link key={n.id} href={safeHref(n.href,'/')} aria-current={pathname===n.href?'page':undefined}>{n.label}</Link>)}</nav>
    <Link className="button button-dark header-login" href="/entrar">Área do artista <ArrowUpRight size={17}/></Link>
    <button className="mobile-menu-button button button-icon" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="mobile-navigation" aria-label={open?'Fechar menu':'Abrir menu'}>{open?<X/>:<Menu/>}</button>
  </div>{open&&<nav id="mobile-navigation" className="mobile-nav" aria-label="Navegação móvel">{links.map(n=><Link key={n.id} href={safeHref(n.href,'/')} onClick={()=>setOpen(false)} aria-current={pathname===n.href?'page':undefined}>{n.label}<ArrowUpRight size={18}/></Link>)}<Link className="button button-primary" href="/entrar" onClick={()=>setOpen(false)}>Área do artista <ArrowUpRight size={18}/></Link></nav>}</header>;
}
