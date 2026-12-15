// Vérification du 組手 dans Chrome sans écran, avec un serveur simulé : l'accueil le propose,
// un round complet au micro (reconnaissance simulée) avec un coup de main, le bilan (自, occasion
// manquée), la courbe, puis la marque 自 sur la fiche du kata et dans le Carnet.
// Captures dans captures/kumite-*.png. Lancer après npm run build.
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4174, strictPort: true } });
const base = 'http://localhost:4174/';
await mkdir('captures', { recursive: true });
const navigateur = await lancer();
// La cérémonie 進化 (le renard change de forme quand le rang monte) n'est pas vérifiée ici : check-familier s'en charge.
const nouveauContexte = navigateur.newContext.bind(navigateur);
navigateur.newContext = async (o) => {
  const c = await nouveauContexte(o);
  await c.addInitScript(() => localStorage.getItem('keiko.familier.etapeVue') ?? localStorage.setItem('keiko.familier.etapeVue', '9'));
  return c;
};
const erreurs = [];
const verifier = (cond, msg) => cond || erreurs.push(msg);

const AMI = [
  ['やあ、アルセーヌ！今日はどんな一日だった？', 'Salut Arsène ! Ta journée, c’était comment ?'],
  ['え、マジで？なんでそんなに忙しかったの？', 'Ah bon ? Pourquoi tu étais si occupé ?'],
  ['大変だったね。もし時間が戻せたら、何を変える？', 'Dur. Si tu pouvais revenir en arrière, tu changerais quoi ?'],
  ['なるほどね。明日はどうなると思う？', 'Je vois. Et demain, ça va se passer comment, à ton avis ?'],
  ['いいね！週末は何か予定ある？', 'Cool ! Tu as des projets ce week-end ?'],
  ['ゲームか、いいなあ。誰かに一緒にやってほしい？', 'Des jeux, sympa. Tu voudrais que quelqu’un joue avec toi ?'],
  ['ははは、じゃあ今度一緒にやろう！今日は話せて楽しかったよ。またね！', 'Haha, on jouera ensemble alors ! J’ai aimé discuter. À plus !'],
];
const DIT = [
  '今日はすごく忙しかったです',
  '会社で会議がたくさんあって、昼ご飯を食べる時間がなかった',
  'もっと早く起きればよかった',
  null, // coup de main
  '週末はゲームをするつもり',
  '友達に一緒にやってほしいな',
];

