// 活用 L'échauffement : dans la leçon au micro simulé (la forme juste enchaîne toute seule, la
// ratée montre sa règle et revient), puis seul au clavier depuis « Ton retour ».
// CHROME=/opt/pw-browsers/chromium node scripts/check-formes.mjs   (après npm run build)
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4185, strictPort: true } });
const base = 'http://localhost:4185/';
await mkdir('captures/formes', { recursive: true });
const navigateur = await lancer();
const erreurs = [];
const attendu = (v, quoi) => v || erreurs.push(`échec : ${quoi}`);

const TIRS = [
  ['ba', 'nomu', '水を飲めば'],
  ['te', 'taberu', 'あの、朝ご飯を食べてください'],
  ['ba', 'deru', '部屋を出てば'],
  ['pot', 'au', '友達を会える'],
  ['ba', 'suru', '宿題をすれば'],
];

for (const [nom, viewport, amb] of [
  ['telephone-jour', { width: 384, height: 700 }, 'jour'],
  ['telephone-soir', { width: 390, height: 844 }, 'soir'],
  ['pc-jour', { width: 1360, height: 860 }, 'jour'],
]) {
  const ctx = await navigateur.newContext({ viewport, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await ctx.addInitScript((tirs) => {
    localStorage.setItem('keiko.familier.etapeVue', '9');
    localStorage.setItem('keiko.micro', 'chrome');
    localStorage.setItem('keiko.voix.naturelle', 'non');
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() {
        setTimeout(() => this.onstart?.(), 10);
      }
      abort() {}
      stop() {}
    };
    if (sessionStorage.getItem('seme')) return;
    sessionStorage.setItem('seme', '1');
    localStorage.setItem('keiko.mode', 'oral');
    const d = new Date(Date.now() - 4 * 3600e3);
    const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const file = [{ type: 'formes', tirs: tirs.map(([forme, verbe]) => ({ forme, verbe })) }];
    const vide = { focus: '', i: 0, bilan: { exercices: 0, justes: 0, reflexes: 0 }, gagnes: [], serie: 0, meilleure: 0, forceAvant: 0 };
    localStorage.setItem('keiko.seance', JSON.stringify({ jour, file, ...vide }));
  }, TIRS);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`${nom} : ${e.message}`));
  const cap = (n, fullPage) => page.screenshot({ path: `captures/formes/${nom}-${n}.png`, fullPage: !!fullPage });
  const deborde = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const dire = (t) => page.evaluate((x) => window.keikoMicro.injecter(x), t);
  await page.goto(`${base}?ambiance=${amb}#/keiko`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.formes-pret');
  await page.waitForTimeout(300);
  await cap('1-pret');
  await page.click('.formes-pret .principal');
  for (let k = 0; k < TIRS.length; k++) {
    await page.waitForSelector('.formes-tir.est-tir');
    await page.waitForTimeout(150);
    if (k === 0) await cap('2-tir');
    await dire(TIRS[k][2]);
    if (k === 2) {
      await page.waitForTimeout(150);
      attendu(await page.$('.est-tir'), `${nom} : 出てば n’est pas accepté`);
      await page.click('.formes-tir .plein-large');
      await page.waitForSelector('.est-rate');
      attendu((await page.textContent('.formes-regle')).includes('出る perd son る'), `${nom} : la règle sur ce verbe`);
      await page.waitForTimeout(200);
      await cap('4-rate');
      attendu((await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)) <= 1, `${nom} : la forme ratée tient à l’écran`);
      await page.keyboard.press('Enter');
    } else {
      await page.waitForSelector('.est-juste');
      if (k === 0) await cap('3-juste');
      if (k === 3) attendu((await page.textContent('.formes-reponse')).includes('友達に'), `${nom} : la particule est signalée`);
    }
    await page.waitForSelector('.est-juste, .est-rate', { state: 'detached' });
  }
  // 出れば revient à la fin.
  attendu((await page.textContent('.formes-fr')).includes('sortir de la chambre'), `${nom} : la forme ratée revient`);
  await dire('部屋を出れば');
  await page.waitForSelector('.formes-bilan');
  attendu((await page.textContent('.rafale-gros')).startsWith('4'), `${nom} : quatre sur cinq du premier coup`);
  await cap('5-bilan', true);
  await page.click('.formes-bilan > .principal');
  await page.waitForSelector('.formes-bilan', { state: 'detached' });
  await page.waitForTimeout(200);
  const garde = await page.evaluate(async () => {
    const db = await new Promise((ok) => (indexedDB.open('keiko', 1).onsuccess = (e) => ok(e.target.result)));
    const demander = (r) => new Promise((ok) => (r.onsuccess = () => ok(r.result)));
    return {
      ba: await demander(db.transaction('cartes').objectStore('cartes').get('forme:ba')),
      journal: await demander(db.transaction('journal').objectStore('journal').getAll()),
    };
  });
  // Trois ば, une ratée : la journée compte.
  attendu(garde.ba?.nets?.length === 1, `${nom} : une bonne journée pour ば (${JSON.stringify(garde.ba)})`);
  attendu(
    garde.journal.some((j) => j.formes === 5 && j.formesJustes === 4),
    `${nom} : le journal`,
  );

  // Seul, au clavier, depuis le retour.
  await page.evaluate(() => localStorage.setItem('keiko.mode', 'ecrit'));
  await page.goto(`${base}?ambiance=${amb}#/retour`);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.formes-grille');
  attendu((await page.$$('.formes-grille li')).length === 12, `${nom} : douze formes`);
  attendu((await deborde()) <= 0, `${nom} : le retour déborde`);
  await cap('6-retour', true);
  await page.click('text=Faire une série');
  await page.click('.formes-pret .principal');
  await page.waitForSelector('.formes-tir .champ');
  await cap('7-clavier');
  await page.fill('.formes-tir .champ', 'わからない');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.est-rate');
  await page.click('text=Je l’ai bien dite');
  await page.waitForSelector('.est-tir');
  attendu((await deborde()) <= 0, `${nom} : l’échauffement déborde`);
  await ctx.close();
}
await navigateur.close();
serveur.httpServer.close();
if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('échauffement : tout va bien (captures/formes)');
process.exit(0);
