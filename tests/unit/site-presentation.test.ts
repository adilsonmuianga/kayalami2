import { describe, expect, it } from 'vitest';
import { publicMetadata, publicThemeStyle } from '@/lib/site-presentation';
import { demoData } from '@/server/demo';

describe('published identity settings', () => {
  const settings = { ...demoData.settings, name: 'Associação', seo_title: 'Título guardado', seo_description: 'Descrição guardada', favicon_url: '/favicon-institucional.png', default_image_url: '/capa-institucional.webp' };
  it('uses saved SEO, favicon and sharing image settings', () => {
    expect(publicMetadata(settings)).toMatchObject({ title: { default: 'Título guardado', template: '%s · Associação' }, description: 'Descrição guardada', icons: { icon: '/favicon-institucional.png' }, openGraph: { images: ['/capa-institucional.webp'], siteName: 'Associação' } });
  });
  it('lets content override SEO while retaining the default sharing image', () => {
    expect(publicMetadata(settings, { title: 'Título do evento', description: 'Descrição do evento', path: '/eventos/encontro' })).toMatchObject({ title: 'Título do evento', description: 'Descrição do evento', alternates: { canonical: '/eventos/encontro' }, openGraph: { title: 'Título do evento', description: 'Descrição do evento', images: ['/capa-institucional.webp'] } });
  });
  it('applies both original and current color setting names', () => {
    expect(publicThemeStyle({ primary: '#123456', accent: '#abcdef', text: '#101010', background: '#ffffff' })).toMatchObject({ '--green': '#123456', '--yellow': '#abcdef', '--ink': '#101010', backgroundColor: '#ffffff' });
    expect(publicThemeStyle({ green: '#123456', yellow: '#abcdef', black: '#101010' })).toMatchObject({ '--green': '#123456', '--yellow': '#abcdef', '--ink': '#101010' });
  });
  it('rejects executable image URLs and arbitrary CSS values from stored data', () => {
    expect(publicMetadata({ ...settings, favicon_url: 'javascript:alert(1)', default_image_url: '//external.invalid/file' })).toMatchObject({ icons: { icon: '/images/kayalami-symbol.png' }, openGraph: { images: ['/images/kayalami-workshop.webp'] } });
    expect(publicThemeStyle({ primary: 'url(https://external.invalid)', background: 'red;display:none' })).toEqual({ color: 'var(--ink)' });
  });
});
