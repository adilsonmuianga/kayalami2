import { NextRequest, NextResponse } from 'next/server';
import { getPublicData } from '@/server/queries';

export interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  type: 'artist' | 'event' | 'post' | 'opportunity' | 'project';
  typeLabel: string;
  image?: string | null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim().toLowerCase();

  if (!q) {
    return NextResponse.json({ results: [] });
  }

  const data = await getPublicData();
  const results: SearchResultItem[] = [];

  // 1. Search Artists
  for (const artist of data.artists) {
    const match =
      artist.name.toLowerCase().includes(q) ||
      (artist.specialty && artist.specialty.toLowerCase().includes(q)) ||
      (artist.biography && artist.biography.toLowerCase().includes(q)) ||
      artist.categories?.some((c) => c.name.toLowerCase().includes(q));

    if (match) {
      results.push({
        id: `artist-${artist.id}`,
        title: artist.name,
        subtitle: artist.specialty || 'Artista KAYALAMI',
        url: `/artistas/${artist.slug}`,
        type: 'artist',
        typeLabel: 'Artista',
        image: artist.image_url,
      });
    }
  }

  // 2. Search Events
  for (const event of data.events) {
    const match =
      event.title.toLowerCase().includes(q) ||
      (event.summary && event.summary.toLowerCase().includes(q)) ||
      (event.location && event.location.toLowerCase().includes(q));

    if (match) {
      results.push({
        id: `event-${event.id}`,
        title: event.title,
        subtitle: event.location ? `Evento em ${event.location}` : 'Agenda Cultural',
        url: `/eventos/${event.slug}`,
        type: 'event',
        typeLabel: 'Evento',
        image: event.image_url,
      });
    }
  }

  // 3. Search Posts / News
  for (const post of data.posts) {
    const match =
      post.title.toLowerCase().includes(q) ||
      (post.summary && post.summary.toLowerCase().includes(q));

    if (match) {
      results.push({
        id: `post-${post.id}`,
        title: post.title,
        subtitle: post.summary || 'Notícia e História',
        url: `/publicacoes/${post.slug}`,
        type: 'post',
        typeLabel: 'Notícia',
        image: post.image_url,
      });
    }
  }

  // 4. Search Opportunities
  for (const opp of data.opportunities) {
    const match =
      opp.title.toLowerCase().includes(q) ||
      (opp.summary && opp.summary.toLowerCase().includes(q)) ||
      (opp.promoter && opp.promoter.toLowerCase().includes(q));

    if (match) {
      results.push({
        id: `opp-${opp.id}`,
        title: opp.title,
        subtitle: opp.promoter ? `Promovido por ${opp.promoter}` : 'Oportunidade Criativa',
        url: `/oportunidades/${opp.slug}`,
        type: 'opportunity',
        typeLabel: 'Oportunidade',
        image: opp.image_url,
      });
    }
  }

  // 5. Search Projects
  for (const proj of data.projects) {
    const match =
      proj.title.toLowerCase().includes(q) ||
      (proj.summary && proj.summary.toLowerCase().includes(q));

    if (match) {
      results.push({
        id: `proj-${proj.id}`,
        title: proj.title,
        subtitle: proj.summary || 'Projecto Comunitário',
        url: `/projectos/${proj.slug}`,
        type: 'project',
        typeLabel: 'Projecto',
        image: proj.image_url,
      });
    }
  }

  return NextResponse.json({ results: results.slice(0, 15) });
}
