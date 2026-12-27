// Séance en pause puis reprise (même contenu, compte qui suit), et micro : Annuler, voyelle parasite.
// CHROME=/opt/pw-browsers/chromium node scripts/check-seance.mjs  (après npm run build)
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer, passerRafale } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4175, strictPort: true } });
const base = 'http://localhost:4175/';
await mkdir('captures/seance', { recursive: true });
const navigateur = await lancer();
const erreurs = [];
const verifier = (ok, m) => ok || erreurs.push(m);
const taille = { width: 390, height: 844 };

// 1. Pause et reprise, au clavier.
{
  const ctx = await navigateur.newContext({ viewport: taille, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    // La faute revient 3 à 5 exercices plus loin, au hasard : fixé à 5, elle ne tombe pas dans les trois premiers.
    Math.random = () => 0.9;
    localStorage.getItem('keiko.familier.etapeVue') ?? localStorage.setItem('keiko.familier.etapeVue', '9');
    localStorage.setItem('keiko.mode', 'ecrit');
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`pause : ${e.message}`));
  await page.goto(`${base}?ambiance=soir`, { waitUntil: 'networkidle' });
  const annonce = await page.textContent('.heros-duree');
  const annonces = Number(annonce.match(/(\d+) exercices/)?.[1]);
  await page.click('.lancer');
  await page.waitForSelector('.formes-pret, .regle-jour, .regle-pret');
  // L'échauffement est la première étape de la leçon.
  await passerRafale(page);
  await page.click("text=C'est parti");
  const compte = async () => (await page.textContent('.barre .compte'))?.trim();
  await page.waitForSelector('.champ');
  verifier((await compte()) === `2 / ${annonces}`, `pause : compte de départ ${await compte()} pour ${annonces} annoncés`);
  // Une faute (elle reviendra hors du compte), puis deux « Je sèche ».
  await page.fill('.champ', 'まちがい');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.verdict.faux');
  await page.keyboard.press('Enter');
  for (let k = 0; k < 2; k++) {
    if (await page.$('.presentation')) await page.click("text=C'est parti");
    await page.waitForSelector('.champ');
    if (await page.$('.ecoute-item')) await page.click('text=Je n’ai pas compris');
    else await page.click('text=Je sèche');
    await page.click('text=Suivant');
  }
  if (await page.$('.presentation')) await page.click("text=C'est parti");
  await page.waitForSelector('.champ');
  const avant = await compte();
  const consigneAvant = await page.textContent('.carte.exercice .fr, .carte.exercice .idee');
  verifier(avant === `5 / ${annonces}`, `pause : après 3 exercices, compte ${avant}`);
  await page.click('button.fermer');
  await page.waitForSelector('.heros');
  const pause = await page.textContent('.heros');
  verifier(/en pause/.test(pause) && /4 faites sur/.test(pause) && /Reprendre/.test(pause), `pause : accueil sans reprise (${pause.slice(0, 120)})`);
  await page.screenshot({ path: 'captures/seance/1-accueil-en-pause.png' });
  // On revient : même exercice, même compte.
  await page.reload({ waitUntil: 'networkidle' });
  await page.click('.lancer');
  await page.waitForSelector('.carte.exercice, .presentation');
  verifier((await compte()) === avant, `pause : reprise à ${await compte()} au lieu de ${avant}`);
  const consigneApres = await page.textContent('.carte.exercice .fr, .carte.exercice .idee');
  verifier(consigneApres === consigneAvant, `pause : pas le même exercice à la reprise (${consigneAvant} / ${consigneApres})`);
  await page.screenshot({ path: 'captures/seance/2-reprise.png' });
  await ctx.close();
}

