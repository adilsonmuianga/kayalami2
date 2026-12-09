'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, MoveUpRight, Sparkles, Sun } from 'lucide-react';
import type { PageSection, PublicData, Json } from '@/lib/types';
import { ArtistCard, ContentCard, EmptyState } from './cards';
import { CardSlider } from './card-slider';
import { RichText } from './rich-text';
import { safeHref, maputoDate } from '@/lib/utils';
import { normalizeBlockContent } from '@/lib/cms-blocks';
import { useLanguage } from '@/components/i18n/language-context';
import { translateCmsText, translateCategory } from '@/lib/i18n';

const text = (c: Record<string, Json>, key: string, fallback = '') =>
  typeof c[key] === 'string' ? (c[key] as string) : fallback;

function translateSectionEyebrow(eyebrow: string, lang: string): string {
  if (lang !== 'en') return eyebrow;
  const lower = eyebrow.toLowerCase();
  if (lower.includes('artista')) return 'ARTISTS DIRECTORY';
  if (lower.includes('agenda') || lower.includes('cultural')) return 'CULTURAL AGENDA';
  if (lower.includes('projecto') || lower.includes('iniciativa')) return 'PROJECTS & INITIATIVES';
  if (lower.includes('notícia') || lower.includes('história')) return 'NEWS & STORIES';
  if (lower.includes('oportunidade')) return 'OPPORTUNITIES';
  if (lower.includes('galeria')) return 'MULTIMEDIA GALLERY';
  if (lower.includes('passo')) return 'YOUR NEXT STEP';
  if (lower.includes('parceria') || lower.includes('apoio')) return 'PARTNERS & SUPPORT';
  return eyebrow;
}

function translateSectionTitle(title: string, lang: string): string {
  if (lang !== 'en') return title;
  const lower = title.toLowerCase();
  if (lower.includes('talentos que nos inspiram')) return 'Talents that inspire us.';
  if (lower.includes('encontro marcado')) return 'Culture has a date.';
  if (lower.includes('ideias que ganham forma')) return 'Ideas taking shape.';
  if (lower.includes('dentro da criação')) return 'Inside creative life.';
  if (lower.includes('próximo passo criativo')) return 'Your next creative step.';
  if (lower.includes('arte, em imagens') || lower.includes('arte em imagens')) return 'Art in pictures.';
  if (lower.includes('faça parte')) return 'Talent has a home. Be part of it.';
  if (lower.includes('quem caminha')) return 'Those who walk with us.';
  return title;
}

function SectionHeading({ section }: { section: PageSection }) {
  const { t, language } = useLanguage();
  const c = normalizeBlockContent(section.type, section.content);
  const rawEyebrow = text(c, 'eyebrow');
  const rawTitle = text(c, 'title');
  const rawDesc = text(c, 'description');

  const eyebrow = language === 'en' ? translateCmsText(translateSectionEyebrow(rawEyebrow, language), language) : rawEyebrow;
  const title = language === 'en' ? translateCmsText(translateSectionTitle(rawTitle, language), language) : rawTitle;
  const desc = language === 'en' ? translateCmsText(rawDesc, language) : rawDesc;

  return (
    <div className="section-heading">
      <div>
        <p className="eyebrow">
          <span />
          {eyebrow}
        </p>
        <h2>{title}</h2>
        {desc && <p className="section-description">{desc}</p>}
      </div>
      {text(c, 'link_href') && (
        <Link className="text-link" href={safeHref(c.link_href, '/')}>
          {language === 'en' ? t('action.viewAll', 'View all') : text(c, 'link_label', 'Ver todos')}
          <ArrowUpRight size={19} />
        </Link>
      )}
    </div>
  );
}

export function PageBlocks({
  sections,
  data,
}: {
  sections: PageSection[];
  data: PublicData;
}) {
  return (
    <>
      {[...sections]
        .filter((s) => s.is_active)
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((section) => (
          <Block key={section.id} section={section} data={data} />
        ))}
    </>
  );
}

