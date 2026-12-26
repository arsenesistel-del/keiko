// 決まり et 先生の言葉 : la règle du jour au micro simulé, de l'explication à sa propre phrase jugée
// par une IA simulée ; puis un lien qui ajoute des phrases, et leur série dans la leçon.
// CHROME=/opt/pw-browsers/chromium node scripts/check-regles.mjs   (après npm run build)
import { mkdir } from 'node:fs/promises';
import { deflateSync } from 'fflate';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4188, strictPort: true } });
const base = 'http://localhost:4188/';
await mkdir('captures/regles', { recursive: true });
const navigateur = await lancer();
const erreurs = [];
const attendu = (v, quoi) => v || erreurs.push(`échec : ${quoi}`);

// La règle « compter », avec un rappel de « nai » : verbe, phrase, nombres.
const REGLE = { id: 'compter', rappel: ['nai.1', 'nai.10'] };
const RAPPEL = ['行かない', 'お肉はあまり食べないです', '肉はあまり食べません'];
const NOMBRES = ['5つ', '2人', '3つ', '8人', '8つ', '4人', '6つ'];
const phrase = (ja, kana, fr, plus = {}) => ({ ja, kana, fr, variantes: [], ...plus });
const PAQUET = {
  le: '2026-12-20',
  phrases: [
    phrase('コーヒーをよく飲みます', 'こーひーをよくのみます', 'Je bois souvent du café.', {
      question: { ja: '何をよく飲みますか', fr: 'Tu bois souvent quoi ?' },
    }),
    phrase('昨日は雨でした', 'きのうはあめでした', 'Hier, il pleuvait.'),
  ],
};
const lien = Buffer.from(deflateSync(new TextEncoder().encode(JSON.stringify(PAQUET)))).toString('base64url');

