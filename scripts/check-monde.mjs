// Le paysage vivant de l'accueil : on le fait glisser, on touche ce qu'il y a dedans, le renard y
// descend et en revient, et on peut reprendre une ancienne forme.
// npm run build && CHROME=/opt/pw-browsers/chromium node scripts/check-monde.mjs
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4185, strictPort: true } });
const navigateur = await lancer({ sorties: true });
const erreurs = [];
const attendu = (v, quoi) => v || erreurs.push(`échec : ${quoi}`);

for (const [nom, viewport] of [
  ['téléphone', { width: 393, height: 843 }],
  ['pc', { width: 1440, height: 900 }],
]) {
  const ctx = await navigateur.newContext({ viewport, deviceScaleFactor: nom === 'pc' ? 1 : 2.75, serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.familier.etapeVue', '9');
    localStorage.setItem('keiko.voie.vue', '9');
    addEventListener(
      'keiko-paysage',
      (e) => ((window.touches ??= []).push(`${e.detail.genre}:${e.detail.id ?? ''}`), (window.derniere = e.detail.X)),
    );
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`${nom} : ${e.message}`));
  const ouvrir = (q, h = '') => page.goto(`http://localhost:4185/?ambiance=soir&heure=21&forme=4&${q}#/${h}`, { waitUntil: 'networkidle' });
  const renard = () => page.locator('.familier-touche').boundingBox();
  const vue = () => page.locator('.vue').boundingBox();
  const dedans = async () => {
    const [r, v] = [await renard(), await vue()];
    return !!r && !!v && r.y + r.height / 2 < v.y + v.height * 0.98;
  };

  // Rien de fait aujourd'hui : il dort dans le paysage.
  for (let etape = 1; etape <= 5; etape++) {
    await ouvrir(`etape=${etape}`);
    await page.waitForSelector('.vue canvas');
    await page.waitForTimeout(1600);
    attendu(await dedans(), `${nom} : étape ${etape}, le renard est dans le paysage`);
  }

  await ouvrir('etape=1&meteo=clair');
  await page.waitForTimeout(1500);
  const v = await vue();
  // Toucher le sol : il accourt.
  const [x, y] = [v.x + v.width * 0.3, v.y + v.height * 0.76];
  const avant = await renard();
  await page.mouse.click(x, y);
  await page.waitForTimeout(3200);
  const apres = await renard();
  attendu((await page.evaluate(() => window.touches?.length)) === 1, `${nom} : un toucher du paysage répond`);
  attendu(Math.abs(apres.x + apres.width / 2 - x) < 90 || Math.abs(apres.x - avant.x) > 20, `${nom} : le renard accourt`);

  // Glisser du doigt : le même point de l'écran montre un autre endroit.
  const X1 = await page.evaluate(() => window.derniere);
  await page.mouse.move(v.x + v.width * 0.7, y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(v.x + v.width * 0.7 - i * 18, y);
  await page.mouse.up();
  attendu((await page.evaluate(() => window.touches.length)) === 1, `${nom} : glisser n’est pas toucher`);
  await page.mouse.click(x, y);
  const X2 = await page.evaluate(() => window.derniere);
  attendu(Math.abs(X2 - X1) > 40, `${nom} : le paysage glisse (${Math.round(X1)} → ${Math.round(X2)})`);

  // On l'emporte jusqu'en bas, sur la barre : il s'y pose, sans remonter cacher le titre.
  if (nom === 'téléphone') {
    // Endormi au même endroit : facile à prendre.
    await ouvrir('etape=3');
    await page.waitForTimeout(1500);
    const r = await renard();
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2 + i * 34);
    await page.waitForTimeout(150);
    await page.mouse.up();
    // Il s'y pose, puis se glisse derrière la barre si des mots sont là : on attend de le voir.
    let b = null;
    for (let i = 0; i < 40 && !(b && i > 5); i++) {
      await page.waitForTimeout(150);
      b = await renard();
    }
    const barre = await page.locator('.navigation').boundingBox();
    attendu(Math.abs(b.y + b.height - barre.y) < 40, `emporté en bas, il se pose sur la barre (${b.y + b.height} pour ${barre.y})`);
    // On le rapporte dans le paysage : il y reste.
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++)
      await page.mouse.move(b.x + b.width / 2 + (200 - b.x - b.width / 2) * (i / 10), b.y + ((v.y + v.height * 0.6 - b.y) * i) / 10);
    await page.waitForTimeout(150);
    await page.mouse.up();
    await page.waitForTimeout(1200);
    const c = await renard();
    attendu(c.y + c.height < barre.y - 20, 'lâché au-dessus du paysage, il y descend');
    // On descend lire : il ne reste pas là-haut.
    await page.evaluate(() => scrollTo(0, 500));
    await page.waitForTimeout(1200);
    attendu((await page.evaluate(() => scrollY)) < 140 || (await renard())?.y > 300, 'on descend dans la page : il quitte le paysage');
  }

  // Le nom du lieu mène toujours à la voie.
  await ouvrir('etape=2');
  await page.click('.vue-lieu');
  await page.waitForSelector('.voie-page');
  await page.waitForTimeout(900);
  attendu((await page.locator('.lieu canvas').count()) === 5, `${nom} : les cinq lieux de la voie`);

  // Reprendre une ancienne forme.
  await page.goto('http://localhost:4185/?ambiance=soir#/familier', { waitUntil: 'networkidle' });
  await page.click('.onglets-garde [data-rayon=f]');
  attendu((await page.locator('.vestiaire .objet').count()) === 8, `${nom} : huit formes`);
  attendu((await page.locator('.vestiaire .objet:not(.verrou)').count()) === 1, `${nom} : seules les formes atteintes se reprennent`);
  await ctx.close();
}

// Un rang plus haut : on reprend le renardeau, puis la forme du rang.
{
  const ctx = await navigateur.newContext({ viewport: { width: 393, height: 843 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => (localStorage.setItem('keiko.familier.etapeVue', '9'), localStorage.setItem('keiko.voie.vue', '9')));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`formes : ${e.message}`));
  await page.goto('http://localhost:4185/?forme=4#/familier', { waitUntil: 'networkidle' });
  await page.click('.onglets-garde [data-rayon=f]');
  await page.click('.vestiaire li:nth-child(2) .objet');
  attendu((await page.evaluate(() => JSON.parse(localStorage.getItem('keiko.familier')).forme)) === 1, 'le choix de la forme est gardé');
  attendu((await page.textContent('.scene-forme')).includes('Kogitsune'), 'la scène montre la forme reprise');
  await page.click('.vestiaire li:nth-child(5) .objet');
  attendu(
    (await page.evaluate(() => JSON.parse(localStorage.getItem('keiko.familier')).forme)) === null,
    'reprendre la forme du rang : elle suit de nouveau',
  );
  await ctx.close();
}

await navigateur.close();
serveur.httpServer.close();
if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('check-monde : tout va bien');
process.exit(0);
