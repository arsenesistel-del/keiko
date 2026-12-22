// Le retour de Keiko et les bases : deux semaines de pratique inventées, le retour sur l'accueil,
// la page, le fichier de résultats, puis la série 基本 de la leçon (au clavier).
// CHROME=/opt/pw-browsers/chromium node scripts/check-retour.mjs
import { mkdir, readFile } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4183, strictPort: true } });
const base = 'http://localhost:4183/';
await mkdir('captures/retour', { recursive: true });
const navigateur = await lancer();
const erreurs = [];
const attendu = (v, quoi) => v || erreurs.push(`échec : ${quoi}`);

const semer = (page) =>
  page.evaluate(async () => {
    const db = await new Promise((ok) => (indexedDB.open('keiko', 1).onsuccess = (e) => ok(e.target.result)));
    const jour = (n) => {
      const d = new Date(Date.now() - 4 * 3600e3 - n * 86400e3);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const tx = db.transaction(['cartes', 'journal', 'reglages'], 'readwrite');
    const fsrs = (n) => ({
      due: new Date(Date.now() + 86400e3).toISOString(),
      stability: 5,
      difficulty: 5,
      elapsed_days: 1,
      scheduled_days: 3,
      reps: 2,
      lapses: 0,
      learning_steps: 0,
      state: 2,
      last_review: `${jour(n)}T19:00:00.000Z`,
    });
    ['bayokatta', 'tehoshii', 'hazu', 'kamoshirenai', 'nichigainai', 'kotonisuru', 'kotoninaru'].forEach((k, i) => {
      for (let x = 0; x < 5; x++)
        tx.objectStore('cartes').put({ fsrs: fsrs(13 - i * 2), dernier: 'juste', nets: [jour(13 - i * 2)] }, `kata:${k}.1.${x}:oral`);
    });
    tx.objectStore('cartes').put({ fsrs: fsrs(1), dernier: 'juste', nets: [jour(1)] }, 'kihon:na');
    for (let i = 1; i <= 14; i++)
      tx.objectStore('journal').put(
        {
          anki: true,
          lecon: true,
          cartes: 16,
          justes: 10 + (i < 7 ? 3 : 0),
          nouvelles: 8,
          caracteres: 20,
          dites: 14,
          reactions: Array.from({ length: 12 }, (_, k) => 2300 + i * 150 + ((k * 137) % 700)),
        },
        jour(i),
      );
    const le = (i) => `${jour(i)}T10:00:00.000Z`;
    tx.objectStore('reglages').put(
      [
        { ex: 'hazu.1.0', le: le(6), donne: '静かはず', correction: '静かなはず' },
        { ex: 'hazu.2.1', le: le(4), donne: '便利のはずだ', correction: '便利なはずだ' },
        { ex: 'journal', le: le(3), donne: '大切人に会った', correction: '大切な人に会った' },
        { ex: 'kamoshirenai.3.1', le: le(3), donne: '電車を乗る', correction: '電車に乗る' },
      ],
      'fautes',
    );
    await new Promise((ok) => (tx.oncomplete = ok));
  });

for (const [nom, viewport, amb] of [
  ['telephone-jour', { width: 390, height: 844 }, 'jour'],
  ['telephone-soir', { width: 390, height: 844 }, 'soir'],
  ['pc-jour', { width: 1360, height: 860 }, 'jour'],
]) {
  const ctx = await navigateur.newContext({
    viewport,
    deviceScaleFactor: 2,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
    acceptDownloads: true,
  });
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.familier.etapeVue', '9');
    localStorage.setItem('keiko.mode', 'ecrit');
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`${nom} : ${e.message}`));
  const cap = (n, fullPage) => page.screenshot({ path: `captures/retour/${nom}-${n}.png`, fullPage: !!fullPage });
  const deborde = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const url = (h) => `${base}?ambiance=${amb}#/${h}`;
  await page.goto(url(''), { waitUntil: 'networkidle' });
  attendu(!(await page.$('.carte-retour')), 'rien à dire le premier jour');
  await semer(page);
  await page.reload();
  await page.waitForSelector('.carte-retour');
  if (await page.$('.passage-voie .lancer')) await page.click('.passage-voie .lancer');
  await page.waitForTimeout(400);
  attendu((await page.textContent('.carte-retour')).includes('point à 2 semaines'), 'le point à 2 semaines s’annonce tout seul');
  attendu((await page.textContent('.carte-retour .revient')).includes('大切な人'), 'sa propre faute sur l’accueil');
  await cap('1-accueil', true);
  attendu((await deborde()) <= 0, `${nom} : l’accueil déborde`);
  await page.click('.carte-retour');
  await page.waitForSelector('.retour-page');
  await page.waitForTimeout(500);
  attendu((await page.$$('.retour-point')).length === 3, 'trois points');
  await cap('2-page', true);
  await page.click('.retour-toutes');
  attendu((await page.$$('.retour-bases > li')).length === 18, 'dix-huit règles');
  attendu((await deborde()) <= 0, `${nom} : la page déborde`);
  const [fichier] = await Promise.all([page.waitForEvent('download'), page.click('.retour-envoi .principal')]);
  const x = JSON.parse(await readFile(await fichier.path(), 'utf8'));
  attendu(x.fautes.length === 4 && x.fautes[2].regle === 'na' && !x.fautes[2].donne, 'le fichier garde la règle, pas les phrases libres');
  await page.goto(url(''));
  await page.waitForSelector('.carte-retour');
  attendu(!(await page.textContent('.carte-retour')).includes('point à'), 'point lu : l’accueil revient au retour de la semaine');

  // La leçon du jour, posée directement sur sa série de bases.
  await page.evaluate(() => {
    const d = new Date(Date.now() - 4 * 3600e3);
    const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const r = (ja, kana) => [{ ja, kana }];
    const phrases = [
      { id: 'kihon.na.0', fr: 'C’est une ville calme.', reponses: r('静かな町だ', 'しずかなまちだ'), kata: '', regle: 'na' },
      { id: 'kihon.na.2', fr: 'C’est une appli pratique.', reponses: r('便利なアプリだ', 'べんりなアプリだ'), kata: '', regle: 'na' },
      { id: 'kihon.ni.0', fr: 'Je prends le train.', reponses: r('電車に乗る', 'でんしゃにのる'), kata: '', regle: 'ni' },
      { id: 'kihon.na.3', fr: 'C’est quelqu’un d’important.', reponses: r('大切な人だ', 'たいせつなひとだ'), kata: '', regle: 'na' },
    ];
    const seance = {
      jour,
      focus: '',
      file: [{ type: 'rafale', phrases, kihon: { cible: 'na' } }],
      i: 0,
      bilan: { exercices: 0, justes: 0, reflexes: 0 },
      gagnes: [],
      serie: 0,
      meilleure: 0,
      forceAvant: 0,
    };
    localStorage.setItem('keiko.seance', JSON.stringify(seance));
  });
  await page.goto(url('keiko'));
  await page.waitForSelector('.kihon-pret');
  await page.waitForTimeout(300);
  await cap('3-base');
  await page.click('.kihon-pret .principal');
  for (const dit of ['静かな町だ', '便利アプリだ', '電車に乗る', '大切な人だ']) {
    await page.waitForSelector('.rafale-tir .champ');
    await page.waitForTimeout(80);
    await page.fill('.rafale-tir .champ', dit);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(120);
  }
  await page.waitForSelector('.rafale-bilan');
  attendu((await page.$$('.v-juste')).length === 3, 'trois justes sur place');
  attendu((await page.$$('.kihon-rappel')).length === 1, 'la règle est rappelée sous la faute');
  await page.click('.rafale-bilan .petites-actions button:nth-child(2)');
  await cap('4-bilan', true);
  await page.click('.rafale-bilan > .principal');
  await page.waitForSelector('.rafale', { state: 'detached' });
  await page.waitForTimeout(200);
  const garde = await page.evaluate(async () => {
    const db = await new Promise((ok) => (indexedDB.open('keiko', 1).onsuccess = (e) => ok(e.target.result)));
    const lire = (m, k) => new Promise((ok) => (db.transaction(m).objectStore(m).get(k).onsuccess = (e) => ok(e.target.result)));
    return { na: await lire('cartes', 'kihon:na'), fautes: await lire('reglages', 'fautes') };
  });
  attendu(garde.na.nets.length === 2, `une bonne journée de plus (${JSON.stringify(garde.na.nets)})`);
  attendu(garde.fautes.length === 5 && garde.fautes[4].ex === 'kihon.na.2', 'la faute va au carnet');
  await ctx.close();
}
await navigateur.close();
await serveur.close();
console.log(erreurs.length ? erreurs.join('\n') : 'Retour et bases : tout est bon.');
process.exit(erreurs.length ? 1 : 0);
