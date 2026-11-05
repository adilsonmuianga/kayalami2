'use client';

import Link from 'next/link';
import { ArrowUpRight, MapPin } from 'lucide-react';
import type { Artist, EditorialContent, Event, Opportunity } from '@/lib/types';
import { eventPeriod, opportunityState } from '@/lib/participation';
import { safeHref, maputoDate } from '@/lib/utils';
import { useLanguage } from '@/components/i18n/language-context';

export function EmptyState({
  title,
  description,
}: {
  title?: string;
  description?: string;
}) {
  const { t } = useLanguage();
  return (
    <div className="empty-state">
      <span className="empty-sun" aria-hidden="true">
        ✳
      </span>
      <h3>{title || t('empty.title', 'Novidades a caminho.')}</h3>
      <p>{description || t('empty.description', 'Ainda não existem conteúdos publicados nesta secção.')}</p>
    </div>
  );
}

export function ArtistCard({ artist, index = 0 }: { artist: Artist; index?: number }) {
  const { t } = useLanguage();
  return (
    <Link href={`/artistas/${artist.slug}`} className={`artist-card accent-${index % 3}`}>
      <div className="artist-photo">
        {artist.image_url ? (
          <img
            src={safeHref(artist.image_url)}
            alt={`Retrato de ${artist.name}`}
            loading="lazy"
            width="600"
            height="720"
          />
        ) : (
          <div className="photo-placeholder">{artist.name.charAt(0)}</div>
        )}
        <span className="card-arrow">
          <ArrowUpRight size={22} />
        </span>
        {artist.is_demo && (
          <span className="image-demo">{t('detail.demoWarning', 'Perfil de demonstração')}</span>
        )}
      </div>
      <div className="artist-info">
        <p className="card-category">
          {artist.categories?.map((c) => c.name).join(' · ') || artist.specialty || 'Artista'}
        </p>
        <h3>{artist.name}</h3>
        {artist.location && (
          <p className="card-location">
            <MapPin size={13} />
            {artist.location}
          </p>
        )}
      </div>
    </Link>
  );
}

export function ContentCard({
  item,
  base,
  index = 0,
  now,
}: {
  item: EditorialContent;
  base: string;
  index?: number;
  now?: number;
}) {
  const { t, language } = useLanguage();
  const event = 'starts_at' in item ? (item as Event) : null;
  const opportunity = 'deadline' in item ? (item as Opportunity) : null;

  const getEventStatusTag = (ev: Event, currentClock: number) => {
    if (ev.event_status === 'cancelled') return t('status.cancelled', 'Cancelado');
    const period = eventPeriod(ev, currentClock);
    if (period === 'past') return t('status.past', 'Passado');
    if (period === 'undated') return t('status.dateToBeAnnounced', 'Data por anunciar');
    return t('status.upcomingOrOngoing', 'Próximo / em curso');
  };

  const getOpportunityStatusTag = (opp: Opportunity, currentClock: number) => {
    const state = opportunityState(opp, currentClock);
    if (state === 'closed') return t('status.appsClosed', 'Candidaturas encerradas');
    if (state === 'open') return t('status.appsOpen', 'Candidaturas abertas');
    return t('status.openToBeAnnounced', 'Abertura por anunciar');
  };

  return (
    <Link href={`/${base}/${item.slug}`} className={`content-card accent-${index % 3}`}>
      <div className="content-photo">
        {item.image_url ? (
          <img src={safeHref(item.image_url)} alt={item.title} loading="lazy" width="720" height="480" />
        ) : (
          <div className="photo-placeholder" aria-hidden="true">
            K.
          </div>
        )}
        {event && (
          <span className="date-tile">
            <b>{maputoDate(event.starts_at, { day: '2-digit' })}</b>
            <span>
              {maputoDate(event.starts_at, {
                month: 'short',
              }).replace('.', '')}
            </span>
          </span>
        )}
      </div>
      <div className="content-info">
        <p className="card-category">
          {event
            ? maputoDate(event.starts_at, { hour: '2-digit', minute: '2-digit' })
            : item.is_demo
            ? t('detail.demoContentWarning', 'Conteúdo de demonstração')
            : maputoDate(item.published_at)}
        </p>
        <div className="card-title-row">
          <h3>{item.title}</h3>
          <ArrowUpRight size={22} />
        </div>
        <p>{item.summary}</p>
        {event && now !== undefined && (
          <p className="status-tag">{getEventStatusTag(event, now)}</p>
        )}
        {opportunity && now !== undefined && (
          <p className="status-tag">{getOpportunityStatusTag(opportunity, now)}</p>
        )}
        {event?.location && (
          <p className="card-location">
            <MapPin size={14} />
            {event.location}
          </p>
        )}
      </div>
    </Link>
  );
}
