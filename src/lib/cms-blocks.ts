import type { Json, PageBlockType } from '@/lib/types';

// Accept the original generic editor fields as well as the named fields used
// by existing published pages. Editing and rendering share this translation.
export function normalizeBlockContent(type: PageBlockType, value: Record<string, Json>): Record<string, Json> {
  const content = { ...value };
  const alias = (key: string, ...alternatives: string[]) => {
    if (content[key] !== undefined && content[key] !== null) return;
    const source = alternatives.find(name => content[name] !== undefined && content[name] !== null);
    if (source) content[key] = content[source];
  };
  alias('description', 'text');
  alias('image_alt', 'alt');
  if (type === 'hero' || type === 'cta') {
    alias('button_href', 'href');
    alias('button_label', 'label');
  } else {
    alias('link_href', 'href');
    alias('link_label', 'label');
  }
  if (type === 'text') alias('body', 'text', 'description');
  if (type === 'image') { alias('url', 'image_url'); alias('alt', 'image_alt'); }
  if (type === 'video') alias('url', 'video_url');
  if (Array.isArray(content.items)) {
    content.items = content.items.map(value => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
      const item = { ...value };
      if (type === 'faq') {
        item.question ??= item.title ?? '';
        item.answer ??= item.text ?? item.description ?? '';
      }
      if (type === 'cards') item.description ??= item.text ?? '';
      if (type === 'statistics') item.label ??= item.title ?? '';
      return item;
    });
  }
  return content;
}

export const blockFieldLabels: Record<string, string> = {
  eyebrow: 'Texto acima do título', title: 'Título', description: 'Descrição', body: 'Texto',
  image_url: 'Ligação da imagem', image_alt: 'Texto alternativo da imagem', image_caption: 'Legenda da imagem',
  url: 'Ligação da imagem ou vídeo', alt: 'Texto alternativo', caption: 'Legenda',
  button_href: 'Destino do botão', button_label: 'Texto do botão',
  secondary_href: 'Destino do segundo botão', secondary_label: 'Texto do segundo botão',
  link_href: 'Destino da ligação', link_label: 'Texto da ligação', footnote: 'Nota de rodapé', sticker: 'Texto do destaque',
};
const heading = ['eyebrow', 'title', 'description'];
const collection = [...heading, 'link_href', 'link_label'];
export const blockFields: Record<PageBlockType, string[]> = {
  hero: [...heading, 'image_url', 'image_alt', 'image_caption', 'button_href', 'button_label', 'secondary_href', 'secondary_label', 'footnote', 'sticker'],
  heading, text: ['body'], image: ['url', 'alt', 'caption'], video: ['url', 'title'],
  gallery: collection, artists: collection, events: collection, projects: collection, posts: collection,
  opportunities: collection, partners: collection, cards: heading, faq: heading, statistics: heading, divider: [],
  cta: [...heading, 'button_href', 'button_label'],
  institutional: [...collection, 'image_url', 'image_alt', 'image_caption'],
};
