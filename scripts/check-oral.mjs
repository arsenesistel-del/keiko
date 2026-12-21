// La rafale 瞬間作文 dans la leçon et le 4・3・2 (Raconter trois fois), au micro simulé et avec
// un serveur simulé (jugement et bilan). Captures dans captures/oral (ou le dossier donné).
// CHROME=/opt/pw-browsers/chromium node scripts/check-oral.mjs [dossier]   (après npm run build)
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const dossier = process.argv[2] ?? 'captures/oral';
await mkdir(dossier, { recursive: true });
const serveur = await preview({ preview: { port: 4177, strictPort: true } });
const base = 'http://localhost:4177/';
const navigateur = await lancer();
const erreurs = [];
const verifier = (ok, m) => ok || erreurs.push(m);

const PHRASES = [
  ['Un sac, s’il vous plaît.', '袋をください', 'ふくろをください'],
  ['Pas besoin de sac.', '袋はいりません', 'ふくろはいりません'],
  ['Je paie par carte.', 'カードでお願いします', 'かーどでおねがいします'],
  ['Où sont les toilettes ?', 'トイレはどこですか', 'といれはどこですか'],
  ['J’aurais dû partir plus tôt.', 'もっと早く出ればよかった', 'もっとはやくでればよかった'],
  ['Il paraît qu’il va pleuvoir demain.', '明日は雨が降るそうです', 'あしたはあめがふるそうです'],
].map(([fr, ja, kana], i) => ({ id: `kit-konbini.3.${i}`, fr, kata: 'コンビニ', reponses: [{ ja, kana }] }));
const DITS = ['袋をください', '袋は大丈夫です', 'カードでお願いします', '', 'もっと早く出ればよかった', '明日雨が降るらしい'];

const RECITS = [
  '週末は えっと 友達と ヴァロラントを やりました。 ランク戦で 負けちゃって、 je sais pas, ちょっと悲しかった。',
  '週末は友達とヴァロラントをやりました。ランク戦で三回負けて、ちょっと悲しかったけど、楽しかったです。',
  '週末は友達とヴァロラントをやりました。ランク戦で三回負けて悲しかったけど、最後に勝ったので嬉しかったです。日曜日は家でアニメを見ました。',
];

