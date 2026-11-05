import { test, expect } from '@playwright/test';

const viewports = [
  { name: 'Mobile Compact (375x667)', width: 375, height: 667 },
  { name: 'Mobile Standard (390x844)', width: 390, height: 844 },
  { name: 'Tablet (768x1024)', width: 768, height: 1024 },
  { name: 'Desktop (1280x800)', width: 1280, height: 800 },
];

test.describe('Responsiveness and UI verification across viewports', () => {
  for (const vp of viewports) {
    test.describe(`Viewport: ${vp.name}`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
      });

      test('Top header bar is fully responsive without clipping or overflow', async ({ page }) => {
        await page.goto('/');
        await page.waitForLoadState('domcontentloaded');

        // Check for horizontal overflow across whole page
        const overflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth + 2;
        });
        expect(overflow, `Horizontal overflow detected on ${vp.name}`).toBe(false);

        // Header inner container width
        const headerInner = page.locator('.header-inner');
        await expect(headerInner).toBeVisible();

        // Logo visibility and fit
        const brand = page.locator('.brand img');
        await expect(brand).toBeVisible();
        const brandBox = await brand.boundingBox();
        expect(brandBox?.width).toBeLessThanOrEqual(vp.width * 0.7);

        // Top Search Button
        const searchBtn = page.locator('.header-search-btn');
        await expect(searchBtn).toBeVisible();

        if (vp.width >= 1081) {
          // Desktop: full labels
          await expect(page.locator('.header-search-text')).toBeVisible();
          await expect(page.locator('.header-search-kbd')).toBeVisible();
          await expect(page.locator('.header-login-btn')).toBeVisible();
          await expect(page.locator('.desktop-nav')).toBeVisible();
          await expect(page.locator('.mobile-menu-btn')).toBeHidden();
        } else if (vp.width >= 761) {
          // Tablet: compact search icon button, menu button visible
          await expect(page.locator('.mobile-menu-btn')).toBeVisible();
          await expect(page.locator('.desktop-nav')).toBeHidden();
          await expect(page.locator('.header-search-text')).toBeHidden();
        } else {
          // Mobile (<=760px): login button hidden in header bar to give breathing room
          await expect(page.locator('.header-login-btn')).toBeHidden();
          await expect(page.locator('.mobile-menu-btn')).toBeVisible();

          // Open mobile drawer
          await page.locator('.mobile-menu-btn').click();
          const drawer = page.locator('.mobile-nav-drawer');
          await expect(drawer).toBeVisible();

          // Check search banner and language row are inside drawer
          await expect(page.locator('.mobile-search-banner')).toBeVisible();
          await expect(page.locator('.mobile-lang-row')).toBeVisible();
          await expect(page.locator('.mobile-drawer-footer .button-primary')).toBeVisible();

          // Close drawer
          await page.locator('.mobile-menu-btn').click();
        }
      });

      test('Command Palette opens, fits screen, and closes', async ({ page }) => {
        await page.goto('/');
        await page.waitForLoadState('domcontentloaded');

        // Click search button in header
        const searchBtn = page.locator('.header-search-btn');
        await searchBtn.click();

        // Command palette modal should be visible
        const dialog = page.locator('.ka-cmd-dialog');
        await expect(dialog).toBeVisible();

        // Modal should not overflow screen width
        const dialogWidth = await dialog.evaluate((el) => el.getBoundingClientRect().width);
        expect(dialogWidth).toBeLessThanOrEqual(vp.width);

        // Type search query
        const input = page.locator('.ka-cmd-input');
        await input.fill('Maputo');
        await page.waitForTimeout(300);

        // Close by pressing Escape
        await page.keyboard.press('Escape');
        await expect(dialog).not.toBeVisible();
      });

      test('Audio Player functions and adapts to screen', async ({ page }) => {
        await page.goto('/artistas');
        await page.waitForLoadState('domcontentloaded');

        // Navigate to the first artist detail
        const artistLink = page.locator('.artist-card, a[href^="/artistas/"]').first();
        if (await artistLink.isVisible()) {
          await artistLink.click();
          await page.waitForLoadState('domcontentloaded');

          // Look for "Ouvir repertório" or play button
          const playBtn = page.locator('button:has-text("Ouvir repertório"), .ka-play-btn').first();
          if (await playBtn.isVisible()) {
            await playBtn.click();

            // Audio player bar should appear
            const playerBar = page.locator('.ka-audio-bar');
            await expect(playerBar).toBeVisible();

            // Verify player bar does not cause horizontal overflow
            const barWidth = await playerBar.evaluate((el) => el.getBoundingClientRect().width);
            expect(barWidth).toBeLessThanOrEqual(vp.width + 1);

            // On mobile, volume slider should be hidden to avoid clutter
            const volSlider = page.locator('.ka-audio-volume');
            if (vp.width <= 768) {
              await expect(volSlider).toBeHidden();
            } else {
              await expect(volSlider).toBeVisible();
            }

            // Close audio player
            const closeBtn = page.locator('.ka-audio-close-btn');
            await closeBtn.click();
            await expect(playerBar).not.toBeVisible();
          }
        }
      });

      test('Event page renders "Adicionar à Agenda" cleanly', async ({ page }) => {
        await page.goto('/eventos');
        await page.waitForLoadState('domcontentloaded');

        const eventLink = page.locator('a[href^="/eventos/"]').first();
        if (await eventLink.isVisible()) {
          await eventLink.click();
          await page.waitForLoadState('domcontentloaded');

          // Verify no horizontal overflow
          const overflow = await page.evaluate(() => {
            return document.documentElement.scrollWidth > window.innerWidth + 2;
          });
          expect(overflow, `Horizontal overflow on event detail in ${vp.name}`).toBe(false);

          // Find "Adicionar à Agenda" button
          const calBtn = page.locator('button:has-text("Adicionar à Agenda")');
          if (await calBtn.isVisible()) {
            await calBtn.click();
            const menu = page.locator('div[role="menu"]');
            await expect(menu).toBeVisible();

            // Check that Google Calendar and .ICS options exist
            await expect(page.locator('text=Google Calendar')).toBeVisible();
            await expect(page.locator('text=Apple / Outlook (.ICS)')).toBeVisible();

            // Click outside to dismiss
            await page.mouse.click(10, 10);
            await expect(menu).not.toBeVisible();
          }
        }
      });

      test('Artist Portal pages adapt without horizontal overflow', async ({ page }) => {
        // Log in to artist account
        await page.goto('/entrar');
        await page.waitForLoadState('domcontentloaded');

        await page.locator('input[name="email"]').fill('benjamin@artista.com');
        await page.locator('input[name="password"]').fill('Kayalami2026!');
        await page.getByRole('button', { name: 'Entrar no meu espaço' }).click();

        // Wait for redirect to /artista
        await page.waitForURL('**/artista**', { timeout: 20000 });

        // 1. Check main /artista page overflow
        const overflowMain = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth + 2;
        });
        expect(overflowMain, `Artist dashboard overflow on ${vp.name}`).toBe(false);

        // Check notification bell is visible
        const bellBtn = page.locator('.ka-notif-bell-btn');
        await expect(bellBtn).toBeVisible();

        // 2. Check /artista/pedidos (Collaboration inquiries)
        await page.goto('/artista/pedidos');
        await page.waitForLoadState('domcontentloaded');

        const overflowInquiries = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth + 2;
        });
        expect(overflowInquiries, `Artist inquiries overflow on ${vp.name}`).toBe(false);

        // 3. Check /artista/declaracoes (Official PDF Statement)
        await page.goto('/artista/declaracoes');
        await page.waitForLoadState('domcontentloaded');

        const overflowStatements = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth + 2;
        });
        expect(overflowStatements, `Artist statement document overflow on ${vp.name}`).toBe(false);

        // Check action button exists
        const printBtn = page.locator('button:has-text("Imprimir / Descarregar PDF")');
        await expect(printBtn).toBeVisible();
      });
    });
  }
});
