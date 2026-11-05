'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useLanguage } from '@/components/i18n/language-context';

export function ArtistJoinBanner() {
  const { t } = useLanguage();

  return (
    <div className="join-banner">
      <div>
        <p className="eyebrow">{t('directory.joinEyebrow', 'TAMBÉM É ARTISTA?')}</p>
        <h2>{t('directory.joinTitle', 'O seu percurso merece ser visto.')}</h2>
        <p>
          {t(
            'directory.joinDesc',
            'Crie a sua conta, apresente o seu trabalho e submeta o seu perfil para revisão.'
          )}
        </p>
        <Link className="button button-dark" href="/registar">
          {t('directory.joinButton', 'Criar a minha conta')}
          <ArrowUpRight size={18} />
        </Link>
      </div>
    </div>
  );
}
