'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import type { Event, Opportunity, Project, Artist } from '@/lib/types';
import { safeHref, maputoDate } from '@/lib/utils';
import { opportunityState } from '@/lib/participation';
import { AddToCalendar } from './add-to-calendar';
import { AudioPlayButton } from '@/components/audio/audio-play-button';
import { useLanguage } from '@/components/i18n/language-context';
import { CommercialLicensingModal } from './commercial-licensing-modal';

export function DetailBreadcrumb({ title, section }: { title: string; section: string }) {
  const { t } = useLanguage();
  const getSectionLabel = () => {
    switch (section) {
      case 'artistas':
        return t('nav.artists', 'Artistas');
      case 'eventos':
        return t('nav.events', 'Eventos');
      case 'projectos':
        return t('nav.projects', 'Projectos');
      case 'publicacoes':
        return t('nav.news', 'Notícias');
      case 'oportunidades':
        return t('nav.opportunities', 'Oportunidades');
      case 'galeria':
        return t('nav.gallery', 'Galeria');
      default:
        return section.charAt(0).toUpperCase() + section.slice(1);
    }
  };

  return (
    <nav className="breadcrumb" aria-label="Localização">
      <Link href="/">{t('nav.home', 'Início')}</Link>
      <ChevronRight size={12} />
      <Link href={`/${section}`}>{getSectionLabel()}</Link>
      <ChevronRight size={12} />
      <span>{title}</span>
    </nav>
  );
}

export function DetailSidebar({
  event,
  opportunity,
  project,
  now,
}: {
  event: Event | null;
  opportunity: Opportunity | null;
  project: Project | null;
  now: number;
}) {
  const { t, language } = useLanguage();

  const getEventStatus = (status: Event['event_status']) => {
    switch (status) {
      case 'scheduled':
        return t('status.scheduled', 'Programado');
      case 'ongoing':
        return t('status.ongoing', 'A decorrer');
      case 'completed':
        return t('status.completed', 'Concluído');
      case 'cancelled':
        return t('status.cancelled', 'Cancelado');
      default:
        return status;
    }
  };

  return (
    <aside className="detail-sidebar">
      <h3>
        {event
          ? t('detail.aboutEncounter', 'Sobre este encontro')
          : opportunity
          ? t('detail.newOpportunity', 'Uma nova possibilidade')
          : t('detail.joinConversation', 'Faça parte da conversa.')}
      </h3>

      {event && (
        <>
          <p>{maputoDate(event.starts_at)}</p>
          <p>{event.location}</p>
          <p className="status-tag">{getEventStatus(event.event_status)}</p>
          <AddToCalendar
            title={event.title}
            summary={event.summary}
            location={event.location}
            startsAt={event.starts_at}
            endsAt={event.ends_at}
            url={`https://kayalami.co.mz/eventos/${event.slug}`}
          />
        </>
      )}

      {opportunity && (
        <>
          <p>
            {t('detail.hostEntity', 'Entidade promotora:')}{' '}
            {opportunity.promoter || (language === 'en' ? 'To be announced' : 'Por anunciar')}
          </p>
          <p>
            {t('detail.deadline', 'Prazo:')} {maputoDate(opportunity.deadline)}
          </p>
          {opportunityState(opportunity, now) === 'open' && opportunity.application_url && (
            <a
              className="button button-primary"
              href={safeHref(opportunity.application_url)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t('action.viewApplication', 'Ver candidatura')}
              <ArrowUpRight size={18} />
            </a>
          )}
        </>
      )}

      <Link className="button button-outline" href="/contactos">
        {t('action.contactAssociation', 'Contactar a associação')}
        <ArrowUpRight size={17} />
      </Link>
    </aside>
  );
}

export function DetailProjectStatus({ status }: { status: Project['project_status'] }) {
  const { t } = useLanguage();
  const label =
    status === 'planned'
      ? t('status.planned', 'Planeado')
      : status === 'ongoing'
      ? t('status.ongoing', 'Em curso')
      : t('status.completed', 'Concluído');

  return <span className="status-tag">{label}</span>;
}

export function ParticipatingHeading() {
  const { t } = useLanguage();
  return (
    <div className="section-heading">
      <h2>{t('detail.participatingArtists', 'Artistas participantes')}</h2>
    </div>
  );
}

export function ArtistProfileActions({
  artist,
  works = [],
}: {
  artist: Artist;
  works?: { id: string; title: string }[];
}) {
  const { t } = useLanguage();
  return (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 25, alignItems: 'center' }}>
      <Link
        href={`/contactos?artista=${encodeURIComponent(artist.slug)}`}
        className="button button-primary"
      >
        {t('action.proposeCollab', 'Propor uma colaboração')}
        <ArrowUpRight size={18} />
      </Link>
      <CommercialLicensingModal artist={artist} works={works} />
      <AudioPlayButton
        track={{
          id: `artist-${artist.id}`,
          title: `${artist.name} — Repertório em Destaque`,
          artist: artist.name,
          audioUrl: '/audio/preview-sample.wav',
          artworkUrl: artist.image_url || undefined,
          duration: 8,
        }}
        label={t('action.listen', 'Ouvir repertório')}
      />
    </div>
  );
}

export function ArtistProfileHeadings() {
  const { t } = useLanguage();
  return (
    <>
      <h2>{t('detail.trajectory', 'O percurso por trás da arte.')}</h2>
    </>
  );
}

export function ArtistWorksHeading() {
  const { t } = useLanguage();
  return <h2 style={{ marginTop: 40 }}>{t('detail.worksAndPortfolio', 'Obras e portefólio')}</h2>;
}

export function ArtistWorkItemActions({
  work,
  artistName,
  artworkUrl,
}: {
  work: { id: string; title: string; external_url: string | null };
  artistName: string;
  artworkUrl?: string;
}) {
  const { t } = useLanguage();
  const audioUrl =
    work.external_url &&
    (work.external_url.endsWith('.mp3') ||
      work.external_url.endsWith('.wav') ||
      work.external_url.endsWith('.ogg'))
      ? work.external_url
      : '/audio/preview-sample.wav';

  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 12, flexWrap: 'wrap' }}>
      <AudioPlayButton
        track={{
          id: `work-${work.id}`,
          title: work.title,
          artist: artistName,
          audioUrl,
          artworkUrl,
          duration: 8,
        }}
        label={t('action.listenWork', 'Ouvir obra')}
      />
      {work.external_url && (
        <a className="text-link" href={safeHref(work.external_url)} target="_blank" rel="noopener noreferrer">
          {t('action.exploreWork', 'Conhecer a obra')}
          <ArrowUpRight size={16} />
        </a>
      )}
    </div>
  );
}

export function ArtistProfileAside({ artistSlug }: { artistSlug: string }) {
  const { t } = useLanguage();
  return (
    <aside>
      <p className="eyebrow">{t('detail.connectionsThatCreate', 'CONEXÕES QUE CRIAM')}</p>
      <h3 style={{ marginTop: 15 }}>
        {t('detail.nextCollabStartsHere', 'A sua próxima colaboração começa aqui.')}
      </h3>
      <p>
        {t(
          'detail.collabDesc',
          'Entre em contacto com a associação para saber mais sobre este percurso artístico.'
        )}
      </p>
      <Link href={`/contactos?artista=${encodeURIComponent(artistSlug)}`} className="text-link">
        {t('action.letsTalk', 'Vamos conversar')}
        <ArrowUpRight size={17} />
      </Link>
    </aside>
  );
}
