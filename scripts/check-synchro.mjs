// La synchro ne doit jamais effacer ce qui se passe pendant qu'elle attend le serveur : des phrases
// ajoutées par un lien juste après l'ouverture, une leçon finie juste après être revenu dans l'appli.
// CHROME=/opt/pw-browsers/chromium node scripts/check-synchro.mjs   (après npm run build)
import { deflateSync } from 'fflate';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4189, strictPort: true } });
const base = 'http://localhost:4189/';
const navigateur = await lancer();
const erreurs = [];
const attendu = (v, quoi) => v || erreurs.push(`échec : ${quoi}`);
const phrase = (n) => ({ ja: `例文${n}です`, kana: `れいぶん${n}です`, fr: `Phrase ${n}`, variantes: [] });
const lien = Buffer.from(deflateSync(new TextEncoder().encode(JSON.stringify({ le: '2026-12-20', phrases: [phrase(1), phrase(2)] })))).toString(
  'base64url',
);

/** Un serveur lent : chaque lecture de la copie commune attend `retenue`. */
async function ouvrir() {
  const ctx = await navigateur.newContext({ viewport: { width: 384, height: 700 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  const s = { copie: null, lectures: 0, ecritures: 0, liberer: () => {} };
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.phrase', 'phrase secrete');
    localStorage.setItem('keiko.mode', 'ecrit');
    localStorage.setItem('keiko.voix.naturelle', 'non');
    localStorage.setItem('keiko.familier.etapeVue', '9');
  });
  await ctx.route(
    (u) => u.hostname.endsWith('workers.dev'),
    async (r) => {
      if (new URL(r.request().url()).pathname !== '/sauvegarde') return r.fulfill({ status: 404, body: '' });
      if (r.request().method() === 'GET') {
        s.lectures++;
        const copie = s.copie;
        await new Promise((ok) => (s.liberer = ok));
        return r.fulfill({ json: copie });
      }
      s.ecritures++;
      s.copie = r.request().postDataJSON();
      return r.fulfill({ json: { ok: true } });
    },
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(e.message));
  const attendre = async (f, quoi) => {
    for (let k = 0; k < 60; k++) {
      if (await f()) return;
      await page.waitForTimeout(50);
    }
    erreurs.push(`jamais arrivé : ${quoi}`);
  };
  const lire = (magasin, cle) =>
    page.evaluate(
      async ([m, k]) => {
        const db = await new Promise((ok) => (indexedDB.open('keiko', 1).onsuccess = (e) => ok(e.target.result)));
        return new Promise((ok) => (db.transaction(m).objectStore(m).get(k).onsuccess = (e) => ok(e.target.result)));
      },
      [magasin, cle],
    );
  return { ctx, page, s, attendre, lire };
}

const jour = () => {
  const d = new Date(Date.now() - 4 * 3600e3);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// 1. Le lien s'ouvre, la synchro du démarrage attend encore, il ajoute les phrases.
{
  const { ctx, page, s, attendre, lire } = await ouvrir();
  await page.goto(`${base}#/redites/${lien}`);
  await page.waitForSelector('.redites-page > .principal');
  await attendre(() => s.lectures === 1, 'la première synchro');
  await page.click('.redites-page > .principal');
  await page.waitForSelector('.redite-pied');
  s.liberer();
  await attendre(() => s.ecritures >= 1, 'l’écriture de la première synchro');
  await page.waitForTimeout(250);
  attendu((await lire('reglages', 'redites'))?.length === 2, 'les phrases ajoutées pendant la synchro restent sur l’appareil');
  // Une seconde synchro, demandée pendant la première, part toute seule avec les phrases.
  await attendre(() => s.lectures >= 2, 'la seconde synchro');
  s.liberer();
  await attendre(() => s.copie?.redites?.length === 2, 'les phrases sur la copie commune');
  await ctx.close();
}

// 2. La leçon se finit pendant qu'une synchro attend.
{
  const { ctx, page, s, attendre, lire } = await ouvrir();
  // La copie commune connaît déjà le début de la journée.
  s.copie = { version: 1, cartes: {}, fautes: [], journal: { [jour()]: { cartes: 5, justes: 3, nouvelles: 0, caracteres: 0 } } };
  await page.addInitScript((j) => {
    if (sessionStorage.getItem('seme')) return;
    sessionStorage.setItem('seme', '1');
    const vide = { focus: '', i: 0, bilan: { exercices: 0, justes: 0, reflexes: 0 }, gagnes: [], serie: 0, meilleure: 0, forceAvant: 0 };
    localStorage.setItem('keiko.seance', JSON.stringify({ jour: j, file: [{ type: 'formes', tirs: [{ forme: 'ba', verbe: 'nomu' }] }], ...vide }));
  }, jour());
  await page.goto(`${base}#/keiko`);
  await page.click('.formes-pret .principal');
  await attendre(() => s.lectures === 1, 'la première synchro');
  await page.fill('.formes-tir .champ', '水を飲めば');
  await page.keyboard.press('Enter');
  await page.click('.formes-bilan > .principal');
  await page.waitForSelector('.lecon-finie');
  s.liberer();
  await attendre(() => s.ecritures >= 1, 'l’écriture de la synchro');
  await page.waitForTimeout(250);
  const j = await lire('journal', jour());
  attendu(j?.lecon === true && j.formes === 1 && j.cartes === 5, `la leçon finie pendant la synchro reste comptée (${JSON.stringify(j)})`);
  await ctx.close();
}

// 3. Le lien ouvert dans un navigateur vierge le dit ; dans le bon, on peut le coller.
{
  const ctx = await navigateur.newContext({ viewport: { width: 384, height: 700 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`${base}#/redites/${lien}`);
  attendu(await page.waitForSelector('text=Tes leçons ne sont pas ici'), 'le navigateur vierge prévient');
  await page.screenshot({ path: 'captures/synchro-vierge.png' });
  await page.evaluate(() => localStorage.setItem('keiko.phrase', 'phrase secrete'));
  await page.goto(`${base}#/redites`);
  await page.click('text=Coller un lien');
  await page.fill('.redites-coller .champ', `${base}#/redites/${lien}`);
  attendu(await page.waitForSelector('text=Ajouter à mes leçons'), 'le lien collé s’ouvre');
  await ctx.close();
}

await navigateur.close();
serveur.httpServer.close();
if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('synchro : rien ne se perd pendant l’attente');
process.exit(0);
