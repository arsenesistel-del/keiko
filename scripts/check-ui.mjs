// Vérification dans Chrome sans écran : sert dist/, ouvre l'appli en largeur téléphone (390 px)
// et PC, jour et soir, importe un .apkg d'essai, fait une séance au clavier et enregistre
// des captures dans captures/.
import { mkdir, writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { apkgEssai, PHRASES_ESSAI } from './apkg-essai.mjs';
import { lancer } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4173, strictPort: true } });
const base = 'http://localhost:4173/';
await mkdir('captures', { recursive: true });
await writeFile('captures/essai.apkg', apkgEssai);

const navigateur = await lancer();
const erreurs = [];
const verifier = (cond, msg) => cond || erreurs.push(msg);
const formats = { telephone: { width: 390, height: 844 }, pc: { width: 1280, height: 800 } };

for (const [nom, taille] of Object.entries(formats)) {
  for (const ambiance of ['jour', 'soir']) {
    const ctx = await navigateur.newContext({ viewport: taille, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const ici = `${nom}/${ambiance}`;
    page.on('pageerror', (e) => erreurs.push(`${ici} : ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && erreurs.push(`${ici} : ${m.text()}`));
    const cap = (n) => page.screenshot({ path: `captures/${nom}-${ambiance}-${n}.png` });

    await page.goto(`${base}?ambiance=${ambiance}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.titre');
    verifier((await page.evaluate(() => document.documentElement.dataset.ambiance)) === ambiance, `${ici} : ambiance`);
    await cap('1-vide');

    // Import.
    await page.click('text=Importer mon Anki');
    await page.setInputFiles('input[type=file]', 'captures/essai.apkg');
    await page.waitForSelector('text=phrases dans Keiko', { timeout: 15000 });
    const importees = await page.textContent('.grand b');
    verifier(Number(importees) === PHRASES_ESSAI, `${ici} : ${importees} phrases importées au lieu de ${PHRASES_ESSAI}`);
    await page.click('text=Retour au hub');

    // Hub rempli, Anki coché.
    await page.click('.coche >> text=Anki');
    await page.waitForSelector('.lancer >> text=cartes au clavier');
    await page.waitForTimeout(700); // fin de l'animation de l'anneau
    await cap('2-hub');

    // Séance : une réponse fausse, puis on sèche ou on répond juste jusqu'au bout.
    await page.click('.lancer');
    await page.waitForSelector('.champ');
    await page.click('text=Indice');
    await cap('3-question');
    await page.fill('.champ', 'まちがい');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.verdict.faux');
    await cap('4-faux');
    await page.keyboard.press('Enter');

    let tours = 0;
    while ((await page.$('.champ')) && tours++ < 30) {
      // Répond juste en lisant la solution : on sèche, on note la cible, on repasse plus tard.
      await page.click('text=Je sèche');
      await page.waitForSelector('.verdict');
      if (tours === 2) await cap('5-solution');
      await page.click('text=Suivante');
    }
    await page.waitForSelector('text=du premier coup');
    await cap('6-fin');
    await page.click('text=Retour au hub');
    await page.waitForSelector('.anneau');
    await page.waitForTimeout(700);
    const progres = await page.textContent('.anneau-texte small');
    verifier(progres?.startsWith('10 /'), `${ici} : anneau à « ${progres} » après une séance`);
    await cap('7-hub-apres');
    await ctx.close();
  }
}

// Juste : une carte réussie au clavier, en kana.
{
  const ctx = await navigateur.newContext({ viewport: formats.telephone, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(`${base}?ambiance=jour`, { waitUntil: 'networkidle' });
  await page.click('text=Importer mon Anki');
  await page.setInputFiles('input[type=file]', 'captures/essai.apkg');
  await page.waitForSelector('text=phrases dans Keiko');
  await page.click('text=Retour au hub');
  await page.click('.lancer');
  await page.waitForSelector('.champ');
  // Retrouve la réponse attendue depuis la base de l'appli.
  const reponse = await page.evaluate(async () => {
    const phrase = document.querySelector('.phrase')?.textContent ?? '';
    const db = await new Promise((ok) => (indexedDB.open('keiko').onsuccess = (e) => ok(e.target.result)));
    const ps = await new Promise((ok) => (db.transaction('phrases').objectStore('phrases').getAll().onsuccess = (e) => ok(e.target.result)));
    const p = ps.find((p) => phrase.startsWith(p.segments[0].cible ? '' : p.segments[0].ja));
    return p.segments.filter((s) => s.cible).map((s) => s.kana).join(' ');
  });
  await page.fill('.champ', reponse);
  await page.keyboard.press('Enter');
  await page.waitForSelector('.verdict');
  verifier(await page.$('.verdict.juste'), `réponse juste en kana refusée : ${reponse}`);
  await page.screenshot({ path: 'captures/telephone-jour-8-juste.png' });
  await ctx.close();
}

// Le manifeste et le service worker existent.
const page = await navigateur.newPage();
await page.goto(base, { waitUntil: 'networkidle' });
const manifeste = await page.evaluate(async () => (await fetch('./manifest.webmanifest')).json());
verifier(manifeste.name === '稽古 Keiko', 'manifeste illisible');
const sw = await page.evaluate(async () => !!(await navigator.serviceWorker.ready.then((r) => r.active)));
verifier(sw, 'service worker inactif');

await navigateur.close();
serveur.httpServer.close();

if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('UI OK : captures dans captures/');
