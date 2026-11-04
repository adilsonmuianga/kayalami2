import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import type { SiteSettings } from '@/lib/types';
import { safeHref } from '@/lib/utils';

export function publicMetadata(settings: SiteSettings, page?: { title?: string | null; description?: string | null; image?: string | null; path?: string }): Metadata {
  const title = page?.title || settings.seo_title || `${settings.name} — ${settings.tagline}`;
  const description = page?.description || settings.seo_description || settings.description;
  const image = page?.image || settings.default_image_url;
  return {
    title: page ? title : { default: title, template: `%s · ${settings.name}` },
    description,
    ...(page?.path ? { alternates: { canonical: page.path } } : {}),
    ...(settings.favicon_url ? { icons: { icon: safeHref(settings.favicon_url, '/images/kayalami-symbol.png') } } : {}),
    openGraph: {
      title,
      description,
      siteName: settings.name,
      type: 'website',
      locale: 'pt_MZ',
      ...(image ? { images: [safeHref(image, '/images/kayalami-workshop.webp')] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(image ? { images: [safeHref(image, '/images/kayalami-workshop.webp')] } : {}),
    },
  };
}

export function publicThemeStyle(colors: SiteSettings['colors']): CSSProperties {
  const style: CSSProperties & Record<string, string> = {};
  for (const [variable, value] of Object.entries({ '--green': colors?.primary ?? colors?.green, '--yellow': colors?.accent ?? colors?.yellow, '--ink': colors?.text ?? colors?.black })) {
    if (value && /^#[a-fA-F0-9]{6}$/.test(value)) style[variable] = value;
  }
  if (colors?.background && /^#[a-fA-F0-9]{6}$/.test(colors.background)) style.backgroundColor = colors.background;
  style.color = 'var(--ink)';
  return style;
}
