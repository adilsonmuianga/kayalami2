import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarDays, Clock, MapPin } from 'lucide-react';
import { getRequestTime } from '@/server/request-time';
import { getPublicData } from '@/server/queries';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/env';
import type { Artist, EditorialContent, Event, Opportunity, Project } from '@/lib/types';
import { RichText } from '@/components/public/rich-text';
import { ArtistCard } from '@/components/public/cards';
import { GalleryGrid, type GalleryPhoto } from '@/components/public/gallery-grid';
import { safeHref, maputoDate } from '@/lib/utils';
import { publicMetadata } from '@/lib/site-presentation';
import { ParticipationDetails } from '@/components/public/participation-details';
import {
  DetailBreadcrumb,
  DetailSidebar,
  DetailProjectStatus,
  ParticipatingHeading,
  ArtistProfileActions,
  ArtistProfileHeadings,
  ArtistWorksHeading,
  ArtistWorkItemActions,
  ArtistProfileAside,
} from '@/components/public/detail-components';

const resources = {
  artistas: 'artists',
  eventos: 'events',
  projectos: 'projects',
  publicacoes: 'posts',
  oportunidades: 'opportunities',
  galeria: 'galleries',
} as const;

type Section = keyof typeof resources;

async function find(section: string, slug: string) {
  if (!(section in resources)) return null;
  const data = await getPublicData();
  const resource = resources[section as Section];
  return { data, item: data[resource].find((v) => v.slug === slug), resource };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string; slug: string }>;
}): Promise<Metadata> {
  const { section, slug } = await params;
  const result = await find(section, slug);
  if (!result?.item) return { title: 'Página não encontrada' };
  const item = result.item;
  const title =
    ('seo_title' in item ? item.seo_title : null) ||
    ('name' in item ? item.name : item.title);
  const desc =
    ('seo_description' in item ? item.seo_description : null) ||
    ('biography' in item
      ? item.biography
      : 'summary' in item
      ? item.summary
      : item.description);
  const ogImage =
    item.image_url ||
    `/api/og?title=${encodeURIComponent(title)}&subtitle=${encodeURIComponent(
      (desc || '').slice(0, 100)
    )}&badge=${encodeURIComponent(section)}`;
  return publicMetadata(result.data.settings, {
    title,
    description: desc,
    image: ogImage,
    path: `/${section}/${slug}`,
  });
}

