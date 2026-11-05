import Link from 'next/link';
import { SiteHeader } from '@/components/public/site-header';
import { SiteUtilityBar } from '@/components/public/site-utility-bar';
import { SiteFooter } from '@/components/public/site-footer';
import { AudioPlayerProvider } from '@/components/audio/audio-player-context';
import { AudioPlayerBar } from '@/components/audio/audio-player-bar';
import { LanguageProvider } from '@/components/i18n/language-context';
import { getPublicData } from '@/server/queries';
import { publicMetadata, publicThemeStyle } from '@/lib/site-presentation';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { return publicMetadata((await getPublicData()).settings); }
export default async function PublicLayout({children}:{children:React.ReactNode}) {
  const {settings,demo} = await getPublicData();
  return (
    <LanguageProvider>
      <AudioPlayerProvider>
        <div style={publicThemeStyle(settings.colors)}>
          <SiteUtilityBar />
          <SiteHeader logo={settings.logo_url} name={settings.name} navigation={settings.navigation||[]}/>
          {settings.maintenance_message&&<div className="notice" role="status">{settings.maintenance_message}</div>}
          <main id="conteudo">{children}</main>
          <SiteFooter settings={settings} demo={demo} />
          <AudioPlayerBar />
        </div>
      </AudioPlayerProvider>
    </LanguageProvider>
  );
}
