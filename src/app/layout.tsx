import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { LanguageProvider } from '@/components/i18n/language-context';
import { getServerLanguage } from '@/lib/i18n-server';
import './globals.css';

const body = localFont({ src: [
  { path: '../../public/fonts/dm-sans-regular.ttf', weight: '400', style: 'normal' },
  { path: '../../public/fonts/dm-sans-bold.ttf', weight: '700', style: 'normal' },
], variable: '--font-body', display: 'swap' });
const display = localFont({ src: '../../public/fonts/outfit-bold.ttf', weight: '700', variable: '--font-display', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: { default: 'KAYALAMI — A Arte que Nos Une', template: '%s · KAYALAMI' },
  description: 'Associação de Artistas de Moçambique. Descubra artistas, eventos, projectos e oportunidades culturais.',
  icons: { icon: '/images/kayalami-symbol.png', apple: '/images/kayalami-symbol.png' },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const lang = await getServerLanguage();
  return (
    <html lang={lang === 'en' ? 'en' : 'pt-MZ'} data-scroll-behavior="smooth">
      <body className={`${body.variable} ${display.variable}`}>
        <LanguageProvider initialLanguage={lang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
