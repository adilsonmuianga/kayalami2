import { getPublicData } from '@/server/queries';
import { PageBlocks } from '@/components/public/page-blocks';
import { EmptyState } from '@/components/public/cards';
export default async function HomePage() {
  const data=await getPublicData(); const home=data.pages.find(p=>p.slug==='inicio');
  return home?.sections?.length?<PageBlocks sections={home.sections} data={data}/>:<div className="container section"><h1>{data.settings.tagline}</h1><EmptyState title="Estamos a preparar a nossa casa digital." description="Explore o directório ou crie a sua conta de artista."/></div>;
}