export default async function DetailPage({
  params,
}: {
  params: Promise<{ section: string; slug: string }>;
}) {
  const { section, slug } = await params;
  const result = await find(section, slug);
  if (!result?.item) notFound();
  const { item, data, resource } = result;

  if (resource === 'artists') return <ArtistProfile artist={item as Artist} />;

  if (resource === 'galleries') {
    const gallery = item as (typeof data.galleries)[number];
    let photos: GalleryPhoto[] = [];
    if (isSupabaseConfigured) {
      const supabase = await createClient();
      const { data: rows, error } = await supabase
        .from('gallery_items')
        .select('caption,sort_order,media_assets!inner(bucket,path,alt_text,credit,is_public)')
        .eq('gallery_id', gallery.id)
        .eq('media_assets.is_public', true)
        .order('sort_order');
      if (!error && rows) {
        photos = rows.flatMap((row) => {
          const asset = row.media_assets as unknown as {
            bucket: string;
            path: string;
            alt_text: string;
            credit: string;
          };
          return [
            {
              url: supabase.storage.from(asset.bucket).getPublicUrl(asset.path).data.publicUrl,
              alt: asset.alt_text || row.caption || gallery.title,
              caption: row.caption,
              credit: asset.credit,
            },
          ];
        });
      }
    }
    if (!photos.length && gallery.image_url)
      photos = [{ url: gallery.image_url, alt: gallery.title, caption: gallery.description }];

    return (
      <div className="container section">
        <DetailBreadcrumb title={gallery.title} section={section} />
        <p className="eyebrow">
          <span />
          GALERIA
        </p>
        <h1 className="detail-title">{gallery.title}</h1>
        <p className="detail-summary" style={{ marginBottom: 35 }}>
          {gallery.description}
        </p>
        <GalleryGrid photos={photos} />
      </div>
    );
  }

  const now = await getRequestTime();
  const entry = item as EditorialContent;
  const event = resource === 'events' ? (item as Event) : null;
  const opportunity = resource === 'opportunities' ? (item as Opportunity) : null;
  const project = resource === 'projects' ? (item as Project) : null;

  let participants: Artist[] = [];
  if (isSupabaseConfigured && (event || project)) {
    const supabase = await createClient();
    const related = await supabase
      .from(event ? 'event_artists' : 'project_artists')
      .select('artist_id')
      .eq(event ? 'event_id' : 'project_id', item.id);
    if (!related.error && related.data) {
      const ids = new Set(related.data.map((row) => row.artist_id));
      participants = data.artists.filter((artist) => ids.has(artist.id));
    }
  }

  return (
    <article>
      <div className="container detail-header">
        <DetailBreadcrumb title={entry.title} section={section} />
        <p className="eyebrow">
          <span />
          {section === 'publicacoes' ? 'NOTÍCIAS E HISTÓRIAS' : section.toUpperCase()}
        </p>
        <h1 className="detail-title">{entry.title}</h1>
        <p className="detail-summary">{entry.summary}</p>
        <div className="detail-meta">
          {event && (
            <>
              <span>
                <CalendarDays size={15} />
                {maputoDate(event.starts_at)}
              </span>
              <span>
                <Clock size={15} />
                {maputoDate(event.starts_at, { hour: '2-digit', minute: '2-digit' })} · Maputo
              </span>
              {event.location && (
                <span>
                  <MapPin size={15} />
                  {event.location}
                </span>
              )}
            </>
          )}
          {opportunity && (
            <span>
              <CalendarDays size={15} />
              Prazo: {maputoDate(opportunity.deadline)}
            </span>
          )}
          {project && <DetailProjectStatus status={project.project_status} />}
          {!event && !opportunity && !project && <span>{maputoDate(entry.published_at)}</span>}
        </div>
        {entry.is_demo && (
          <div className="demo-banner">
            Conteúdo de demonstração. Esta actividade ou publicação é fictícia e serve para apresentar a plataforma.
          </div>
        )}
      </div>

      {entry.image_url && (
        <div className="container">
          <img
            className="detail-image"
            src={safeHref(entry.image_url)}
            alt={entry.title}
            width="1400"
            height="700"
          />
        </div>
      )}

      <div className="container detail-body">
        <div>
          <ParticipationDetails event={event} opportunity={opportunity} now={now} />
          <RichText value={entry.body} />
        </div>
        <DetailSidebar event={event} opportunity={opportunity} project={project} now={now} />
      </div>

      {participants.length > 0 && (
        <section className="container section">
          <ParticipatingHeading />
          <div className="content-grid">
            {participants.map((artist, index) => (
              <ArtistCard key={artist.id} artist={artist} index={index} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

async function ArtistProfile({ artist }: { artist: Artist }) {
  type Work = {
    id: string;
    title: string;
    description: string;
    external_url: string | null;
    media_assets: { bucket: string; path: string; alt_text: string; is_public: boolean } | null;
  };
  let works: Work[] = [];
  let urls: Record<string, string> = {};

  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const result = await supabase
      .from('artist_works')
      .select('id,title,description,external_url,media_assets(bucket,path,alt_text,is_public)')
      .eq('artist_id', artist.id)
      .eq('is_approved', true)
      .order('sort_order');
    if (!result.error && result.data) {
      works = result.data as unknown as Work[];
      urls = Object.fromEntries(
        works
          .filter((w) => w.media_assets?.is_public)
          .map((w) => [
            w.id,
            supabase.storage.from(w.media_assets!.bucket).getPublicUrl(w.media_assets!.path).data.publicUrl,
          ])
      );
    }
  }

  return (
    <article className="container">
      <div style={{ paddingTop: 30 }}>
        <DetailBreadcrumb title={artist.name} section="artistas" />
      </div>
      <div className="artist-profile-cover">
        {artist.cover_url && (
          <img
            src={safeHref(artist.cover_url)}
            alt={`Fotografia de capa de ${artist.name}`}
            width="1400"
            height="450"
          />
        )}
      </div>
      <div className="artist-profile-top">
        {artist.image_url ? (
          <img
            className="profile-image"
            src={safeHref(artist.image_url)}
            alt={`Retrato de ${artist.name}`}
            width="700"
            height="850"
          />
        ) : (
          <div className="profile-image photo-placeholder">{artist.name.charAt(0)}</div>
        )}
        <div>
          <div className="profile-categories">
            {artist.categories?.map((c) => (
              <Link key={c.id} className="pill" href={`/artistas?categoria=${c.slug}`}>
                {c.name}
              </Link>
            ))}
          </div>
          <h1>{artist.name}</h1>
          <p className="detail-summary">{artist.specialty}</p>
          {artist.location && (
            <p className="card-location">
              <MapPin size={15} />
              {artist.location}
            </p>
          )}
          {artist.is_demo && (
            <div className="demo-banner">
              Perfil fictício de demonstração. Não representa um membro real da KAYALAMI.
            </div>
          )}
          <ArtistProfileActions
            artist={artist}
            works={works.map((w) => ({ id: w.id, title: w.title }))}
          />
        </div>
      </div>
      <div className="profile-content">
        <div>
          <ArtistProfileHeadings />
          <RichText value={artist.biography} />
          {works.length > 0 && (
            <>
              <ArtistWorksHeading />
              <div className="work-grid">
                {works.map((w) => (
                  <article key={w.id}>
                    {urls[w.id] && (
                      <img
                        src={urls[w.id]}
                        alt={w.media_assets?.alt_text || w.title}
                        loading="lazy"
                        width="600"
                        height="450"
                      />
                    )}
                    <h3>{w.title}</h3>
                    <p>{w.description}</p>
                    <ArtistWorkItemActions
                      work={w}
                      artistName={artist.name}
                      artworkUrl={urls[w.id] || artist.image_url || undefined}
                    />
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
        <ArtistProfileAside artistSlug={artist.slug} />
      </div>
    </article>
  );
}
