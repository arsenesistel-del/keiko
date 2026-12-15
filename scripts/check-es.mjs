import { readFileSync } from 'node:fs';
// L'espagnol dans Chrome sans écran : la bascule, Hoy, une lección au clavier (une réponse juste
// tapée, le reste « Je sèche »), la cérémonie, Hoy après, les structures. Captures dans captures/es/.
// CHROME=/opt/pw-browsers/chromium node scripts/check-es.mjs   (après npm run build)
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

if (/ESPAGNOL_ACTIF = false/.test(readFileSync(new URL('../src/langue.ts', import.meta.url), 'utf8'))) {
  console.log('Espagnol débranché (src/langue.ts) : rien à vérifier.');
  process.exit(0);
}

const serveur = await preview({ preview: { port: 4175, strictPort: true } });
const base = 'http://localhost:4175/';
await mkdir('captures/es', { recursive: true });
const navigateur = await lancer();
const erreurs = [];
const verifier = (c, m) => c || erreurs.push(m);

for (const [nom, viewport] of Object.entries({ telephone: { width: 390, height: 844 }, pc: { width: 1280, height: 800 } })) {
  for (const ambiance of ['jour', 'soir']) {
    const ctx = await navigateur.newContext({ viewport, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await ctx.addInitScript(() => {
      localStorage.setItem('keiko.familier.etapeVue', '9');
      localStorage.getItem('keiko.mode') ?? localStorage.setItem('keiko.mode', 'ecrit');
    });
    const page = await ctx.newPage();
    const ici = `${nom}-${ambiance}`;
    page.on('pageerror', (e) => erreurs.push(`${ici} : ${e.message}`));
    const cap = (n, entiere = false) => page.screenshot({ path: `captures/es/${ici}-${n}.png`, fullPage: entiere });
    await page.goto(`${base}?ambiance=${ambiance}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.heros');
    await page.click('.bascule-langue >> text=ES');
    await page.waitForSelector('.hoy .heros');
    await page.waitForTimeout(300);
    await cap('1-hoy', nom === 'telephone');
    await page.click('.hoy .lancer');
    await page.waitForSelector('.es-presentation');
    await cap('2-presentation');
    await page.click("text=C'est parti");
    await page.waitForSelector('.es-exercice');
    await cap('3-exercice');
    // La première : la bonne forme (ser, « soy »).
    await page.fill('.champ', 'soy');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.verdict.juste');
    await cap('4-juste');
    await page.keyboard.press('Enter');
    let tours = 0;
    while (!(await page.$('.lecon-finie, .fin')) && tours++ < 60) {
      if (await page.$('.es-presentation')) {
        await page.click("text=C'est parti");
        continue;
      }
      await page.waitForSelector('.es-exercice');
      if (tours === 3) {
        await page.fill('.champ', 'estoy');
        await page.keyboard.press('Enter');
        await page.waitForSelector('.verdict');
        await cap('5-faux');
        await page.click('text=Suivant');
        continue;
      }
      await page.click('text=Je sèche');
      await page.waitForSelector('.verdict');
      await page.click('text=Suivant');
    }
    await page.waitForSelector('.lecon-finie');
    await cap('6-lecon-finie');
    await page.click('.lecon-finie .lancer');
    await page.waitForSelector('.fin');
    await cap('7-fin');
    await page.click('text=Terminer');
    await page.waitForSelector('.hoy .heros.fait');
    await page.waitForTimeout(300);
    await cap('8-hoy-faite', nom === 'telephone');
    await page.click('.onglet >> nth=1');
    await page.waitForSelector('.liste-es');
    await page.click('.case-es-tete >> nth=1');
    await page.waitForTimeout(200);
    await cap('9-structures', nom === 'telephone');
    verifier((await page.$$('.case-es')).length === 17, `${ici} : pas 17 structures`);
    // Retour au japonais : l'accueil japonais revient.
    await page.click('.bascule-langue >> text=日本語');
    await page.goto(`${base}?ambiance=${ambiance}#/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.aujourdhui:not(.hoy) .heros');
    await ctx.close();
  }
}
await navigateur.close();
serveur.httpServer.close();
if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('Español OK : captures dans captures/es/');