// 2. Micro : Annuler oublie ce qui a été entendu ; un う parasite est compté juste avec un mot.
{
  const ctx = await navigateur.newContext({ viewport: taille, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.familier.etapeVue', '9');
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
  await page.goto(`${base}?ambiance=soir#/keiko/bayokatta`, { waitUntil: 'networkidle' });
  await page.click("text=C'est parti");
  await page.click('button.parler');
  await page.waitForSelector('.micro-actions');
  await page.evaluate(() => window.keikoMicro.injecter('あのー'));
  await page.screenshot({ path: 'captures/seance/3-micro-ecoute.png' });
  await page.click('text=Annuler');
  await page.waitForSelector('button.parler');
  verifier(!(await page.textContent('.ecoute-texte')).includes('あのー'), 'micro : Annuler a gardé le texte');
  await page.click('button.parler');
  await page.waitForTimeout(100);
  // bayokatta.1.0 : 出ればよかった, dit « でうればよかった ».
  await page.evaluate(() => window.keikoMicro.injecter('もっと早くでうればよかった'));
  await page.click('text=Envoyer');
  await page.waitForSelector('.verdict', { timeout: 30000 });
  verifier(await page.$('.verdict.juste'), 'micro : う parasite compté faux');
  verifier(/en trop/.test(await page.textContent('.verdict')), 'micro : pas de mot sur la prononciation');
  await page.screenshot({ path: 'captures/seance/4-micro-parasite.png' });
  await ctx.close();
}

// 3. L'IA ne répond pas : ni juste ni faux tant qu'il n'a pas comparé. Et une occasion manquée en 組手 amène sa structure.
for (const ambiance of ['jour', 'soir']) {
  const ctx = await navigateur.newContext({ viewport: taille, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.familier.etapeVue', '9');
    localStorage.setItem('keiko.mode', 'ecrit');
    localStorage.setItem('keiko.phrase', 'phrase d’essai');
  });
  await ctx.route(
    (u) => u.hostname.endsWith('.workers.dev'),
    (route) => route.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: '{}' }),
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(`à voir : ${e.message}`));
  await page.goto(`${base}?ambiance=${ambiance}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.heros');
  await page.evaluate(async () => {
    const db = await new Promise((ok) => (indexedDB.open('keiko').onsuccess = (e) => ok(e.target.result)));
    const tx = db.transaction(['cartes', 'reglages'], 'readwrite');
    tx.objectStore('cartes').put({ saut: 2, fsrs: { due: '2027-01-01T00:00:00Z' } }, 'saut:hazu');
    tx.objectStore('reglages').put([{ le: new Date().toISOString(), sujet: 'journee', cibles: [], tours: 6, caracteres: 60, latence: 2, plusLongue: 12, aides: 0, oraux: 0, occasions: ['tara'] }], 'kumite');
    await new Promise((ok) => (tx.oncomplete = ok));
  });
  // Recharger avant d'entrer dans la séance : elle est gardée dès qu'elle s'ouvre.
  await page.reload({ waitUntil: 'networkidle' });
  await page.goto(`${base}?ambiance=${ambiance}#/keiko/hazu`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.idee');
  await page.fill('.champ', 'にもつはあしたくるはずだ');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.a-voir');
  verifier(!(await page.$('.verdict.faux')), 'à voir : compté faux sans réponse de l’IA');
  await page.screenshot({ path: `captures/seance/5-a-toi-de-voir-${ambiance}.png` });
  await page.click("text=C'était juste");
  await page.waitForSelector('.verdict.juste');
  await page.click('.fermer');
  await page.goto(`${base}?ambiance=${ambiance}#/keiko`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.formes-pret, .regle-jour, .regle-pret');
  await passerRafale(page);
  let raison = null;
  for (let k = 0; k < 8 && !raison; k++) {
    await page.waitForSelector('.presentation, .champ');
    raison = await page.$('.presentation-raison');
    if (raison) await page.screenshot({ path: `captures/seance/6-raison-${ambiance}.png` });
    else if (await page.$('.presentation')) await page.click("text=C'est parti");
    else {
      await page.click('text=Je sèche');
      await page.click('text=Suivant');
    }
  }
  verifier(raison, 'occasion manquée : la structure n’arrive pas avec sa raison');
  await ctx.close();
}

await navigateur.close();
await serveur.close();
if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('séance : pause, reprise, micro, panne de l’IA et occasions vérifiés');
