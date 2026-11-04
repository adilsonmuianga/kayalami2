import type { NavigationItem } from '@/lib/types';

type Menu = { slug: string; is_active: boolean };
export type NavigationRow = NavigationItem & { navigation_menus: Menu | Menu[] };

export function resolveNavigation(rows: NavigationRow[]) {
  const items = (slug: string) => rows.filter(row => row.is_active && (Array.isArray(row.navigation_menus) ? row.navigation_menus : [row.navigation_menus]).some(menu => menu?.is_active && menu.slug === slug)).map(({ navigation_menus: _menu, ...item }) => { void _menu; return item; });
  const header = items('header');
  return { navigation: header.length ? header : items('principal'), footer_navigation: items('footer') };
}
