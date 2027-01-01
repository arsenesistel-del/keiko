// 箱庭 Le jardin : la leçon au micro simulé (une phrase juste arrive toute seule, une particule de
// travers joue une autre scène, une forme ratée montre sa règle), puis la page seule et la parole libre.
// CHROME=/opt/pw-browsers/chromium node scripts/check-jardin.mjs [telephone-jour|telephone-soir|pc-jour]   (après npm run build)
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const seul = process.argv[2];
const vues = [
  ['telephone-jour', { width: 384, height: 700 }, 'jour'],
  ['telephone-soir', { width: 390, height: 844 }, 'soir'],
  ['pc-jour', { width: 1360, height: 860 }, 'jour'],
].filter(([n]) => !seul || n === seul);
const port = 4190 + ['telephone-jour', 'telephone-soir', 'pc-jour'].indexOf(seul ?? 'telephone-jour');
const serveur = await preview({ preview: { port, strictPort: true } });
const base = `http://localhost:${port}/`;
await mkdir('captures/jardin', { recursive: true });
const navigateur = await lancer({ webgl: true });
const erreurs = [];
const attendu = (v, quoi) => v || erreurs.push(`échec : ${quoi}`);

for (const [nom, viewport, amb] of vues) {
  const ctx = await navigateur.newContext({ viewport, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await ctx.addInitScript(() => {
    window.keikoFige = true;
    window.sansRendu = (j, f) => {
      const { render } = j.rendu;
      j.rendu.render = () => {};
      f();
      j.rendu.render = render;
    };
    localStorage.setItem('keiko.familier.etapeVue', '9');
    localStorage.setItem('keiko.micro', 'chrome');
    localStorage.setItem('keiko.voix.naturelle', 'non');
    window.speechSynthesis.speak = (u) => setTimeout(() => u.onend?.(), 10);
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
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`${nom} : ${e.message}`));
  const cap = async (n, fullPage) => {
    await page.evaluate(() => {
      const j = window.keikoJardin;
      if (document.querySelector('.jardin-cadre')) for (let i = 0; i < 3; i++) j.dessiner(16);
    });
    await page.screenshot({ path: `captures/jardin/${nom}-${n}.png`, fullPage: !!fullPage });
  };
  const deborde = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const dire = async (t) => {
    // L'écoute se réarme juste après l'affichage.
    await page.waitForTimeout(120);
    await page.evaluate((x) => window.keikoMicro.injecter(x), t);
  };
  /** Joue un bout de scène, sans dessiner. */
  const faire = (ms) =>
    page.evaluate(async (n) => {
      for (let t = 0; t < n; t += 40) {
        sansRendu(window.keikoJardin, () => window.keikoJardin.dessiner(40));
        await new Promise((ok) => setTimeout(ok));
      }
    }, ms);
  /** L'horloge de la scène avance à la main : le rendu logiciel est trop lent pour la suivre. */
  const avancer = (sel) =>
    page.evaluate(
      (s) =>
        new Promise((ok, ko) => {
          const fin = performance.now() + 25000;
          const pas = () => {
            if (document.querySelector(s)) return ok();
            if (performance.now() > fin) return ko(new Error(`attente de ${s}`));
            const j = window.keikoJardin;
            sansRendu(j, () => j.dessiner(40));
            setTimeout(pas);
          };
          pas();
        }),
      sel,
    );

  // La leçon du jour l'annonce, et une leçon ouverte par une version d'avant le jardin le reçoit en la reprenant.
  const annonce = () => page.waitForSelector('.menu-lecon >> text=Le jardin', { timeout: 8000 }).catch(() => null);
  await page.goto(`${base}?ambiance=${amb}`, { waitUntil: 'networkidle' });
  attendu(await annonce(), `${nom} : la leçon du jour n’annonce pas le jardin`);
  await page.goto(`${base}?ambiance=${amb}#/keiko`);
  await page.waitForFunction(() => localStorage.getItem('keiko.seance'));
  const types = () => page.evaluate(() => JSON.parse(localStorage.getItem('keiko.seance')).file.map((i) => i.type));
  attendu((await types()).includes('jardin'), `${nom} : pas de jardin dans la leçon neuve`);
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('keiko.seance'));
    localStorage.setItem('keiko.seance', JSON.stringify({ ...s, i: 1, file: s.file.filter((i) => i.type !== 'jardin') }));
  });
  await page.goto(`${base}?ambiance=${amb}#/`);
  await page.reload({ waitUntil: 'networkidle' });
  attendu(await annonce(), `${nom} : une leçon d’avant la mise à jour n’annonce pas le jardin`);
  await page.goto(`${base}?ambiance=${amb}#/keiko`);
  await page.waitForSelector('.keiko');
  await page.waitForTimeout(600);
  attendu((await types()).includes('jardin'), `${nom} : une leçon d’avant la mise à jour reste sans jardin`);
  await page.goto(`${base}?ambiance=${amb}#/`);
  await page.waitForSelector('.menu-lecon');
  await page.evaluate(() => localStorage.removeItem('keiko.seance'));

  await page.goto(`${base}?ambiance=${amb}#/jardin`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.keikoJardin);
  await page.waitForTimeout(500);
  attendu((await deborde()) <= 0, `${nom} : la page du jardin déborde`);
  await cap('1-jardin', true);

  // La parole libre : une règle posée, puis déclenchée.
  await page.click('.jardin-libre .plein-large');
  await dire('雨が降れば、猫が家に入る');
  await page.waitForSelector('.jardin-regles li');
  await faire(1500);
  await cap('2-libre');
  await avancer('.jardin-libre .plein-large:not([disabled])');
  await page.waitForTimeout(300);

  // Le premier chapitre.
  await page.click('.jardin-suite');
  await page.waitForSelector('.jardin-pret .principal:not([disabled])');
  await page.waitForTimeout(300);
  await cap('3-pret');
  await page.click('.jardin-pret .principal');
  await faire(700);
  await page.waitForTimeout(500);
  await cap('4-reve');
  await avancer('.est-dis');
  await page.waitForTimeout(200);
  await cap('5-dis');
  attendu((await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)) <= 1, `${nom} : la scène tient à l’écran`);
  await dire('来て');
  await page.waitForSelector('.est-gagne');
  await page.waitForTimeout(500);
  await cap('6-gagne');
  await page.click('.jardin-gagne .principal');
  await avancer('.est-dis');
  // Une forme qui n'existe pas : la règle, puis la forme juste au deuxième essai.
  await dire('家に入て');
  await page.click('.jardin-boutons .principal');
  await page.waitForSelector('.ton-souci');
  attendu((await page.textContent('.ton-souci')).includes('入る'), `${nom} : la règle sur ce verbe`);
  attendu(!(await page.$('.jardin-juste')), `${nom} : pas de réponse au premier essai`);
  await dire('家に入て');
  await page.click('.jardin-boutons .principal');
  await page.waitForSelector('.jardin-juste');
  // L'aide s'est ouverte toute seule : les blocs, avec ce qui est déjà juste, jamais la réponse.
  await page.waitForSelector('.jardin-blocs li.juste');
  attendu(!(await page.textContent('.jardin-plan')).includes('入って'), `${nom} : le plan ne donne pas la réponse`);
  attendu((await page.$$('.jardin-nom')).length >= 2, `${nom} : les noms des animaux`);
  await page.waitForTimeout(200);
  await cap('7-aides', true);
  await dire('家に入ってください');
  await page.waitForSelector('.est-gagne');
  await page.click('.jardin-gagne .principal');
  let montre = false;
  while (!(await page.$('.jardin-bilan'))) {
    await avancer('.est-dis');
    if (!(await page.$('.jardin-blocs'))) await page.click('text=Aide-moi');
    // La première fois, il a d'abord essayé : le bilan dira l'écart.
    if (!montre) {
      await dire('りんごが食べた');
      await page.click('.jardin-boutons .principal');
      await avancer('.est-dis .jardin-message');
    }
    await page.click('text=Montre-moi');
    await page.waitForSelector('.jardin-montre .jardin-phrase');
    if (!montre) await cap('21-montre', true);
    montre = true;
    await page.click('.jardin-montre .petites-actions button:last-child');
    await page.waitForTimeout(50);
  }
  await page.waitForTimeout(200);
  await cap('8-bilan', true);
  attendu((await page.$$('.jardin-bilan .jardin-blocs')).length === 3, `${nom} : le bilan montre comment se fabriquait chaque phrase manquée`);
  await page.click('.jardin-bilan > .principal');
  await page.waitForSelector('.jardin-chapitres');
  const garde = await page.evaluate(async () => {
    const db = await new Promise((ok) => (indexedDB.open('keiko', 1).onsuccess = (e) => ok(e.target.result)));
    const demander = (r) => new Promise((ok) => (r.onsuccess = () => ok(r.result)));
    const lire = (t) => demander(db.transaction(t).objectStore(t).getAll());
    return { journal: await lire('journal'), te1: await demander(db.transaction('cartes').objectStore('cartes').get('jardin:te.1')) };
  });
  attendu(garde.te1?.nets?.length === 1, `${nom} : 来て est gardé (${JSON.stringify(garde.te1)})`);
  attendu(
    garde.journal.some((j) => j.scenes === 5 && j.scenesJustes === 2),
    `${nom} : le journal ${JSON.stringify(garde.journal)}`,
  );

  // Une petite histoire, de bout en bout : le chien s'en va, le chat descend, et c'est gardé.
  await page.click('.jardin-portes button:first-child');
  await page.waitForSelector('.jardin-liste');
  await cap('13-histoires', true);
  await page.click('.jardin-liste .ici');
  const ecoute = () => avancer('.jardin-histoire .jardin-entendu');
  await ecoute();
  await page.waitForTimeout(300);
  await cap('14-histoire');
  attendu((await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)) <= 1, `${nom} : l’histoire tient à l’écran`);
  // Avant que le chien parte, le chat ne peut pas : il essaie, et on le voit.
  await dire('猫、降りて');
  await page.waitForSelector('.ton-souci');
  await faire(900);
  await cap('15-ne-peut-pas');
  await ecoute();
  // L'essai manqué a déjà ouvert un premier cran.
  attendu(await page.$('.jardin-replique .doux'), `${nom} : dans l’histoire, l’aide vient toute seule`);
  for (let i = 0; i < 2; i++) await page.click('.jardin-bas .petites-actions button:nth-child(2)');
  await page.waitForSelector('.jardin-modele');
  await cap('16-histoire-aides', true);
  await dire('犬、家に入って');
  await page.waitForSelector('.jardin-replique:has-text("いない")', { state: 'attached', timeout: 50 }).catch(() => {});
  await page.waitForTimeout(1100);
  await ecoute();
  await dire('猫、降りて');
  await page.waitForTimeout(1100);
  await avancer('.jardin-histoire .principal[autofocus], .jardin-histoire .plein-large.principal');
  await faire(1200);
  await cap('17-histoire-finie');
  await page.click('.jardin-histoire .petites-actions button');
  await page.waitForSelector('.jardin-portes');
  attendu((await page.textContent('.jardin-portes')).includes('1 histoire sur'), `${nom} : l’histoire finie est gardée`);

  // Une découverte au jardin libre, et le carnet.
  await page.waitForSelector('.jardin-libre .jardin-parler:not([disabled])');
  await page.click('.jardin-parler');
  await dire('花火を上げて');
  await page.waitForTimeout(1100);
  await faire(2200);
  await cap('18-hanabi');
  await avancer('.jardin-pousse');
  await cap('19-decouverte', true);
  await page.click('.jardin-portes button:last-child');
  await page.waitForSelector('.jardin-carnet .vue');
  await cap('20-carnet', true);
  attendu((await deborde()) <= 0, `${nom} : le carnet déborde`);

  // Dans la leçon : 魚が猫を食べる joue la scène à l'envers ; ～ば, はず et ～てほしい.
  await page.evaluate(async () => {
    const d = new Date(Date.now() - 4 * 3600e3);
    const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const vide = {
      porte: true,
      boite: true,
      lampe: false,
      pluie: false,
      neige: false,
      vent: false,
      nuit: false,
      fleurs: false,
      dort: [],
      cache: [],
      abri: null,
      regles: [],
    };
    const defis = [
      {
        id: 'particules.1',
        modele: '猫が魚を食べる',
        particules: true,
        regle: 'ga',
        monde: { ...vide, la: { kitsune: 'ki', neko: 'iwa', sakana: 'ike-bord' } },
      },
      {
        id: 'hoshii.1',
        modele: '猫に来てほしい',
        exige: 'souhait',
        particules: true,
        regle: 'ni',
        monde: { ...vide, la: { kitsune: 'ki', neko: 'iwa', inu: 'ike-bord' } },
      },
      {
        id: 'hazu.1',
        modele: '犬のはず',
        aussi: ['犬がいるはず'],
        exige: 'hazu',
        question: '家の中に誰がいる？',
        indice: 'Le chat, le tanuki et le renard sont dehors. Et cette balle, à qui est-elle ?',
        revele: '犬、家を出て',
        monde: { ...vide, lampe: true, la: { kitsune: 'niwa', neko: 'iwa', tanuki: 'ki', inu: 'ie', boru: 'ie-devant' } },
      },
      {
        id: 'pot.5',
        modele: '本が読めない',
        exige: 'pot',
        particules: true,
        regle: 'pot',
        monde: { ...vide, nuit: true, la: { kitsune: 'niwa', hon: 'ie-devant', neko: 'iwa' } },
      },
    ];
    localStorage.setItem(
      'keiko.seance',
      JSON.stringify({
        jour,
        file: [{ type: 'jardin', defis }],
        focus: '',
        i: 0,
        bilan: { exercices: 0, justes: 0, reflexes: 0 },
        gagnes: [],
        serie: 0,
        meilleure: 0,
        forceAvant: 0,
      }),
    );
  });
  await page.goto(`${base}?ambiance=${amb}#/keiko`);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.jardin-pret .principal:not([disabled])');
  await page.click('.jardin-pret .principal');
  await avancer('.est-dis');
  await dire('魚が猫を食べる');
  await page.waitForTimeout(700);
  attendu(await page.$('.est-dis'), `${nom} : une phrase à côté attend « C’est dit »`);
  await page.click('.jardin-boutons .principal');
  await page.waitForSelector('.ton-autre');
  attendu((await page.textContent('.ton-autre')).includes('Le poisson mange le chat'), `${nom} : ce qu’il a dit`);
  await faire(1500);
  await cap('9-envers');
  await avancer('.est-dis');
  await dire('猫が魚を食べる');
  await page.waitForSelector('.est-gagne');
  await page.click('.jardin-gagne .principal');
  await avancer('.est-dis');
  await dire('猫が来てほしい');
  await page.click('.jardin-boutons .principal');
  await page.waitForSelector('.jardin-bulle');
  attendu((await page.textContent('.jardin-bulle')) === '誰に？', `${nom} : le monde demande 誰に？`);
  await page.waitForTimeout(400);
  await cap('10-dareni');
  // Ce qu'il dit possible est essayé pour de vrai, puis le jardin revient et l'écoute de nouveau.
  await dire('猫は飛べる');
  await page.click('.jardin-boutons .principal');
  await avancer('.jardin-signe.fort');
  attendu((await page.textContent('.jardin-signe.fort')).includes('飛べない'), `${nom} : le chat essaie de voler`);
  await avancer('.est-dis');
  await dire('猫に来てほしい');
  await page.waitForSelector('.est-gagne');
  await page.click('.jardin-gagne .principal');
  await avancer('.est-dis');
  await page.waitForTimeout(400);
  await cap('11-hazu');
  attendu(!(await page.textContent('.jardin-blocs')).includes('犬'), `${nom} : le plan ne dit pas qui est caché`);
  await dire('犬がいるはず');
  await page.waitForSelector('.est-gagne');
  await faire(1800);
  await cap('12-revele');
  attendu((await deborde()) <= 0, `${nom} : la leçon déborde`);
  await page.click('.jardin-gagne .principal');
  // La scène où il est resté devant un mur : on lui dit de décrire, et sa phrase trop longue ne le bloque plus.
  await avancer('.est-dis');
  attendu((await page.textContent('.jardin-sens')).includes('Décris ce que tu as vu'), `${nom} : ce qu’on attend de lui`);
  await page.waitForTimeout(400);
  await cap('22-decris');
  await dire('キツネは本が読めるように本を取って電気をつけて家に入る');
  await page.click('.jardin-boutons .principal');
  await page.waitForSelector('.ton-autre .jardin-vers');
  await avancer('.est-dis .jardin-plan');
  await page.click('text=La règle');
  await page.waitForSelector('.jardin-regle .jardin-etapes');
  attendu(!/読めない/.test(await page.textContent('.jardin-bas')), `${nom} : l’aide ne donne pas la réponse`);
  await page.waitForTimeout(400);
  await cap('23-trop-long', true);
  await page.click('text=Montre-moi');
  await page.waitForSelector('.jardin-montre .jardin-etapes');
  await page.click('.jardin-montre .principal');
  await avancer('.est-dis');
  await dire('本が読めない');
  await page.waitForSelector('.est-gagne');
  await page.click('.jardin-gagne .principal');
  await page.click('.jardin-bilan > .principal');
  await page.waitForSelector('.jardin', { state: 'detached' });
  await ctx.close();
}
await navigateur.close();
serveur.httpServer.close();
if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('jardin : tout va bien (captures/jardin)');
process.exit(0);
