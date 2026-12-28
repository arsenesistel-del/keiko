// La machine à capsules et la penderie, en vrai : sert dist/, donne des jetons, tire une capsule puis
// dix, porte ce qui sort, habille le renard depuis l'accueil, garde une tenue, échange des éclats.
// Captures dans captures/gacha/.
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { lancer } from './chrome.mjs';

const serveur = await preview({ preview: { port: 4186, strictPort: true } });
const base = 'http://localhost:4186/';
await mkdir('captures/gacha', { recursive: true });
const navigateur = await lancer();
const erreurs = [];
const verifier = (ok, quoi) => {
  console.log(`${ok ? '✓' : '✗'} ${quoi}`);
  if (!ok) erreurs.push(quoi);
};
const lireDb = (page, cle) =>
  page.evaluate(
    (cle) =>
      new Promise((ok) => {
        const r = indexedDB.open('keiko');
        r.onsuccess = () => {
          const q = r.result.transaction('reglages').objectStore('reglages').get(cle);
          q.onsuccess = () => (r.result.close(), ok(q.result ?? []));
        };
      }),
    cle,
  );
const preparer = (page, eclats) =>
  page.evaluate(async (eclats) => {
    const cle = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const db = await new Promise((ok) => {
      const r = indexedDB.open('keiko');
      r.onsuccess = () => ok(r.result);
    });
    const tx = db.transaction(['journal', 'reglages'], 'readwrite');
    for (let i = 0; i < 30; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      tx.objectStore('journal').put({ cartes: 14, justes: 11, nouvelles: 2, caracteres: 90, lecon: true }, cle(d));
    }
    // Cinq fois le même : quatre doubles, donc des éclats.
    if (eclats)
      tx.objectStore('reglages').put(
        Array.from({ length: 7 }, (_, i) => ({ id: `t${i}`, le: `2026-12-28T10:00:0${i}.000Z`, lot: 'p:goma', r: 1 })),
        'gacha',
      );
    await new Promise((ok) => (tx.oncomplete = ok));
    db.close();
    localStorage.setItem('keiko.familier.etapeVue', '2');
    localStorage.setItem('keiko.mode', 'ecrit');
    localStorage.setItem('keiko.son', 'non');
  }, eclats);

