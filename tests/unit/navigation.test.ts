import { describe, expect, it } from 'vitest';
import { resolveNavigation, type NavigationRow } from '@/lib/navigation';

const row = (slug: string, label: string, active = true): NavigationRow => ({ id: label, label, href: '/artistas', parent_id: null, sort_order: 0, is_active: active, navigation_menus: { slug, is_active: true } });
describe('CMS menu locations', () => {
  it('keeps the existing principal menu until a header menu is configured', () => {
    expect(resolveNavigation([row('principal', 'Artistas')]).navigation.map(item => item.label)).toEqual(['Artistas']);
  });
  it('uses the header location offered by the CMS and separates footer links', () => {
    const result = resolveNavigation([row('principal', 'Antigo'), row('header', 'Novo'), row('footer', 'Rodapé'), row('header', 'Oculto', false)]);
    expect(result.navigation.map(item => item.label)).toEqual(['Novo']);
    expect(result.footer_navigation.map(item => item.label)).toEqual(['Rodapé']);
  });
  it('does not expose items in inactive menus', () => {
    const hidden = row('header', 'Privado');
    hidden.navigation_menus = { slug: 'header', is_active: false };
    expect(resolveNavigation([hidden]).navigation).toEqual([]);
  });
});
