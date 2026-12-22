import { test, expect } from '@playwright/test';
import { collectConsoleErrors } from './helpers';

const loader = (page) => page.locator('[data-loader="enso"]');

async function open(page, url) {
  await page.goto(url);
  await expect(loader(page)).toHaveCount(0, { timeout: 10_000 });
}

test.describe('Certificados: graduação, datas e visualizador', () => {
  test('a graduação abre a página, com o selo 卒業 depois de concluída', async ({ page }) => {
    await open(page, '/certificates');
    const degree = page.locator('.cert-degree[data-lang="pt"]');
    await expect(degree).toBeVisible();
    await expect(degree.getByRole('heading', { name: 'Engenharia de Computação' })).toBeVisible();
    await expect(degree).toContainText('Concluída em: Dez 2026');
    await expect(degree.locator('.cert-degree-stamp')).toHaveText('卒業');
    // Antes dos filtros e dos grupos
    const degreeBox = await degree.boundingBox();
    const filtersBox = await page.locator('.cert-filters').boundingBox();
    expect(degreeBox.y).toBeLessThan(filtersBox.y);
  });

  test('cada certificado traz mês e carga horária; a formação abre a área, depois do mais recente para o mais antigo', async ({ page }) => {
    await open(page, '/certificates');
    const full = page.locator('.cert-board > [data-lang="pt"] .cert-group[data-area="full"] .cert-item');
    await expect(full.first()).toContainText('Formação Fullstack JavaScript');
    await expect(full.nth(1)).toContainText('Bootcamp Self Checkout');
    await expect(full.nth(1).locator('.cert-inst')).toContainText('Full Stack Club · Mar 2026 · 18h');
    const trilha = page.locator('.cert-board > [data-lang="pt"] .cert-item', { hasText: 'Trilha JavaScript' });
    await expect(trilha.locator('.cert-inst')).toContainText('6 módulos · Nov 2024 – Mai 2025 · 70h');
  });

  test('"Ver certificado" abre o 賞状 na página; setas e Esc navegam e fecham', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await open(page, '/certificates');
    await page.getByRole('link', { name: 'Ver certificado: Curso de React' }).click();
    await expect(page.getByRole('dialog', { name: 'Curso de React' })).toBeVisible();
    // O nome do diálogo acompanha o certificado aberto: daqui em diante, pelo diálogo aberto
    const viewer = page.locator('.cert-viewer[open]');
    await expect(viewer.getByRole('img', { name: 'Certificado: Curso de React' })).toBeVisible();
    await expect(viewer).toContainText('OneBitCode · emitido em Jul 2025 · 22h');
    // A página continua no lugar (não abriu outra aba nem navegou)
    await expect(page).toHaveURL(/\/certificates$/);
    const title = viewer.locator('.cert-viewer-title');
    await page.keyboard.press('ArrowRight');
    await expect(title).not.toHaveText('Curso de React');
    await viewer.getByRole('button', { name: 'Certificado anterior' }).click();
    await expect(title).toHaveText('Curso de React');
    await page.keyboard.press('Escape');
    await expect(page.locator('.cert-viewer')).not.toHaveAttribute('open', '');
    expect(errors).toEqual([]);
  });

  test('o módulo da trilha abre o certificado dele, e o filtro limita o que as setas percorrem', async ({ page }) => {
    await open(page, '/certificates');
    await page.getByRole('button', { name: /Fundamentos/ }).click();
    await page.getByRole('link', { name: 'Ver certificado: Trilha JavaScript, III' }).click();
    const viewer = page.locator('.cert-viewer[open]');
    await expect(viewer.locator('.cert-viewer-title')).toHaveText('Trilha JavaScript · III');
    // Fundamentos: 6 módulos + TypeScript + Git
    await expect(viewer.locator('.cert-viewer-count')).toHaveText(/\/ 8$/);
  });

  test.describe('no celular', () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

    test('o visualizador cabe na tela', async ({ page }) => {
      await open(page, '/certificates');
      await page.getByRole('link', { name: 'Ver certificado: Git e GitHub' }).click();
      const frame = page.locator('.cert-viewer[open] .cert-viewer-frame');
      await expect(frame).toBeVisible();
      const box = await frame.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
    });
  });
});

