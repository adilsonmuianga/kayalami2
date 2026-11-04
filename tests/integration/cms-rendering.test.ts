import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { PageBlocks } from '@/components/public/page-blocks';
import { demoData } from '@/server/demo';
import { pageBlockContentSchema } from '@/lib/validations/content';
import type { PageBlockType, PageSection } from '@/lib/types';

vi.stubGlobal('React', React);
const render = (type: PageBlockType, content: PageSection['content']) => renderToStaticMarkup(React.createElement(PageBlocks, {
  sections: [{ id: 'test-block', page_id: 'test-page', sort_order: 0, is_active: true, type, content }], data: demoData,
}));

describe('CMS fields reach the public page', () => {
  it('accepts every existing seeded page block for editing', () => {
    for (const page of demoData.pages) for (const section of page.sections ?? []) {
      const parsed = pageBlockContentSchema.safeParse(section.content);
      expect(parsed.success, `${page.slug}/${section.id}: ${JSON.stringify(parsed.error?.issues)}`).toBe(true);
    }
  });

  it('renders both existing card descriptions and generic editor text', () => {
    expect(render('cards', { items: [{ title: 'Primeiro', description: 'Descrição existente' }, { title: 'Segundo', text: 'Texto guardado pelo editor' }] })).toContain('Descrição existente');
    expect(render('cards', { items: [{ title: 'Segundo', text: 'Texto guardado pelo editor' }] })).toContain('Texto guardado pelo editor');
  });

  it('renders questions and answers created by both versions of the editor', () => {
    const html = render('faq', { items: [{ title: 'Como participar?', text: 'Crie uma conta.' }, { question: 'Tem custo?', answer: 'Consulte a associação.' }] });
    expect(html).toContain('Como participar?');
    expect(html).toContain('Crie uma conta.');
    expect(html).toContain('Tem custo?');
    expect(html).toContain('Consulte a associação.');
  });

  it('renders the saved video URL and excludes unverified statistics', () => {
    expect(render('video', { video_url: 'https://www.youtube-nocookie.com/embed/test' })).toContain('<iframe');
    const html = render('statistics', { items: [{ label: 'Confirmados', value: 12, verified: true }, { label: 'Não confirmado', value: 999 }] });
    expect(html).toContain('Confirmados');
    expect(html).toContain('12');
    expect(html).not.toContain('999');
  });

  it('uses the saved content-grid limit', () => {
    const html = render('artists', { limit: 1 });
    expect(html.match(/href="\/artistas\//g)).toHaveLength(1);
  });
});
