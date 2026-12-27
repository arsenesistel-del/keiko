// 覚え書き Les fiches mémo : deux au milieu de la leçon, la leçon quittée pendant les reprises, la ligne sur l'accueil, la pile du jour (à revoir, je l'ai), ce qui est
// gardé, puis l'aide-mémoire. Fautes inventées.
// CHROME=/opt/pw-browsers/chromium node scripts/check-fiches.mjs   (après npm run build)
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4187, strictPort: true } });
const base = 'http://localhost:4187/';
await mkdir('captures/fiches', { recursive: true });
const navigateur = await lancer();
const erreurs = [];
const attendu = (v, quoi) => v || erreurs.push(`échec : ${quoi}`);

const semer = (page) =>
  page.evaluate(async () => {
    const db = await new Promise((ok) => (indexedDB.open('keiko', 1).onsuccess = (e) => ok(e.target.result)));
    const hier = new Date(Date.now() - 86400e3).toISOString();
    const jour = new Date(Date.now() - 86400e3 - 4 * 3600e3).toLocaleDateString('sv');
    const tx = db.transaction(['cartes', 'reglages'], 'readwrite');
    const rate = { fsrs: { due: hier, last_review: hier, reps: 1 }, dernier: 'faux', rateLe: jour };
    tx.objectStore('cartes').put(rate, 'kata:tsumori.2.0:oral');
    tx.objectStore('cartes').put(rate, 'forme:tai');
    tx.objectStore('reglages').put(
      [
        { ex: 'bayokatta.1.0', le: hier, donne: '出てばよかった', correction: '出ればよかった' },
        { ex: 'kihon.ba.0', le: hier, donne: '安いば買う', correction: '安ければ買う' },
        { ex: 'journal', le: hier, donne: '電車を乗る', correction: '電車に乗る' },
      ],
      'fautes',
    );
    await new Promise((ok) => (tx.oncomplete = ok));
  });

