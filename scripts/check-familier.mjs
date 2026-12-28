// Le familier en vrai : sert dist/, prépare des données (jours, 自, 組手, saisons, 絆), ouvre le
// 狐の間, essaie tenues, décors et tours, et enregistre des captures dans captures/familier/.
// FORME=N force la forme du renard (0 à 7).
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4174, strictPort: true } });
const forme = process.env.FORME ?? '5';
const base = `http://localhost:4174/`;
await mkdir('captures/familier', { recursive: true });
const navigateur = await lancer();
const erreurs = [];

const preparer = async (page) => {
  await page.evaluate(async (forme) => {
    localStorage.setItem('keiko.familier.etapeVue', forme);
    const jour = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const journal = {};
    const maintenant = new Date();
    for (let i = 1; i < 45; i++) {
      const d = new Date(maintenant);
      d.setDate(d.getDate() - i);
      journal[jour(d)] = {
        cartes: 14,
        justes: 11,
        nouvelles: 3,
        caracteres: 120,
        anki: true,
        saga: i % 3 !== 0,
        kumite: i % 4 === 0 ? 1 : 0,
        dites: 9,
      };
    }
    journal['2025-12-21'] = { cartes: 10, justes: 8, nouvelles: 2, caracteres: 50 };
    journal['2026-01-02'] = { cartes: 10, justes: 8, nouvelles: 2, caracteres: 50 };
    const cartes = {};
    for (const k of ['to_omou', 'kamoshirenai', 'tara', 'noni', 'you_ni', 'tame_ni']) cartes[`spontane:${k}`] = { jours: ['2026-12-01'] };
    const db = await new Promise((ok, ko) => {
      const r = indexedDB.open('keiko', 1);
      r.onupgradeneeded = () => ['phrases', 'cartes', 'journal', 'reglages'].forEach((m) => r.result.createObjectStore(m));
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
    const tx = db.transaction(['journal', 'cartes'], 'readwrite');
    for (const [k, v] of Object.entries(journal)) tx.objectStore('journal').put(v, k);
    for (const [k, v] of Object.entries(cartes)) tx.objectStore('cartes').put(v, k);
    await new Promise((ok) => (tx.oncomplete = ok));
    localStorage.setItem(
      'keiko.familier',
      JSON.stringify({ pelage: 'sumi', nom: 'Kon', tenue: { tete: 'yuzu', cou: 'suzu' }, trainee: 'auto', decor: 'torii' }),
    );
    localStorage.setItem('keiko.familier.kizuna', JSON.stringify({ x: { caresse: 3, tour: 6 } }));
    localStorage.setItem('keiko.mode', 'ecrit');
  }, forme);
};

for (const [nom, taille] of Object.entries({ telephone: { width: 390, height: 844 }, pc: { width: 1280, height: 860 } })) {
  const ctx = await navigateur.newContext({ viewport: taille, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`${nom} : ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(`${nom} : ${m.text()}`));
  const cap = (n, entiere = false) => page.screenshot({ path: `captures/familier/${nom}-${n}.png`, fullPage: entiere });
  await page.goto(`${base}?ambiance=soir`, { waitUntil: 'networkidle' });
  await preparer(page);
  await page.goto(`${base}?ambiance=soir&forme=${forme}#/familier`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.scene');
  await page.waitForTimeout(800);
  await cap('1-scene');
  await page.click('.coins button:last-child');
  await page.waitForSelector('.gei-tape');
  await page.fill('.gei-tape input', 'おすわり');
  await page.click('.gei-tape button');
  await page.waitForTimeout(500);
  await cap('2-tour-assis');
  await page.fill('.gei-tape input', 'お手');
  await page.click('.gei-tape button');
  await page.waitForTimeout(900);
  await cap('3-tour-patte');
  await page.fill('.gei-tape input', 'かわいいね');
  await page.click('.gei-tape button');
  await page.waitForTimeout(400);
  await page.click('.lien-bulle');
  await page.waitForTimeout(300);
  await cap('4-mot-doux');
  await page.fill('.gei-tape input', 'りよかい');
  await page.click('.gei-tape button');
  await page.waitForTimeout(500);
  await cap('5-pas-compris');
  await page.click('.bouton-photo');
  await page.waitForSelector('.photo-image');
  await page.waitForTimeout(400);
  await cap('5b-photo');
  const png = await page.evaluate(async () => {
    const b = await (await fetch(document.querySelector('.photo-image').src)).blob();
    return [...new Uint8Array(await b.arrayBuffer())];
  });
  const { writeFile } = await import('node:fs/promises');
  await writeFile(`captures/familier/${nom}-photo.png`, Buffer.from(png));
  await page.click('.photo .discret:last-child');
  await page.click('.coins button:first-child');
  await page.click('.onglets-garde [data-rayon=tete]');
  await page.click('.filtre-garde button:last-child');
  await page.waitForTimeout(400);
  await cap('6-accessoires', true);
  await page.click('.onglets-garde [data-rayon=d]');
  await page.waitForTimeout(400);
  await cap('7-decors', true);
  for (const d of ['dojo', 'chikurin', 'yozakura', 'fuji', 'yukimi']) {
    await page.evaluate((d) => {
      const c = JSON.parse(localStorage.getItem('keiko.familier'));
      localStorage.setItem('keiko.familier', JSON.stringify({ ...c, decor: d }));
    }, d);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('.scene');
    await page.waitForTimeout(500);
    await page.locator('.scene').screenshot({ path: `captures/familier/${nom}-decor-${d}.png` });
  }
  await page.click('.onglets-garde [data-rayon=t]');
  await page.waitForTimeout(400);
  await cap('8-trainees', true);
  await page.goto(`${base}?ambiance=jour&forme=${forme}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  await cap('9-accueil');
  // 進化 : il a changé de forme (forme vue 3, forme actuelle ${forme}).
  await page.evaluate(() => localStorage.setItem('keiko.familier.etapeVue', '3'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.evolution');
  await page.waitForTimeout(2000);
  await cap('13-evolution-alterne');
  await page.waitForSelector('.evolution.phase-revele');
  await page.waitForTimeout(700);
  await cap('14-evolution');
  await page.click('.evolution .lancer');
  // Le rouleau : un palier gagné, il l'apporte au 型.
  await page.goto(`${base}?ambiance=jour&forme=${forme}#/kata`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.case-kata');
  const id = (await page.getAttribute('.famille:nth-of-type(3) .case-kata', 'href')).split('/').pop();
  await page.evaluate((id) => localStorage.setItem('keiko.familier.colis', JSON.stringify([id])), id);
  await page.goto(`${base}?ambiance=jour&forme=${forme}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await cap('10-il-porte-le-rouleau');
  await page.evaluate(() => (location.hash = '#/kata'));
  await page.waitForSelector('.case-kata');
  await page.waitForTimeout(1700);
  await cap('11-livraison');
  await page.waitForTimeout(900);
  await cap('12-livre');
  if ((await page.evaluate(() => localStorage.getItem('keiko.familier.colis'))) !== '[]') erreurs.push(`${nom} : rouleau pas livré`);
  await ctx.close();
}
await navigateur.close();
await serveur.close();
if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('Familier : rien à signaler.');
