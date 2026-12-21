// Le renard sur l'accueil : il se pose en bas, reste opaque, se laisse emporter du doigt et retombe
// sur la carte du dessous. Captures dans captures/renard/.
// CHROME=/opt/pw-browsers/chromium node scripts/check-renard.mjs
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4183, strictPort: true } });
await mkdir('captures/renard', { recursive: true });
const navigateur = await lancer();
const erreurs = [];
const attendu = (v, quoi) => v || erreurs.push(`échec : ${quoi}`);
for (const [nom, viewport] of Object.entries({ telephone: { width: 390, height: 844 }, pc: { width: 1360, height: 860 } })) {
  const ctx = await navigateur.newContext({ viewport, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.addInitScript(() => localStorage.setItem('keiko.familier.etapeVue', '9'));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`${nom} : ${e.message}`));
  await page.goto(`http://localhost:4183/?ambiance=jour&heure=11&forme=2#/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.heros');
  await page.waitForTimeout(900);
  const boite = () => page.locator('.familier-touche').boundingBox();
  const cap = (n) => page.screenshot({ path: `captures/renard/${nom}-${n}.png` });
  await cap('1-dort');
  const b = await boite();
  attendu(b, `${nom} : on peut le toucher`);
  if (nom === 'telephone') attendu(b.y > viewport.height * 0.6, 'il est en bas, près du pouce');
  attendu((await page.$eval('.familier-toile', (c) => getComputedStyle(c).opacity)) === '1', `${nom} : il est opaque`);
  // On l'emporte au-dessus de la leçon, et on le lâche.
  const heros = await page.locator('.heros').boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y - 60, { steps: 6 });
  await page.mouse.move(heros.x + 120, heros.y - 90, { steps: 12 });
  await page.waitForTimeout(150);
  await cap('2-tenu');
  await page.mouse.up();
  await page.waitForTimeout(1300);
  await cap('3-pose');
  const c = await boite();
  attendu(c && Math.abs(c.y + c.height - heros.y) < 12, `${nom} : il s'est posé sur la leçon (${JSON.stringify(c)}, ${heros.y})`);
  // Il repart de lui-même, tôt ou tard.
  await page
    .waitForFunction(
      (y) => {
        const r = document.querySelector('.familier-touche').getBoundingClientRect();
        const loin = r.width && Math.abs(r.bottom - y) > 60;
        window.__loin = loin ? (window.__loin ?? 0) + 1 : 0;
        return window.__loin > 5;
      },
      heros.y,
      { timeout: 70_000, polling: 200 },
    )
    .catch(() => erreurs.push(`${nom} : il ne change jamais de perchoir`));
  await page.waitForTimeout(700);
  await cap('4-ailleurs');
  await ctx.close();
}
await navigateur.close();
serveur.httpServer.close();
console.log(erreurs.length ? erreurs.join('\n') : 'Le renard : tout va bien. Captures dans captures/renard/');
process.exit(erreurs.length ? 1 : 0);
