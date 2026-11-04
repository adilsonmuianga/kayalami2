import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { SiteHeader } from '@/components/public/site-header';
import { AudioPlayerProvider } from '@/components/audio/audio-player-context';
import { AudioPlayerBar } from '@/components/audio/audio-player-bar';
import { LanguageProvider } from '@/components/i18n/language-context';
import { getPublicData } from '@/server/queries';
import { safeHref } from '@/lib/utils';
import { publicMetadata, publicThemeStyle } from '@/lib/site-presentation';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { return publicMetadata((await getPublicData()).settings); }
export default async function PublicLayout({children}:{children:React.ReactNode}) {
  const {settings,demo} = await getPublicData();
  return (
    <LanguageProvider>
      <AudioPlayerProvider>
        <div style={publicThemeStyle(settings.colors)}><a className="skip-link" href="#conteudo">Saltar para o conteúdo</a>
          <div className="utility-bar"><div className="container"><span><i/> CULTURA. COMUNIDADE. MOÇAMBIQUE.</span><Link href="/oportunidades">Oportunidades para criar <ArrowUpRight size={13}/></Link></div></div>
          <SiteHeader logo={settings.logo_url} name={settings.name} navigation={settings.navigation||[]}/>
          {settings.maintenance_message&&<div className="notice" role="status">{settings.maintenance_message}</div>}
          <main id="conteudo">{children}</main>
          <footer className="site-footer"><div className="container"><div className="footer-top"><div className="footer-brand-wrap"><Link className="footer-brand" href="/" aria-label={`${settings.name} — Página inicial`}><img src={safeHref(settings.alternate_logo_url, '/images/kayalami-logo-light.png')} alt={`${settings.name} — Associação de Artistas de Moçambique`} width="270" height="99" className="footer-logo" /></Link></div><div className="footer-invite"><p>A cultura faz-se em conjunto.</p><Link href="/contactos" className="text-link">Vamos conversar <ArrowUpRight size={21}/></Link></div></div>
          <div className="footer-grid"><div><span className="footer-label">ASSOCIAÇÃO</span><Link href="/sobre">Sobre a KAYALAMI</Link><Link href="/projectos">Os nossos projectos</Link><Link href="/contactos">Contactos</Link></div><div><span className="footer-label">EXPLORAR</span>{settings.footer_navigation?.length ? settings.footer_navigation.filter(item=>!item.parent_id).map(item=><Link key={item.id} href={safeHref(item.href)}>{item.label}</Link>) : <><Link href="/artistas">Directório de artistas</Link><Link href="/eventos">Agenda cultural</Link><Link href="/publicacoes">Notícias e histórias</Link><Link href="/galeria">Galeria</Link></>}</div><div><span className="footer-label">PARA ARTISTAS</span><Link href="/registar">Criar conta de artista</Link><Link href="/entrar">Entrar na minha conta</Link><Link href="/oportunidades">Encontrar oportunidades</Link></div><div><span className="footer-label">FIQUE POR PERTO</span>{settings.email?<a href={`mailto:${settings.email}`}>{settings.email}</a>:<Link href="/contactos">Fale connosco pelo formulário</Link>}{settings.phone&&<a href={`tel:${settings.phone}`}>{settings.phone}</a>}{settings.address&&<address className="footer-address">{settings.address}</address>}{settings.social_links?.map(s=><a key={s.label} href={safeHref(s.url)} target="_blank" rel="noopener noreferrer">{s.label} <ArrowUpRight size={14}/></a>)}</div></div>
          <div className="footer-bottom"><p>© {new Date().getFullYear()} {settings.name}. {settings.footer_text}</p><div><Link href="/privacidade">Privacidade</Link><Link href="/admin">Gestão</Link></div></div>
          {demo&&<p className="demo-note">Ambiente de demonstração · Perfis, actividades e fotografias ilustrativas. Não representam membros ou programação oficiais.</p>}
          </div></footer>
          <AudioPlayerBar />
        </div>
      </AudioPlayerProvider>
    </LanguageProvider>
  );
}