async function parcours([nom, viewport, amb]) {
  const ctx = await navigateur.newContext({ viewport, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await ctx.addInitScript((regle) => {
    localStorage.setItem('keiko.familier.etapeVue', '9');
    localStorage.setItem('keiko.micro', 'chrome');
    localStorage.setItem('keiko.voix.naturelle', 'non');
    localStorage.setItem('keiko.phrase', 'phrase secrete');
    // La voix répond tout de suite, sinon chaque nombre attendrait son secours.
    window.speechSynthesis.speak = (u) => setTimeout(() => u.onend?.(new Event('end')), 250);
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
    const vide = { focus: '', i: 0, bilan: { exercices: 0, justes: 0, reflexes: 0 }, gagnes: [], serie: 0, meilleure: 0, forceAvant: 0 };
    localStorage.setItem('keiko.seance', JSON.stringify({ jour, file: [{ type: 'regle', regle }], ...vide }));
  }, REGLE);
  let juges = 0;
  await ctx.route(
    (u) => u.hostname.endsWith('workers.dev'),
    async (r) => {
      if (new URL(r.request().url()).pathname !== '/juger') return r.fulfill({ status: 500, body: '' });
      const d = r.request().postDataJSON();
      // La relecture d'une phrase de Riho dite autrement.
      if (d.id.startsWith('redite.'))
        return r.fulfill({ json: { verdict: 'juste', correction: '', explication: '', structure: true, categorie: 'aucune' } });
      juges++;
      attendu(!d.libre && /propre vie/.test(d.idee), `${nom} : la règle est imposée, le contenu libre`);
      return r.fulfill({
        json:
          juges === 1
            ? {
                verdict: 'faux',
                correction: 'ケーキを二つ食べました。',
                explication: 'Avec つ, 2 se dit ふたつ.',
                structure: false,
                categorie: 'vocabulaire',
              }
            : { verdict: 'juste', correction: '', explication: 'Le nombre est bien juste avant le verbe.', structure: true, categorie: 'aucune' },
      });
    },
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`${nom} : ${e.message}`));
  const cap = (n, fullPage) => page.screenshot({ path: `captures/regles/${nom}-${n}.png`, fullPage: !!fullPage });
  const tient = async (quoi, hauteur = true) => {
    const [x, y] = await page.evaluate(() => [
      document.documentElement.scrollWidth - innerWidth,
      document.documentElement.scrollHeight - innerHeight,
    ]);
    attendu(x <= 0, `${nom} : ${quoi} déborde en largeur (${x})`);
    if (hauteur) attendu(y <= 1, `${nom} : ${quoi} ne tient pas à l’écran (${y})`);
  };
  const dire = async (t) => {
    // Le micro s'arme juste après l'affichage de la question.
    await page.waitForTimeout(80);
    await page.evaluate((x) => window.keikoMicro.injecter(x), t);
  };
  const lire = (cle) =>
    page.evaluate(async (k) => {
      const db = await new Promise((ok) => (indexedDB.open('keiko', 1).onsuccess = (e) => ok(e.target.result)));
      const demander = (r) => new Promise((ok) => (r.onsuccess = () => ok(r.result)));
      return demander(db.transaction('cartes').objectStore('cartes').get(k));
    }, cle);

  await page.goto(`${base}?ambiance=${amb}#/keiko`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.regle-pret');
  await cap('01-rappel');
  await page.click('.regle-pret .principal');
  await page.waitForSelector('.est-tir');
  await dire(RAPPEL[0]);
  await page.waitForSelector('.est-juste');
  await page.waitForSelector('.est-tir');
  await dire(RAPPEL[2]);
  await page.waitForSelector('.regle-pages');
  await page.waitForTimeout(150);
  for (let k = 0; k < 3; k++) {
    await cap(`02-page${k + 1}`, true);
    await tient(`la page ${k + 1}`, false);
    if (k === 1) {
      // Quitter en route : on retrouve la règle là où on l'avait laissée (au début de l'étape).
      await page.reload({ waitUntil: 'networkidle' });
      attendu(await page.waitForSelector('.regle-pages'), `${nom} : la reprise`);
      await page.click('.regle-nav .principal');
    }
    await page.click('.regle-nav .principal');
    await page.waitForTimeout(60);
  }
  await page.waitForSelector('.regle-tri');
  await cap('03-tri');
  // La première, ratée exprès : le pourquoi, puis elle revient.
  await page.click('.regle-choix button:nth-child(2)');
  attendu(await page.$('.regle-choix .mauvais'), `${nom} : le mauvais choix se voit`);
  await cap('04-tri-rate');
  await tient('le tri');
  let tours = 0;
  while (await page.$('.regle-tri')) {
    if (tours) await page.click(`.regle-choix button:nth-child(${tours > 5 ? 1 : 2})`);
    await page.click('.regle-pourquoi .principal');
    await page.waitForTimeout(40);
    tours++;
  }
  attendu(tours > 6, `${nom} : les questions ratées du tri reviennent (${tours})`);
  await page.waitForSelector('.regle-pret');
  await cap('05-dire-pret');
  await page.click('.regle-pret .principal');
  for (let k = 0; k < NOMBRES.length; k++) {
    await page.waitForSelector('.est-tir');
    await page.waitForTimeout(60);
    await dire(NOMBRES[k]);
    await page.waitForSelector('.est-juste');
    if (k === 0) {
      attendu((await page.textContent('.formes-lecture')) === 'いつつ', `${nom} : la lecture du nombre s’affiche`);
      await cap('06-dire-juste');
    }
  }
  await page.waitForSelector('.est-tir');
  await dire('4つを食べます');
  await page.waitForTimeout(100);
  attendu(await page.$('.est-tir'), `${nom} : une phrase fausse n’est pas acceptée`);
  await page.click('.formes-tir .plein-large');
  await page.waitForSelector('.est-rate');
  await cap('07-dire-rate');
  await tient('la question ratée');
  await page.click('.formes-tir .principal');
  await page.waitForSelector('.est-tir');
  await dire('4つ食べました');
  await page.waitForSelector('.regle-toi');
  await cap('08-toi');
  await page.click('.regle-voir');
  await page.click('.regle-toi .principal');
  await dire('ケーキをにつ食べました');
  await page.waitForTimeout(80);
  await cap('09-toi-dite');
  await page.click('.micro-actions .principal');
  await page.waitForSelector('.regle-verdict.faux');
  await page.waitForTimeout(150);
  await cap('10-toi-corrigee', true);
  await page.click('text=La redire');
  await dire('ケーキを二つ食べました');
  await page.waitForTimeout(80);
  await page.click('.micro-actions .principal');
  await page.waitForSelector('.regle-verdict.juste');
  await page.click('.regle-nav .principal');
  await page.click('text=Passer');
  await page.waitForSelector('.regle-bilan');
  await cap('11-bilan', true);
  await tient('le bilan', false);
  attendu((await page.textContent('.rafale-gros')).startsWith('9/10'), `${nom} : neuf sur dix (${await page.textContent('.rafale-gros')})`);
  await page.click('.regle-bilan > .principal');
  await page.waitForSelector('.regle-bilan', { state: 'detached' });
  await page.waitForTimeout(150);
  attendu((await lire('regle:nai'))?.nets?.length === 1, `${nom} : la règle d’avant gagne un jour`);
  const neuve = await lire('regle:compter');
  attendu(neuve?.fsrs?.last_review && !neuve.nets, `${nom} : la règle du jour est ouverte, sans jour gagné`);

  // Le lien.
  await page.goto(`${base}?ambiance=${amb}#/redites/${lien}`);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.redites-page');
  await cap('12-lien');
  await page.click('text=Ajouter à mes leçons');
  await page.waitForSelector('.redite-pied');
  attendu((await page.evaluate(() => location.hash)) === '#/redites', `${nom} : le paquet quitte l’adresse`);
  await cap('13-phrases', true);
  await tient('la liste des phrases', false);
  await page.goto(`${base}?ambiance=${amb}#/regles`);
  await page.waitForSelector('.regles-liste');
  await cap('14-regles', true);
  await page.goto(`${base}?ambiance=${amb}#/retour`);
  await page.waitForSelector('.retour-oral');
  await tient('le retour', false);

  // La série dans la leçon.
  await page.evaluate(async () => {
    const db = await new Promise((ok) => (indexedDB.open('keiko', 1).onsuccess = (e) => ok(e.target.result)));
    const ids = (
      await new Promise((ok) => (db.transaction('reglages').objectStore('reglages').get('redites').onsuccess = (e) => ok(e.target.result)))
    ).map((r) => r.id);
    const d = new Date(Date.now() - 4 * 3600e3);
    const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const vide = { focus: '', i: 0, bilan: { exercices: 0, justes: 0, reflexes: 0 }, gagnes: [], serie: 0, meilleure: 0, forceAvant: 0 };
    localStorage.setItem('keiko.seance', JSON.stringify({ jour, file: [{ type: 'redites', ids }], ...vide }));
  });
  await page.goto(`${base}?ambiance=${amb}#/keiko`);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.redites-pret');
  await cap('15-redites-pret');
  await page.click('.redites-pret .principal');
  for (const [k, t] of ['コーヒーをよく飲みます', '昨日は雨でした', 'コーヒーをよく飲みます', '昨日は雨だった'].entries()) {
    await page.waitForSelector('.est-tir');
    await page.waitForTimeout(80);
    if (k === 0) await cap('16-decouverte');
    if (k === 2) await cap('17-de-memoire');
    await dire(t);
    if (k < 3) await page.waitForSelector('.est-juste');
  }
  // Dite autrement : refusée sur place, puis relue par l'IA à la fin.
  await page.click('.formes-tir .plein-large');
  await page.waitForSelector('.est-rate');
  await page.click('.formes-tir .principal');
  await page.waitForSelector('.est-tir');
  await dire('昨日は雨でした');
  await page.waitForSelector('.redites-bilan');
  attendu((await page.textContent('.rafale-gros')).startsWith('2/2'), `${nom} : la phrase dite autrement compte`);
  await cap('18-redites-bilan', true);
  await ctx.close();
}

await Promise.all(
  [
    ['telephone-jour', { width: 384, height: 700 }, 'jour'],
    ['telephone-soir', { width: 390, height: 844 }, 'soir'],
    ['pc-jour', { width: 1360, height: 860 }, 'jour'],
  ].map((x) => parcours(x).catch((e) => erreurs.push(`${x[0]} : ${e.message.split('\n').slice(0, 3).join(' ')}`))),
);
await navigateur.close();
serveur.httpServer.close();
if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('règles et phrases : tout va bien (captures/regles)');
process.exit(0);
