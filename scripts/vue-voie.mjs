// La voie, l'accueil et les capsules, avec deux semaines de pratique inventées (rien de personnel).
// Vérifie l'essentiel et dépose les captures dans captures/voie/.
// CHROME=/opt/pw-browsers/chromium node scripts/vue-voie.mjs [telephone|pc]
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { chromium } from 'playwright';

const serveur = await preview({ preview: { port: 4181, strictPort: true } });
const base = 'http://localhost:4181/';
await mkdir('captures/voie', { recursive: true });
// Un faux micro (un bip régulier) pour enregistrer une capsule.
const navigateur = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
  args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'],
});
const erreurs = [];
const attendu = (v, quoi) => v || erreurs.push(`échec : ${quoi}`);

/** Quinze jours de leçons : des kata à tous les paliers, des fautes rattrapées, des rounds. */
async function semer(page) {
  await page.evaluate(async () => {
    const db = await new Promise((ok) => (indexedDB.open('keiko', 1).onsuccess = (e) => ok(e.target.result)));
    const jour = (n) => {
      const d = new Date(Date.now() - 4 * 3600e3 - n * 86400e3);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const tx = db.transaction(['cartes', 'journal', 'reglages'], 'readwrite');
    const kata = ['bayokatta', 'tehoshii', 'hazu', 'kamoshirenai', 'nichigainai', 'youda', 'wake', 'wakedewanai', 'kotonisuru', 'kotoninaru', 'younisuru', 'youninaru', 'mama', 'tokoro', 'tameni', 'noni'];
    let n = 14;
    const fsrs = (j, dans) => ({ due: new Date(Date.now() + dans * 86400e3).toISOString(), stability: 5, difficulty: 5, elapsed_days: 1, scheduled_days: 3, reps: 2, lapses: 0, learning_steps: 0, state: 2, last_review: `${j}T19:00:00.000Z` });
    kata.forEach((k, i) => {
      const paliers = Math.max(1, 4 - Math.floor(i / 4));
      for (let p = 1; p <= paliers; p++)
        for (let x = 0; x < 5; x++) {
          const j = Math.max(1, n - i / 2 - p * 1.4 - (x % 2)) | 0;
          tx.objectStore('cartes').put({ fsrs: fsrs(jour(j), (i + x) % 6), dernier: 'juste', nets: [jour(j)] }, `kata:${k}.${p}.${x}:oral`);
        }
    });
    for (let i = 1; i <= 15; i++)
      tx.objectStore('journal').put({ anki: true, saga: i % 3 > 0, lecon: true, cartes: 16, justes: 12, nouvelles: 10, caracteres: 20, dites: 14, reactions: Array.from({ length: 12 }, (_, k) => 2300 + i * 190 + ((k * 137) % 700)) }, jour(i));
    const le = (i) => `${jour(i)}T19:00:00.000Z`;
    tx.objectStore('reglages').put(
      [
        { ex: 'bayokatta.1.0', le: le(15), donne: '出るばよかった', correction: '' },
        { ex: 'hazu.2.1', le: le(14), donne: '', correction: '' },
        { ex: 'tehoshii.3.0', le: le(12), donne: '彼は来たいほしい', correction: '' },
        { ex: 'kamoshirenai.3.1', le: le(12), donne: '明日雨がかもしれない', correction: '' },
      ],
      'fautes',
    );
    await new Promise((ok) => (tx.oncomplete = ok));
  });
}

const filtre = process.argv[2];
for (const [nom, viewport] of Object.entries({ telephone: { width: 390, height: 844 }, pc: { width: 1360, height: 860 } })) {
  if (filtre && filtre !== nom) continue;
  await Promise.all(
    [
      ['jour', 11],
      ['soir', 21.5],
    ].map(async ([amb, heure]) => {
      const ctx = await navigateur.newContext({ viewport, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce' });
      await ctx.addInitScript(() => localStorage.setItem('keiko.familier.etapeVue', '9'));
      const page = await ctx.newPage();
      page.on('pageerror', (e) => erreurs.push(`${nom} ${amb} : ${e.message}`));
      const cap = (n, entiere) => page.screenshot({ path: `captures/voie/${nom}-${amb}-${n}.png`, fullPage: !!entiere });
      const aller = async (h, sel, q = '') => {
        await page.goto(`${base}?ambiance=${amb}&heure=${heure}${q}#/${h}`, { waitUntil: 'networkidle' });
        await page.waitForSelector(sel);
        await page.waitForTimeout(350);
      };
      await aller('', '.heros');
      attendu(!(await page.$('.passage-voie')), 'un débutant ne voit pas de cérémonie');
      await semer(page);
      await page.reload();
      await page.waitForSelector('.passage-voie');
      await page.waitForTimeout(400);
      await cap('0-passage');
      await page.click('.passage-voie .lancer');
      await page.waitForSelector('.passage-voie', { state: 'detached' });
      await page.waitForTimeout(300);
      await cap('1-accueil');
      if (nom === 'telephone') await cap('1b-accueil-entier', true);
      attendu(await page.$('.carte-voie .preuve'), 'une preuve sur l’accueil');
      attendu(await page.$eval('.lancer', (b) => b.getBoundingClientRect().bottom < innerHeight - (innerWidth < 900 ? 66 : 0)), 'Commencer visible sans défiler');
      attendu((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, 'rien ne déborde sur l’accueil');
      await page.click('.carte-voie-tete');
      await page.waitForSelector('.voie-page');
      await page.waitForTimeout(1200);
      await cap('2-voie');
      await cap('2b-voie-entiere', true);
      attendu((await page.$$('.preuves .preuve')).length === 3, 'trois preuves');
      attendu((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, 'rien ne déborde sur la voie');
      await page.click('.lieu >> nth=2');
      await page.waitForTimeout(500);
      attendu((await page.textContent('.etape-voie h1')) === 'Le col', 'toucher un lieu montre son étape');
      await cap('3-voie-a-venir');
      if (amb === 'jour') {
        await aller('capsule', '.capsule-rond');
        await cap('4-capsule');
        await page.click('.capsule-rond');
        await page.waitForSelector('.capsule-rond.prend');
        await page.waitForTimeout(3000);
        await cap('5-capsule-enregistre');
        await page.click('.capsule-rond');
        await page.waitForSelector('.capsule-erreur');
        if (nom === 'telephone') {
          await page.click('.capsule-rond');
          await page.waitForTimeout(16500);
          await page.click('.capsule-rond');
          await page.waitForSelector('.capsule-essai');
          await page.click('.capsule-essai .lancer');
          await page.waitForSelector('.capsules .capsule-ligne');
          await cap('6-capsule-gardee');
          await page.click('.capsules .capsule-jouer');
          await page.waitForSelector('[aria-label="Pause"]', { timeout: 4000 }).catch(() => erreurs.push('échec : la capsule se réécoute'));
          await aller('', '.heros');
          attendu(!(await page.$('.carte-voie-capsule')), 'capsule du mois faite : plus proposée');
          await aller('voie', '.voie-page');
          attendu(await page.$('.voie-page .capsule-ligne'), 'la capsule est sur la voie');
        }
      }
      for (const e of [3, 4, 5]) {
        await aller('', '.heros', `&etape=${e}`);
        if (await page.$('.passage-voie')) await page.click('.passage-voie .lancer');
        await page.waitForTimeout(300);
        await cap(`7-accueil-etape${e}`);
      }
      await ctx.close();
    }),
  );
}
await navigateur.close();
serveur.httpServer.close();
console.log(erreurs.length ? erreurs.join('\n') : 'La voie : tout va bien. Captures dans captures/voie/');
process.exit(erreurs.length ? 1 : 0);
