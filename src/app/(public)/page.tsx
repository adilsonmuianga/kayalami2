import { getPublicData } from '@/server/queries';
import { PageBlocks } from '@/components/public/page-blocks';
import { EmptyState } from '@/components/public/cards';
import { publicMetadata } from '@/lib/site-presentation';
export async function generateMetadata() {
  const data = await getPublicData(); const home = data.pages.find(page => page.slug === 'inicio');
  const metadata = publicMetadata(data.settings, { title: home?.seo_title, description: home?.seo_description, image: home?.image_url, path: '/' });
  return { ...metadata, title: { absolute: home?.seo_title || data.settings.seo_title || `${data.settings.name} — ${data.settings.tagline}` } };
}
export default async function HomePage() {
  const data=await getPublicData(); const home=data.pages.find(p=>p.slug==='inicio');
  return home?.sections?.length?<PageBlocks sections={home.sections} data={data}/>:<div className="container section"><h1>{data.settings.tagline}</h1><EmptyState title="Estamos a preparar a nossa casa digital." description="Explore o directório ou crie a sua conta de artista."/></div>;
}
