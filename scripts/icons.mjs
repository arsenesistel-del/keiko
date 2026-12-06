// Rend public/icon.svg en PNG (192, 512, et une version « maskable » avec marge).
import { readFile } from 'node:fs/promises';
import { lancer } from './chrome.mjs';

const svg = await readFile(new URL('../public/icon.svg', import.meta.url), 'utf8');
const navigateur = await lancer();
const page = await navigateur.newPage();
const sorties = [
  ['icon-192.png', 192, 0],
  ['icon-512.png', 512, 0],
  ['icon-maskable-512.png', 512, 0.12],
];
for (const [nom, taille, marge] of sorties) {
  await page.setViewportSize({ width: taille, height: taille });
  const pad = Math.round(taille * marge);
  await page.setContent(
    `<style>@import url('https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@600&display=block');
      html,body{margin:0;background:#f4ecdc}div{padding:${pad}px;width:${taille}px;height:${taille}px;box-sizing:border-box}
      svg{width:100%;height:100%;display:block}</style><div>${svg}</div>`,
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: new URL(`../public/${nom}`, import.meta.url).pathname, omitBackground: false });
  console.log(nom);
}
await navigateur.close();
