// Vérification dans Chrome sans écran : sert dist/, ouvre l'appli en largeur téléphone (390 px)
// et PC, jour et soir, fait un 稽古 complet, visite les cinq espaces, importe un .apkg d'essai,
// et enregistre des captures dans captures/.
import { mkdir, writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { apkgEssai, PHRASES_ESSAI } from './apkg-essai.mjs';
import { lancer, passerRafale } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4173, strictPort: true } });
const base = 'http://localhost:4173/';
await mkdir('captures', { recursive: true });
await writeFile('captures/essai.apkg', apkgEssai);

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
const formats = { telephone: { width: 390, height: 844 }, pc: { width: 1280, height: 800 } };

for (const [nom, taille] of Object.entries(formats)) {
  for (const ambiance of ['jour', 'soir']) {
    const ctx = await navigateur.newContext({ viewport: taille, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    await ctx.addInitScript(() => localStorage.setItem('keiko.mode', 'ecrit'));
    const page = await ctx.newPage();
    const ici = `${nom}/${ambiance}`;
    page.on('pageerror', (e) => erreurs.push(`${ici} : ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && erreurs.push(`${ici} : ${m.text()}`));
    const cap = (n, entiere = false) => page.screenshot({ path: `captures/${nom}-${ambiance}-${n}.png`, fullPage: entiere });

    await page.goto(`${base}?ambiance=${ambiance}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.heros');
    verifier((await page.evaluate(() => document.documentElement.dataset.ambiance)) === ambiance, `${ici} : ambiance`);
    await cap('1-aujourdhui');
    if (nom === 'pc') {
      // Raccourcis clavier : ? montre l'aide, D ouvre la dictée.
      await page.keyboard.press('?');
      await page.waitForSelector('.aide-raccourcis');
      await cap('1b-raccourcis');
      await page.keyboard.press('Escape');
      await page.keyboard.press('d');
      await page.waitForSelector('.dictee-ecran');
      await page.goBack();
      await page.waitForSelector('.heros');
    }

    // Le 稽古 : présentation, une réponse fausse, puis on sèche jusqu'au bout.
    await page.click('.lancer');
    await page.waitForSelector('.formes-pret, .regle-jour, .regle-pret');
    await passerRafale(page);
    await page.waitForSelector('.presentation');
    await cap('2-presentation');
    await page.click("text=C'est parti");
    await page.waitForSelector('.champ');
    await page.click('text=Indice');
    await cap('3-exercice');
    await page.fill('.champ', 'まちがい');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.verdict.faux');
    await cap('4-faux');
    await page.keyboard.press('Enter');

    let tours = 0;
    while (!(await page.$('.fin, .lecon-finie')) && tours++ < 60) {
      if (await passerRafale(page)) continue;
      if (await page.$('.presentation')) {
        await page.click("text=C'est parti");
        continue;
      }
      await page.waitForSelector('.champ');
      if (await page.$('.ecoute-item')) {
        await cap('5b-repete');
        await page.click('text=Je n’ai pas compris');
        await page.waitForSelector('.verdict');
        await page.click('button:text-is("Suivant")');
        continue;
      }
      if (await page.$('.consigne')) await cap('5-transforme');
      await page.click('text=Je sèche');
      await page.waitForSelector('.verdict');
      await page.click('button:text-is("Suivant")');
    }
    await page.waitForSelector('.lecon-finie');
    await cap('5c-lecon-finie');
    await page.click('.lecon-finie .lancer');
    await page.waitForSelector('text=du premier coup');
    verifier(await page.$('.pour-finir'), `${ici} : pas de « Pour finir » en fin de séance`);
    await cap('6-fin');
    await page.click('text=Terminer');
    await page.waitForSelector('.heros');
    await page.click('.coche >> text=Anki');
    await page.click('.coche >> text=Saga');
    await page.waitForTimeout(800);
    const progres = await page.textContent('.anneau-texte');
    verifier(/完|10 \//.test(progres ?? ''), `${ici} : anneau à « ${progres} » après un 稽古`);
    await cap('7-aujourdhui-apres');

    // Les espaces.
    await page.click('.onglet >> text=Kata');
    await page.waitForSelector('.grille-kata');
    await cap('8-kata', true);
    await page.click('.case-kata >> nth=0');
    await page.waitForSelector('.detail-kata');
    await cap('9-detail', true);
    await page.goBack();
    await page.waitForSelector('.grille-kata');
    await page.click('.onglet >> text=Carnet');
    await page.waitForSelector('.tuiles');

    // Import Anki depuis les réglages (la roue du Carnet).
    await page.click('.bouton-icone[aria-label=Réglages]');
    await page.waitForSelector('main.reglages');
    await page.click('text=Importer mon Anki');
    await page.setInputFiles('input[type=file]', 'captures/essai.apkg');
    await page.waitForSelector('text=phrases dans Keiko', { timeout: 15000 });
    const importees = await page.textContent('.grand b');
    verifier(Number(importees) === PHRASES_ESSAI, `${ici} : ${importees} phrases importées au lieu de ${PHRASES_ESSAI}`);
    await page.click('text=Retour');
    await page.waitForSelector('main.reglages');
    await page.click('.onglet >> text=Carnet');
    await page.waitForSelector('.tuiles');
    await cap('11-carnet', true);
    await ctx.close();
  }
}

// Une réponse juste qui fait acquérir le palier 1 : le sceau se pose.
{
  const ctx = await navigateur.newContext({ viewport: formats.telephone, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => localStorage.setItem('keiko.mode', 'ecrit'));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`sceau : ${e.message}`));
  await page.goto(`${base}?ambiance=jour`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.heros');
  // Deux réussites nettes d’un autre jour sur ～ばよかった : la troisième acquiert le palier 1.
  await page.evaluate(async () => {
    const db = await new Promise((ok) => (indexedDB.open('keiko').onsuccess = (e) => ok(e.target.result)));
    const tx = db.transaction('cartes', 'readwrite');
    const due = new Date(Date.now() + 20 * 864e5).toISOString();
    for (const n of [1, 2])
      tx.objectStore('cartes').put(
        {
          fsrs: {
            due,
            stability: 20,
            difficulty: 5,
            elapsed_days: 0,
            scheduled_days: 20,
            learning_steps: 0,
            reps: 1,
            lapses: 0,
            state: 2,
            last_review: '2026-01-01T12:00:00Z',
          },
          dernier: 'juste',
          nets: ['2026-01-01'],
        },
        `kata:bayokatta.1.${n}:ecrit`,
      );
    await new Promise((ok) => (tx.oncomplete = ok));
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.click('.lancer');
  await page.waitForSelector('.formes-pret, .regle-jour, .regle-pret');
  await passerRafale(page);
  await page.waitForSelector('.champ');
  verifier((await page.textContent('.kata-nom')) === '～ばよかった', 'sceau : premier exercice inattendu');
  await page.fill('.champ', 'でればよかった');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.verdict');
  verifier(await page.$('.verdict.juste'), 'réponse juste en kana refusée');
  verifier(await page.$('.palier-gagne .sceau'), 'pas de sceau au palier acquis');
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'captures/telephone-jour-12-sceau.png' });
  await ctx.close();
}

// Au micro (reconnaissance simulée) : une réponse dite avec d'autres kanji, puis une faute diagnostiquée.
{
  const ctx = await navigateur.newContext({ viewport: formats.telephone, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.mode', 'oral');
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() {
        setTimeout(() => this.onstart?.(), 10);
      }
      abort() {}
    };
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`micro : ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(`micro : ${m.text()}`));
  await page.goto(`${base}?ambiance=soir`, { waitUntil: 'networkidle' });
  await page.waitForSelector('text=au micro');
  await page.click('.lancer');
  await page.waitForSelector('.formes-pret, .regle-jour, .regle-pret');
  await passerRafale(page);
  await page.click("text=C'est parti");
  await page.waitForSelector('.ecoute');
  // Rien ne part tout seul : on appuie sur Parler, on dit, on relit, puis on envoie.
  await page.click('button.parler');
  await page.waitForSelector('.micro-actions');
  await page.evaluate(() => window.keikoMicro.injecter('もっと早く出れば良かった'));
  await page.waitForTimeout(300);
  verifier(!(await page.$('.verdict')), 'micro : la réponse est partie sans Envoyer');
  await page.screenshot({ path: 'captures/telephone-soir-13-micro.png' });
  await page.click('text=Envoyer');
  await page.waitForSelector('.verdict.juste', { timeout: 30000 });
  verifier(await page.$('.reaction'), 'micro : pas de temps de réaction');
  await page.screenshot({ path: 'captures/telephone-soir-14-micro-juste.png' });
  await page.click('button:text-is("Suivant")');
  await page.click("text=C'est parti");
  await page.waitForSelector('.ecoute');
  // ～てほしい.1.0 : 話してほしい. On dit 話してほしかった : faux, avec la différence.
  await page.click('button.parler');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.keikoMicro.injecter('話してほしかった'));
  await page.click('text=Envoyer');
  await page.waitForSelector('.verdict', { timeout: 30000 }).catch(async () => console.log(await page.textContent('main')));
  verifier(await page.$('.verdict.faux'), 'micro : faute acceptée');
  await page.screenshot({ path: 'captures/telephone-soir-15-micro-faux.png' });
  await ctx.close();
}

// Diagnostic au clavier : じょうずはずだ pour 上手なはずだ.
{
  const ctx = await navigateur.newContext({ viewport: formats.telephone, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => localStorage.setItem('keiko.mode', 'ecrit'));
  const page = await ctx.newPage();
  await page.goto(`${base}?ambiance=jour#/keiko/kamoshirenai`, { waitUntil: 'networkidle' });
  await page.click("text=C'est parti");
  await page.waitForSelector('.champ');
  // kamoshirenai.1.0 : 降るかもしれない. On tape ふるだかもしれない.
  await page.fill('.champ', 'ふるだかもしれない');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.diagnostic');
  verifier((await page.textContent('.diagnostic'))?.includes('だ en trop'), 'diagnostic absent');
  await page.screenshot({ path: 'captures/telephone-jour-16-diagnostic.png' });
  await ctx.close();
}

// Béquilles : un kata neuf les montre ; une réussite en fait tomber une.
{
  const ctx = await navigateur.newContext({ viewport: formats.telephone, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => localStorage.setItem('keiko.mode', 'ecrit'));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`béquilles : ${e.message}`));
  await page.goto(`${base}?ambiance=jour#/keiko/kamoshirenai`, { waitUntil: 'networkidle' });
  await page.click("text=C'est parti");
  await page.waitForSelector('.bequilles-aide');
  await page.fill('.champ', 'ふるかもしれない');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.verdict.juste');
  verifier(await page.$('.bequille-tombe'), 'béquilles : aucune ne tombe après une réussite');
  await page.screenshot({ path: 'captures/telephone-jour-16b-bequille-tombe.png' });
  await ctx.close();
}

// Palier 3 avec l'IA (serveur simulé) : réponse inconnue jugée « presque », puis le carnet de fautes.
{
  const ctx = await navigateur.newContext({ viewport: formats.telephone, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.mode', 'ecrit');
    localStorage.setItem('keiko.phrase', 'phrase d’essai');
  });
  const appels = [];
  await ctx.route(
    (u) => u.hostname.endsWith('.workers.dev'),
    (route) => {
      const req = route.request();
      const chemin = new URL(req.url()).pathname;
      appels.push(`${req.method()} ${chemin}`);
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      const json = (corps, status = 200) =>
        route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(corps) });
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      if (chemin === '/etat') return json({ reclame: true, ok: true, depense: 0.02, plafond: 5 });
      if (chemin === '/sauvegarde') return req.method() === 'GET' ? json(null) : json({ ok: true });
      if (chemin === '/juger')
        return json({
          verdict: 'presque',
          correction: '荷物は明日届くはずだ',
          explication: '来る se dit pour une personne qui vient vers toi ; pour un colis, on dit 届く (arriver à destination).',
          structure: true,
          categorie: 'vocabulaire',
        });
      if (chemin === '/voix/liste') return json([]);
      if (chemin === '/lecture') return json({ ouvert: false, vu: null });
      return json({}, 404);
    },
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`palier 3 : ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(`palier 3 : ${m.text()}`));
  await page.goto(`${base}?ambiance=jour`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.heros');
  // Paliers 1 et 2 de ～はずだ déjà vus et réussis (trois réussites nettes chacun).
  await page.evaluate(async () => {
    const db = await new Promise((ok) => (indexedDB.open('keiko').onsuccess = (e) => ok(e.target.result)));
    const tx = db.transaction('cartes', 'readwrite');
    const due = new Date(Date.now() + 20 * 864e5).toISOString();
    for (const p of [1, 2])
      for (const n of [0, 1, 2, 3, 4])
        tx.objectStore('cartes').put(
          {
            fsrs: {
              due,
              stability: 20,
              difficulty: 5,
              elapsed_days: 0,
              scheduled_days: 20,
              learning_steps: 0,
              reps: 1,
              lapses: 0,
              state: 2,
              last_review: '2026-01-01T12:00:00Z',
            },
            dernier: 'juste',
            nets: n < 3 ? ['2026-01-01'] : [],
          },
          `kata:hazu.${p}.${n}:ecrit`,
        );
    await new Promise((ok) => (tx.oncomplete = ok));
  });
  // Recharger avant d'entrer dans la séance : elle est gardée dès qu'elle s'ouvre.
  await page.reload({ waitUntil: 'networkidle' });
  await page.goto(`${base}?ambiance=jour#/keiko/hazu`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.idee');
  await page.screenshot({ path: 'captures/telephone-jour-17-construire.png' });
  await page.fill('.champ', 'にもつはあしたくるはずだ');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.explication');
  verifier((await page.textContent('.verdict'))?.includes('Presque'), 'palier 3 : verdict presque absent');
  verifier(appels.includes('POST /juger'), 'palier 3 : IA pas appelée');
  await page.screenshot({ path: 'captures/telephone-jour-18-construire-ia.png' });
  await page.keyboard.press('Enter');
  await page.waitForSelector('.idee');
  // Une réponse connue : jugée sur place, sans l'IA.
  const avant = appels.filter((a) => a === 'POST /juger').length;
  await page.fill('.champ', 'にほんにすんでいたから、にほんごがはなせるはずだ');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.verdict.juste');
  verifier(appels.filter((a) => a === 'POST /juger').length === avant, 'palier 3 : IA appelée pour une réponse connue');
  await page.click('.fermer');
  await page.goto(`${base}?ambiance=jour#/carnet`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.fautes li');
  verifier((await page.textContent('.fautes'))?.includes('届く'), 'carnet : faute absente');
  verifier(appels.includes('PUT /sauvegarde'), 'synchro : rien envoyé');
  await page.screenshot({ path: 'captures/telephone-jour-19-carnet-fautes.png', fullPage: true });
  await page.click('.bouton-icone[aria-label=Réglages]');
  await page.waitForSelector('.reglage-ia');
  verifier((await page.textContent('.reglage-ia'))?.includes('Branchée'), 'réglages : IA pas branchée');
  await ctx.close();
}

// Palier 4 : la question est lue, on répond au clavier ; ～はずだ placé au palier 4.
{
  const ctx = await navigateur.newContext({ viewport: formats.telephone, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(() => localStorage.setItem('keiko.mode', 'ecrit'));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`palier 4 : ${e.message}`));
  await page.goto(`${base}?ambiance=soir`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.heros');
  await page.evaluate(async () => {
    const db = await new Promise((ok) => (indexedDB.open('keiko').onsuccess = (e) => ok(e.target.result)));
    const tx = db.transaction('cartes', 'readwrite');
    tx.objectStore('cartes').put({ fsrs: { last_review: '2026-01-01T12:00:00Z', reps: 3 }, saut: 3 }, 'saut:hazu');
    await new Promise((ok) => (tx.oncomplete = ok));
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.goto(`${base}?ambiance=soir#/keiko/hazu`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.question');
  verifier(!(await page.$('.question .phrase')), 'palier 4 : question écrite visible d’emblée');
  await page.screenshot({ path: 'captures/telephone-soir-20-repondre.png' });
  await page.fill('.champ', 'うん、もうすぐくるはずだよ');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.verdict.juste');
  verifier(await page.$('.question .phrase'), 'palier 4 : question pas montrée après la réponse');
  await page.screenshot({ path: 'captures/telephone-soir-21-repondre-juste.png' });
  await ctx.close();
}

// Kit Japon : une phrase de konbini, puis une conversation à mission (IA simulée).
{
  const ctx = await navigateur.newContext({ viewport: formats.telephone, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.mode', 'ecrit');
    localStorage.setItem('keiko.phrase', 'phrase d’essai');
  });
  let tour = 0;
  await ctx.route(
    (u) => u.hostname.endsWith('.workers.dev'),
    (route) => {
      const req = route.request();
      const chemin = new URL(req.url()).pathname;
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      const json = (corps) => route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(corps) });
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      if (chemin === '/converser') {
        tour++;
        return json(
          tour === 1
            ? { reponse: 'いらっしゃいませ。', traduction: 'Bienvenue.', correction: '', remarque: '', mission_finie: false }
            : {
                reponse: 'かしこまりました。袋はご利用ですか。',
                traduction: 'Bien. Vous voulez un sac ?',
                correction: 'このお弁当を温めてください。',
                remarque: 'Pour demander un service, を + て-forme + ください.',
                mission_finie: tour > 2,
              },
        );
      }
      if (chemin === '/sauvegarde') return json(null);
      return json({ reclame: true, ok: true, depense: 0, plafond: 5 });
    },
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`kit : ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(`kit : ${m.text()}`));
  await page.goto(`${base}?ambiance=jour#/kata`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.grille-kit');
  await page.screenshot({ path: 'captures/telephone-jour-22-kit.png' });
  await page.click('.case-kit >> nth=0');
  await page.click("text=C'est parti");
  await page.waitForSelector('.idee');
  await page.fill('.champ', 'ふくろをください');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.verdict.juste');
  await page.screenshot({ path: 'captures/telephone-jour-23-kit-juste.png' });
  await page.click('.fermer');
  await page.goto(`${base}?ambiance=jour#/mission/konbini`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.bulle.eux');
  await page.fill('.champ', 'このお弁当を温めるください');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.correction-bulle');
  await page.fill('.champ', '袋はいりません');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.mission-finie');
  await page.screenshot({ path: 'captures/telephone-jour-24-mission.png', fullPage: true });
  await ctx.close();
}

// Palier 5 : placer ～はずだ deux fois en conversation, puis le journal parlé (IA simulée).
{
  const ctx = await navigateur.newContext({ viewport: formats.telephone, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.mode', 'ecrit');
    localStorage.setItem('keiko.phrase', 'phrase d’essai');
  });
  let tour = 0;
  await ctx.route(
    (u) => u.hostname.endsWith('.workers.dev'),
    (route) => {
      const req = route.request();
      const chemin = new URL(req.url()).pathname;
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      const json = (corps) => route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(corps) });
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      if (chemin === '/converser') {
        tour++;
        const r = { traduction: '…', correction: '', remarque: '', mission_finie: false, structure_placee: tour > 1 };
        return json(
          tour === 1
            ? { ...r, reponse: 'こんにちは！最近どう？' }
            : tour === 2
              ? { ...r, reponse: 'へえ、そうなんだ。', correction: '彼はもうすぐ来るはずだよ。', remarque: 'はず se colle à la forme neutre.' }
              : { ...r, reponse: 'なるほどね！' },
        );
      }
      if (chemin === '/journal')
        return json({
          version_naturelle: '今日は朝から雨だったので、一日中家で勉強していました。',
          corrections: [
            {
              donne: '雨だから家で勉強した',
              correction: '雨だったので、家で勉強していました',
              remarque: 'ので est plus doux pour raconter.',
              categorie: 'jointure',
            },
          ],
          commentaire: 'Bien raconté. Pense à ので pour expliquer une cause.',
        });
      if (chemin === '/sauvegarde') return json(null);
      return json({ reclame: true, ok: true, depense: 0, plafond: 5 });
    },
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`palier 5 : ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(`palier 5 : ${m.text()}`));
  await page.goto(`${base}?ambiance=jour`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.heros');
  await page.evaluate(async () => {
    const db = await new Promise((ok) => (indexedDB.open('keiko').onsuccess = (e) => ok(e.target.result)));
    const tx = db.transaction('cartes', 'readwrite');
    tx.objectStore('cartes').put({ fsrs: { last_review: '2026-01-01T12:00:00Z', reps: 3 }, saut: 4 }, 'saut:hazu');
    await new Promise((ok) => (tx.oncomplete = ok));
  });
  await page.goto(`${base}?ambiance=jour#/kata/hazu`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('text=Le placer en conversation');
  await page.screenshot({ path: 'captures/telephone-jour-25-palier5.png', fullPage: true });
  await page.click('text=Le placer en conversation');
  await page.waitForSelector('.bulle.eux');
  await page.fill('.champ', '彼はもうすぐ来るはずだ');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.bulle.moi.placee');
  await page.fill('.champ', '明日は晴れるはずだよ');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.mission-finie');
  await page.screenshot({ path: 'captures/telephone-jour-26-placer.png', fullPage: true });
  await page.click('text=Terminer');
  await page.waitForSelector('text=Le placer en conversation');
  verifier(await page.isVisible('text=1 / 2 conversations'), 'palier 5 : la conversation placée n’est pas comptée');
  await page.goto(`${base}?ambiance=jour#/outils`, { waitUntil: 'networkidle' });
  await page.click('.entree.yamabuki');
  await page.waitForSelector('textarea');
  await page.fill('textarea', '今日は雨だから家で勉強した。');
  await page.screenshot({ path: 'captures/telephone-jour-27-journal.png' });
  await page.keyboard.press('Control+Enter');
  await page.waitForSelector('.journal-naturel');
  await page.screenshot({ path: 'captures/telephone-jour-28-journal-corrige.png', fullPage: true });
  await page.click('text=Terminer');
  await page.goto(`${base}?ambiance=jour#/carnet`, { waitUntil: 'networkidle' });
  verifier(await page.isVisible('.fautes >> text=日記'), 'journal : correction absente du carnet de fautes');
  await ctx.close();
}

// Séance 8 : l'article de Riho (serveur simulé) : liste, préparation, phrases, question, 4/3/2.
{
  const ctx = await navigateur.newContext({ viewport: formats.telephone, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.mode', 'ecrit');
    localStorage.setItem('keiko.phrase', 'phrase d’essai');
  });
  const article = {
    titre: '日本レコード大賞',
    url: 'https://meikasensei.com/intermediate/japan-record-awards-2/',
    paragraphes: [
      'みなさんは日本の「レコード大賞」を知っていますか。日本でいちばん有名な音楽の賞です。',
      '2020年はLiSAの「炎」が大賞をとりました。映画「鬼滅の刃」の主題歌です。',
    ],
    resume_fr:
      'Le Japan Record Award est le prix musical le plus connu du Japon. LiSA l’a gagné en 2020. Les nominés de l’année viennent d’être annoncés.',
    vocabulaire: [
      { mot: '大賞', lecture: 'たいしょう', sens: 'grand prix' },
      { mot: '主題歌', lecture: 'しゅだいか', sens: 'chanson thème' },
    ],
    phrases_cles: [
      {
        ja: 'レコード大賞は日本でいちばん有名な音楽の賞です。',
        fr: 'Le Record Award est le prix musical le plus connu du Japon.',
        note: 'いちばん + adjectif',
      },
    ],
    structures: [{ forme: '～について', sens: 'à propos de', exemple: '音楽について話す' }],
    questions: [{ ja: 'レコード大賞を見たことがありますか。', fr: 'Tu as déjà regardé le Record Award ?' }],
  };
  await ctx.route(
    (u) => u.hostname.endsWith('.workers.dev'),
    (route) => {
      const req = route.request();
      const chemin = new URL(req.url()).pathname;
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      const json = (corps) => route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(corps) });
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      if (chemin === '/articles')
        return json([
          { titre: '日本レコード大賞 | Japan Record Awards', url: article.url, date: '2026-12-01' },
          {
            titre: '七夕そうめん | Tanabata Somen Noodles',
            url: 'https://meikasensei.com/intermediate/tanabata-somen-noodles-2/',
            date: '2026-07-10',
          },
        ]);
      if (chemin === '/article') return json(article);
      if (chemin === '/sous-titres')
        return json({
          id: 'A8GE2aUMzco',
          titre: 'カジュアルで自然な日本語の話し方',
          auto: true,
          lignes: [
            { debut: 0, fin: 2.5, texte: 'みなさん、' },
            { debut: 2.5, fin: 5, texte: 'こんにちは。' },
            { debut: 5, fin: 8, texte: '今日はカフェの話をします。' },
            { debut: 8, fin: 13, texte: '最近、よく一人でカフェに行きます。' },
          ],
        });
      if (chemin === '/journal')
        return json({
          version_naturelle: 'はい、去年初めてテレビで見ました。',
          corrections: [
            {
              donne: '去年見たことある',
              correction: '去年初めて見ました',
              remarque: 'Pour une première fois datée, 初めて + passé.',
              categorie: 'conjugaison',
            },
          ],
          commentaire: 'Réponse claire. Ajoute ton avis avec ～と思います.',
        });
      if (chemin === '/sauvegarde') return json(null);
      return json({ reclame: true, ok: true, depense: 0, plafond: 5 });
    },
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`riho : ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(`riho : ${m.text()}`));
  await page.clock.install();
  await page.goto(`${base}?ambiance=jour#/`, { waitUntil: 'networkidle' });
  await page.click('.onglet >> text=Carnet');
  await page.click('text=Ouvrir les outils');
  await page.click('text=L’article de la semaine');
  await page.waitForSelector('.article-choix');
  await page.screenshot({ path: 'captures/telephone-jour-29-riho-choix.png', fullPage: true });
  // Le bouton « Coller l'article » lit le presse-papiers (ici un lien partagé avec son titre).
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base });
  await page.evaluate((u) => navigator.clipboard.writeText(`日本レコード大賞 ${u}`), article.url);
  await page.click('text=Coller l’article');
  await page.waitForSelector('.texte-article');
  await page.click('.vocabulaire summary');
  await page.screenshot({ path: 'captures/telephone-jour-30-riho-lire.png', fullPage: true });
  await page.click('.segments button >> nth=1');
  await page.fill('.phrase-cle .champ', 'レコードたいしょうはにほんでいちばんゆうめいなおんがくのしょうです');
  await page.click('text=Comparer');
  await page.waitForSelector('.phrase-cle.juste', { timeout: 20000 });
  await page.screenshot({ path: 'captures/telephone-jour-31-riho-phrases.png', fullPage: true });
  await page.click('.segments button >> nth=2');
  await page.click('.question-tete');
  await page.fill('.question-riho textarea', '去年見たことある');
  await page.click('text=Faire corriger');
  await page.waitForSelector('.correction-vue');
  await page.screenshot({ path: 'captures/telephone-jour-32-riho-question.png', fullPage: true });
  await page.click('.segments button >> nth=3');
  for (let t = 0; t < 3; t++) {
    await page.click('.recit .principal');
    await page.fill('.recit textarea', 'レコード大賞は日本でいちばん有名な音楽の賞です。'.repeat(3 - t));
    if (t === 0) await page.screenshot({ path: 'captures/telephone-jour-33-riho-432.png' });
    await page.clock.runFor(125_000);
  }
  await page.waitForSelector('.recit-fini');
  await page.click('text=Faire corriger le dernier récit');
  await page.waitForSelector('.recit-fini .correction-vue');
  await page.screenshot({ path: 'captures/telephone-jour-34-riho-432-fini.png', fullPage: true });
  // Sans IA branchée sur l'appareil : la phrase secrète se tape sur place.
  await page.evaluate(() => localStorage.removeItem('keiko.phrase'));
  await page.click('text=Changer');
  await page.waitForSelector('.article-riho .reglage-ia');
  await page.clock.runFor(1000);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'captures/telephone-jour-35-riho-sans-ia.png' });
  await page.click('.fermer');
  await page.waitForSelector('.segments');
  await page.click('.fermer');
  await page.waitForSelector('.outils');
  verifier(await page.isVisible('text=日本レコード大賞'), 'riho : l’article en cours n’apparaît pas dans Outils');

  // 聞 Dictée : une phrase tapée (fausse), une abandonnée, puis on va au bilan.
  await page.click('.entree.sora');
  await page.waitForSelector('.dictee-ecran .lancer');
  await page.click('.dictee-ecran .lancer');
  await page.waitForSelector('.dictee-carte .champ');
  await page.fill('.dictee-carte .champ', 'あめ');
  await page.click('text=Vérifier');
  await page.waitForSelector('.verdict-dictee');
  await page.screenshot({ path: 'captures/telephone-jour-36-dictee.png', fullPage: true });
  for (let n = 1; n < 8; n++) {
    await page.click('text=Suivante');
    await page.click('text=Je n’ai pas compris');
  }
  await page.click('text=Voir le bilan');
  await page.waitForSelector('.dictee-bilan');
  await page.clock.runFor(1000);
  await page.screenshot({ path: 'captures/telephone-jour-37-dictee-bilan.png', fullPage: true });
  await page.click('text=Terminer');
  await page.waitForSelector('.outils');
  await page.screenshot({ path: 'captures/telephone-jour-38-outils.png', fullPage: true });

  // 行 Mains libres, en mode discret : la voix demande, attend, donne la réponse, enchaîne.
  await page.click('.entree >> text=Mains libres');
  await page.waitForSelector('.trajet-mode');
  await page.screenshot({ path: 'captures/telephone-jour-39-trajet-choix.png' });
  await page.click('text=Discret');
  await page.waitForSelector('.trajet-scene');
  for (let n = 0; n < 6 && !(await page.isVisible('.trajet-reste')); n++) await page.clock.runFor(1000);
  await page.screenshot({ path: 'captures/telephone-jour-40-trajet-ecoute.png' });
  for (let n = 0; n < 20 && !(await page.isVisible('.trajet-reponse')); n++) await page.clock.runFor(1000);
  verifier(await page.isVisible('.trajet-reponse'), 'mains libres : la réponse ne vient pas');
  await page.screenshot({ path: 'captures/telephone-jour-41-trajet-reponse.png' });
  for (let n = 0; n < 400 && !(await page.isVisible('.trajet.fin')); n++) await page.clock.runFor(1000);
  verifier(await page.isVisible('.trajet.fin'), 'mains libres : la série ne se termine pas');
  await page.click('text=Terminer');
  await page.waitForSelector('.outils');

  // 観 Une vidéo : le lecteur YouTube est simulé, les sous-titres viennent du serveur simulé.
  await ctx.route('https://www.youtube.com/iframe_api', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.YT = { Player: function (el, o) {
        const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;color:#fff;background:#2b2b33;font:700 20px sans-serif'; d.textContent = '▶ YouTube'; el.replaceWith(d);
        let t = 0; this.seekTo = (s) => { t = s }; this.playVideo = () => {}; this.pauseVideo = () => {}; this.getCurrentTime = () => t;
        this.getDuration = () => 120; this.setPlaybackRate = () => {}; this.getVideoData = () => ({ title: '' }); this.destroy = () => {};
        Promise.resolve().then(() => o.events.onReady()); } };
        window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady();`,
    }),
  );
  await page.click('.entree.fuji:has-text("Une vidéo")');
  await page.fill('.video-ecran .champ', 'https://youtu.be/A8GE2aUMzco?si=x');
  await page.click('.video-ecran .lancer');
  // Sans IA sur l'appareil : on propose de coller la transcription.
  await page.waitForSelector('text=Pas de sous-titres trouvés');
  await page.screenshot({ path: 'captures/telephone-jour-42-video-sans-texte.png' });
  await page.evaluate(() => localStorage.setItem('keiko.phrase', 'phrase d’essai'));
  await page.click('.fermer');
  await page.waitForSelector('.outils');
  await page.click('.entree.fuji:has-text("Une vidéo")');
  await page.fill('.video-ecran .champ', 'https://youtu.be/A8GE2aUMzco?si=x');
  await page.click('.video-ecran .lancer');
  await page.waitForSelector('.passage');
  await page.screenshot({ path: 'captures/telephone-jour-43-video.png', fullPage: true });
  await page.fill('.passage .champ', 'みなさんこんにちは');
  await page.click('.passage >> text=Vérifier');
  await page.waitForSelector('.passage .dictee-phrase');
  verifier((await page.textContent('.passage .verdict-mot')) === 'Juste', 'vidéo : la dictée du passage n’est pas jugée juste');
  await page.screenshot({ path: 'captures/telephone-jour-44-video-texte.png', fullPage: true });
  await page.click('text=Suivant →');
  await page.click('.fermer');
  await page.waitForSelector('.video-choix');
  verifier((await page.textContent('.video-choix')).includes('1 / 2'), 'vidéo : la vidéo suivie n’est pas gardée');
  await page.click('.fermer');
  await page.waitForSelector('.outils');
  await page.click('.onglet >> text=Carnet');
  await page.click('.bouton-icone[aria-label=Réglages]');
  await page.waitForSelector('text=Installer Keiko');
  await page.screenshot({ path: 'captures/telephone-jour-45-carnet-installer.png', fullPage: true });
  await ctx.close();
}

// Séance 12 : la Saga en relais (serveur simulé) : coller l'épisode, analyse, 稽古, mots pour Anki.
{
  const ctx = await navigateur.newContext({ viewport: formats.telephone, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.mode', 'ecrit');
    localStorage.setItem('keiko.phrase', 'phrase d’essai');
  });
  const analyse = {
    tournures: [
      { forme: '～はずだ', sens: 'devrait (on s’y attend)', exemple: '明日は休みのはずだ。' },
      { forme: '～ことにする', sens: 'décider de', exemple: '私は、早く帰ることにした。' },
    ],
    phrases: [
      { fr: 'Le magasin devrait encore être ouvert.', ja: '店はまだ開いているはずだ。', kana: 'みせはまだあいているはずだ。', forme: '～はずだ' },
      { fr: 'J’ai décidé de rentrer à pied.', ja: '歩いて帰ることにした。', kana: 'あるいてかえることにした。', forme: '～ことにする' },
    ],
    questions: [
      {
        ja: '彼は何と言いましたか。',
        fr: 'Qu’a-t-il dit ?',
        consigne: 'Que demain, c’est congé.',
        reponse: '明日は休みだと言いました。',
        kana: 'あしたはやすみだといいました。',
      },
    ],
    mots: [
      { mot: '除雪車', lecture: 'じょせつしゃ', sens: 'chasse-neige', phrase: '除雪車の音がした。' },
      { mot: '峠', lecture: 'とうげ', sens: 'col (de montagne)', phrase: '峠のほうを見た。' },
    ],
  };
  await ctx.route(
    (u) => u.hostname.endsWith('.workers.dev'),
    (route) => {
      const req = route.request();
      const chemin = new URL(req.url()).pathname;
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      const json = (corps) => route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(corps) });
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      if (chemin === '/saga') return json(analyse);
      if (chemin === '/juger') return json({ verdict: 'juste', correction: '', explication: '', structure: true, categorie: 'aucune' });
      if (chemin === '/sauvegarde') return json(null);
      return json({ reclame: true, ok: true, depense: 0, plafond: 5 });
    },
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`saga : ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && erreurs.push(`saga : ${m.text()}`));
  await page.goto(`${base}?ambiance=jour#/`, { waitUntil: 'networkidle' });
  await page.click('.onglet >> text=Carnet');
  await page.click('text=Ouvrir les outils');
  await page.click('text=La Saga');
  await page.waitForSelector('.saga-coller');
  await page.screenshot({ path: 'captures/telephone-jour-46-saga-coller.png' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base });
  await page.evaluate(() =>
    navigator.clipboard.writeText(
      'Saga 2 · Épisode 4 · 雪の夜 · 3 décembre 2026\n\n夜の十時に、私は店に入った。外は雪が降っていた。\n「明日は休みのはずだ」と彼は言った。私は、早く帰ることにした。\n\nMots nouveaux\n除雪車（じょせつしゃ） : chasse-neige',
    ),
  );
  await page.click('text=Coller l’épisode');
  await page.waitForSelector('.saga-keiko');
  verifier((await page.textContent('.saga-titre')).includes('雪の夜'), 'saga : le titre de l’épisode manque');
  verifier(await page.isVisible('.puce-kata >> text=～はずだ'), 'saga : le kata はず n’est pas repéré');
  await page.screenshot({ path: 'captures/telephone-jour-47-saga.png', fullPage: true });
  await page.click('text=Copier pour Anki');
  const anki = await page.evaluate(() => navigator.clipboard.readText());
  verifier(anki.split('\n')[0].startsWith('除雪車\tじょせつしゃ\tchasse-neige'), 'saga : la copie pour Anki est fausse');
  await page.click('.saga-keiko .lancer');
  await page.waitForSelector('.exercice');
  verifier(await page.isVisible('text=物 雪の夜'), 'saga : l’exercice ne dit pas d’où il vient');
  await page.screenshot({ path: 'captures/telephone-jour-48-saga-construire.png' });
  await page.fill('.champ', '店はまだ開いているはずだ');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.exercice.juste');
  await page.click('.fermer');
  await page.click('.fermer');
  await page.waitForSelector('.outils');
  await page.click('.onglet >> text=Aujourd');
  await page.waitForSelector('.heros');
  verifier(await page.isVisible('.coche.faite >> text=Saga'), 'saga : coller l’épisode ne coche pas la Saga');
  await page.click('.coche >> text=Vidéo');
  verifier(await page.isVisible('.coche.faite >> text=Vidéo'), 'trace : la coche vidéo ne se fait pas');
  await page.screenshot({ path: 'captures/telephone-jour-49-aujourdhui-saga.png', fullPage: true });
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
