import { test, expect } from '@playwright/test';

test.describe('Artist Portal data loading without errors', () => {
  test('Benjamin artist account loads dashboard, profile, and portfolio cleanly', async ({ page }) => {
    // 1. Log in
    await page.goto('/entrar');
    await page.locator('input[name="email"]').fill('benjamin@artista.com');
    await page.locator('input[name="password"]').fill('Kayalami2026!');
    await page.getByRole('button', { name: 'Entrar no meu espaço' }).click();

    // 2. Verify redirect to /artista dashboard
    await page.waitForURL('**/artista', { timeout: 25000 });
    await expect(page.getByRole('heading', { name: /Olá,/ })).toBeVisible();

    // Verify error "Não foi possível consultar o estado do perfil" DOES NOT appear
    await expect(page.locator('text=Não foi possível consultar o estado do perfil')).toHaveCount(0);
    await expect(page.locator('text=Não foi possível carregar o seu espaço')).toHaveCount(0);

    // 3. Navigate to /artista/perfil
    await page.goto('/artista/perfil');
    await page.waitForLoadState('domcontentloaded');

    // Verify heading is visible
    await expect(page.getByRole('heading', { name: /A tua história/ })).toBeVisible();

    // Verify error "Não foi possível carregar o perfil" DOES NOT appear
    await expect(page.locator('text=Não foi possível carregar o perfil')).toHaveCount(0);
    await expect(page.locator('.ka-form-error')).toHaveCount(0);

    // Form inputs should be loaded
    await expect(page.locator('input[name="name"]')).toBeVisible();

    // 4. Navigate to /artista/portfolio
    await page.goto('/artista/portfolio');
    await page.waitForLoadState('domcontentloaded');

    // Verify heading is visible
    await expect(page.getByRole('heading', { name: /O que crias/ })).toBeVisible();

    // Verify error "Não foi possível carregar o portefólio" DOES NOT appear
    await expect(page.locator('text=Não foi possível carregar o portefólio')).toHaveCount(0);
    await expect(page.locator('.ka-form-error')).toHaveCount(0);

    // Portfolio manager buttons should be present
    await expect(page.getByRole('button', { name: /Adicionar ao portefólio/i })).toBeVisible();
  });

  test('Artista account loads dashboard, profile, and portfolio cleanly', async ({ page }) => {
    // 1. Log in
    await page.goto('/entrar');
    await page.locator('input[name="email"]').fill('artista@kayalami.co.mz');
    await page.locator('input[name="password"]').fill('Kayalami2026!');
    await page.getByRole('button', { name: 'Entrar no meu espaço' }).click();

    // 2. Verify redirect to /artista dashboard
    await page.waitForURL('**/artista', { timeout: 25000 });
    await expect(page.getByRole('heading', { name: /Olá,/ })).toBeVisible();

    // Verify error "Não foi possível consultar o estado do perfil" DOES NOT appear
    await expect(page.locator('text=Não foi possível consultar o estado do perfil')).toHaveCount(0);
    await expect(page.locator('text=Não foi possível carregar o seu espaço')).toHaveCount(0);

    // 3. Navigate to /artista/perfil
    await page.goto('/artista/perfil');
    await page.waitForLoadState('domcontentloaded');

    // Verify heading is visible
    await expect(page.getByRole('heading', { name: /A tua história/ })).toBeVisible();

    // Verify error "Não foi possível carregar o perfil" DOES NOT appear
    await expect(page.locator('text=Não foi possível carregar o perfil')).toHaveCount(0);
    await expect(page.locator('.ka-form-error')).toHaveCount(0);

    // Form inputs should be loaded
    await expect(page.locator('input[name="name"]')).toBeVisible();

    // 4. Navigate to /artista/portfolio
    await page.goto('/artista/portfolio');
    await page.waitForLoadState('domcontentloaded');

    // Verify heading is visible
    await expect(page.getByRole('heading', { name: /O que crias/ })).toBeVisible();

    // Verify error "Não foi possível carregar o portefólio" DOES NOT appear
    await expect(page.locator('text=Não foi possível carregar o portefólio')).toHaveCount(0);
    await expect(page.locator('.ka-form-error')).toHaveCount(0);

    // Portfolio manager buttons should be present
    await expect(page.getByRole('button', { name: /Adicionar ao portefólio/i })).toBeVisible();
  });
});
