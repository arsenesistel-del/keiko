// Vérification dans Chrome sans écran : construit dist/, le sert, ouvre l'appli
// en largeur téléphone (390 px) et PC, jour et soir, et enregistre des captures dans captures/.
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4173, strictPort: true } });
const base = 'http://localhost:4173/';
await mkdir('captures', { recursive: true });

const navigateur = await lancer();
const erreurs = [];
const formats = { telephone: { width: 390, height: 844 }, pc: { width: 1280, height: 800 } };

for (const [nom, taille] of Object.entries(formats)) {
  for (const ambiance of ['jour', 'soir']) {
    const page = await navigateur.newPage({ viewport: taille, deviceScaleFactor: 2 });
    page.on('pageerror', (e) => erreurs.push(`${nom}/${ambiance} : ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && erreurs.push(`${nom}/${ambiance} : ${m.text()}`));
    await page.goto(`${base}?ambiance=${ambiance}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.titre');
    const attr = await page.evaluate(() => document.documentElement.dataset.ambiance);
    if (attr !== ambiance) erreurs.push(`${nom}/${ambiance} : ambiance lue ${attr}`);
    await page.screenshot({ path: `captures/${nom}-${ambiance}.png` });
    await page.close();
  }
}

// Le manifeste et le service worker existent.
const page = await navigateur.newPage();
await page.goto(base, { waitUntil: 'networkidle' });
const manifeste = await page.evaluate(async () => (await fetch('./manifest.webmanifest')).json());
if (manifeste.name !== '稽古 Keiko') erreurs.push('manifeste illisible');
const sw = await page.evaluate(async () => !!(await navigator.serviceWorker.ready.then((r) => r.active)));
if (!sw) erreurs.push('service worker inactif');

await navigateur.close();
serveur.httpServer.close();

if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('UI OK : captures dans captures/');
