import { cookies } from 'next/headers';
import type { Language } from './i18n';

export async function getServerLanguage(): Promise<Language> {
  try {
    const cookieStore = await cookies();
    const val = cookieStore.get('kayalami_lang')?.value;
    return val === 'en' ? 'en' : 'pt';
  } catch {
    return 'pt';
  }
}
