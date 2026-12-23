// Micro par Soniox : clé temporaire demandée au serveur, son envoyé en direct, texte affiché,
// Annuler/Envoyer ; puis Soniox en panne (pas de clé) : Chrome prend le relais.
// CHROME=/opt/pw-browsers/chromium node scripts/check-micro.mjs  (après npm run build)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';

const serveur = await preview({ preview: { port: 4176, strictPort: true } });
const base = 'http://localhost:4176/';
await mkdir('captures/micro', { recursive: true });
const navigateur = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'],
});
const erreurs = [];
const verifier = (ok, m) => ok || erreurs.push(m);
const taille = { width: 390, height: 844 };

async function contexte(cle) {
  const ctx = await navigateur.newContext({
    viewport: taille,
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    permissions: ['microphone'],
  });
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.familier.etapeVue', '9');
    localStorage.setItem('keiko.mode', 'oral');
    localStorage.setItem('keiko.phrase', 'une longue phrase');
    window.chromeEcoute = 0;
    window.ouvertures = 0;
    const gum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = (c) => (window.ouvertures++, gum(c));
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() {
        window.chromeEcoute++;
        setTimeout(() => this.onstart?.(), 10);
      }
      abort() {}
    };
  });
  const demandes = [];
  await ctx.route(
    (u) => u.hostname.endsWith('workers.dev'),
    (r) => {
      const u = new URL(r.request().url());
      demandes.push(u.pathname);
      if (r.request().method() === 'OPTIONS')
        return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
      const h = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      if (u.pathname === '/micro/cle')
        return cle
          ? r.fulfill({
              status: 200,
              headers: h,
              body: JSON.stringify({ cle: 'snx_temp_essai', expire: new Date(Date.now() + 600_000).toISOString() }),
            })
          : r.fulfill({ status: 503, headers: h, body: JSON.stringify({ erreur: 'sans-transcription' }) });
      return r.fulfill({ status: 404, headers: h, body: '{}' });
    },
  );
  return { ctx, demandes };
}

