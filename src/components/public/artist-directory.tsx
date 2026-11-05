'use client';

import { useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { Artist, ArtisticCategory } from '@/lib/types';
import { ArtistCard, EmptyState } from './cards';
import { useLanguage } from '@/components/i18n/language-context';

export function ArtistDirectory({
  artists,
  categories,
  initialCategory = '',
}: {
  artists: Artist[];
  categories: ArtisticCategory[];
  initialCategory?: string;
}) {
  const { t, language } = useLanguage();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState('featured');
  const [page, setPage] = useState(1);

  const filtered = artists
    .filter(
      (a) =>
        `${a.name} ${a.specialty} ${a.location}`
          .toLocaleLowerCase(language === 'pt' ? 'pt' : 'en')
          .includes(query.toLocaleLowerCase(language === 'pt' ? 'pt' : 'en')) &&
        (!category || a.categories?.some((c) => c.slug === category))
    )
    .sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name, language === 'pt' ? 'pt' : 'en')
        : Number(b.is_featured) - Number(a.is_featured) ||
          a.name.localeCompare(b.name, language === 'pt' ? 'pt' : 'en')
    );

  const pages = Math.ceil(filtered.length / 8);

  return (
    <>
      <div className="directory-toolbar">
        <label className="search-input">
          <Search size={20} />
          <span className="sr-only">
            {t('directory.searchSr', 'Pesquisar artista por nome ou especialidade')}
          </span>
          <input
            type="search"
            placeholder={t(
              'directory.searchPlaceholder',
              'Encontre um nome, uma expressão, um talento…'
            )}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label className="sort-input">
          <SlidersHorizontal size={17} />
          <span className="sr-only">{t('directory.sortSr', 'Ordenar artistas')}</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="featured">{t('directory.featured', 'Em destaque')}</option>
            <option value="name">{t('directory.nameAZ', 'Nome: A–Z')}</option>
          </select>
        </label>
      </div>

      <div className="category-filters" aria-label="Filtrar por área artística">
        <button
          className={!category ? 'active' : ''}
          onClick={() => {
            setCategory('');
            setPage(1);
          }}
        >
          {t('directory.allCategories', 'Todas as expressões')}
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            aria-pressed={category === c.slug}
            className={category === c.slug ? 'active' : ''}
            onClick={() => {
              setCategory(c.slug);
              setPage(1);
            }}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="results-line">
        <p>
          {filtered.length}{' '}
          {filtered.length === 1
            ? t('directory.artistFound', 'artista encontrado')
            : t('directory.artistsFound', 'artistas encontrados')}
        </p>
        {(query || category) && (
          <button
            onClick={() => {
              setQuery('');
              setCategory('');
              setPage(1);
            }}
          >
            {t('action.clearFilters', 'Limpar filtros')}
            <X size={14} />
          </button>
        )}
      </div>

      <div className="artist-grid directory-grid">
        {filtered.slice((page - 1) * 8, page * 8).map((a, i) => (
          <ArtistCard key={a.id} artist={a} index={i} />
        ))}
      </div>

      {!filtered.length && (
        <EmptyState
          title={t('directory.emptyTitle', 'Ainda não encontrámos esse talento.')}
          description={t(
            'directory.emptyDesc',
            'Experimente outro nome ou seleccione uma área artística diferente.'
          )}
        />
      )}

      {pages > 1 && (
        <nav className="pagination" aria-label="Paginação de artistas">
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              aria-current={page === i + 1 ? 'page' : undefined}
            >
              {i + 1}
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