async function passer([nom, viewport, amb]) {
  const ctx = await navigateur.newContext({ viewport, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.familier.etapeVue', '9');
    localStorage.setItem('keiko.mode', 'ecrit');
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`${nom} : ${e.message}`));
  const cap = (n, fullPage) => page.screenshot({ path: `captures/fiches/${nom}-${n}.png`, fullPage: !!fullPage });
  const deborde = async (ou) => attendu((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${nom} : ${ou} déborde`);
  const url = (h) => `${base}?ambiance=${amb}#/${h}`;
  await page.goto(url(''), { waitUntil: 'networkidle' });
  attendu(!(await page.$('.ligne-fiches')), `${nom} : rien à relire le premier jour`);
  await semer(page);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.menu-lecon');
  attendu(!(await page.$('.ligne-fiches')), `${nom} : avant la leçon, pas de ligne à part`);
  attendu((await page.textContent('.menu-lecon')).includes('Tes fiches mémo'), `${nom} : annoncées dans la leçon`);
  await cap('0-avant-lecon');
  // La leçon, posée sur ses fiches : une étape avant, une étape après, une faute à reprendre.
  const poser = (i, fiches) =>
    page.evaluate(
      ([i, fiches]) => {
        const jour = new Date(Date.now() - 4 * 3600e3).toLocaleDateString('sv');
        const ex = (id, essai) => ({ type: 'ex', ex: { id }, essai });
        const file = [ex('hazu.1.0', 1), ...(fiches ? [{ type: 'fiches' }] : []), ex('hazu.1.1', 1), ex('hazu.1.0', 2)];
        const vide = { focus: '', bilan: { exercices: 1, justes: 1, reflexes: 0 }, gagnes: [], serie: 0, meilleure: 0, forceAvant: 0, bonus: false };
        localStorage.setItem('keiko.seance', JSON.stringify({ jour, file, i, ...vide }));
      },
      [i, fiches],
    );
  await poser(1, true);
  await page.goto(url('keiko'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.fiches-lecon .fiche');
  await page.waitForTimeout(300);
  await cap('8-lecon-question');
  attendu((await page.$$('.fiches-lecon .rafale-points li')).length === 2, `${nom} : deux fiches dans la leçon`);
  await page.click('.fiches-actions .principal');
  await page.waitForSelector('.fiche.ouverte');
  await page.waitForTimeout(200);
  await cap('9-lecon-reponse');
  await deborde('la fiche dans la leçon');
  // « À revoir » deux fois : elle ne revient qu'une fois, la leçon continue.
  let lues = 0;
  for (; (await page.$('.fiches-lecon')) && lues < 9; lues++) {
    if (!(await page.$('.fiche.ouverte'))) await page.click('.fiches-actions .principal');
    await page.click('.fiches-actions .secondaire');
    await page.waitForTimeout(80);
  }
  attendu(lues === 4, `${nom} : deux fiches, deux passages chacune (${lues})`);
  await page.waitForSelector('.champ');
  // Quitter quand il ne reste que la faute à reprendre : la leçon est faite.
  await poser(2, false);
  await page.goto(url(''));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.heros.fait');
  await page.waitForTimeout(300);
  const journee = await page.evaluate(async () => {
    const db = await new Promise((ok) => (indexedDB.open('keiko', 1).onsuccess = (e) => ok(e.target.result)));
    const jour = new Date(Date.now() - 4 * 3600e3).toLocaleDateString('sv');
    return new Promise((ok) => (db.transaction('journal').objectStore('journal').get(jour).onsuccess = (e) => ok(e.target.result)));
  });
  attendu(journee?.lecon && journee.leconEtapes === 2 && journee.fiches === 2, `${nom} : leçon comptée (${JSON.stringify(journee)})`);
  await page.waitForSelector('.ligne-fiches');
  attendu((await page.textContent('.ligne-fiches')).includes('4 fiches'), `${nom} : quatre fiches annoncées`);
  await page.locator('.ligne-fiches').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await cap('1-accueil');
  await deborde('l’accueil');
  await page.click('.ligne-fiches');
  await page.waitForSelector('.fiche');
  await page.waitForTimeout(400);
  attendu((await page.textContent('.fiche-tete')).includes('ば'), `${nom} : ce qui revient le plus d’abord`);
  attendu(!(await page.$('.fiche-reponse')), `${nom} : la réponse est cachée`);
  await cap('2-question');
  await page.click('.fiches-actions .principal');
  await page.waitForSelector('.fiche-reponse');
  attendu((await page.textContent('.fiche-faux')).includes('安いば'), `${nom} : sa propre faute`);
  await page.waitForTimeout(300);
  await cap('3-reponse', true);
  await deborde('la fiche');
  // La première est à revoir : elle revient à la fin.
  await page.click('.fiches-actions .secondaire');
  let vues = 1;
  while (await page.$('.fiche')) {
    await page.click('.fiches-actions .principal');
    await page.waitForSelector('.fiche.ouverte');
    await deborde(`la fiche ${vues + 1}`);
    if (vues < 4) await cap(`4-fiche-${vues}`, true);
    await page.click('.fiches-actions .principal');
    await page.waitForTimeout(80);
    vues++;
  }
  attendu(vues === 5, `${nom} : quatre fiches, dont une deux fois (${vues})`);
  await page.waitForSelector('.fiches-fin');
  await cap('5-fin');
  const garde = await page.evaluate(async () => {
    const db = await new Promise((ok) => (indexedDB.open('keiko', 1).onsuccess = (e) => ok(e.target.result)));
    const lire = (k) => new Promise((ok) => (db.transaction('cartes').objectStore('cartes').get(k).onsuccess = (e) => ok(e.target.result)));
    return { ba: await lire('fiche:regle:ba'), ni: await lire('fiche:regle:ni'), tai: await lire('fiche:forme:tai') };
  });
  attendu(garde.ba?.dernier === 'juste' && !garde.ba.nets, `${nom} : revue le jour même, pas comptée`);
  attendu(garde.tai?.nets?.length === 1 || garde.ni?.nets?.length === 1, `${nom} : sue du premier coup, un jour de compté`);
  await page.click('.fiches-fin .principal');
  await page.waitForSelector('.heros');
  attendu(!(await page.$('.ligne-fiches')), `${nom} : relues, la ligne disparaît`);
  await page.goto(url('fiches/toutes'), { waitUntil: 'networkidle' });
  await page.waitForSelector('.fiches-liste');
  await page.waitForTimeout(300);
  await cap('6-toutes');
  attendu((await page.$$('.fiches-liste > li')).length >= 25, `${nom} : toutes les règles et formes`);
  await page.click('.fiches-liste > li >> nth=0');
  await page.waitForTimeout(300);
  await cap('7-ouverte');
  await deborde('l’aide-mémoire');
  await ctx.close();
}
const formats = [
  ['telephone-jour', { width: 384, height: 760 }, 'jour'],
  ['telephone-soir', { width: 390, height: 844 }, 'soir'],
  ['pc-jour', { width: 1360, height: 860 }, 'jour'],
];
await Promise.all(formats.map(passer));
await navigateur.close();
await serveur.close();
console.log(erreurs.length ? erreurs.join('\n') : 'Fiches mémo : tout est bon.');
process.exit(erreurs.length ? 1 : 0);
