import { expect, test } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";

// Fixture is created in the isolated project by the maintainer/test setup, never committed.
const fixturePath = process.env.TEST_ARTIST_FIXTURE ?? "/tmp/kayalami-artist-fixture.json";
const fixture: { email: string; password: string; userId: string } | null = existsSync(fixturePath) ? JSON.parse(readFileSync(fixturePath, "utf8")) : null;
test.use({ launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : undefined });

test("artist routes require a real session", async ({ page, request }) => {
  await page.goto("/artista/perfil");
  await expect(page).toHaveURL(/\/entrar/);
  await expect(page.getByRole("heading", { name: "Bom ter-te de volta." })).toBeVisible();
  const response = await request.post("/api/artist/profile", { headers: { Origin: new URL(test.info().project.use.baseURL ?? "http://localhost:3000").origin }, data: {} });
  expect(response.status()).toBe(401);
});

test("registration requires valid fields and privacy acceptance", async ({ page }) => {
  await page.goto("/registar");
  await expect(page.getByRole("heading", { name: "A tua arte tem lugar aqui." })).toBeVisible();
  await page.getByLabel("Nome artístico").fill("Artista de teste");
  await page.locator('input[name="email"]').fill("validacao@example.invalid");
  await page.locator('input[name="password"]').fill("curta");
  await page.locator('input[name="confirmation"]').fill("curta");
  expect(await page.locator('input[name="password"]').evaluate((element: HTMLInputElement) => element.validity.tooShort)).toBe(true);
  expect(await page.locator('input[name="accepted"]').evaluate((element: HTMLInputElement) => element.validity.valueMissing)).toBe(true);
  await expect(page.locator('select[name="role"],input[name="role"]')).toHaveCount(0);
});

test("artist signs in, persists profile and work, submits review and stays private", async ({ page, browser, baseURL }) => {
  test.setTimeout(180000);
  test.skip(!fixture, "Create the confirmed isolated artist fixture before running the connected Auth test.");
  if (!fixture) return;
  await page.goto("/entrar");
  await page.locator('input[name="email"]').fill(fixture.email);
  await page.locator('input[name="password"]').fill(fixture.password);
  await page.getByRole("button", { name: "Entrar no meu espaço" }).click();
  await expect(page).toHaveURL(/\/artista$/, { timeout: 30000 });
  await expect(page.getByRole("heading", { name: /Olá,/ })).toBeVisible();

  await page.goto("/artista/perfil");
  const artistName = "Artista de verificação automatizada";
  const biography = "Perfil temporário criado exclusivamente para verificar a persistência, o consentimento e o isolamento dos dados artísticos da KAYALAMI.";
  await page.locator('input[name="name"]').fill(artistName);
  await page.locator('input[name="specialty"]').fill("Música");
  await page.locator('input[name="location"]').fill("Maputo — teste");
  await page.locator('textarea[name="biography"]').fill(biography);
  const saved = page.waitForResponse((response) => response.url().endsWith("/api/artist/profile") && response.request().method() === "POST");
  await page.getByRole("button", { name: "Guardar rascunho" }).click();
  const savedResponse = await saved;
  expect(savedResponse.status()).toBe(200);
  const savedBody = await savedResponse.json();
  expect(savedBody.profile.status).toBe("draft");
  const slug: string = savedBody.profile.slug;
  await expect(page.getByRole("status")).toContainText("Rascunho guardado");
  await page.reload();
  await expect(page.locator('input[name="name"]')).toHaveValue(artistName);
  await expect(page.locator('textarea[name="biography"]')).toHaveValue(biography);

  await page.goto("/artista/portfolio");
  const origin = new URL(baseURL ?? "http://localhost:3000").origin;
  const invalidUpload = await page.request.post("/api/artist/upload", { headers: { Origin: origin }, multipart: { file: { name: "unsafe.png", mimeType: "image/png", buffer: Buffer.from("<svg onload='alert(1)'>not a PNG</svg>") } } });
  expect(invalidUpload.status()).toBe(400);
  await page.locator('input[name="title"]').fill("Obra de verificação");
  await page.locator('textarea[name="description"]').fill("Registo temporário de teste; não representa uma obra real.");
  const uploadSaved = page.waitForResponse((response) => response.url().endsWith("/api/artist/upload") && response.request().method() === "POST");
  await page.getByRole('group', { name: 'Imagem ou ligação da obra' }).locator('input[type="file"]').setInputFiles({ name: "obra-de-teste.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64") });
  expect((await uploadSaved).status()).toBe(201);
  await expect(page.getByRole('group', { name: 'Imagem ou ligação da obra' }).getByText("Imagem carregada.", { exact: true })).toBeVisible();
  const workSaved = page.waitForResponse((response) => response.url().endsWith("/api/artist/works") && response.request().method() === "POST");
  await page.getByRole("button", { name: "Adicionar ao portefólio" }).click();
  expect((await workSaved).status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Obra de verificação" }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Obra de verificação" }).first()).toBeVisible();

  await page.goto("/artista/perfil");
  await page.locator('input[name="public_consent"]').check();
  const submitted = page.waitForResponse((response) => response.url().endsWith("/api/artist/profile") && response.request().method() === "POST");
  await page.getByRole("button", { name: "Submeter para revisão" }).click();
  expect((await submitted).status()).toBe(200);
  await expect(page.getByRole("status")).toContainText("Perfil submetido para revisão");
  await page.goto("/artista");
  await expect(page.getByText("Em revisão", { exact: true })).toBeVisible();

  const visitor = await browser.newContext({ baseURL });
  const publicPage = await visitor.newPage();
  await publicPage.goto(`/artistas/${slug}`);
  await expect(publicPage.getByRole("heading", { name: artistName })).toHaveCount(0);
  const adminResponse = await page.request.get("/api/admin/overview");
  expect([401, 403]).toContain(adminResponse.status());
  const escalated = await page.request.post("/api/artist/profile", { headers: { Origin: origin }, data: { name: artistName, biography, specialty: "Música", location: "Maputo", public_consent: true, submit: true, owner_id: "00000000-0000-0000-0000-000000000001", status: "published", is_featured: true } });
  expect(escalated.status()).toBe(400);
  const hostile = await page.request.post("/api/artist/profile", { headers: { Origin: "https://unauthorised.example.invalid" }, data: { name: artistName } });
  expect(hostile.status()).toBe(403);
  await visitor.close();

  await page.getByRole("button", { name: "Terminar sessão" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  await page.goto("/artista");
  await expect(page).toHaveURL(/\/entrar/);
});
