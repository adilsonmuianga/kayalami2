'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useLanguage } from '@/components/i18n/language-context';

interface SectionIntroProps {
  section: string;
  defaultTitle?: string;
  defaultEyebrow?: string;
  defaultDescription?: string;
}

export function SectionIntro({
  section,
  defaultTitle = '',
  defaultEyebrow = '',
  defaultDescription = '',
}: SectionIntroProps) {
  const { t, language } = useLanguage();

  const getSectionData = () => {
    switch (section) {
      case 'artistas':
        return {
          eyebrow: t('section.artists.eyebrow', 'DIRECTÓRIO DE ARTISTAS'),
          title: t('section.artists.title', 'Talentos que nos inspiram.'),
          desc: t(
            'section.artists.desc',
            'Conheça percursos, descubra linguagens e encontre novas possibilidades de colaboração.'
          ),
          crumb: t('nav.artists', 'Artistas'),
        };
      case 'eventos':
        return {
          eyebrow: t('section.events.eyebrow', 'AGENDA CULTURAL'),
          title: t('section.events.title', 'A cultura tem encontro marcado.'),
          desc: t(
            'section.events.desc',
            'Encontros, espectáculos, exposições e oficinas. Descubra o que se passa no universo artístico.'
          ),
          crumb: t('nav.events', 'Eventos'),
        };
      case 'projectos':
        return {
          eyebrow: t('section.projects.eyebrow', 'PROJECTOS E INICIATIVAS'),
          title: t('section.projects.title', 'Ideias que ganham forma.'),
          desc: t(
            'section.projects.desc',
            'Processos criativos, encontros e iniciativas que aproximam artistas e comunidade.'
          ),
          crumb: t('nav.projects', 'Projectos'),
        };
      case 'publicacoes':
        return {
          eyebrow: t('section.news.eyebrow', 'NOTÍCIAS E HISTÓRIAS'),
          title: t('section.news.title', 'Dentro da criação.'),
          desc: t(
            'section.news.desc',
            'Novidades, conversas e perspectivas sobre as múltiplas expressões da nossa cultura.'
          ),
          crumb: t('nav.news', 'Notícias'),
        };
      case 'oportunidades':
        return {
          eyebrow: t('section.opportunities.eyebrow', 'OPORTUNIDADES'),
          title: t('section.opportunities.title', 'O seu próximo passo criativo.'),
          desc: t(
            'section.opportunities.desc',
            'Chamadas, residências, formação e outras possibilidades para desenvolver o seu percurso.'
          ),
          crumb: t('nav.opportunities', 'Oportunidades'),
        };
      case 'galeria':
        return {
          eyebrow: t('section.gallery.eyebrow', 'GALERIA MULTIMÉDIA'),
          title: t('section.gallery.title', 'A arte, em imagens.'),
          desc: t(
            'section.gallery.desc',
            'Olhares sobre processos, pessoas e momentos de criação.'
          ),
          crumb: t('nav.gallery', 'Galeria'),
        };
      case 'contactos':
        return {
          eyebrow: t('section.contact.eyebrow', 'CONTACTOS'),
          title: t('section.contact.title', 'Vamos criar uma conversa.'),
          desc: t(
            'section.contact.desc',
            'Tem uma ideia, uma pergunta ou uma proposta de colaboração? Este é o ponto de partida.'
          ),
          crumb: t('nav.contact', 'Contactos'),
        };
      case 'privacidade':
        return {
          eyebrow: t('section.privacy.eyebrow', 'PRIVACIDADE'),
          title: t('section.privacy.title', 'Informação de privacidade'),
          desc: t(
            'section.privacy.desc',
            'Como tratamos os dados e asseguramos o controlo das suas informações.'
          ),
          crumb: t('nav.privacy', 'Privacidade'),
        };
      default:
        return {
          eyebrow: defaultEyebrow || 'KAYALAMI',
          title: defaultTitle,
          desc: defaultDescription,
          crumb: defaultEyebrow || defaultTitle,
        };
    }
  };

  const { eyebrow, title, desc, crumb } = getSectionData();

  return (
    <section className="page-intro">
      <div className="container">
        <nav className="breadcrumb" aria-label="Localização">
          <Link href="/">{t('nav.home', 'Início')}</Link>
          <ChevronRight size={12} />
          <span>{crumb}</span>
        </nav>
        <div className="intro-row">
          <div>
            <p className="eyebrow">
              <span />
              {eyebrow}
            </p>
            <h1>{title}</h1>
            {desc && <p>{desc}</p>}
          </div>
          <span className="intro-decoration" aria-hidden="true">
            ✳
          </span>
        </div>
      </div>
    </section>
  );
}
