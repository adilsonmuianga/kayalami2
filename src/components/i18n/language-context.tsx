'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { type Language, type TranslationKey, translations } from '@/lib/i18n';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({
  children,
  initialLanguage = 'pt',
}: {
  children: React.ReactNode;
  initialLanguage?: Language;
}) {
  const [language, setLanguageState] = useState<Language>(initialLanguage);
  const router = useRouter();

  useEffect(() => {
    const saved = localStorage.getItem('kayalami_lang') as Language | null;
    if ((saved === 'pt' || saved === 'en') && saved !== language) {
      setLanguageState(saved);
      document.cookie = `kayalami_lang=${saved}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = saved === 'en' ? 'en' : 'pt-MZ';
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('kayalami_lang', lang);
    document.cookie = `kayalami_lang=${lang}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = lang === 'en' ? 'en' : 'pt-MZ';
    router.refresh();
  };

  const toggleLanguage = () => {
    const next: Language = language === 'pt' ? 'en' : 'pt';
    setLanguage(next);
  };

  const t = (key: TranslationKey, fallback?: string): string => {
    const dict = translations[language] || translations.pt;
    return dict[key] || fallback || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    return {
      language: 'pt' as Language,
      setLanguage: () => {},
      toggleLanguage: () => {},
      t: (key: TranslationKey, fallback?: string) => translations.pt[key] || fallback || key,
    };
  }
  return context;
}
