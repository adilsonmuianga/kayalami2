import { test, expect } from '@playwright/test';

test.describe('Authentication without MFA (email and password only)', () => {
  test('Admin user logs in directly with email & password without MFA challenge', async ({ page }) => {
    await page.goto('/admin/login');
    await page.locator('input[name="email"]').fill('benjamin@kayalami.com');
    await page.locator('input[name="password"]').fill('Kayalami2026!');
    await page.getByRole('button', { name: 'Entrar no meu espaço' }).click();

    // Verify it navigates directly to /admin and NOT /auth/mfa
    await page.waitForURL('**/admin', { timeout: 25000 });
    expect(page.url()).not.toContain('/auth/mfa');
    await expect(page.getByText('benjamin@kayalami.com')).toBeVisible();

    // Verify administrative tabs/navigation are accessible
    await expect(page.getByRole('link', { name: 'Segurança' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Visão geral' })).toBeVisible();
  });

  test('Artist user logs in directly with email & password without MFA challenge', async ({ page }) => {
    await page.goto('/entrar');
    await page.locator('input[name="email"]').fill('benjamin@artista.com');
    await page.locator('input[name="password"]').fill('Kayalami2026!');
    await page.getByRole('button', { name: 'Entrar no meu espaço' }).click();

    // Verify it navigates directly to /artista and NOT /auth/mfa
    await page.waitForURL('**/artista', { timeout: 25000 });
    expect(page.url()).not.toContain('/auth/mfa');
    await expect(page.getByRole('heading', { name: /Olá,/i })).toBeVisible();
  });
});
