import { test, expect } from '@playwright/test';

test.describe('Musical Artist Membership Onboarding (SAMRO / CAPASSO flow)', () => {
  test('Registration page displays member type options (Writer/Composer vs Publisher/Label)', async ({ page }) => {
    await page.goto('/registar');
    await expect(page.getByRole('heading', { name: 'A tua arte tem lugar aqui.' })).toBeVisible();

    // Verify member type selection exists
    await expect(page.getByText('Compositor / Autor', { exact: false })).toBeVisible();
    await expect(page.getByText('Editor / Produtor', { exact: false })).toBeVisible();
    await expect(page.locator('input[name="name"]')).toBeVisible();
  });

  test('Logged in artist can access the Complete Profile Membership Form (CAPASSO style)', async ({ page }) => {
    await page.goto('/entrar');
    await page.locator('input[name="email"]').fill('benjamin@artista.com');
    await page.locator('input[name="password"]').fill('Kayalami2026!');
    await page.getByRole('button', { name: 'Entrar no meu espaço' }).click();

    await page.waitForURL('**/artista**', { timeout: 25000 });

    // Navigate to /artista/completar-perfil
    await page.goto('/artista/completar-perfil');
    await page.waitForLoadState('domcontentloaded');

    // Verify CAPASSO-style heading
    await expect(page.getByText(/FICHA DE INSCRIÇÃO DE MEMBRO/i)).toBeVisible();
    await expect(page.getByRole('heading', { name: /Bem-vindo\(a\)/i })).toBeVisible();
    await expect(page.getByText(/IDENTIFICAÇÃO PESSOAL & LEGAL/i)).toBeVisible();
    await expect(page.getByText(/CATEGORIA PROFISSIONAL & DIREITOS/i)).toBeVisible();
    await expect(page.getByText(/DADOS BANCÁRIOS PARA ROYALTIES/i)).toBeVisible();

    // Check important fields
    await expect(page.locator('input[placeholder*="Stage Name"], input[value*="Benjamin"]').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Submeter Inscrição Oficial/i })).toBeVisible();
  });

  test('Official Membership Statement (SOMAS / KAYALAMI) is accessible and printable in PDF format', async ({ page }) => {
    await page.goto('/entrar');
    await page.locator('input[name="email"]').fill('benjamin@artista.com');
    await page.locator('input[name="password"]').fill('Kayalami2026!');
    await page.getByRole('button', { name: 'Entrar no meu espaço' }).click();

    await page.waitForURL('**/artista**', { timeout: 25000 });

    // Navigate to declarations with ficha tab
    await page.goto('/artista/declaracoes?tipo=ficha');
    await page.waitForLoadState('domcontentloaded');

    // Check official SOMAS/KAYALAMI form
    await expect(page.getByText(/FICHA OFICIAL DE INSCRIÇÃO DE MEMBRO/i).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Imprimir \/ Descarregar PDF/i })).toBeVisible();
    await expect(page.getByText(/IDENTIFICAÇÃO DO MEMBRO/i)).toBeVisible();
    await expect(page.getByText(/DADOS BANCÁRIOS PARA ROYALTIES/i)).toBeVisible();
  });

  test('Portal layout has independent sidebar and main content scrolling and properly sized inputs', async ({ page }) => {
    await page.goto('/entrar');
    await page.locator('input[name="email"]').fill('benjamin@artista.com');
    await page.locator('input[name="password"]').fill('Kayalami2026!');
    await page.getByRole('button', { name: 'Entrar no meu espaço' }).click();

    await page.waitForURL('**/artista**', { timeout: 25000 });

    // Verify independent scroll CSS on portal, sidebar, and main
    const portalOverflow = await page.locator('.ka-portal').evaluate((el) => window.getComputedStyle(el).overflowY);
    expect(portalOverflow).toBe('hidden');

    const sidebarOverflow = await page.locator('.ka-portal-sidebar').evaluate((el) => window.getComputedStyle(el).overflowY);
    expect(sidebarOverflow).toBe('auto');

    const mainOverflow = await page.locator('.ka-portal-main').evaluate((el) => window.getComputedStyle(el).overflowY);
    expect(mainOverflow).toBe('auto');

    // Go to complete profile form and verify checkbox sizing
    await page.goto('/artista/completar-perfil');
    await page.waitForLoadState('domcontentloaded');

    const checkboxSize = await page.locator('input[type="checkbox"]').first().evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return { width: Math.round(rect.width), height: Math.round(rect.height) };
    });
    expect(checkboxSize.width).toBeLessThanOrEqual(24);
    expect(checkboxSize.height).toBeLessThanOrEqual(24);

    const radioSize = await page.locator('input[type="radio"]').first().evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return { width: Math.round(rect.width), height: Math.round(rect.height) };
    });
    expect(radioSize.width).toBeLessThanOrEqual(24);
    expect(radioSize.height).toBeLessThanOrEqual(24);
  });
});
