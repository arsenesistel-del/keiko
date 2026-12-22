// Lance Chromium : celui de Playwright s'il est installé, sinon le Chrome du système (CHROME=…).
import { chromium } from 'playwright';
/** Sauf demande, le dossier du cours de la semaine (dossier.ts) reste fermé : il dépend de la date et changerait l'accueil. */
export async function lancer({ dossier = false } = {}) {
  const navigateur = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const nouveau = navigateur.newContext.bind(navigateur);
  navigateur.newContext = async (options) => {
    const ctx = await nouveau(options);
    if (!dossier) await ctx.addInitScript(() => localStorage.setItem('keiko.dossier', 'non'));
    return ctx;
  };
  return navigateur;
}

/** Passe la rafale 瞬間作文 si la leçon y est : chaque idée est sautée, puis le bilan. */
export async function passerRafale(page) {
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
