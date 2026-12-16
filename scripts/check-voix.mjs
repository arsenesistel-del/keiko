// Les voix naturelles : réglages (liste ElevenLabs simulée) et appel /voix depuis le 組手.
// CHROME=/opt/pw-browsers/chromium node scripts/check-voix.mjs [dossier]
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const dossier = process.argv[2] ?? 'captures/voix';
await mkdir(dossier, { recursive: true });
const serveur = await preview({ preview: { port: 4176, strictPort: true } });
const navigateur = await lancer();
const ctx = await navigateur.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
await ctx.addInitScript(() => {
  localStorage.setItem('keiko.familier.etapeVue', '9');
  localStorage.setItem('keiko.phrase', 'une longue phrase');
});
const demandes = [];
await ctx.route(
  (u) => u.hostname.endsWith('workers.dev'),
  async (route) => {
    const u = new URL(route.request().url());
    if (u.pathname === '/voix/liste')
      return route.fulfill({
        json: {
          voix: [
            { id: 'yukiyukiyuki', nom: 'Yuki', genre: 'female', langue: 'ja' },
            { id: 'kenjikenjike', nom: 'Kenji', genre: 'male', accent: 'japanese' },
            { id: 'sarahsarahsa', nom: 'Sarah', genre: 'female', accent: 'american' },
          ],
          utilise: 1234,
          plafond: 100000,
        },
      });
    if (u.pathname === '/voix') {
      demandes.push(route.request().postDataJSON());
      return route.fulfill({ status: 502, json: { erreur: 'voix' } });
    }
    if (u.pathname === '/etat') return route.fulfill({ json: { reclame: true, ok: true, depense: 0.1, plafond: 5 } });
    return route.fulfill({ status: 404, json: {} });
  },
);
const page = await ctx.newPage();
const erreurs = [];
page.on('pageerror', (e) => erreurs.push(e.message));
await page.goto('http://localhost:4176/?ambiance=jour#/reglages', { waitUntil: 'networkidle' });
await page.waitForSelector('text=Voix naturelles');
await page.locator('text=Voix naturelles').scrollIntoViewIfNeeded();
await page.screenshot({ path: `${dossier}/reglages-voix.png` });
const actives = await page.$$eval('[aria-label^="Voix de"] .voix-choix.actif', (b) => b.map((x) => x.textContent));
if (actives.join() !== 'Yuki,Kenji') throw new Error(`voix par défaut : ${actives}`);
await page.click('[aria-label="Voix de Haruto"] >> text=Sarah');
await page.waitForTimeout(300);
if (!demandes.some((d) => d.voix === 'sarahsarahsa')) throw new Error('pas de demande /voix');
if (erreurs.length) throw new Error(erreurs.join('\n'));
console.log('voix : ok', demandes.length, 'demande(s)');
await navigateur.close();
serveur.httpServer.close();
