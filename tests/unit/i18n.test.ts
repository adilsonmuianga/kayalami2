import { describe, expect, it } from 'vitest';
import { translations, translateCmsText, translateCategory } from '@/lib/i18n';

describe('i18n completeness and CMS/category translation', () => {
  it('has identical key sets for pt and en without empty strings', () => {
    const ptKeys = Object.keys(translations.pt).sort();
    const enKeys = Object.keys(translations.en).sort();
    expect(enKeys).toEqual(ptKeys);

    for (const key of ptKeys) {
      expect(translations.pt[key as keyof typeof translations.pt].trim().length).toBeGreaterThan(0);
      expect(translations.en[key as keyof typeof translations.en].trim().length).toBeGreaterThan(0);
    }
  });

  it('translates homepage, auth, and about CMS strings to English', () => {
    expect(translateCmsText('A arte que nos une.', 'en')).toBe('The art that unites us.');
    expect(translateCmsText('Muitas vozes. A mesma paixão.', 'en')).toBe('Many voices. One shared passion.');
    expect(translateCmsText('Gestão com propósito.', 'en')).toBe('Purposeful management.');
    expect(translateCmsText('Bom ter-te de volta.', 'en')).toBe('Good to have you back.');
    expect(translateCmsText('A arte que nos une.', 'pt')).toBe('A arte que nos une.');
  });

  it('translates artistic disciplines to English', () => {
    expect(translateCategory('Música', 'en')).toBe('Music');
    expect(translateCategory('Dança', 'en')).toBe('Dance');
    expect(translateCategory('Artes Visuais', 'en')).toBe('Visual Arts');
    expect(translateCategory('Música', 'pt')).toBe('Música');
  });
});
