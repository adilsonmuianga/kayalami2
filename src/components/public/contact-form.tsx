'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowUpRight, LoaderCircle } from 'lucide-react';
import { useLanguage } from '@/components/i18n/language-context';

export function ContactForm({
  artist,
}: {
  artist?: { id: string; name: string; slug: string };
}) {
  const { t, language } = useLanguage();

  const schema = z.object({
    name: z
      .string()
      .min(2, t('contact.form.errName', 'Indique o seu nome.'))
      .max(160),
    email: z
      .string()
      .email(t('contact.form.errEmail', 'Introduza um e-mail válido.')),
    subject: z
      .string()
      .min(2, t('contact.form.errSubject', 'Indique o assunto.'))
      .max(200),
    message: z
      .string()
      .min(10, t('contact.form.errMessage', 'Escreva uma mensagem com pelo menos 10 caracteres.'))
      .max(10000),
    consent: z
      .boolean()
      .refine((v) => v, t('contact.form.errConsent', 'É necessário autorizar o tratamento da mensagem.')),
    website: z.string().max(0).optional(),
  });

  type Values = z.infer<typeof schema>;

  const defaultSubject = artist
    ? language === 'en'
      ? `Collaboration inquiry with ${artist.name}`
      : `Proposta de colaboração com ${artist.name}`
    : '';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { consent: false, website: '', subject: defaultSubject },
  });

  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = handleSubmit(async (values) => {
    setFeedback(null);
    try {
      const { consent, ...fields } = values;
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...fields,
          privacy_consent: consent,
          ...(artist ? { artist_id: artist.id } : {}),
        }),
      });
      const result = await res.json();
      if (!res.ok)
        throw new Error(
          result.error ||
            (language === 'en'
              ? 'Could not send message.'
              : 'Não foi possível enviar a mensagem.')
        );
      setFeedback({
        ok: true,
        text: t(
          'contact.form.success',
          'Mensagem recebida. Obrigado por entrar em contacto com a KAYALAMI.'
        ),
      });
      reset();
    } catch (error) {
      setFeedback({
        ok: false,
        text:
          error instanceof Error
            ? error.message
            : language === 'en'
            ? 'Connection failed. Please try again.'
            : 'Falha de ligação. Tente novamente.',
      });
    }
  });

  return (
    <form className="contact-form" onSubmit={submit} noValidate>
      {artist && (
        <div className="collaboration-context">
          <strong>
            {t('contact.form.collabTitle', 'Colaboração com')} {artist.name}
          </strong>
          <p>
            {t(
              'contact.form.collabDesc',
              'Este pedido fica associado ao artista e será acompanhado pela associação.'
            )}
          </p>
          <Link href={`/artistas/${artist.slug}`}>
            {t('action.viewArtistProfile', 'Ver perfil do artista')}
          </Link>
        </div>
      )}

      {feedback && (
        <div
          className={`form-feedback ${feedback.ok ? 'success' : 'error'}`}
          role={feedback.ok ? 'status' : 'alert'}
        >
          {feedback.text}
        </div>
      )}

      <div className="form-row">
        {(['name', 'email'] as const).map((key) => (
          <div className="form-field" key={key}>
            <label htmlFor={`contact-${key}`}>
              {key === 'name'
                ? t('contact.form.nameLabel', 'O seu nome')
                : t('contact.form.emailLabel', 'E-mail')}{' '}
              <span aria-hidden="true">*</span>
            </label>
            <input
              id={`contact-${key}`}
              type={key === 'email' ? 'email' : 'text'}
              autoComplete={key}
              {...register(key)}
              aria-invalid={!!errors[key]}
              aria-describedby={errors[key] ? `${key}-error` : undefined}
            />
            {errors[key] && (
              <p id={`${key}-error`} className="field-error">
                {errors[key].message}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="form-field">
        <label htmlFor="contact-subject">
          {t('contact.form.subjectLabel', 'Assunto')} <span aria-hidden="true">*</span>
        </label>
        <input
          id="contact-subject"
          defaultValue={defaultSubject}
          {...register('subject')}
          aria-invalid={!!errors.subject}
        />
        {errors.subject && <p className="field-error">{errors.subject.message}</p>}
      </div>

      <div className="form-field">
        <label htmlFor="contact-message">
          {t('contact.form.messageLabel', 'Mensagem')} <span aria-hidden="true">*</span>
        </label>
        <textarea
          id="contact-message"
          rows={5}
          {...register('message')}
          aria-invalid={!!errors.message}
        />
        {errors.message && <p className="field-error">{errors.message.message}</p>}
      </div>

      <div className="sr-only" aria-hidden="true">
        <label htmlFor="contact-website">Não preencher</label>
        <input id="contact-website" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>

      <label className="checkbox-label">
        <input type="checkbox" {...register('consent')} />
        <span>
          {t(
            'contact.form.consent',
            'Autorizo o tratamento dos meus dados para responder a esta mensagem, de acordo com a'
          )}{' '}
          <Link href="/privacidade">
            {t('contact.form.privacyLink', 'informação de privacidade')}
          </Link>
          .
        </span>
      </label>
      {errors.consent && (
        <p className="field-error" role="alert">
          {errors.consent.message}
        </p>
      )}

      <button className="button button-primary" type="submit" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <LoaderCircle className="spin" size={17} />
            {t('action.sending', 'A enviar…')}
          </>
        ) : (
          <>
            {t('action.send', 'Enviar mensagem')}
            <ArrowUpRight size={18} />
          </>
        )}
      </button>
    </form>
  );
}