for (const [nom, viewport] of Object.entries({ telephone: { width: 390, height: 844 }, pc: { width: 1280, height: 800 } })) {
  const ctx = await navigateur.newContext({ viewport, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.mode', 'oral');
    localStorage.setItem('keiko.micro', 'chrome');
    localStorage.setItem('keiko.phrase', 'phrase d’essai');
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() {
        setTimeout(() => this.onstart?.(), 10);
      }
      abort() {}
    };
    // La voix se tait tout de suite : le chrono démarre.
    speechSynthesis.speak = (u) => setTimeout(() => u.onend?.(), 30);
  });
  const corps = [];
  await ctx.route(
    (u) => u.hostname.endsWith('.workers.dev'),
    (route) => {
      const req = route.request();
      const chemin = new URL(req.url()).pathname;
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      const json = (c) => route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(c) });
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      if (chemin === '/etat') return json({ reclame: true, ok: true, depense: 0.02, plafond: 5 });
      if (chemin === '/sauvegarde') return req.method() === 'GET' ? json(null) : json({ ok: true });
      if (chemin === '/kumite') {
        const d = JSON.parse(req.postData());
        corps.push(d);
        const n = d.messages.filter((m) => m.role === 'user').length;
        if (d.action === 'tour') return setTimeout(() => json({ reponse: AMI[n][0], traduction: AMI[n][1] }), 250);
        if (d.action === 'aide')
          return json({
            ja: '明日はたぶん雨が降ると思う',
            kana: 'あしたはたぶんあめがふるとおもう',
            note: '～と思う pour donner ton avis : forme neutre devant.',
          });
        return json({
          phrases: d.messages
            .filter((m) => m.role === 'user')
            .map((m, i) =>
              i === 1
                ? {
                    dit: m.content,
                    naturel: '会社で会議がたくさんあって、昼ご飯を食べる時間もなかった',
                    juste: true,
                    remarque: 'も souligne « même pas le temps ».',
                    categorie: 'particule',
                  }
                : i === 0
                  ? {
                      dit: m.content,
                      naturel: '今日はすごく忙しかった',
                      juste: false,
                      remarque: 'Entre amis, reste à la forme neutre.',
                      categorie: 'registre',
                    }
                  : { dit: m.content, naturel: m.content, juste: true, remarque: '', categorie: 'aucune' },
            ),
          employes: [
            { id: 'bayokatta', phrase: 'もっと早く起きればよかった' },
            { id: 'tehoshii', phrase: '友達に一緒にやってほしいな' },
          ],
          occasions: [
            {
              id: 'hazu',
              dit: '明日はたぶん雨が降ると思う',
              avec: '明日は雨が降るはずだ',
              remarque: 'Il te demandait ce qui allait se passer : une attente fondée, はず.',
            },
          ],
          point_fort: 'Ta deuxième phrase enchaîne deux idées avec て, sans hésiter : c’est exactement l’oral qu’on vise.',
          a_travailler: 'Le registre : avec un ami, 忙しかった et pas 忙しかったです.',
        });
      }
      return json({});
    },
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`${nom} : ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(`${nom} : ${m.text()}`));
  const cap = (n, entiere = false) => page.screenshot({ path: `captures/kumite-${nom}-${n}.png`, fullPage: entiere });

  // Un historique de rounds, pour la courbe.
  await page.goto(`${base}?ambiance=jour`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.heros');
  await page.evaluate(
    () =>
      new Promise((ok) => {
        const r = indexedDB.open('keiko', 1);
        r.onsuccess = () => {
          const tx = r.result.transaction('reglages', 'readwrite');
          const t0 = Date.now() - 9 * 86400_000;
          const rounds = [5.8, 5.1, 4.9, 4.2, 3.9, 3.6, 3.1].map((latence, i) => ({
            le: new Date(t0 + i * 86400_000).toISOString(),
            sujet: 'journee',
            cibles: [],
            tours: 6,
            caracteres: [48, 55, 61, 70, 66, 82, 90][i],
            latence,
            plusLongue: 20 + i * 2,
            aides: i < 3 ? 1 : 0,
            oraux: 6,
            justes: 4,
            employes: i === 5 ? ['tehoshii'] : [],
            occasions: [],
          }));
          tx.objectStore('reglages').put(rounds, 'kumite');
          tx.oncomplete = ok;
        };
      }),
  );
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.heros');
  await cap('1-accueil');

  await page.goto(`${base}?ambiance=jour#/kumite`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.kumite-accueil');
  await page.click('.kumite-cibles .lien');
  await page.waitForTimeout(400);
  await cap('2-avant', true);

  await page.click('.kumite-lancer');
  for (let i = 0; i < DIT.length; i++) {
    await page.waitForSelector('.kumite-saisie');
    if (DIT[i] === null) {
      await page.click('text=Je bloque');
      await page.fill('.kumite-idee .champ', 'Je pense qu’il va sûrement pleuvoir demain');
      await page.click('text=Dis-le-moi');
      await page.waitForSelector('.kumite-aide-ja');
      await page.click('.kumite-micro');
      await page.waitForTimeout(150);
      await page.evaluate(() => window.keikoMicro.injecter('明日はたぶん雨が降ると思う'));
      await page.waitForTimeout(150);
      await cap('4-coup-de-main');
    } else if (i === 4) {
      // Il repasse au français : la phrase est arrêtée avant de partir, il la redit en japonais.
      await page.click('.kumite-micro');
      await page.waitForTimeout(100);
      await page.evaluate(() => window.keikoMicro.injecter('ce weekend je vais jouer avec mes potes'));
      await page.waitForTimeout(120);
      await page.click('.kumite-micro');
      await page.click('.kumite-envoyer');
      await page.waitForSelector('.kumite-francais');
      await page.waitForTimeout(300);
      await cap('3c-francais');
      await page.click('text=Redire en japonais');
      await page.waitForTimeout(150);
      await page.evaluate((t) => window.keikoMicro.injecter(t), DIT[i]);
      await page.waitForTimeout(120);
    } else {
      await page.waitForTimeout(i * 120); // des temps avant de parler différents
      await page.click('.kumite-micro');
      await page.waitForTimeout(100);
      await page.evaluate((t) => window.keikoMicro.injecter(t), DIT[i]);
      await page.waitForTimeout(120);
      if (i === 2) await cap('3-micro');
    }
    await page.click('.kumite-micro');
    await page.click('.kumite-envoyer');
    if (i === 2) {
      await page.waitForTimeout(500);
      await cap('3b-fil');
    }
  }
  await page.waitForSelector('.kumite-verdict', { timeout: 20000 });
  await page.waitForTimeout(600);
  await cap('5-bilan');
  await cap('6-bilan-entier', true);
  verifier((await page.textContent('.kumite-ippon'))?.includes('一本'), `${nom} : pas de 一本`);
  verifier((await page.textContent('.kumite-francais-bilan'))?.includes('1 fois'), `${nom} : le rattrapage n'est pas compté`);
  verifier(await page.$('.kumite-ji'), `${nom} : pas de 自`);
  const bilan = corps.find((c) => c.action === 'bilan');
  verifier(bilan && bilan.messages.filter((m) => m.role === 'user').length === 6, `${nom} : le bilan n'a pas les 6 phrases`);
  verifier(bilan && bilan.reperees.some((k) => k.id !== 'bayokatta'), `${nom} : rien repéré sur place`);
  verifier(corps.filter((c) => c.action === 'tour').at(-1)?.dernier === true, `${nom} : pas de dernière réplique`);

  // La marque 自 sur la fiche du kata, la grille et le Carnet.
  await page.goto(`${base}?ambiance=jour#/kata/bayokatta`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.sorti-seul');
  await page.locator('.sorti-seul').scrollIntoViewIfNeeded();
  await cap('7-fiche');
  await page.goto(`${base}?ambiance=jour#/carnet`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.tuile-ji');
  await page.waitForTimeout(1200);
  verifier((await page.textContent('.tuile-ji'))?.includes('8 rounds'), `${nom} : Carnet « ${await page.textContent('.tuile-ji')} »`);
  await cap('8-carnet');
  const anneau = await page.goto(`${base}?ambiance=jour`, { waitUntil: 'networkidle' }).then(() => page.textContent('.anneau-texte'));
  verifier(anneau !== null, `${nom} : anneau`);
  await ctx.close();
}

await navigateur.close();
await serveur.close();
if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('組手 OK : captures dans captures/kumite-*');
