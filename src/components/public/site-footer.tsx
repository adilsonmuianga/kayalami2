'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { SiteSettings, NavigationItem } from '@/lib/types';
import { safeHref } from '@/lib/utils';
import { useLanguage } from '@/components/i18n/language-context';
import { translateCmsText } from '@/lib/i18n';

interface SiteFooterProps {
  settings: SiteSettings;
  demo?: boolean;
}

export function SiteFooter({ settings, demo }: SiteFooterProps) {
  const { t, language } = useLanguage();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand-wrap">
            <Link
              className="footer-brand"
              href="/"
              aria-label={`${settings.name} — ${t('nav.home', 'Página inicial')}`}
            >
              <img
                src={safeHref(settings.alternate_logo_url, '/images/kayalami-logo-light.png')}
                alt={`${settings.name} — Associação de Artistas de Moçambique`}
                width="270"
                height="99"
                className="footer-logo"
              />
            </Link>
          </div>
          <div className="footer-invite">
            <p>{t('footer.invite', 'A cultura faz-se em conjunto.')}</p>
            <Link href="/contactos" className="text-link">
              {t('action.letsTalk', 'Vamos conversar')} <ArrowUpRight size={21} />
            </Link>
          </div>
        </div>

        <div className="footer-grid">
          <div>
            <span className="footer-label">{t('footer.association', 'ASSOCIAÇÃO')}</span>
            <Link href="/sobre">{t('footer.aboutKayalami', 'Sobre a KAYALAMI')}</Link>
            <Link href="/projectos">{t('footer.ourProjects', 'Os nossos projectos')}</Link>
            <Link href="/contactos">{t('footer.contacts', 'Contactos')}</Link>
          </div>

          <div>
            <span className="footer-label">{t('footer.explore', 'EXPLORAR')}</span>
            {settings.footer_navigation?.length ? (
              settings.footer_navigation
                .filter((item: NavigationItem) => !item.parent_id)
                .map((item: NavigationItem) => (
                  <Link key={item.id} href={safeHref(item.href)}>
                    {item.label}
                  </Link>
                ))
            ) : (
              <>
                <Link href="/artistas">{t('footer.artistsDirectory', 'Directório de artistas')}</Link>
                <Link href="/eventos">{t('footer.culturalAgenda', 'Agenda cultural')}</Link>
                <Link href="/publicacoes">{t('footer.newsStories', 'Notícias e histórias')}</Link>
                <Link href="/galeria">{t('footer.gallery', 'Galeria')}</Link>
              </>
            )}
          </div>

          <div>
            <span className="footer-label">{t('footer.forArtists', 'PARA ARTISTAS')}</span>
            <Link href="/registar">{t('footer.createAccount', 'Criar conta de artista')}</Link>
            <Link href="/entrar">{t('footer.signIn', 'Entrar na minha conta')}</Link>
            <Link href="/oportunidades">{t('footer.findOpportunities', 'Encontrar oportunidades')}</Link>
          </div>

          <div>
            <span className="footer-label">{t('footer.stayClose', 'FIQUE POR PERTO')}</span>
            {settings.email ? (
              <a href={`mailto:${settings.email}`}>{settings.email}</a>
            ) : (
              <Link href="/contactos">{t('footer.contactViaForm', 'Fale connosco pelo formulário')}</Link>
            )}
            {settings.phone && <a href={`tel:${settings.phone}`}>{settings.phone}</a>}
            {settings.address && <address className="footer-address">{settings.address}</address>}
            {settings.social_links?.map((s: { label: string; url: string }) => (
              <a key={s.label} href={safeHref(s.url)} target="_blank" rel="noopener noreferrer">
                {s.label} <ArrowUpRight size={14} />
              </a>
            ))}
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            © {new Date().getFullYear()} {settings.name}. {translateCmsText(settings.footer_text || '', language)}
          </p>
          <div>
            <Link href="/privacidade">{t('footer.privacy', 'Privacidade')}</Link>
            <Link href="/admin">{t('footer.management', 'Gestão')}</Link>
          </div>
        </div>

        {demo && (
          <p className="demo-note">
            {t(
              'footer.demoNotice',
              'Ambiente de demonstração · Perfis, actividades e fotografias ilustrativas. Não representam membros ou programação oficiais.'
            )}
          </p>
        )}
      </div>
    </footer>
  );
}
