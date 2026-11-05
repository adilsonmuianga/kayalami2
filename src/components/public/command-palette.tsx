'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, User, Calendar, FileText, Sparkles, FolderGit2, ArrowRight } from 'lucide-react';
import type { SearchResultItem } from '@/app/api/search/route';
import { useLanguage } from '@/components/i18n/language-context';
import './command-palette.css';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const { t, language } = useLanguage();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<string>('all');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelectedIndex(0);
    } else {
      setQuery('');
      setResults([]);
    }
  }, [isOpen]);

  // Handle Cmd+K / Ctrl+K and Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Fetch search results with debounce
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.results || []);
          setSelectedIndex(0);
        }
      } catch {
        // Non-blocking
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [query]);

  const filteredResults = results.filter((item) => {
    if (filter === 'all') return true;
    return item.type === filter;
  });

  const handleSelect = useCallback(
    (item: SearchResultItem) => {
      onClose();
      router.push(item.url);
    },
    [router, onClose]
  );

  // Keyboard navigation through results
  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (filteredResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredResults.length) % filteredResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const current = filteredResults[selectedIndex];
      if (current) handleSelect(current);
    }
  };

  const getIcon = (type: SearchResultItem['type']) => {
    switch (type) {
      case 'artist':
        return <User size={15} />;
      case 'event':
        return <Calendar size={15} />;
      case 'post':
        return <FileText size={15} />;
      case 'opportunity':
        return <Sparkles size={15} />;
      case 'project':
        return <FolderGit2 size={15} />;
    }
  };

  const getTypeLabel = (type: SearchResultItem['type'], originalLabel: string) => {
    if (language === 'pt') return originalLabel;
    switch (type) {
      case 'artist':
        return 'Artist';
      case 'event':
        return 'Event';
      case 'post':
        return 'News';
      case 'opportunity':
        return 'Opportunity';
      case 'project':
        return 'Project';
      default:
        return originalLabel;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="ka-cmd-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="ka-cmd-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Search Input Bar */}
        <div className="ka-cmd-header">
          <Search size={20} className="ka-cmd-search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            className="ka-cmd-input"
            placeholder={t('search.placeholder', 'Pesquisar artistas, eventos, notícias, oportunidades…')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            aria-label={t('search.srLabel', 'Pesquisa rápida')}
          />
          {query && (
            <button
              type="button"
              className="ka-cmd-clear-btn"
              onClick={() => setQuery('')}
              aria-label={t('search.clear', 'Limpar texto')}
            >
              <X size={16} />
            </button>
          )}
          <kbd className="ka-cmd-kbd">ESC</kbd>
        </div>

        {/* Filter Chips */}
        <div className="ka-cmd-filters">
          {[
            { id: 'all', label: t('search.chip.all', 'Todos') },
            { id: 'artist', label: t('search.chip.artists', 'Artistas') },
            { id: 'event', label: t('search.chip.events', 'Eventos') },
            { id: 'post', label: t('search.chip.news', 'Notícias') },
            { id: 'opportunity', label: t('search.chip.opportunities', 'Oportunidades') },
            { id: 'project', label: t('search.chip.projects', 'Projectos') },
          ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              className={`ka-cmd-chip ${filter === chip.id ? 'is-active' : ''}`}
              onClick={() => {
                setFilter(chip.id);
                setSelectedIndex(0);
              }}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Results Area */}
        <div className="ka-cmd-results">
          {loading && (
            <div className="ka-cmd-loading">{t('search.searching', 'A procurar no repertório…')}</div>
          )}

          {!loading && query && filteredResults.length === 0 && (
            <div className="ka-cmd-empty">
              <p>
                {t('search.noResults', 'Nenhum resultado encontrado para')} &quot;{query}&quot;
              </p>
              <small>
                {t('search.noResultsHelp', 'Tente pesquisar por nome do artista, estilo musical ou cidade.')}
              </small>
            </div>
          )}

          {!query && (
            <div className="ka-cmd-initial-hints">
              <span className="ka-cmd-hint-title">
                {t('search.quickSuggestions', 'Sugestões rápidas')}
              </span>
              <div className="ka-cmd-hint-list">
                <button
                  type="button"
                  className="ka-cmd-hint-btn"
                  onClick={() => setQuery('Marrabenta')}
                >
                  Marrabenta
                </button>
                <button
                  type="button"
                  className="ka-cmd-hint-btn"
                  onClick={() => setQuery('Maputo')}
                >
                  Maputo
                </button>
                <button
                  type="button"
                  className="ka-cmd-hint-btn"
                  onClick={() => setQuery(language === 'en' ? 'Workshop' : 'Oficina')}
                >
                  {language === 'en' ? 'Workshop' : 'Oficina'}
                </button>
                <button
                  type="button"
                  className="ka-cmd-hint-btn"
                  onClick={() => setQuery(language === 'en' ? 'Concert' : 'Concerto')}
                >
                  {language === 'en' ? 'Concert' : 'Concerto'}
                </button>
              </div>
            </div>
          )}

          {filteredResults.length > 0 && (
            <ul className="ka-cmd-list" role="listbox">
              {filteredResults.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <li
                    key={item.id}
                    role="option"
                    aria-selected={isSelected}
                    className={`ka-cmd-item ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                  >
                    <div className="ka-cmd-thumb-wrap">
                      {item.image ? (
                        <img src={item.image} alt={item.title} className="ka-cmd-thumb" />
                      ) : (
                        <div className="ka-cmd-thumb-placeholder">{getIcon(item.type)}</div>
                      )}
                    </div>
                    <div className="ka-cmd-meta">
                      <div className="ka-cmd-item-top">
                        <span className="ka-cmd-item-title">{item.title}</span>
                        <span className={`ka-cmd-badge ka-badge-${item.type}`}>
                          {getTypeLabel(item.type, item.typeLabel)}
                        </span>
                      </div>
                      <span className="ka-cmd-item-subtitle">{item.subtitle}</span>
                    </div>
                    <ArrowRight size={16} className="ka-cmd-arrow" />
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer shortcuts helper */}
        <div className="ka-cmd-footer">
          <div className="ka-cmd-shortcuts">
            <span>
              <kbd>↑</kbd> <kbd>↓</kbd> {t('search.navHelper', 'navegar')}
            </span>
            <span>
              <kbd>↵</kbd> {t('search.selectHelper', 'selecionar')}
            </span>
            <span>
              <kbd>esc</kbd> {t('search.closeHelper', 'fechar')}
            </span>
          </div>
          <span className="ka-cmd-brand-tag">
            {t('search.quickSearch', 'KAYALAMI · Pesquisa Rápida')}
          </span>
        </div>
      </div>
    </div>
  );
}
