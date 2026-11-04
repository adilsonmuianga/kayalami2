import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ImageSourceField, isImageField } from '@/components/media/image-source-field';
import { RecordForm } from '@/components/admin/admin-form';
import { adminModules } from '@/components/admin/config';
import { artistWorkSchema } from '@/lib/artist-validation';

Object.assign(globalThis, { React });
const id = '11111111-1111-4111-8111-111111111111';
describe('exclusive image source controls', () => {
  it('shows file selection without a URL input for an uploaded image', () => {
    const html = renderToStaticMarkup(<ImageSourceField label="Fotografia" value={`/api/media/${id}`} onChange={() => {}} />);
    expect(html).toContain('Carregar ficheiro'); expect(html).toContain('Colocar link');
    expect(html).toContain('type="file"'); expect(html).not.toContain('type="url"');
  });
  it('shows the URL input without a file input for a linked image', () => {
    const html = renderToStaticMarkup(<ImageSourceField label="Fotografia" value="https://example.invalid/foto.jpg" onChange={() => {}} />);
    expect(html).toContain('type="url"'); expect(html).not.toContain('type="file"');
  });
  for (const config of adminModules.filter(module => module.fields.some(field => isImageField(field.key)))) {
    it(`${config.slug}: provides both source choices on every image field`, () => {
      const fields = config.fields.filter(field => isImageField(field.key));
      const html = renderToStaticMarkup(<RecordForm config={{ ...config, fields }} record={null} saving={false} error="" onSubmit={async () => {}} onCancel={() => {}} />);
      expect(html.match(/Carregar ficheiro/g)).toHaveLength(fields.length);
      expect(html.match(/Colocar link/g)).toHaveLength(fields.length);
    });
  }
  it('rejects two work sources in the artist payload', () => {
    const work = { title: 'Obra', description: '', media_asset_id: id, external_url: 'https://example.invalid/obra' };
    expect(artistWorkSchema.safeParse(work).success).toBe(false);
    expect(artistWorkSchema.safeParse({ ...work, external_url: '' }).success).toBe(true);
    expect(artistWorkSchema.safeParse({ ...work, media_asset_id: null }).success).toBe(true);
  });
});
