'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Grid2X2, Search } from 'lucide-react';
import type { EditorialContent, Event, Opportunity } from '@/lib/types';
import { ContentCard, EmptyState } from './cards';
import { maputoDate } from '@/lib/utils';
import { eventPeriod, opportunityState } from '@/lib/participation';
import { useLanguage } from '@/components/i18n/language-context';

export function Collection({
  items,
  base,
  isEvents = false,
  isOpportunities = false,
  now,
}: {
  items: EditorialContent[];
  base: string;
  isEvents?: boolean;
  isOpportunities?: boolean;
  now: number;
}) {
  const { t, language } = useLanguage();
  const [query, setQuery] = useState('');
  const [view, setView] = useState('grid');
  const [page, setPage] = useState(1);
  const [period, setPeriod] = useState(isEvents ? 'upcoming' : 'open');
  const [clock, setClock] = useState(now);

  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const locale = language === 'pt' ? 'pt' : 'en';

  const filtered = items
    .filter((v) =>
      `${v.title} ${v.summary} ${'location' in v ? (v as Event).location : ''}`
        .toLocaleLowerCase(locale)
        .includes(query.toLocaleLowerCase(locale))
    )
    .filter((v) =>
      isEvents
        ? eventPeriod(v as Event, clock) === period
        : isOpportunities
        ? opportunityState(v as Opportunity, clock) === period
        : true
    )
    .sort((a, b) =>
      isEvents
        ? (period === 'past' ? -1 : 1) *
          (Date.parse((a as Event).starts_at || '9999-01-01') -
            Date.parse((b as Event).starts_at || '9999-01-01'))
        : isOpportunities
        ? (period === 'closed' ? -1 : 1) *
          (Date.parse((a as Opportunity).deadline || '9999-01-01') -
            Date.parse((b as Opportunity).deadline || '9999-01-01'))
        : 0
    );

  const periods: [string, string][] = isEvents
    ? [
        ['upcoming', t('collection.upcoming', 'Próximos')],
        ['past', t('collection.past', 'Passados')],
        ['undated', t('collection.undated', 'Por anunciar')],
      ]
    : isOpportunities
    ? [
        ['open', t('collection.open', 'Abertas')],
        ['closed', t('collection.closed', 'Encerradas')],
        ['unannounced', t('collection.undated', 'Por anunciar')],
      ]
    : [];

  return (
    <>
      {periods.length > 0 && (
        <div
          className="category-filters"
          aria-label={
            isEvents
              ? t('collection.filterEvents', 'Filtrar eventos por período')
              : t('collection.filterApps', 'Filtrar candidaturas')
          }
        >
          {periods.map(([value, label]) => (
            <button
              key={value}
              aria-pressed={period === value}
              className={period === value ? 'active' : ''}
              onClick={() => {
                setPeriod(value);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="directory-toolbar" style={{ marginTop: 0, marginBottom: 22 }}>
        <label className="search-input">
          <Search size={18} />
          <span className="sr-only">
            {t('collection.searchSr', 'Pesquisar conteúdos')}
          </span>
          <input
            type="search"
            placeholder={t('collection.searchPlaceholder', 'O que procura?')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </label>
      </div>

      <div className="collection-tools">
        <p>
          {filtered.length}{' '}
          {filtered.length === 1
            ? t('collection.result', 'resultado')
            : t('collection.results', 'resultados')}
        </p>
        {isEvents && (
          <div className="view-toggle">
            <button
              onClick={() => setView('grid')}
              className={view === 'grid' ? 'active' : ''}
              aria-pressed={view === 'grid'}
            >
              <Grid2X2 size={16} />
              {t('collection.grid', 'Grelha')}
            </button>
            <button
              onClick={() => setView('calendar')}
              className={view === 'calendar' ? 'active' : ''}
              aria-pressed={view === 'calendar'}
            >
              <CalendarDays size={16} />
              {t('collection.calendar', 'Calendário')}
            </button>
          </div>
        )}
      </div>

      {view === 'calendar' ? (
        <EventCalendar key={period} events={filtered as Event[]} />
      ) : (
        <>
          <div className="content-grid">
            {filtered.slice((page - 1) * 9, page * 9).map((v, i) => (
              <ContentCard item={v} base={base} key={v.id} index={i} now={clock} />
            ))}
          </div>
          {filtered.length > 9 && (
            <nav className="pagination" aria-label="Paginação">
              {Array.from({ length: Math.ceil(filtered.length / 9) }, (_, i) => (
                <button
                  key={i}
                  aria-current={page === i + 1 ? 'page' : undefined}
                  onClick={() => setPage(i + 1)}
                >
                  {i + 1}
                </button>
              ))}
            </nav>
          )}
        </>
      )}

      {!filtered.length && view !== 'calendar' && (
        <EmptyState
          title={query ? t('collection.emptySearch', 'Sem resultados para esta pesquisa.') : undefined}
          description={
            query
              ? t('collection.emptySearchDesc', 'Experimente uma palavra diferente.')
              : periods.length
              ? t(
                  'collection.emptyPeriod',
                  'Ainda não existem conteúdos neste período. Consulte os outros filtros.'
                )
              : undefined
          }
        />
      )}
    </>
  );
}

function EventCalendar({ events }: { events: Event[] }) {
  const { t, language } = useLanguage();
  const [month, setMonth] = useState(() => {
    const first = events.find((e) => e.starts_at)?.starts_at;
    const date = first ? new Date(first) : new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });

  const year = month.getFullYear(),
    m = month.getMonth();
  const days = new Date(year, m + 1, 0).getDate();
  const offset = (new Date(year, m, 1).getDay() + 6) % 7;
  const dates = events
    .filter((e) => e.starts_at)
    .map((e) => ({
      event: e,
      parts: new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Africa/Maputo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date(e.starts_at!)),
    }));
  const get = (parts: Intl.DateTimeFormatPart[], type: string) =>
    Number(parts.find((p) => p.type === type)?.value);

  const weekdays =
    language === 'pt'
      ? ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="calendar">
      <div className="calendar-toolbar">
        <button
          className="button button-outline button-icon"
          aria-label={t('collection.prevMonth', 'Mês anterior')}
          onClick={() => setMonth(new Date(year, m - 1, 1))}
        >
          <ChevronLeft size={18} />
        </button>
        <h2>
          {new Intl.DateTimeFormat(language === 'pt' ? 'pt-MZ' : 'en-US', {
            month: 'long',
            year: 'numeric',
          }).format(month)}
        </h2>
        <button
          className="button button-outline button-icon"
          aria-label={t('collection.nextMonth', 'Mês seguinte')}
          onClick={() => setMonth(new Date(year, m + 1, 1))}
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <p className="muted" style={{ fontSize: 12, marginBottom: 18 }}>
        {t('collection.calendarTz', 'Horários apresentados no fuso de Maputo (UTC+2).')}
      </p>
      <div className="calendar-scroll">
        <div className="calendar-grid">
          {weekdays.map((d) => (
            <div className="calendar-weekday" key={d}>
              {d}
            </div>
          ))}
          {Array.from({ length: offset }, (_, i) => (
            <div className="calendar-cell calendar-blank" key={`blank${i}`} />
          ))}
          {Array.from({ length: days }, (_, i) => (
            <div className="calendar-cell" key={i}>
              <span>{i + 1}</span>
              {dates
                .filter(
                  (d) =>
                    get(d.parts, 'year') === year &&
                    get(d.parts, 'month') === m + 1 &&
                    get(d.parts, 'day') === i + 1
                )
                .map((d) => (
                  <Link key={d.event.id} href={`/eventos/${d.event.slug}`}>
                    <span>
                      {maputoDate(d.event.starts_at, { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {d.event.title}
                    <ArrowUpRight size={12} />
                  </Link>
                ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
