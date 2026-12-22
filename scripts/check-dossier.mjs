// Le dossier du cours (準備) : l'accueil, les cinq étapes au micro simulé, la feuille de poche,
// avec un serveur simulé. La date est fixée à la semaine du cours. Captures dans captures/dossier.
// CHROME=/opt/pw-browsers/chromium node scripts/check-dossier.mjs [dossier]   (après npm run build)
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const dossier = process.argv[2] ?? 'captures/dossier';
await mkdir(dossier, { recursive: true });
const serveur = await preview({ preview: { port: 4186, strictPort: true } });
const base = 'http://localhost:4186/';
const navigateur = await lancer({ dossier: true });
const erreurs = [];
const verifier = (ok, m) => ok || erreurs.push(m);
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

const FORMATS = [
  ['telephone-jour', { width: 384, height: 832 }, 'jour', true],
  ['telephone-soir', { width: 384, height: 700 }, 'soir', true],
  ['pc-jour', { width: 1280, height: 800 }, 'jour', false],
];

// Les trois formats en même temps : chacun a son navigateur isolé.
async function parcourir([nom, viewport, amb, ia]) {
  const ctx = await navigateur.newContext({ viewport, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript((ia) => {
    localStorage.setItem('keiko.familier.etapeVue', '9');
    localStorage.setItem('keiko.micro', 'chrome');
    localStorage.setItem('keiko.voix.naturelle', 'non');
    if (ia) localStorage.setItem('keiko.phrase', 'une longue phrase');
    if (!localStorage.getItem('keiko.mode')) localStorage.setItem('keiko.mode', ia ? 'oral' : 'ecrit');
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() {
        setTimeout(() => this.onstart?.(), 10);
      }
      abort() {}
      stop() {}
    };
  }, ia);
  const demandes = [];
  await ctx.route(
    (u) => u.hostname.endsWith('workers.dev'),
    (route) => {
      const req = route.request();
      const chemin = new URL(req.url()).pathname;
      const json = (corps) => route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(corps) });
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      demandes.push(chemin);
      if (chemin === '/article')
        return json({
          titre: 'x',
          url: 'https://meikasensei.com/intermediate/japanese-new-years-eve-2/',
          paragraphes: ['ここに記事の一段落目が入ります。大晦日の話です。', 'ここに二段落目が入ります。'],
          resume_fr: '',
          vocabulaire: [],
          phrases_cles: [],
          structures: [],
          questions: [],
        });
      if (chemin === '/juger')
        return json({ verdict: 'presque', correction: 'もっと早く予約すればよかったです', explication: 'する devient すれば.', structure: true, categorie: 'conjugaison' });
      if (chemin === '/journal')
        return json({
          version_naturelle: 'たいてい友達の家に集まります。チーズをよく食べます。今年はまだ決めていません。',
          corrections: [{ donne: '友達の家を集まります', correction: '友達の家に集まります', remarque: '集まる prend に.', categorie: 'particule' }],
          commentaire: 'Trois réponses courtes et claires.',
        });
      if (chemin === '/sauvegarde') return json(null);
      return json({ reclame: true, ok: true, depense: 0, plafond: 5 });
    },
  );
  const page = await ctx.newPage();
  page.setDefaultTimeout(12_000);
  page.on('pageerror', (e) => erreurs.push(`${nom} : ${e.message}`));
  await page.clock.setSystemTime(new Date('2026-12-23T18:30:00'));
  const cap = async (n, fullPage) => {
    await page.waitForTimeout(250);
    verifier((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${nom} ${n} : déborde en largeur`);
    await page.screenshot({ path: `${dossier}/${nom}-${n}.png`, fullPage: !!fullPage });
  };
  const url = (h) => `${base}?ambiance=${amb}#/${h}`;
  const oral = ia;
  /** Donne une réponse : au micro simulé, ou au clavier. */
  const repondre = async (texte) => {
    if (oral) {
      await page.click('.dossier-carte .parler.principal');
      await page.waitForTimeout(60);
      await page.evaluate((x) => window.keikoMicro.injecter(x), texte);
      await page.click('.dossier-carte .micro-actions .principal');
    } else {
      await page.fill('.dossier-carte .saisie .champ, .dossier-carte .saisie textarea', texte);
      await page.click('.dossier-carte .saisie .principal');
    }
  };

  await page.goto(url(''), { waitUntil: 'networkidle' });
  await page.waitForSelector('.carte-dossier');
  verifier((await page.textContent('.carte-dossier')).includes('Cours dans 3 jours'), `${nom} : jours avant le cours`);
  await page.locator('.carte-dossier').scrollIntoViewIfNeeded();
  await cap('0-accueil');
  if (ia) verifier(demandes.filter((x) => x === '/article').length === 1, `${nom} : le texte demandé une fois (${demandes.filter((x) => x === '/article').length})`);
  await page.click('.carte-dossier-tete');
  await page.waitForSelector('.dossier-etapes');
  await cap('1-sommaire');

  // Étape 1 : une phrase juste, une passée, puis on quitte et on reprend.
  await page.click('.dossier-pied .lancer');
  await page.waitForSelector('.dossier-dire');
  await cap('2-dire');
  await repondre('大掃除をします');
  await page.waitForSelector('.dossier-verdict.v-juste', { timeout: 20000 });
  await cap('3-juste');
  await page.click('.dossier-suite');
  await page.click('.dossier-carte .petites-actions button:nth-child(2)');
  await page.waitForSelector('.dossier-verdict.v-faux');
  await cap('4-je-seche');
  await page.click('.dossier-suite');
  await page.waitForTimeout(100);
  const avant = await page.textContent('.dossier-fr');
  await page.click('.barre .fermer');
  await page.waitForSelector('.dossier-etapes');
  await page.click('.dossier-pied .lancer');
  await page.waitForSelector('.dossier-fr');
  verifier((await page.textContent('.dossier-fr')) === avant, `${nom} : l’étape ne reprend pas où on l’a laissée`);

  /** Va au bout de l'étape, en photographiant ce qui est neuf. */
  const vus = new Set();
  const derouler = async (etape) => {
    for (let tours = 0; tours < 120; tours++) {
      await page.waitForSelector('.dossier-carte, .dossier-fin');
      if (await page.$('.dossier-fin')) return;
      if (await page.$('.dossier-regle')) {
        if (!vus.has('regle')) vus.add('regle') && (await cap('5-tournure'));
        await page.click('.dossier-suite');
      } else if (await page.$('.dossier-idee')) {
        if (!vus.has('idee')) vus.add('idee') && (await cap('6-idee'));
        await page.click('.dossier-suite');
      } else if (await page.$('.dossier-echange')) {
        await page.waitForSelector('.dossier-suite:not([disabled])');
        if (!vus.has('echange')) vus.add('echange') && (await cap('9-echange', true));
        await page.click('.dossier-suite');
      } else if (await page.$('.dossier-question')) {
        if (etape === 'conversation' && !vus.has('question')) {
          vus.add('question');
          await page.click('.dossier-reecoute button:nth-child(2)');
          for (let k = 0; k < 3; k++) await page.click('.dossier-aide');
          await cap('8-question', true);
          await repondre('je sais pas du tout');
          await page.waitForSelector('.dossier-ja');
          await cap('8b-francais');
        }
        const n = await page.textContent('.dossier-question');
        await repondre('友達の家を集まります');
        await page.waitForFunction((x) => document.querySelector('.dossier-question')?.textContent !== x, n);
      } else {
        const morceau = await page.$('.dossier-pile');
        if (morceau && !vus.has('morceau') && (await page.$('.dossier-pile .fait'))) {
          vus.add('morceau');
          await cap('7-morceau');
        }
        if (etape === 'tournures' && ia && !vus.has('presque')) {
          vus.add('presque');
          await repondre('よやくするばよかったです');
          await page.waitForSelector('.dossier-verdict.v-presque');
          await cap('5b-presque');
        } else await page.click('.dossier-carte .petites-actions button:nth-child(2)');
        await page.waitForSelector('.dossier-suite');
        await page.click('.dossier-suite');
      }
      await page.waitForTimeout(20);
    }
    erreurs.push(`${nom} : l’étape ${etape} ne finit pas`);
  };
  for (const etape of ['texte', 'tournures', 'idees', 'conversation', 'jour']) {
    await page.goto(url(`dossier/${etape}`), { waitUntil: 'networkidle' });
    await derouler(etape);
    if (etape === 'texte') await cap('10-fin-etape');
  }
  await page.goto(url('dossier'), { waitUntil: 'networkidle' });
  await page.waitForSelector('.dossier-etapes');
  verifier((await page.$$('.dossier-etapes .faite')).length === 5, `${nom} : cinq étapes faites`);
  await page.goto(url('dossier/feuille'), { waitUntil: 'networkidle' });
  await page.waitForSelector('.dossier-feuille .carte');
  if (ia) verifier((await page.textContent('.dossier-feuille')).includes('Mes réponses'), `${nom} : ses réponses sur la feuille`);
  await cap('11-feuille', true);
  await page.goto(url('article/raconter'), { waitUntil: 'networkidle' });
  await page.waitForSelector('.recit .trame');
  await page.goto(url('article'), { waitUntil: 'networkidle' });
  await page.waitForSelector(ia ? '.texte-article' : '.texte-attendu');
  await cap('12-article');
  // Le jour du cours : la feuille de poche est sur l'accueil.
  await page.clock.setSystemTime(new Date('2026-12-26T10:00:00'));
  await page.goto(url(''), { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  verifier((await page.textContent('.carte-dossier')).includes('Feuille de poche'), `${nom} : la feuille le jour du cours`);
  await page.locator('.carte-dossier').scrollIntoViewIfNeeded();
  await cap('13-jour-du-cours');
  await ctx.close();
}
for (const r of await Promise.allSettled(FORMATS.map(parcourir))) if (r.status === 'rejected') erreurs.push(String(r.reason?.stack ?? r.reason));
await navigateur.close();
serveur.httpServer.close();
if (erreurs.length) {
  console.log(erreurs.join('\n'));
  process.exit(1);
}
console.log(`dossier : ok, captures dans ${dossier}`);
process.exit(0);
