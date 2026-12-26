// Coup d'œil rapide sur l'interface : les écrans principaux, téléphone et PC, jour et soir,
// dans captures/vue/. Plus court que check:ui, pour travailler le visuel.
// CHROME=/opt/pw-browsers/chromium node scripts/vue.mjs [telephone|pc] [jour|soir]
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer, passerRafale } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4174, strictPort: true } });
const base = 'http://localhost:4174/';
await mkdir('captures/vue', { recursive: true });
const navigateur = await lancer();
const formats = { telephone: { width: 390, height: 844 }, pc: { width: 1280, height: 800 } };
const [fFiltre, aFiltre] = process.argv.slice(2);
const erreurs = [];

for (const [nom, taille] of Object.entries(formats)) {
  if (fFiltre && fFiltre !== nom) continue;
  for (const ambiance of ['jour', 'soir']) {
    if (aFiltre && aFiltre !== ambiance) continue;
    const ctx = await navigateur.newContext({ viewport: taille, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await ctx.addInitScript(() => {
      localStorage.getItem('keiko.familier.etapeVue') ?? localStorage.setItem('keiko.familier.etapeVue', '9');
      localStorage.getItem('keiko.mode') ?? localStorage.setItem('keiko.mode', 'ecrit');
    });
    const page = await ctx.newPage();
    const ici = `${nom}-${ambiance}`;
    page.on('pageerror', (e) => erreurs.push(`${ici} : ${e.message}`));
    const cap = (n, entiere = false) => page.screenshot({ path: `captures/vue/${ici}-${n}.png`, fullPage: entiere });
    const aller = async (h, sel) => {
      await page.goto(`${base}?ambiance=${ambiance}#/${h}`, { waitUntil: 'networkidle' });
      if (sel) await page.waitForSelector(sel);
      await page.waitForTimeout(250);
    };

    await aller('', '.heros');
    await cap('01-accueil');
    if (nom === 'telephone') await cap('01b-accueil-entier', true);
    await page.click('.lancer');
    await page.waitForSelector('.formes-pret, .regle-jour, .regle-pret');
    await passerRafale(page);
    await page.waitForSelector('.presentation');
    await cap('02-presentation');
    await page.click("text=C'est parti");
    await page.waitForSelector('.champ');
    await cap('03-exercice');
    await page.fill('.champ', 'まちがい');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.verdict.faux');
    await page.waitForTimeout(300);
    await cap('04-faux');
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
        if (tours < 12) await cap('05-repete');
        await page.click('text=Je n’ai pas compris');
      } else await page.click('text=Je sèche');
      await page.waitForSelector('.verdict');
      await page.click('button:text-is("Suivant")');
    }
    if (await page.$('.lecon-finie')) {
      await page.waitForTimeout(300);
      await cap('05b-lecon-finie');
      await page.click('.lecon-finie .lancer');
    }
    await page.waitForSelector('.fin');
    await page.waitForTimeout(400);
    await cap('06-fin');
    await aller('', '.heros');
    await cap('06b-accueil-lecon-faite');
    if (nom === 'telephone') await cap('06c-accueil-lecon-faite-entier', true);
    await aller('kata', '.grille-kata');
    await cap('07-kata');
    await page.click('.case-kata >> nth=0');
    await page.waitForSelector('.detail-kata');
    await cap('08-detail');
    await aller('carnet', '.tuiles');
    await cap('09-carnet');
    if (nom === 'telephone') await cap('09b-carnet-entier', true);
    for (const [h, sel, n] of [
      ['reglages', 'main.reglages', '10-reglages'],
      ['rang', '.rang-page', '11-rang'],
      ['semaine', '.semaine-page, main', '12-semaine'],
      ['familier', 'main', '13-familier'],
      ['outils', 'main', '14-outils'],
    ]) {
      try {
        await aller(h, sel);
        await cap(n, h === 'reglages');
      } catch (e) {
        erreurs.push(`${ici} ${h} : ${e.message.split('\n')[0]}`);
      }
    }
    await ctx.close();
  }
}
// Au micro (reconnaissance simulée) : l'exercice tel qu'il s'ouvre par défaut.
for (const ambiance of ['jour', 'soir']) {
  if ((fFiltre && fFiltre !== 'telephone') || (aFiltre && aFiltre !== ambiance)) continue;
  const ctx = await navigateur.newContext({ viewport: formats.telephone, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    localStorage.setItem('keiko.familier.etapeVue', '9');
    localStorage.setItem('keiko.mode', 'oral');
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() {
        setTimeout(() => this.onstart?.(), 10);
      }
      abort() {}
      stop() {}
    };
  });
  const page = await ctx.newPage();
  await page.goto(`${base}?ambiance=${ambiance}#/keiko`, { waitUntil: 'networkidle' });
  await page.click("text=C'est parti");
  await page.waitForSelector('.ecoute');
  await page.waitForTimeout(300);
  await page.screenshot({ path: `captures/vue/telephone-${ambiance}-15-micro.png` });
  await page.click('button.parler');
  await page.waitForSelector('.micro-actions');
  await page.evaluate(() => window.keikoMicro.injecter('もっと早く出れば良かった'));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `captures/vue/telephone-${ambiance}-16-micro-dit.png` });
  await ctx.close();
}
await navigateur.close();
serveur.httpServer.close();
if (erreurs.length) console.log(erreurs.join('\n'));
console.log('captures/vue prêtes');
process.exit(0);