const FORMATS = {
  telephone: { viewport: { width: 390, height: 844 }, hasTouch: true, ambiance: 'soir' },
  petit: { viewport: { width: 360, height: 640 }, hasTouch: true, ambiance: 'jour' },
  pc: { viewport: { width: 1280, height: 860 }, ambiance: 'jour' },
  calme: { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', ambiance: 'jour' },
};
await Promise.all(
  Object.entries(FORMATS).map(async ([nom, { ambiance, ...format }]) => {
    const ctx = await navigateur.newContext({ ...format, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => erreurs.push(`${nom} : ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && erreurs.push(`${nom} : ${m.text()}`));
    const cap = (n) => page.screenshot({ path: `captures/gacha/${nom}-${n}.png` });
    const dit = (ok, quoi) => verifier(ok, `${nom} : ${quoi}`);
    const url = `${base}?ambiance=${ambiance}&forme=2`;
    const jetons = async () => Number(await page.textContent('.gacha-jetons b'));
    const deborde = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await page.goto(url, { waitUntil: 'networkidle' });
    await preparer(page, true);
    await page.reload({ waitUntil: 'networkidle' });

    // De l'accueil, un toucher suffit pour l'habiller, un autre pour la machine.
    await page.click('.vue-gestes button:first-child');
    await page.waitForSelector('.penderie .habit');
    await page.click('.penderie [data-rayon=p]');
    await page.locator('.penderie .habit', { hasText: 'Sésame' }).click();
    dit((await page.evaluate(() => JSON.parse(localStorage.getItem('keiko.familier')).pelage)) === 'goma', 'un toucher, et le pelage est porté');
    await page.click('.penderie-gestes button:nth-child(2)');
    dit((await page.evaluate(() => JSON.parse(localStorage.getItem('keiko.familier.coordonnes')).length)) === 1, 'la tenue est gardée');
    await page.click('.penderie-gestes button:last-child');
    dit((await page.evaluate(() => JSON.parse(localStorage.getItem('keiko.familier')).pelage)) === 'sumi', 'annuler rend l’ancienne');
    await page.click('.penderie-gestes button:first-child');
    await page.waitForTimeout(500);
    await cap('1-penderie');
    dit((await deborde()) <= 0, 'rien ne dépasse, penderie ouverte');
    await page.goBack();
    await page.waitForSelector('.penderie', { state: 'detached' });
    dit(!!(await page.$('.aujourdhui')), 'le bouton retour ferme la penderie et reste sur l’accueil');

    await page.click('.vue-gacha');
    await page.waitForSelector('.gacha-toile');
    await page.waitForTimeout(900);
    await cap('2-machine');
    dit((await deborde()) <= 0, 'rien ne dépasse, machine');
    const depart = await jetons();
    dit(depart > 20, `${depart} jetons au départ`);

    // La manivelle : un tour au doigt.
    const m = await (await page.$('.gacha-manivelle')).boundingBox();
    const [cx, cy, r] = [m.x + m.width / 2, m.y + m.height / 2, m.width * 0.36];
    await page.mouse.move(cx + r, cy);
    await page.mouse.down();
    for (let a = 0; a <= 6.2; a += 0.25) await page.mouse.move(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    await page.mouse.up();
    const calme = nom === 'calme';
    if (!calme) {
      // La course dans les torii, qu'un toucher passe.
      await page.waitForSelector('.gacha-plein', { timeout: 8000 });
      await page.waitForTimeout(700);
      await cap('3-course');
      if (nom === 'telephone') await page.waitForTimeout(3600);
      else await page.click('.gacha-plein');
    }
    await page.waitForSelector('.gacha-capsule', { timeout: calme ? 2500 : 8000 });
    dit(!(await page.$('.gacha-plein')), calme ? 'pas de course si on préfère le calme' : 'la course se passe d’un toucher ou finit seule');
    await page.waitForTimeout(600);
    await cap('3-capsule');
    for (let i = 0; i < 4 && (await page.$('.gacha-capsule')); i++) {
      await page.click('.gacha-capsule');
      await page.waitForTimeout(950);
    }
    if (await page.$('.gacha-plein')) await page.click('.gacha-plein');
    await page.waitForSelector('.gacha-montre');
    await page.waitForTimeout(calme ? 100 : 1900);
    await cap('4-montre');
    const sorti = (await lireDb(page, 'gacha')).at(-1).lot;
    await page.click('.gacha-suite .gacha-bouton:first-child');
    await page.waitForSelector('.gacha-voile', { state: 'detached' });
    const porte = await page.evaluate(() => localStorage.getItem('keiko.familier'));
    dit(porte.includes(`"${sorti.slice(2)}"`), `${sorti} est porté`);
    dit((await jetons()) === depart - 1, 'un jeton dépensé');

    await page.click('.gacha-tirer.dix');
    if (!calme) await page.click('.gacha-plein', { timeout: 9000 });
    await page.waitForSelector('.gacha-capsule', { timeout: 9000 });
    await page.click('.gacha-fil button');
    await page.waitForSelector('.gacha-bilan li:nth-child(10)');
    await page.waitForTimeout(900);
    await cap('5-bilan');
    const dix = (await lireDb(page, 'gacha')).slice(-10);
    dit(dix.length === 10 && dix.some((t) => t.r >= 3), 'dix capsules, dont une superbe au moins');
    dit((await jetons()) === depart - 11, 'dix jetons dépensés');
    await page.locator('.gacha-bilan ~ .gacha-suite button', { hasText: 'Fermer' }).click();

    // L'album : un objet qui manque, contre des éclats.
    const eclats = Number(await page.textContent('.gacha-eclats b'));
    await page.click('.gacha-genres button:nth-child(2)');
    await page.waitForTimeout(700);
    await cap('6-techniques');
    await page.locator('.gacha-lot.manque').last().click();
    await page.waitForSelector('.gacha-voile.fiche-lot');
    // La capsule seule a pu lui apprendre une technique : on compare à ce qu'il savait.
    const savait = await page.evaluate(() => JSON.parse(localStorage.getItem('keiko.familier') ?? '{}').technique ?? null);
    const bouton = page.locator('.fiche-lot .gacha-bouton').first();
    dit(await bouton.isEnabled(), `on peut échanger (${eclats} éclats)`);
    await bouton.click();
    await page.waitForFunction(() => document.querySelector('.fiche-lot .gacha-bouton')?.textContent === 'La lui apprendre');
    dit(Number(await page.textContent('.gacha-eclats b')) < eclats, 'les éclats sont dépensés, l’objet est à lui');
    await page.waitForTimeout(400);
    await cap('6-fiche');
    await page.locator('.fiche-lot .gacha-bouton').last().click();

    // 技 : la technique échangée se porte, et il la fait sur l'accueil.
    dit(
      (await page.evaluate(() => JSON.parse(localStorage.getItem('keiko.familier') ?? '{}').technique ?? null)) === savait,
      'l’échange ne change rien à sa tenue',
    );

    // Tout reste après un rechargement.
    const avant = await jetons();
    await page.reload({ waitUntil: 'networkidle' });
    dit((await jetons()) === avant, 'la bourse est la même après rechargement');

    // 狐の間 : l'habiller d'abord.
    await page.goto(`${url}#/familier`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.vestiaire .objet');
    await page.waitForTimeout(500);
    await cap('7-chambre');
    const y = await page.evaluate(() => document.querySelector('.onglets-garde').getBoundingClientRect().top);
    dit(y < format.viewport.height, `les rayons se voient sans défiler (${Math.round(y)} px)`);
    dit((await deborde()) <= 0, 'rien ne dépasse, 狐の間');
    await ctx.close();
  }),
);
await navigateur.close();
await serveur.close();
if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log('ガチャ : tout va bien.');
process.exit(0);