for (const [format, taille] of [
  ['telephone', { width: 390, height: 844 }],
  ['pc', { width: 1280, height: 800 }],
]) {
  for (const ambiance of format === 'pc' ? ['soir'] : ['jour', 'soir']) {
    const ici = `${format}-${ambiance}`;
    const ctx = await navigateur.newContext({ viewport: taille, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await ctx.addInitScript(
      ({ phrases }) => {
        localStorage.setItem('keiko.familier.etapeVue', '9');
        localStorage.setItem('keiko.mode', 'oral');
        localStorage.setItem('keiko.phrase', 'une longue phrase');
        localStorage.setItem('keiko.micro', 'chrome');
        localStorage.setItem('keiko.voix.naturelle', 'non');
        window.SpeechRecognition = window.webkitSpeechRecognition = class {
          start() {
            setTimeout(() => this.onstart?.(), 10);
          }
          abort() {}
          stop() {}
        };
        // Une leçon déjà composée, la rafale en premier.
        if (!sessionStorage.getItem('seme')) {
          sessionStorage.setItem('seme', '1');
          const d = new Date();
          if (d.getHours() < 4) d.setDate(d.getDate() - 1);
          const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          localStorage.setItem(
            'keiko.seance',
            JSON.stringify({
              jour,
              focus: '',
              file: [{ type: 'rafale', phrases }],
              i: 0,
              bilan: { exercices: 0, justes: 0, reflexes: 0 },
              gagnes: [],
              serie: 0,
              meilleure: 0,
              forceAvant: 0,
            }),
          );
        }
      },
      { phrases: PHRASES },
    );
    const demandes = [];
    await ctx.route(
      (u) => u.hostname.endsWith('workers.dev'),
      async (route) => {
        const u = new URL(route.request().url());
        demandes.push(u.pathname);
        if (u.pathname === '/juger') {
          const d = route.request().postDataJSON();
          await new Promise((r) => setTimeout(r, 300));
          return route.fulfill({
            json:
              d.reponse === '袋は大丈夫です'
                ? { verdict: 'juste', correction: '袋は大丈夫です', explication: '', structure: true, categorie: 'aucune' }
                : {
                    verdict: 'presque',
                    correction: '明日は雨が降るらしいです',
                    explication: 'Avec です à la fin, c’est plus poli ; らしい dit la même chose que そうだ ici.',
                    structure: true,
                    categorie: 'registre',
                  },
          });
        }
        if (u.pathname === '/recit') {
          await new Promise((r) => setTimeout(r, 400));
          return route.fulfill({
            json: {
              naturel:
                '週末は友達とヴァロラントをしました。ランク戦で三回続けて負けてしまって、ちょっと落ち込みましたが、最後の試合で勝てたので嬉しかったです。日曜日は家でゆっくりアニメを見ました。',
              phrases: [
                {
                  dit: 'ランク戦で負けちゃって',
                  naturel: 'ランク戦で負けてしまって',
                  remarque: 'À l’oral avec Riho, garde てしまう plutôt que ちゃう.',
                },
                { dit: 'ヴァロラントをやりました', naturel: 'ヴァロラントをしました', remarque: 'やる est familier ; する suffit pour un jeu.' },
              ],
              mots: [
                { fr: 'déprimé, abattu', ja: '落ち込む', kana: 'おちこむ' },
                { fr: 'trois fois de suite', ja: '三回続けて', kana: 'さんかいつづけて' },
              ],
              progres: 'Au 3e tour, plus aucun mot de français et deux idées de plus (la victoire, le dimanche), en deux fois moins de temps.',
              conseil: 'Relie tes phrases avec それで et でも au lieu de t’arrêter.',
            },
          });
        }
        return route.fulfill({ status: 404, json: {} });
      },
    );
    const page = await ctx.newPage();
    page.on('pageerror', (e) => erreurs.push(`${ici} : ${e.message}`));
    const cap = (n, entiere = false) => page.screenshot({ path: `${dossier}/${ici}-${n}.png`, fullPage: entiere });

    // ——— La rafale ———
    await page.goto(`${base}?ambiance=${ambiance}#/keiko`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.rafale-pret');
    await cap('1-rafale-pret');
    await page.click('.rafale-pret .principal');
    for (let k = 0; k < PHRASES.length; k++) {
      await page.waitForSelector('.rafale-tir');
      await page.waitForTimeout(150);
      if (DITS[k]) await page.evaluate((t) => window.keikoMicro.injecter(t), DITS[k]);
      await page.waitForTimeout(120);
      if (k === 1) await cap('2-rafale-idee');
      if (DITS[k]) await page.click('.rafale-tir .principal');
      else await page.click('.rafale-passer');
    }
    await page.waitForSelector('.rafale-bilan');
    await page.waitForSelector('.rafale-bilan > .principal:not([disabled])');
    await page.waitForTimeout(300);
    await cap('3-rafale-bilan', true);
    const verdicts = await page.$$eval('.rafale-liste li', (l) => l.map((x) => x.className));
    verifier(verdicts.join() === 'v-juste,v-juste,v-juste,v-faux,v-juste,v-presque', `${ici} verdicts : ${verdicts}`);
    verifier(demandes.filter((d) => d === '/juger').length === 2, `${ici} : ${demandes.filter((d) => d === '/juger').length} jugements IA`);
    await page.click('.rafale-bilan > .principal');
    await page.waitForSelector('.lecon-finie, .fin');
    const journal = await page.evaluate(
      () =>
        new Promise((ok) => {
          const r = indexedDB.open('keiko');
          r.onsuccess = () => {
            const t = r.result.transaction('journal').objectStore('journal').getAll();
            t.onsuccess = () => ok(t.result);
          };
        }),
    );
    const j = journal.find((x) => x.rafales);
    verifier(j && j.rafales === 6 && j.rafalesJustes === 4, `${ici} journal : ${JSON.stringify(j)}`);

    // ——— 4・3・2 ———
    await page.goto(`${base}?ambiance=${ambiance}#/recit`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.recit-accueil');
    await cap('4-recit-accueil', format === 'telephone');
    await page.click('.recit-pied .lancer');
    for (let t = 0; t < 3; t++) {
      await page.waitForSelector('.recit-scene .parler');
      if (t === 0) await cap('5-recit-avant');
      await page.click('.recit-scene .parler');
      await page.waitForTimeout(150);
      await page.evaluate((x) => window.keikoMicro.injecter(x), RECITS[t]);
      await page.waitForTimeout(1200);
      if (t === 0) await cap('6-recit-parle');
      await page.click('.recit-scene .principal');
      if (t < 2) {
        await page.waitForSelector('.recit-entre');
        await page.waitForTimeout(200);
        if (t === 1) await cap('7-recit-entre');
        await page.click('.recit-entre .principal');
      }
    }
    await page.waitForSelector('.recit-naturel');
    await page.waitForTimeout(1000);
    await cap('8-recit-bilan', true);
    const recits = await page.evaluate(() => JSON.parse(localStorage.getItem('keiko.recits') ?? '[]'));
    verifier(recits.length === 1 && recits[0].versions.length === 3, `${ici} récits : ${recits.length}`);
    verifier(recits[0]?.versions[0].francais > 0 && recits[0]?.versions[2].francais === 0, `${ici} français mal mesuré`);
    await page.click('.recit-pied .principal');
    await page.waitForTimeout(400);
    await page.goto(`${base}?ambiance=${ambiance}#/recit`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.recit-historique');
    await ctx.close();
  }
}
await navigateur.close();
serveur.httpServer.close();
if (erreurs.length) {
  console.log(erreurs.join('\n'));
  process.exit(1);
}
console.log(`oral : ok, captures dans ${dossier}`);
process.exit(0);
