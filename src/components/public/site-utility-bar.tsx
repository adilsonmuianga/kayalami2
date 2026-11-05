'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useLanguage } from '@/components/i18n/language-context';

export function SiteUtilityBar() {
  const { t } = useLanguage();

  return (
    <>
      <a className="skip-link" href="#conteudo">
        {t('nav.skipToContent', 'Saltar para o conteúdo')}
      </a>
      <div className="utility-bar">
        <div className="container">
          <span>
            <i /> {t('utility.tagline', 'CULTURA. COMUNIDADE. MOÇAMBIQUE.')}
          </span>
          <Link href="/oportunidades">
            {t('utility.oppsLink', 'Oportunidades para criar')} <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
    </>
  );
}
