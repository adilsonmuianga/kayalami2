import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('public pages, profile, filters, calendar and SEO are connected',async({page,request})=>{
 test.setTimeout(120000);
 await page.goto('/');await expect(page.getByRole('heading',{level:1})).toContainText('A arte que nos une.');
 await expect(page.getByRole('link',{name:'Área do artista',exact:true}).first()).toHaveAttribute('href','/entrar');
 await page.goto('/artistas');expect(await page.locator('.artist-card').count()).toBeGreaterThanOrEqual(4);
 await page.getByRole('button',{name:'Música',exact:true}).click();await expect(page.locator('.artist-card')).toHaveCount(1);
 await page.getByRole('button',{name:'Todas as expressões'}).click();await page.getByRole('searchbox').fill('zzzz-inexistente');await expect(page.getByRole('heading',{name:'Ainda não encontrámos esse talento.'})).toBeVisible();
 await page.getByRole('button',{name:'Limpar filtros'}).click();await expect(page.locator('.artist-card').first()).toBeVisible();await page.locator('.artist-card').first().click();await expect(page).toHaveURL(/\/artistas\/[a-z0-9-]+$/);await expect(page.getByRole('heading',{name:'O percurso por trás da arte.'})).toBeVisible();
 for(const path of ['/sobre','/eventos','/projectos','/publicacoes','/oportunidades','/galeria','/contactos','/privacidade']){const res=await page.goto(path);expect(res?.status()).toBe(200);await expect(page.getByRole('heading',{level:1})).toBeVisible();}
 await page.goto('/eventos');await page.getByRole('button',{name:'Calendário',exact:true}).click();await expect(page.locator('.calendar-grid')).toBeVisible();await page.getByRole('button',{name:'Mês seguinte'}).click();await expect(page.locator('.calendar-grid a').first()).toBeVisible();
 const sitemap=await request.get('/sitemap.xml');expect(sitemap.status()).toBe(200);expect(await sitemap.text()).toContain('/artistas/');
 const robots=await request.get('/robots.txt');expect(await robots.text()).toContain('Disallow: /admin');
 const missing=await page.goto('/pagina-que-nao-existe');expect([200,404]).toContain(missing?.status());await expect(page.getByRole('heading',{name:'Esta página saiu de cena.'})).toBeVisible();
});
test('contact validates and confirms a real persisted submission',async({page})=>{
 await page.goto('/contactos');await page.getByRole('button',{name:'Enviar mensagem'}).click();await expect(page.getByText('Indique o seu nome.')).toBeVisible();
 await page.getByLabel('O seu nome').fill('Verificação automatizada');await page.getByLabel('E-mail',{exact:false}).fill(`teste-${Date.now()}@example.invalid`);await page.getByLabel('Assunto').fill('TESTE E2E — contacto');await page.locator('#contact-message').fill('Mensagem temporária para verificar o formulário e a persistência.');await page.getByRole('checkbox').check();
 const response=page.waitForResponse(r=>r.url().endsWith('/api/contact')&&r.request().method()==='POST');await page.getByRole('button',{name:'Enviar mensagem'}).click();expect((await response).status()).toBe(201);await expect(page.getByRole('status')).toContainText('Mensagem recebida.');
});
test('mobile navigation, keyboard access and core accessibility',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');await page.getByRole('button',{name:'Abrir menu'}).click();await page.getByRole('navigation',{name:'Navegação móvel'}).getByRole('link',{name:'Artistas',exact:true}).click();await expect(page).toHaveURL(/\/artistas$/);expect(await page.evaluate(()=>document.documentElement.scrollWidth - innerWidth <= 1)).toBe(true);
 await page.goto('/');await page.screenshot({path:'output/home-mobile.png',fullPage:true});const mobile=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();expect(mobile.violations).toEqual([]);
 await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:'output/home-desktop.png',fullPage:true});const desktop=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();expect(desktop.violations).toEqual([]);
 await page.goto('/entrar');await page.keyboard.press('Tab');await expect(page.locator(':focus')).toBeVisible();const login=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();expect(login.violations).toEqual([]);
});
test('anonymous API mutation and cross-origin contact are denied',async({request,baseURL})=>{
 const origin=new URL(baseURL||'http://localhost:3000').origin;
 const admin=await request.post('/api/admin/artists',{headers:{Origin:origin},data:{name:'Unauthorised'}});expect([401,403]).toContain(admin.status());
 const contact=await request.post('/api/contact',{headers:{Origin:'https://evil.invalid'},data:{}});expect(contact.status()).toBe(403);
});