test.describe('Página de projeto: capa, ficha e o caso', () => {
  test('o print aparece na primeira tela, numa janela com o endereço do site', async ({ page }) => {
    await open(page, '/projects/saeko-artes');
    const cover = page.locator('.case-cover.is-site');
    await expect(cover).toBeAttached();
    await expect(cover.locator('.case-cover-address')).toHaveText('catalago-amigurumis.vercel.app');
    // Inteiro na primeira tela, ao lado do título
    await expect(cover).toBeInViewport({ ratio: 0.98 });
    const title = await page.getByRole('heading', { level: 1 }).boundingBox();
    expect((await cover.boundingBox()).x).toBeGreaterThan(title.x + title.width);
  });

  test('FIT.AI: avisa que o servidor gratuito dorme e já o acorda', async ({ page }) => {
    const wake = page.waitForRequest((r) => r.url().startsWith('https://gestao-de-treino-frontend.onrender.com'));
    await page.route('https://gestao-de-treino-frontend.onrender.com/**', (route) => route.fulfill({ status: 200, body: '' }));
    await open(page, '/projects/fit-ai-frontend');
    await wake;
    await expect(page.locator('.case-cold')).toContainText('cerca de 30 segundos');
  });

  test('a ficha mostra papel, contexto, período e status', async ({ page }) => {
    await open(page, '/projects/imacardios');
    const meta = page.locator('.case-meta');
    await expect(meta.locator('dt')).toHaveText(['Papel', 'Contexto', 'Período', 'Status', 'Role para ler']);
    await expect(meta.locator('dd').first()).toHaveText('Full-stack, em dupla');
    await expect(meta).toContainText('Mai 2026 – atual');
    await expect(page.locator('.case-cover.is-site video')).toBeAttached();
  });

  test('o caso da Saeko: desafio, decisões e resultado', async ({ page }) => {
    await open(page, '/projects/saeko-artes');
    const study = page.locator('.case-study');
    await expect(study.getByRole('heading', { name: 'O caso' })).toBeAttached();
    await expect(study.locator('.case-study-list li')).toHaveCount(4);
    await expect(study.locator('.case-study-result')).toContainText('28 peças');
  });

  test('celulares lado a lado nos apps, rotas nas APIs sem tela', async ({ page }) => {
    await open(page, '/projects/fit-ai-frontend');
    await expect(page.locator('.case-cover.is-phones .case-cover-phone')).toHaveCount(3);
    await open(page, '/projects/api-library');
    const routes = page.locator('.case-cover.is-api .case-cover-routes li');
    await expect(routes).toHaveCount(7);
    await expect(routes.nth(5)).toContainText('/api/loans');
    await expect(routes.nth(5).getByText('pede login')).toBeAttached();
  });

  test('"Voltar" de quem chegou direto leva à lista de projetos, não para fora do site', async ({ page }) => {
    await open(page, '/projects/glow-laser');
    await page.getByRole('button', { name: 'Voltar', exact: true }).click();
    await expect(page).toHaveURL(/\/projects$/);
  });

  test('"Voltar" depois de navegar pelo site volta para a página anterior', async ({ page }) => {
    await open(page, '/projects');
    await page.locator('.pj-card', { hasText: 'GLOW LASER' }).getByRole('link').first().click();
    await expect(page).toHaveURL(/\/projects\/glow-laser$/);
    await page.getByRole('button', { name: 'Voltar', exact: true }).click();
    await expect(page).toHaveURL(/\/projects$/);
  });
});

test.describe('Projetos: lista, stack e galeria', () => {
  test('a lista começa pelo trabalho real; cartões sem print mostram as rotas ou uma janela', async ({ page }) => {
    await open(page, '/projects');
    const titles = page.locator('.pj-grid[data-lang="pt"] .pj-title');
    await expect(titles.nth(1)).toContainText('PredictIQ');
    await expect(titles.nth(2)).toContainText('Dungeon.exe');
    await expect(titles.nth(3)).toContainText('Saeko');
    const lead = page.locator('.pj-grid[data-lang="pt"] .pj-card', { hasText: 'API Lead Magnet' });
    await expect(lead.locator('.pj-thumb.is-routes .pj-route').first()).toContainText('/api/leads');
    const player = page.locator('.pj-grid[data-lang="pt"] .pj-card', { hasText: 'Music Player Desktop' });
    await expect(player.locator('.pj-thumb.is-plain')).toContainText('Electron');
  });

  test('os filtros dos certificados somam o total do resumo, com os módulos da trilha', async ({ page }) => {
    await open(page, '/certificates');
    await expect(page.getByRole('button', { name: /^Todos/ })).toContainText('22');
    await expect(page.getByRole('button', { name: /Fundamentos/ })).toContainText('8');
    await expect(page.locator('.cert-board > [data-lang="pt"] .cert-group[data-area="base"] .cert-list > .cert-item')).toHaveCount(3);
  });

  test('stack parada em camadas e galeria antes das funcionalidades, em tela cheia com zoom', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await open(page, '/projects/arca-construtora');
    await expect(page.locator('.case-section-head h2')).toHaveText(['Visão geral', 'O caso', 'Galeria', 'O que faz']);
    await expect(page.locator('.case-section-head .case-num')).toHaveText(['01', '02', '03', '04']);
    await expect(page.locator('.case-stack li')).toContainText(['Next.js 16', 'Canvas API']);

    const gallery = page.locator('.project-gallery');
    await gallery.scrollIntoViewIfNeeded();
    await gallery.getByRole('button', { name: 'Ver em tela cheia' }).click();
    const box = page.locator('.glb[open]');
    await expect(box).toBeVisible();
    await expect(box.locator('.glb-count')).toHaveText('1 / 5');
    await box.locator('.glb-stage').click({ position: { x: 200, y: 150 } });
    await expect(box.locator('.glb-stage')).toHaveClass(/is-zoomed/);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(box.locator('.glb-count')).toHaveText('3 / 5');
    await page.keyboard.press('Escape');
    await expect(page.locator('.glb[open]')).toHaveCount(0);
    // O carrossel fica na foto em que a pessoa parou
    await expect(gallery.locator('.pic-count')).toHaveText('3 / 5');
    expect(errors).toEqual([]);
  });

  test('o visualizador avisa que o QR code da OneBitCode não valida mais', async ({ page }) => {
    await open(page, '/certificates');
    await page.getByRole('link', { name: 'Ver certificado: Curso de React' }).click();
    await expect(page.locator('.cert-viewer[open] .cert-viewer-note')).toContainText('QR code');
  });
});
