'use client';

import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from './language-context';

export function LanguageToggle({ className = '' }: { className?: string }) {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      className={`ka-lang-toggle-wrap lang-toggle ${className}`}
      role="group"
      aria-label="Seleção de idioma / Language selection"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        background: 'rgba(0, 0, 0, 0.05)',
        border: '1px solid rgba(0, 0, 0, 0.1)',
        borderRadius: '20px',
        padding: '2px',
        fontSize: '12px',
        fontWeight: 600,
      }}
    >
      <Globe size={13} style={{ margin: '0 6px', opacity: 0.6 }} aria-hidden="true" />
      <button
        type="button"
        className="lang-btn-pt"
        onClick={() => setLanguage('pt')}
        aria-pressed={language === 'pt'}
        style={{
          border: 'none',
          borderRadius: '16px',
          padding: '2px 8px',
          cursor: 'pointer',
          background: language === 'pt' ? '#008751' : 'transparent',
          color: language === 'pt' ? '#ffffff' : 'inherit',
          transition: 'all 0.15s ease',
        }}
      >
        PT
      </button>
      <button
        type="button"
        className="lang-btn-en"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        style={{
          border: 'none',
          borderRadius: '16px',
          padding: '2px 8px',
          cursor: 'pointer',
          background: language === 'en' ? '#008751' : 'transparent',
          color: language === 'en' ? '#ffffff' : 'inherit',
          transition: 'all 0.15s ease',
        }}
      >
        EN
      </button>
    </div>
  );
}
