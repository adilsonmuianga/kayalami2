import { test, expect } from '@playwright/test';

test.describe('Bilingual Internationalization (PT / EN)', () => {
  test.beforeEach(async ({ page, context }) => {
    // Clear cookies & storage to start fresh in default PT
    await context.clearCookies();
  });

  test('default language is Portuguese and shows PT UI', async ({ page }) => {
    await page.goto('/');

    // Check utility bar
    await expect(page.locator('.utility-bar')).toContainText('CULTURA. COMUNIDADE. MOÇAMBIQUE.');

    // Check navigation
    const nav = page.locator('.desktop-nav');
    await expect(nav).toContainText('Artistas');
    await expect(nav).toContainText('Eventos');
    await expect(nav).toContainText('Sobre');

    // Check footer
    const footer = page.locator('.site-footer');
    await expect(footer).toContainText('A cultura faz-se em conjunto.');
    await expect(footer).toContainText('ASSOCIAÇÃO');
    await expect(footer).toContainText('Sobre a KAYALAMI');
  });

  test('toggling language switches UI to English across pages', async ({ page }) => {
    await page.goto('/');

    // Locate language toggle button in header and click EN
    const langBtnEn = page.locator('.header-lang-wrap .lang-btn-en');
    await expect(langBtnEn).toBeVisible();
    await langBtnEn.click();

    // Verify header navigation translated to English
    const nav = page.locator('.desktop-nav');
    await expect(nav).toContainText('About');
    await expect(nav).toContainText('Artists');
    await expect(nav).toContainText('Events');

    // Verify search button
    await expect(page.locator('.header-search-text')).toHaveText('Search');

    // Verify artist portal link
    await expect(page.locator('.header-login-btn')).toContainText('Artist Portal');

    // Verify utility bar
    await expect(page.locator('.utility-bar')).toContainText('CULTURE. COMMUNITY. MOZAMBIQUE.');
    await expect(page.locator('.utility-bar')).toContainText('Opportunities to create');

    // Verify footer
    const footer = page.locator('.site-footer');
    await expect(footer).toContainText('Culture is made together.');
    await expect(footer).toContainText('ASSOCIATION');
    await expect(footer).toContainText('About KAYALAMI');
    await expect(footer).toContainText('EXPLORE');
    await expect(footer).toContainText('FOR ARTISTS');

    // Navigate to /artistas while in English
    await page.goto('/artistas');

    // Check page intro
    const pageIntro = page.locator('.page-intro');
    await expect(pageIntro).toContainText('ARTISTS DIRECTORY');
    await expect(pageIntro).toContainText('Talents that inspire us.');

    // Check artist directory controls
    const searchInput = page.locator('.directory-toolbar input[type="search"]');
    await expect(searchInput).toHaveAttribute(
      'placeholder',
      'Search by name, medium, discipline, or city…'
    );
    await expect(page.locator('.category-filters button').first()).toHaveText('All disciplines');

    // Check join banner at bottom
    const joinBanner = page.locator('.join-banner');
    await expect(joinBanner).toContainText('ARE YOU ALSO AN ARTIST?');
    await expect(joinBanner).toContainText('Your journey deserves to be seen.');
    await expect(joinBanner.locator('a.button-dark')).toContainText('Create my account');

    // Toggle back to Portuguese
    const langBtnPt = page.locator('.header-lang-wrap .lang-btn-pt');
    await langBtnPt.click();

    // Verify reverted to Portuguese
    await expect(nav).toContainText('Sobre');
    await expect(nav).toContainText('Artistas');
    await expect(pageIntro).toContainText('DIRECTÓRIO DE ARTISTAS');
    await expect(page.locator('.category-filters button').first()).toHaveText('Todas as expressões');
  });

  test('command palette is translated in English mode', async ({ page }) => {
    await page.goto('/');

    // Switch to English
    const langBtnEn = page.locator('.header-lang-wrap .lang-btn-en');
    await langBtnEn.click();

    // Open search modal via header button
    await page.locator('.header-search-btn').click();
    const modal = page.locator('.ka-cmd-dialog');
    await expect(modal).toBeVisible();

    // Check input placeholder
    const input = page.locator('.ka-cmd-input');
    await expect(input).toHaveAttribute(
      'placeholder',
      'Search artists, events, stories, opportunities…'
    );

    // Check filter chips
    const chips = page.locator('.ka-cmd-filters');
    await expect(chips).toContainText('All');
    await expect(chips).toContainText('Artists');
    await expect(chips).toContainText('Events');

    // Check quick suggestions heading
    await expect(modal).toContainText('Quick suggestions');

    // Check footer tag
    await expect(modal.locator('.ka-cmd-brand-tag')).toHaveText('KAYALAMI · Quick Search');

    // Press Escape to close
    await page.keyboard.press('Escape');
    await expect(modal).not.toBeVisible();
  });
});