// 1. Soniox : config, son en direct, texte en cours puis définitif, Annuler, Envoyer.
{
  const { ctx, demandes } = await contexte(true);
  const vu = { config: null, octets: 0, connexions: 0, fin: false, tailles: [] };
  await ctx.routeWebSocket(/stt-rt\.soniox\.com/, (ws) => {
    vu.connexions++;
    let envoye = false;
    ws.onMessage((m) => {
      if (typeof m === 'string') {
        if (m === '') vu.fin = true;
        else vu.config = JSON.parse(m);
        return;
      }
      vu.octets += m.length;
      vu.tailles.push(m.length);
      if (!envoye && vu.octets > 16000) {
        envoye = true;
        ws.send(
          JSON.stringify({
            tokens: [
              { text: 'もっと', is_final: true },
              { text: '早く', is_final: false },
            ],
          }),
        );
        setTimeout(
          () =>
            ws.send(
              JSON.stringify({
                tokens: [
                  { text: '、早く 出れば', is_final: true },
                  { text: 'よかった。', is_final: true },
                  { text: '<end>', is_final: true },
                ],
              }),
            ),
          150,
        );
      }
    });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`soniox : ${e.message}`));
  await page.goto(`${base}?ambiance=soir#/keiko/bayokatta`, { waitUntil: 'networkidle' });
  await page.click("text=C'est parti");
  await page.click('button.parler');
  await page.waitForSelector('.micro-actions');
  // Le bip du faux micro de Chrome : le début de la voix est repéré au son, avant tout texte.
  const voix = await page.waitForFunction(() => window.keikoMicro.debutVoix, null, { timeout: 5000 }).catch(() => null);
  verifier(!!voix, 'soniox : début de la voix non repéré au son');
  await page
    .waitForFunction(() => document.querySelector('.ecoute-texte')?.textContent?.includes('もっと'), null, { timeout: 15000 })
    .catch(() => {});
  await page.screenshot({ path: 'captures/micro/1-soniox-en-cours.png' });
  await page
    .waitForFunction(() => document.querySelector('.ecoute-texte')?.textContent?.includes('よかった'), null, { timeout: 5000 })
    .catch(() => {});
  const texte = await page.textContent('.ecoute-texte');
  verifier(texte.includes('もっと早く出ればよかった'), `soniox : texte affiché « ${texte} »`);
  verifier(!texte.includes('<end>'), 'soniox : jeton <end> affiché');
  verifier(demandes.includes('/micro/cle'), 'soniox : pas de clé demandée au serveur');
  verifier(
    vu.config?.model && vu.config.audio_format === 'pcm_s16le' && vu.config.sample_rate === 16000,
    `soniox : config ${JSON.stringify(vu.config)}`,
  );
  verifier(!JSON.stringify(vu.config ?? {}).includes('snx_temp'), 'soniox : clé dans le message de départ');
  verifier(vu.config?.language_hints?.includes('fr') && vu.config.language_hints.includes('ja'), 'soniox : pas de japonais + français');
  verifier(vu.config?.context?.terms?.includes('リホ'), `soniox : pas de noms propres dans le contexte ${JSON.stringify(vu.config?.context)}`);
  // Annuler : connexion fermée, texte oublié.
  await page.click('text=Annuler');
  await page.waitForSelector('button.parler');
  verifier(vu.fin, 'soniox : fin du flux non signalée à Annuler');
  verifier(!(await page.textContent('.ecoute-texte').catch(() => '')).includes('もっと'), 'soniox : Annuler a gardé le texte');
  // Nouveau Parler : nouvelle connexion, puis Envoyer.
  await page.click('button.parler');
  await page
    .waitForFunction(() => document.querySelector('.ecoute-texte')?.textContent?.includes('よかった'), null, { timeout: 15000 })
    .catch(() => {});
  verifier(vu.connexions === 2, `soniox : ${vu.connexions} connexions au lieu de 2`);
  verifier(
    (await page.evaluate(() => window.ouvertures)) === 1,
    `soniox : micro rouvert à chaque Parler (${await page.evaluate(() => window.ouvertures)})`,
  );
  const pleins = vu.tailles.filter((t) => t === 3200).length;
  verifier(pleins >= vu.tailles.length - 2, `soniox : son envoyé en petits morceaux (${vu.tailles.slice(0, 8).join(', ')})`);
  verifier(!(await page.textContent('.ecoute-texte')).match(/[、。]/), `soniox : ponctuation affichée (${await page.textContent('.ecoute-texte')})`);
  await page.click('text=Envoyer');
  await page.waitForSelector('.verdict', { timeout: 30000 });
  verifier(await page.$('.verdict.juste'), 'soniox : bonne phrase comptée fausse');
  verifier((await page.evaluate(() => window.chromeEcoute)) === 0, 'soniox : Chrome a écouté aussi');
  await page.screenshot({ path: 'captures/micro/2-soniox-verdict.png' });
  await page.goto(`${base}?ambiance=soir#/carnet`, { waitUntil: 'networkidle' }).catch(() => {});
  await page.goto(`${base}?ambiance=soir#/reglages`, { waitUntil: 'networkidle' });
  const journal = await page.$('.journal-micro');
  verifier(journal, 'soniox : pas de journal du micro dans les réglages');
  if (journal) {
    await page.click('.journal-micro summary');
    await journal.screenshot({ path: 'captures/micro/3-journal.png' });
  }
  await ctx.close();
}

// 2. Pas de clé Soniox : Chrome prend le relais sans rien dire de plus.
{
  const { ctx } = await contexte(false);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`secours : ${e.message}`));
  await page.goto(`${base}?ambiance=soir#/keiko/bayokatta`, { waitUntil: 'networkidle' });
  await page.click("text=C'est parti");
  await page.click('button.parler');
  await page.waitForFunction(() => window.chromeEcoute > 0, null, { timeout: 15000 }).catch(() => {});
  verifier((await page.evaluate(() => window.chromeEcoute)) > 0, 'secours : Chrome pas lancé');
  await page.waitForTimeout(200);
  await page.evaluate(() => window.keikoMicro.injecter('もっと早く出ればよかった'));
  await page.click('text=Envoyer');
  await page.waitForSelector('.verdict', { timeout: 30000 });
  verifier(await page.$('.verdict.juste'), 'secours : bonne phrase comptée fausse');
  await ctx.close();
}

await navigateur.close();
await serveur.close();
if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('micro : Soniox et secours Chrome vérifiés');