function Block({ section, data }: { section: PageSection; data: PublicData }) {
  const { t, language } = useLanguage();
  const c = normalizeBlockContent(section.type, section.content);
  const limit = typeof c.limit === 'number' ? Math.max(1, Math.min(24, c.limit)) : 6;

  if (section.type === 'hero') {
    const rawTitle = translateCmsText(text(c, 'title', data.settings.tagline), language);
    const titleWords = rawTitle.split(' ');
    const heroDesc = translateCmsText(text(c, 'description'), language);

    return (
      <>
        <section className="hero container">
          <div className="hero-copy">
            <p className="eyebrow">
              <span />
              {language === 'en'
                ? t('hero.eyebrow', 'ARTISTIC COMMUNITY OF MOZAMBIQUE')
                : text(c, 'eyebrow')}
            </p>
            <h1>
              {titleWords.map((word, i, arr) => (
                <span key={i} className={i >= arr.length - 2 ? 'hero-accent' : ''}>
                  {word}{' '}
                </span>
              ))}
            </h1>
            <p className="hero-description">{heroDesc}</p>
            <div className="hero-actions">
              <Link className="button button-primary" href={safeHref(c.button_href, '/artistas')}>
                {language === 'en'
                  ? t('action.discoverArtists', 'Discover artists')
                  : text(c, 'button_label', 'Descobrir artistas')}
                <ArrowUpRight size={20} />
              </Link>
              {text(c, 'secondary_label') && (
                <Link className="button button-outline" href={safeHref(c.secondary_href, '/registar')}>
                  {language === 'en'
                    ? t('action.joinAsArtist', 'Join as an artist')
                    : text(c, 'secondary_label')}
                  <ArrowRight size={18} />
                </Link>
              )}
            </div>
            <div className="hero-footnote">
              <div className="little-cross" aria-hidden="true">
                ✳
              </div>
              <p>
                {language === 'en'
                  ? t('hero.footnote', 'Multiple expressions. One meeting point.')
                  : text(c, 'footnote', 'Múltiplas expressões. Um ponto de encontro.')}
              </p>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-photo-wrap">
              {text(c, 'image_url') && (
                <Image
                  src={safeHref(c.image_url, '/images/kayalami-workshop.webp')}
                  alt={text(c, 'image_alt', 'Oficina de criação colectiva — imagem de demonstração')}
                  fill
                  priority
                  sizes="(max-width: 800px) 100vw, 55vw"
                  className="hero-photo"
                />
              )}
              <div className="hero-image-label">
                <span className="live-dot" />
                {language === 'en'
                  ? t('hero.imageCaption', 'CREATIVITY HAPPENS TOGETHER')
                  : text(c, 'image_caption', 'A CRIATIVIDADE ACONTECE EM CONJUNTO')}
                <MoveUpRight size={18} />
              </div>
            </div>
            <div className="hero-sun" aria-hidden="true">
              <Sun size={72} strokeWidth={1.2} />
            </div>
            <div className="hero-sticker">
              <Sparkles size={25} />
              <span>
                {language === 'en'
                  ? t('hero.sticker', 'Talent has a home.')
                  : text(c, 'sticker', 'O talento tem casa.')}
              </span>
              <ArrowUpRight size={24} />
            </div>
            <div className="hero-corner" aria-hidden="true" />
          </div>
        </section>
        <div className="discipline-strip">
          <div className="container">
            {data.categories.slice(0, 7).map((category, i) => (
              <Link key={category.id} href={`/artistas?categoria=${category.slug}`}>
                <span className={`discipline-dot dot-${i % 3}`} />
                {translateCategory(category.name, language)}
                <ArrowUpRight size={13} />
              </Link>
            ))}
          </div>
        </div>
      </>
    );
  }

  if (section.type === 'artists') {
    const artists = data.artists.filter((a) => a.is_featured).slice(0, limit);
    const items = artists.length ? artists : data.artists.slice(0, limit);
    return (
      <section className="section container">
        <SectionHeading section={section} />
        {items.length ? (
          <CardSlider className="slider-artists">
            {items.map((a, i) => (
              <ArtistCard key={a.id} artist={a} index={i} />
            ))}
          </CardSlider>
        ) : (
          <EmptyState />
        )}
      </section>
    );
  }

  if (section.type === 'events') {
    return (
      <section className="section section-cream">
        <div className="container">
          <SectionHeading section={section} />
          {data.events.length ? (
            <CardSlider className="slider-content">
              {data.events.slice(0, limit).map((v, i) => (
                <ContentCard key={v.id} item={v} base="eventos" index={i} />
              ))}
            </CardSlider>
          ) : (
            <EmptyState />
          )}
        </div>
      </section>
    );
  }

  if (section.type === 'projects' || section.type === 'posts') {
    const items = section.type === 'projects' ? data.projects : data.posts;
    const base = section.type === 'projects' ? 'projectos' : 'publicacoes';
    return (
      <section className="section container">
        <SectionHeading section={section} />
        {items.length ? (
          <CardSlider className="slider-content">
            {items.slice(0, limit).map((v, i) => (
              <ContentCard key={v.id} item={v} base={base} index={i} />
            ))}
          </CardSlider>
        ) : (
          <EmptyState />
        )}
      </section>
    );
  }

  if (section.type === 'opportunities') {
    return (
      <section className="section section-opportunities">
        <div className="container opportunities-split">
          <div>
            <p className="eyebrow">
              <span />
              {translateCmsText(translateSectionEyebrow(text(c, 'eyebrow'), language), language)}
            </p>
            <h2>{translateCmsText(translateSectionTitle(text(c, 'title'), language), language)}</h2>
            <p>{translateCmsText(text(c, 'description'), language)}</p>
            <Link className="button button-outline" href={safeHref(c.link_href, '/oportunidades')}>
              {language === 'en'
                ? t('action.allOpportunities', 'All opportunities')
                : text(c, 'link_label', 'Todas as oportunidades')}
              <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className="opportunity-list">
            {data.opportunities.slice(0, limit).map((v) => (
              <Link href={`/oportunidades/${v.slug}`} key={v.id}>
                <div>
                  <span className="pill">
                    {v.promoter || t('status.callForArtists', 'Chamada para artistas')}
                  </span>
                  <h3>{v.title}</h3>
                  <p>
                    {t('detail.deadline', 'Prazo:')} {maputoDate(v.deadline)}
                  </p>
                </div>
                <span className="round-arrow">
                  <ArrowUpRight size={23} />
                </span>
              </Link>
            ))}
            {!data.opportunities.length && (
              <EmptyState title={language === 'en' ? 'New opportunities coming soon.' : 'Novas possibilidades em breve.'} />
            )}
          </div>
        </div>
      </section>
    );
  }

  if (section.type === 'institutional') {
    return (
      <section className="section container institutional-split">
        <div className="institutional-art">
          <img
            src={safeHref(c.image_url, '/images/kayalami-logo.jpeg')}
            alt={text(c, 'image_alt', 'KAYALAMI — Associação de Artistas de Moçambique')}
            loading="lazy"
            width="650"
            height="440"
          />
          <div className="art-caption">
            <span className="live-dot" />
            {translateCmsText(text(c, 'image_caption', data.settings.tagline), language)}
          </div>
        </div>
        <div>
          <p className="eyebrow">
            <span />
            {translateCmsText(translateSectionEyebrow(text(c, 'eyebrow'), language), language)}
          </p>
          <h2>{translateCmsText(translateSectionTitle(text(c, 'title'), language), language)}</h2>
          <RichText value={translateCmsText(text(c, 'description'), language)} />
          <Link className="text-link" href={safeHref(c.link_href, '/sobre')}>
            {language === 'en'
              ? t('action.aboutAssociation', 'Learn about the association')
              : text(c, 'link_label', 'Conhecer a associação')}
            <ArrowUpRight size={20} />
          </Link>
        </div>
      </section>
    );
  }

  if (section.type === 'cta') {
    return (
      <section className="container">
        <div className="join-banner">
          <div>
            <p className="eyebrow">
              {language === 'en'
                ? t('home.joinEyebrow', 'YOUR NEXT STEP')
                : text(c, 'eyebrow', 'O SEU PRÓXIMO PASSO')}
            </p>
            <h2>
              {language === 'en'
                ? t('home.joinTitle', 'Talent has a home. Be part of it.')
                : text(c, 'title')}
            </h2>
            <p>
              {language === 'en'
                ? t(
                    'home.joinDesc',
                    'Join Mozambique’s premier collaborative platform for cultural creators.'
                  )
                : text(c, 'description')}
            </p>
            <Link className="button button-dark" href={safeHref(c.button_href, '/registar')}>
              {language === 'en'
                ? t('action.joinAsArtist', 'Join as an artist')
                : text(c, 'button_label', 'Criar conta de artista')}
              <ArrowUpRight size={19} />
            </Link>
          </div>
          <div className="join-art" aria-hidden="true">
            <span />
            <Sparkles strokeWidth={1} size={150} />
            <i />
            <b>+</b>
          </div>
        </div>
      </section>
    );
  }

  if (section.type === 'partners') {
    return (
      <section className="section partners-section container">
        <SectionHeading section={section} />
        <div className="partners-grid">
          {data.partners
            .filter((v) => v.is_active)
            .map((p) => (
              <a
                href={safeHref(p.website_url, '/contactos')}
                key={p.id}
                target={p.website_url ? '_blank' : undefined}
                rel="noopener noreferrer"
              >
                {p.image_url ? (
                  <img src={safeHref(p.image_url)} alt={p.name} loading="lazy" width="180" height="80" />
                ) : (
                  <span>{p.name}</span>
                )}
              </a>
            ))}
        </div>
        {!data.partners.length && (
          <p className="muted">
            {language === 'en'
              ? 'Institutional partners will be presented after confirmation.'
              : 'Os parceiros institucionais serão apresentados após confirmação.'}
          </p>
        )}
      </section>
    );
  }

  if (section.type === 'gallery') {
    return (
      <section className="section container">
        <SectionHeading section={section} />
        <div className="gallery-teaser">
          {data.galleries.slice(0, limit).map((g, i) => (
            <Link
              key={g.id}
              href={`/galeria/${g.slug}`}
              className={i === 0 ? 'gallery-wide' : ''}
            >
              {g.image_url && (
                <img
                  src={safeHref(g.image_url)}
                  alt={g.title}
                  loading="lazy"
                  width="700"
                  height="500"
                />
              )}
              <div>
                <h3>{g.title}</h3>
                <ArrowUpRight size={25} />
              </div>
            </Link>
          ))}
        </div>
        {!data.galleries.length && <EmptyState />}
      </section>
    );
  }

  if (section.type === 'heading') {
    return (
      <section className="container cms-text">
        <h2>{text(c, 'title')}</h2>
        {text(c, 'description') && <p>{text(c, 'description')}</p>}
      </section>
    );
  }

  if (section.type === 'text') {
    return (
      <section className="container cms-text">
        <RichText value={text(c, 'body', text(c, 'text', text(c, 'description')))} />
      </section>
    );
  }

  if (section.type === 'image') {
    return (
      <figure className="container cms-image">
        <img
          src={safeHref(c.url, text(c, 'image_url'))}
          alt={text(c, 'alt')}
          loading="lazy"
          width="1200"
          height="700"
        />
        {text(c, 'caption') && <figcaption>{text(c, 'caption')}</figcaption>}
      </figure>
    );
  }

  if (section.type === 'statistics' && Array.isArray(c.items)) {
    const items = c.items.filter(
      (value) =>
        value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        (value as Record<string, Json>).verified === true
    ) as Record<string, Json>[];
    return items.length ? (
      <section className="section container">
        <SectionHeading section={section} />
        <dl className="content-grid">
          {items.map((item, index) => (
            <div className="info-card" key={index}>
              <dt>{text(item, 'label')}</dt>
              <dd>{String(item.value ?? '')}</dd>
            </div>
          ))}
        </dl>
      </section>
    ) : null;
  }

  if (section.type === 'divider') return <hr className="container section-divider" />;

  if (section.type === 'faq' && Array.isArray(c.items)) {
    return (
      <section className="container cms-text">
        {c.items.map((v, i) => {
          const item = v as Record<string, Json>;
          return (
            <details key={i}>
              <summary>{text(item, 'question')}</summary>
              <RichText value={text(item, 'answer')} />
            </details>
          );
        })}
      </section>
    );
  }

  if (section.type === 'video') {
    const url = text(c, 'url');
    const allowed =
      /^https:\/\/(www\.youtube-nocookie\.com\/embed\/|player\.vimeo\.com\/video\/)/.test(url);
    return allowed ? (
      <section className="container cms-video">
        <iframe
          src={url}
          title={text(c, 'title', 'Vídeo')}
          loading="lazy"
          allowFullScreen
          sandbox="allow-scripts allow-same-origin allow-presentation"
        />
      </section>
    ) : null;
  }

  if (section.type === 'cards' && Array.isArray(c.items)) {
    return (
      <section className="section container">
        <SectionHeading section={section} />
        <div className="content-grid">
          {c.items.map((v, i) => {
            const item = v as Record<string, Json>;
            return (
              <article key={i} className="info-card">
                <h3>{translateCmsText(text(item, 'title'), language)}</h3>
                <RichText value={translateCmsText(text(item, 'description'), language)} />
                {text(item, 'href') && (
                  <Link className="text-link" href={safeHref(item.href)}>
                    {language === 'en'
                      ? t('action.learnMore', 'Learn more')
                      : text(item, 'label', 'Saiba mais')}
                    <ArrowUpRight size={18} />
                  </Link>
                )}
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  return null;
}
