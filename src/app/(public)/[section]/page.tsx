import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getRequestTime } from '@/server/request-time';
import { getPublicData } from '@/server/queries';
import { ArtistDirectory } from '@/components/public/artist-directory';
import { Collection } from '@/components/public/collection';
import { ContactForm } from '@/components/public/contact-form';
import { ContactInfo } from '@/components/public/contact-info';
import { ArtistJoinBanner } from '@/components/public/artist-join-banner';
import { SectionIntro } from '@/components/public/section-intro';
import { PrivacyContent } from '@/components/public/privacy-content';
import { PageBlocks } from '@/components/public/page-blocks';
import { RichText } from '@/components/public/rich-text';
import { EmptyState } from '@/components/public/cards';
import { safeHref } from '@/lib/utils';
import { publicMetadata } from '@/lib/site-presentation';

const sections: Record<
  string,
  {
    title: string;
    eyebrow: string;
    description: string;
    resource?: 'events' | 'projects' | 'posts' | 'opportunities';
  }
> = {
  artistas: {
    title: 'Talentos que nos inspiram.',
    eyebrow: 'DIRECTÓRIO DE ARTISTAS',
    description: 'Conheça percursos, descubra linguagens e encontre novas possibilidades de colaboração.',
  },
  eventos: {
    title: 'A cultura tem encontro marcado.',
    eyebrow: 'AGENDA CULTURAL',
    description: 'Encontros, espectáculos, exposições e oficinas. Descubra o que se passa no universo artístico.',
    resource: 'events',
  },
  projectos: {
    title: 'Ideias que ganham forma.',
    eyebrow: 'PROJECTOS E INICIATIVAS',
    description: 'Processos criativos, encontros e iniciativas que aproximam artistas e comunidade.',
    resource: 'projects',
  },
  publicacoes: {
    title: 'Dentro da criação.',
    eyebrow: 'NOTÍCIAS E HISTÓRIAS',
    description: 'Novidades, conversas e perspectivas sobre as múltiplas expressões da nossa cultura.',
    resource: 'posts',
  },
  oportunidades: {
    title: 'O seu próximo passo criativo.',
    eyebrow: 'OPORTUNIDADES',
    description: 'Chamadas, residências, formação e outras possibilidades para desenvolver o seu percurso.',
    resource: 'opportunities',
  },
  galeria: {
    title: 'A arte, em imagens.',
    eyebrow: 'GALERIA MULTIMÉDIA',
    description: 'Olhares sobre processos, pessoas e momentos de criação.',
  },
  contactos: {
    title: 'Vamos criar uma conversa.',
    eyebrow: 'CONTACTOS',
    description: 'Tem uma ideia, uma pergunta ou uma proposta de colaboração? Este é o ponto de partida.',
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string }>;
}): Promise<Metadata> {
  const { section } = await params;
  const data = await getPublicData();
  const page = data.pages.find((p) => p.slug === section);
  return publicMetadata(data.settings, {
    title:
      page?.seo_title ||
      page?.title ||
      sections[section]?.title ||
      (section === 'privacidade' ? 'Privacidade' : 'Página não encontrada'),
    description: page?.seo_description || page?.summary || sections[section]?.description,
    image: page?.image_url,
    path: `/${section}`,
  });
}

export default async function SectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ section }, search, data, now] = await Promise.all([
    params,
    searchParams,
    getPublicData(),
    getRequestTime(),
  ]);
  const page = data.pages.find((p) => p.slug === section);
  const config = sections[section];
  if (!config && !page && section !== 'privacidade') notFound();

  const contactArtist =
    section === 'contactos' && typeof search.artista === 'string'
      ? data.artists.find((a) => a.slug === search.artista)
      : undefined;

  const title = page?.title || config?.title || 'Informação de privacidade';

  return (
    <>
      <SectionIntro
        section={section}
        defaultTitle={title}
        defaultEyebrow={config?.eyebrow}
        defaultDescription={page?.summary || config?.description}
      />

      {section === 'artistas' ? (
        <section className="container">
          <ArtistDirectory
            artists={data.artists}
            categories={data.categories}
            initialCategory={typeof search.categoria === 'string' ? search.categoria : ''}
          />
          <ArtistJoinBanner />
        </section>
      ) : config?.resource ? (
        <section className="container collection-section">
          <Collection
            items={data[config.resource]}
            base={section}
            isEvents={section === 'eventos'}
            isOpportunities={section === 'oportunidades'}
            now={now}
          />
        </section>
      ) : section === 'contactos' ? (
        <section className="container contact-grid">
          <ContactInfo
            email={data.settings.email}
            phone={data.settings.phone}
            address={data.settings.address}
          />
          <ContactForm
            artist={
              contactArtist
                ? { id: contactArtist.id, name: contactArtist.name, slug: contactArtist.slug }
                : undefined
            }
          />
        </section>
      ) : section === 'galeria' ? (
        <section className="container section">
          <div className="gallery-grid">
            {data.galleries.map((g) => (
              <Link href={`/galeria/${g.slug}`} key={g.id}>
                {g.image_url && (
                  <img
                    src={safeHref(g.image_url)}
                    alt={g.title}
                    width="700"
                    height="500"
                    loading="lazy"
                  />
                )}
                <h3>{g.title}</h3>
                <p>{g.description}</p>
              </Link>
            ))}
          </div>
          {!data.galleries.length && <EmptyState />}
        </section>
      ) : section === 'privacidade' ? (
        <PrivacyContent />
      ) : page ? (
        <>
          {page.is_demo && (
            <div className="container demo-banner">
              Proposta editorial de demonstração. O conteúdo institucional aguarda validação pela KAYALAMI.
            </div>
          )}
          {page.sections?.length ? (
            <PageBlocks sections={page.sections} data={data} />
          ) : (
            <section className="container section">
              <div className="cms-text">
                <RichText value={page.body} />
              </div>
            </section>
          )}
        </>
      ) : null}

      {section === 'sobre' && data.team.length > 0 && (
        <section className="container section">
          <div className="section-heading">
            <h2>Direcção e equipa</h2>
          </div>
          <div className="gallery-grid">
            {data.team.map((member) => (
              <article key={member.id}>
                {member.image_url && (
                  <img
                    src={safeHref(member.image_url)}
                    alt={member.name}
                    width={700}
                    height={500}
                    loading="lazy"
                  />
                )}
                <h3>{member.name}</h3>
                <p>{member.position}</p>
                <RichText value={member.biography} />
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
