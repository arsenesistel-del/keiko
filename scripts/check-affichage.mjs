// L'affichage de la leçon sur de vrais formats de téléphone, furigana affichés : chaque type
// d'exercice, avant et après la réponse. On cherche les phrases cassées en morceaux, ce qui déborde
// en largeur, l'en-tête qui sort de l'écran et le verdict introuvable.
// CHROME=/opt/pw-browsers/chromium node scripts/check-affichage.mjs   (après npm run build)
import { mkdir } from 'node:fs/promises';
import { createServer, preview } from 'vite';
import { lancer, passerRafale } from './chrome.mjs';

const dossier = 'captures/affichage';
await mkdir(dossier, { recursive: true });
// Les exercices viennent du vrai catalogue : pour chaque palier, les plus longs à l'écran.
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { EXERCICES } = await vite.ssrLoadModule('/src/kata/moteur.ts');
const long = (e) => (e.base ?? '').length * 2 + (e.avant ?? '').length + (e.apres ?? '').length + e.fr.length + (e.consigne ?? '').length;
const ids = [4, 1, 2, 3].flatMap((p) => {
  const tous = [...EXERCICES.values()].filter((e) => e.palier === p).sort((a, b) => long(b) - long(a));
  return [tous[0], tous[1], tous[Math.floor(tous.length / 2)]].map((e) => e.id);
});
// La question de la capture d'Arsène (22/12), qui se mettait en colonne, en premier.
ids.unshift([...EXERCICES.values()].find((e) => e.base === '誕生日に何がほしい？').id);
await vite.close();

const serveur = await preview({ preview: { port: 4184, strictPort: true } });
const navigateur = await lancer();
const erreurs = new Set();

/** Dans la page : ce qui ne va pas à l'écran en ce moment. */
const examiner = () => {
  const soucis = [];
  const nom = (e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`;
  for (const e of document.querySelectorAll('main *')) {
    const st = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    if (!r.width || st.visibility === 'hidden') continue;
    if (/flex|grid/.test(st.display) && !e.closest('button, svg')) {
      const textes = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
      const autres = [...e.children].filter((c) => c.tagName === 'SPAN' && c.getAttribute('lang') === 'ja');
      // Un texte coupé autour d'un bout de japonais, ou des furigana posés à même la boîte.
      if (textes.length > 1 && autres.length) soucis.push(`phrase cassée dans ${nom(e)} : ${e.textContent.slice(0, 50)}`);
      if ([...e.children].some((c) => c.tagName === 'RUBY')) soucis.push(`furigana en morceaux dans ${nom(e)}`);
    }
    if (r.right > innerWidth + 1 && !e.closest('svg, .bande, .horizon, [aria-hidden=true]')) soucis.push(`déborde à droite : ${nom(e)}`);
  }
  // Une phrase ne revient à la ligne que si la largeur manque.
  for (const e of document.querySelectorAll('main .texte-ja')) {
    const morceaux = [...e.children].map((c) => c.getClientRects()).filter((r) => r.length);
    const boite = e.closest('p, li, div').getBoundingClientRect();
    for (let k = 1; k < morceaux.length; k++) {
      const a = morceaux[k - 1][morceaux[k - 1].length - 1];
      const b = morceaux[k][0];
      if (b.top > a.bottom - 4 && a.right + b.width < boite.right - 60 && b.width < 60)
        soucis.push(`retour à la ligne inutile : ${e.textContent.slice(0, 40)}`);
    }
  }
  const barre = document.querySelector('.keiko > .barre')?.getBoundingClientRect();
  if (barre && barre.top < -12) soucis.push(`l'en-tête sort de l'écran (${Math.round(barre.top)})`);
  const suivant = document.querySelector('.saisie.tranche .principal')?.getBoundingClientRect();
  if (suivant && suivant.bottom > innerHeight + 1) soucis.push(`« Suivant » sous l'écran (${Math.round(suivant.bottom)} pour ${innerHeight})`);
  const cible = document.querySelector('.carte.exercice .cible')?.getBoundingClientRect();
  const feuille = document.querySelector('.saisie.tranche')?.getBoundingClientRect();
  if (cible && feuille && cible.bottom > feuille.top + 2) soucis.push(`la réponse passe sous la feuille du verdict`);
  return soucis;
};

for (const [format, viewport] of Object.entries({
  petit: { width: 360, height: 640 },
  arsene: { width: 384, height: 742 },
  grand: { width: 412, height: 800 },
}))
  for (const mode of ['oral', 'ecrit']) {
    const ctx = await navigateur.newContext({ viewport, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await ctx.addInitScript(
      ({ ids, mode }) => {
        localStorage.setItem('keiko.familier.etapeVue', '9');
        localStorage.setItem('keiko.mode', mode);
        localStorage.setItem('keiko.micro', 'chrome');
        localStorage.setItem('keiko.furigana', 'oui');
        window.SpeechRecognition = window.webkitSpeechRecognition = class {
          start() {}
          abort() {}
          stop() {}
        };
        if (sessionStorage.getItem('seme')) return;
        sessionStorage.setItem('seme', '1');
        const d = new Date();
        if (d.getHours() < 4) d.setDate(d.getDate() - 1);
        const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const file = ids.map((id) => ({ type: 'ex', ex: { id }, essai: 1 }));
        localStorage.setItem(
          'keiko.seance',
          JSON.stringify({
            jour,
            focus: '',
            file,
            i: 0,
            bilan: { exercices: 0, justes: 0, reflexes: 0 },
            gagnes: [],
            serie: 0,
            meilleure: 0,
            forceAvant: 0,
          }),
        );
      },
      { ids, mode },
    );
    const page = await ctx.newPage();
    page.on('pageerror', (e) => erreurs.add(`${format} ${mode} : ${e.message}`));
    await page.goto('http://localhost:4184/?ambiance=jour&heure=17&forme=1#/keiko', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    for (let k = 0; k < ids.length; k++) {
      if (await passerRafale(page)) continue;
      await page.waitForSelector('.saisie');
      const ici = `${format} ${mode} ${k} ${(await page.textContent('.kata-etiquette')).trim()}`;
      await page.waitForTimeout(150);
      // Au clavier, le champ actif peut faire défiler : c'est voulu.
      if (mode === 'oral' && (await page.evaluate(() => scrollY)) > 0) erreurs.add(`${ici} : l'exercice commence déjà défilé`);
      const noter = async (quand) => (await page.evaluate(examiner)).forEach((s) => erreurs.add(`${ici}, ${quand} : ${s}`));
      await noter('avant');
      await page.screenshot({ path: `${dossier}/${format}-${mode}-${k}-a.png` });
      await page.click('text=Je sèche');
      await page.waitForSelector('.verdict');
      await page.waitForTimeout(250);
      await noter('après');
      await page.screenshot({ path: `${dossier}/${format}-${mode}-${k}-b.png` });
      await page.evaluate(() => scrollTo(0, 9999));
      await page.waitForTimeout(100);
      await noter('défilé');
      await page.click('.saisie.tranche .principal');
    }
    await ctx.close();
  }
await navigateur.close();
serveur.httpServer.close();
console.log(erreurs.size ? [...erreurs].join('\n') : `Affichage : rien à signaler. Captures dans ${dossier}/`);
process.exit(erreurs.size ? 1 : 0);
