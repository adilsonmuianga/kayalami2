'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useLanguage } from '@/components/i18n/language-context';

interface ContactInfoProps {
  email?: string | null;
  phone?: string | null;
  address?: string | null;
}

export function ContactInfo({ email, phone, address }: ContactInfoProps) {
  const { t } = useLanguage();

  return (
    <div className="contact-info">
      <h2>{t('contact.listening', 'Estamos à escuta.')}</h2>
      <p>
        {t(
          'contact.listeningDesc',
          'Para propostas artísticas, parcerias e informações sobre a associação, envie-nos uma mensagem.'
        )}
      </p>

      {email && (
        <div className="contact-detail">
          <p>{t('contact.emailLabel', 'E-mail')}</p>
          <a href={`mailto:${email}`}>{email}</a>
        </div>
      )}

      {phone && (
        <div className="contact-detail">
          <p>{t('contact.phoneLabel', 'Telefone')}</p>
          <a href={`tel:${phone}`}>{phone}</a>
        </div>
      )}

      {address && (
        <div className="contact-detail">
          <p>{t('contact.addressLabel', 'Onde estamos')}</p>
          <span>{address}</span>
        </div>
      )}

      {!email && !phone && (
        <div className="contact-detail">
          <p>{t('contact.officialContacts', 'Contactos oficiais')}</p>
          <span>
            {t(
              'contact.officialContactsPending',
              'Os contactos serão disponibilizados após confirmação institucional.'
            )}
          </span>
        </div>
      )}

      <div className="contact-detail">
        <p>{t('contact.alreadyHaveAccount', 'Já tem uma conta de artista?')}</p>
        <Link className="text-link" href="/entrar">
          {t('contact.enterArtistArea', 'Entrar na área do artista')}
          <ArrowUpRight size={17} />
        </Link>
      </div>
    </div>
  );
}
