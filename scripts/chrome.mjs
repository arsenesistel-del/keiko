// Lance Chromium : celui de Playwright s'il est installé, sinon le Chrome du système (CHROME=…).
import { chromium } from 'playwright';
/**
 * Sauf demande, le dossier du cours de la semaine (dossier.ts) reste fermé : il dépend de la date et changerait l'accueil.
 * De même, le renard ne part pas se promener dans le paysage : on le trouve toujours sur ses cartes (voir check-monde).
 */
export async function lancer({ dossier = false, webgl = false, sorties = false } = {}) {
  // Sans carte graphique, la 3D du jardin se dessine en logiciel ; ailleurs on la coupe, la leçon garde sa rafale.
  const args = webgl ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--disable-3d-apis'];
  const navigateur = await chromium.launch({ args, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
  const nouveau = navigateur.newContext.bind(navigateur);
  navigateur.newContext = async (options) => {
    const ctx = await nouveau(options);
    if (!dossier) await ctx.addInitScript(() => localStorage.setItem('keiko.dossier', 'non'));
    if (!sorties) await ctx.addInitScript(() => localStorage.setItem('keiko.monde.sorties', 'non'));
    return ctx;
  };
  return navigateur;
}

/** Passe l'échauffement 活用 : chaque forme est montrée, puis on enchaîne. */
export async function passerFormes(page) {
  if (!(await page.$('.formes-pret'))) return false;
  await page.click('.formes-pret .principal');
  for (;;) {
    await page.waitForSelector('.formes-tir.est-tir, .formes-bilan');
    if (await page.$('.formes-bilan')) break;
    // Au micro « Voir la forme », au clavier « Vérifier » : les deux montrent la réponse.
    await page.click('.formes-tir .plein-large');
    await page.waitForSelector('.formes-tir.est-rate');
    await page.click('.formes-tir .plein-large');
    await page.waitForSelector('.formes-tir.est-rate', { state: 'detached' });
  }
  await page.click('.formes-bilan > .principal');
  await page.waitForSelector('.formes-bilan', { state: 'detached' });
  return true;
}

/** Passe une série à voix haute : chaque réponse est montrée, puis on enchaîne, jusqu'à l'écran `fin`. */
export async function passerSerie(page, fin) {
  for (;;) {
    await page.waitForSelector(`.formes-tir.est-tir, .formes-tir.est-ecoute, ${fin}`);
    if (await page.$(fin)) return;
    await page.click('.formes-tir .plein-large');
    await page.waitForTimeout(30);
    if (await page.$('.formes-tir.est-rate')) await page.click('.formes-tir .plein-large');
    await page.waitForSelector('.formes-tir.est-rate', { state: 'detached' });
  }
}

/** Passe la règle du jour 決まり : les pages, le tri (premier choix), la série, puis « Passer ». */
export async function passerRegle(page) {
  if (!(await page.$('.regle-jour, .regle-pret'))) return false;
  if (!(await page.$('.regle-jour'))) {
    await page.click('.regle-pret .principal');
    await passerSerie(page, '.regle-jour, .regle-bilan');
  }
  while (await page.$('.regle-pages')) {
    await page.click('.regle-nav .principal');
    await page.waitForTimeout(30);
  }
  while (await page.$('.regle-tri')) {
    await page.click('.regle-choix button');
    await page.click('.regle-pourquoi .principal');
    await page.waitForTimeout(30);
  }
  if (await page.$('.regle-pret')) {
    await page.click('.regle-pret .principal');
    await passerSerie(page, '.regle-toi');
  }
  while (await page.$('.regle-toi')) {
    await page.click('.regle-toi .petites-actions button');
    await page.waitForTimeout(30);
  }
  await page.click('.regle-bilan > .principal');
  await page.waitForSelector('.regle-bilan', { state: 'detached' });
  return true;
}

/** Passe les fiches mémo du milieu de la leçon : retournées, sues. */
export async function passerFiches(page) {
  if (!(await page.$('.fiches-lecon'))) return false;
  while (await page.$('.fiches-lecon')) {
    await page.click('.fiches-actions .principal');
    await page.waitForTimeout(40);
  }
  return true;
}

/** Passe la rafale 瞬間作文 (ou la règle du jour, ou l'échauffement) si la leçon y est : chaque idée est sautée, puis le bilan. */
export async function passerRafale(page) {
  if ((await passerRegle(page)) || (await passerFormes(page)) || (await passerFiches(page))) return true;
  if (!(await page.$('.rafale-pret'))) return false;
  await page.click('.rafale-pret .principal');
  while (!(await page.$('.rafale-bilan'))) {
    const n = await page.textContent('.rafale-num').catch(() => null);
    if (!n) break;
    await page.click('.rafale-passer');
    await page.waitForFunction((x) => document.querySelector('.rafale-bilan') || document.querySelector('.rafale-num')?.textContent !== x, n);
  }
  await page.click('.rafale-bilan > .principal');
  await page.waitForSelector('.rafale', { state: 'detached' });
  return true;
}
