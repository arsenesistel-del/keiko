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
  // Les plaquettes de la leçon pendent à une poutre : c'est là qu'il se perche, le temps de voir qu'il cache le titre.
  const poutre = await page.locator('.scene-accueil .poutre').boundingBox();
  let c = null;
  for (let i = 0; i < 26 && !(c && Math.abs(c.y + c.height - poutre.y) < 12); i++) {
    await page.waitForTimeout(80);
    c = await boite();
  }
  await cap('3-pose');
  attendu(c && Math.abs(c.y + c.height - poutre.y) < 12, `${nom} : il s'est posé sur la poutre (${JSON.stringify(c)}, ${poutre.y})`);
  // Il repart de lui-même, tôt ou tard.
  await page
    .waitForFunction(
      ({ y, droite }) => {
        const r = document.querySelector('.familier-touche').getBoundingClientRect();
        const loin = r.width && (Math.abs(r.bottom - y) > 60 || r.left > droite);
        window.__loin = loin ? (window.__loin ?? 0) + 1 : 0;
        return window.__loin > 5;
      },
      { y: heros.y, droite: heros.x + heros.width },
      { timeout: 70_000, polling: 200 },
    )
    .catch(() => erreurs.push(`${nom} : il ne change jamais de perchoir`));
  await page.waitForTimeout(700);
  await cap('4-ailleurs');
  // Lancé vers le haut : il vole, retombe, et finit posé sur une carte, dans l'écran.
  const l = await boite();
  await page.mouse.move(l.x + l.width / 2, l.y + l.height / 2);
  await page.mouse.down();
  await page.mouse.move(l.x, l.y - 70, { steps: 5 });
  await page.mouse.move(viewport.width * 0.3, 420, { steps: 4 });
  await page.waitForTimeout(120);
  await page.mouse.move(viewport.width * 0.42, 300, { steps: 3 });
  await page.mouse.up();
  await page.waitForTimeout(160);
  await cap('5-lance');
  await page.waitForTimeout(2600);
  const apres = await boite();
  const poses = await page.$$eval('[data-sol], [data-perchoir], [data-sol-nav], [data-sol-pc]', (els) =>
    els
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.width > 90)
      .map((r) => r.top),
  );
  attendu(
    apres && poses.some((y) => Math.abs(apres.y + apres.height - y) < 14),
    `${nom} : lancé, il retombe sur une carte (${JSON.stringify(apres)}, ${poses})`,
  );
  await cap('6-retombe');
  await ctx.close();

  // Avec un rouleau à livrer : sur le dos, jamais devant le museau ; on le touche deux fois, il file au 型.
  const ctx2 = await navigateur.newContext({ viewport, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx2.addInitScript(() => {
    localStorage.setItem('keiko.familier.etapeVue', '9');
    localStorage.setItem('keiko.familier.colis', JSON.stringify(['tara']));
  });
  const p2 = await ctx2.newPage();
  p2.on('pageerror', (e) => erreurs.push(`${nom} : ${e.message}`));
  await p2.goto(`http://localhost:4183/?ambiance=soir&heure=21&forme=1#/`, { waitUntil: 'networkidle' });
  await p2.waitForSelector('.heros');
  await p2.waitForTimeout(1200);
  const toucher = async () => {
    const r = await p2.locator('.familier-touche').boundingBox();
    await p2.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  };
  await toucher(); // il dort : on le réveille
  await p2.waitForTimeout(900);
  await toucher();
  await p2.waitForTimeout(700);
  attendu(
    (
      await p2
        .locator('.familier-bulle')
        .textContent()
        .catch(() => '')
    )?.includes('巻物'),
    `${nom} : il dit qu'il a un rouleau`,
  );
  await p2.screenshot({ path: `captures/renard/${nom}-7-rouleau.png` });
  await toucher();
  await p2.waitForTimeout(1200);
  attendu(p2.url().includes('#/kata'), `${nom} : retouché, il va au 型 (${p2.url()})`);
  await p2
    .waitForFunction(() => JSON.parse(localStorage.getItem('keiko.familier.colis') ?? '[]').length === 0, null, { timeout: 9000 })
    .catch(() => erreurs.push(`${nom} : il ne livre pas`));
  await ctx2.close();
}
// Réveillé, sur téléphone, où qu'on fasse défiler : il ne reste jamais devant un texte ou un bouton.
{
  const ctx = await navigateur.newContext({ viewport: { width: 393, height: 843 }, deviceScaleFactor: 2.75, serviceWorkers: 'block' });
  await ctx.addInitScript(() => localStorage.setItem('keiko.familier.etapeVue', '9'));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(e.message));
  for (const ecran of ['', 'kata', 'carnet']) {
    await page.goto(`http://localhost:4183/?ambiance=soir&heure=21&forme=2#/${ecran}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(700);
    await page.evaluate(() => dispatchEvent(new CustomEvent('keiko-compagnon', { detail: { type: 'reveil' } })));
    for (const y of [0, 180, 420]) {
      await page.evaluate((v) => scrollTo(0, v), y);
      // Il a le droit de passer devant un instant (il marche, il saute) ; pas d'y rester.
      const cache = () =>
        page.evaluate(() => {
          const r = document.querySelector('.familier-touche').getBoundingClientRect();
          if (!r.width) return null;
          const [x, bas] = [r.left + r.width / 2, r.bottom];
          for (const dx of [-12, 0, 12])
            for (const dy of [12, 26, 40]) {
              if (dy > r.height) continue;
              const el = document.elementsFromPoint(x + dx, bas - dy).find((e) => !e.closest('.familier'));
              if (!el || el.closest('[data-sol-nav]')) continue;
              for (const n of el.childNodes) {
                if (n.nodeType !== 3 || !n.textContent.trim()) continue;
                const p = document.createRange();
                p.selectNodeContents(n);
                if ([...p.getClientRects()].some((t) => t.left < x + dx && t.right > x + dx && t.top < bas - dy && t.bottom > bas - dy))
                  return n.textContent.trim();
              }
            }
          return null;
        });
      await page.waitForTimeout(1800);
      let texte = null;
      for (let i = 0; i < 6 && (texte = await cache()); i++) await page.waitForTimeout(400);
      attendu(!texte, `#/${ecran} à ${y} px : il reste devant « ${texte} »`);
    }
  }
  await ctx.close();
}
await navigateur.close();
serveur.httpServer.close();
console.log(erreurs.length ? erreurs.join('\n') : 'Le renard : tout va bien. Captures dans captures/renard/');
process.exit(erreurs.length ? 1 : 0);
