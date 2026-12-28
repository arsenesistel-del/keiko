// 景 : les décors du 狐の間, en pixel art à la même échelle que le renard (un carré = un pixel
// du renard dans la scène). 160 × 57 carrés ; le sol commence à la ligne 36, là où il pose les pattes.
// Le fond est peint une fois ; ce qui bouge (decor-gacha.ts, VIE) passe par-dessus dix fois par seconde,
// seulement à l'écran, et jamais si l'appareil demande moins d'animations.

import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { SCENES, VIE, type R } from './decor-gacha';

export const DECOR_L = 160;
export const DECOR_H = 57;
const SOL = 36;

/** Un petit générateur pseudo-aléatoire, pour que chaque décor soit toujours le même. */
function graine(n: number) {
  return () => {
    n = (n * 9301 + 49297) % 233280;
    return n / 233280;
  };
}

function ciel(haut: string, bas: string, bandes = 6): R[] {
  // Un dégradé en bandes, comme les vieux jeux.
  const r: R[] = [];
  const h = Math.ceil(SOL / bandes);
  for (let i = 0; i < bandes; i++) r.push([0, i * h, DECOR_L, h + 1, melange(haut, bas, i / (bandes - 1))]);
  return r;
}
function melange(a: string, b: string, k: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa
    .map((v, i) =>
      Math.round(v + (pb[i] - v) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

function dojo(): R[] {
  const r: R[] = [];
  r.push([0, 0, DECOR_L, SOL, '#e9dcc0']);
  // Les poutres et le bandeau du haut.
  r.push([0, 0, DECOR_L, 4, '#5a3a22'], [0, 4, DECOR_L, 1, '#3a2414']);
  for (let x = 6; x < DECOR_L; x += 26) r.push([x, 5, 3, SOL - 5, '#7a5232'], [x + 2, 5, 1, SOL - 5, '#5a3a22']);
  // Le rouleau 稽古 au mur, et le petit autel.
  r.push(
    [90, 7, 12, 22, '#f7f0de'],
    [89, 6, 14, 2, '#3a2414'],
    [89, 29, 14, 2, '#3a2414'],
    [91, 8, 10, 1, '#c9b48a'],
    [95, 11, 2, 2, '#2b2420'],
    [94, 14, 4, 1, '#2b2420'],
    [95, 16, 2, 4, '#2b2420'],
    [94, 22, 4, 1, '#2b2420'],
    [95, 23, 2, 3, '#2b2420'],
    [93, 26, 2, 1, '#c4391f'],
  );
  r.push([60, 9, 18, 3, '#3a2414'], [62, 12, 14, 1, '#5a3a22'], [66, 7, 6, 2, '#c4391f']);
  // Le parquet ciré.
  for (let y = SOL; y < DECOR_H; y += 3) r.push([0, y, DECOR_L, 3, y % 2 ? '#a8794a' : '#9a6c40'], [0, y, DECOR_L, 1, '#b98a58']);
  for (let y = SOL, k = 0; y < DECOR_H; y += 3, k++) for (let x = (k * 11) % 23; x < DECOR_L; x += 23) r.push([x, y, 1, 3, '#7a5232']);
  // Le reflet de la fenêtre sur le sol.
  r.push([20, SOL + 2, 30, 10, '#ffffff', 0.08], [118, SOL + 4, 24, 8, '#ffffff', 0.06]);
  return r;
}

function chikurin(): R[] {
  const r: R[] = [...ciel('#cfe8b8', '#7fb36a')];
  const g = graine(7);
  const tiges = (n: number, couleurs: string[], large: number) => {
    for (let i = 0; i < n; i++) {
      const x = Math.floor(g() * DECOR_L);
      const c = couleurs[i % couleurs.length];
      r.push([x, 0, large, SOL + 2, c]);
      r.push([x, 0, 1, SOL + 2, melange(c, '#ffffff', 0.25)]);
      for (let y = 3 + Math.floor(g() * 6); y < SOL; y += 8 + Math.floor(g() * 3)) r.push([x - 1, y, large + 2, 1, melange(c, '#1d3a1a', 0.4)]);
      if (g() < 0.6) r.push([x + large, Math.floor(g() * 20), 4, 1, '#5f9a3a'], [x + large + 3, Math.floor(g() * 20) + 1, 3, 1, '#5f9a3a']);
    }
  };
  tiges(18, ['#9cc77a', '#8abb6a'], 2);
  tiges(12, ['#5f9a4a', '#4f8a3a'], 3);
  tiges(6, ['#3f7a30', '#2f6a28'], 4);
  // La lumière qui passe entre les bambous.
  for (let i = 0; i < 5; i++) r.push([20 + i * 30, 0, 6, SOL, '#fffbe0', 0.12]);
  for (let y = SOL; y < DECOR_H; y += 2) r.push([0, y, DECOR_L, 2, y % 4 ? '#6a8a3a' : '#5f7f34']);
  r.push([0, SOL, DECOR_L, 1, '#8aaa5a']);
  for (let i = 0; i < 40; i++) r.push([Math.floor(g() * DECOR_L), SOL + 1 + Math.floor(g() * 20), 2, 1, '#9cc77a']);
  return r;
}

function torii(): R[] {
  const r: R[] = [...ciel('#f6b26b', '#f7d9a0', 7)];
  r.push([0, 26, DECOR_L, 10, '#3a5a3a'], [0, 24, DECOR_L, 3, '#2f4a30']);
  // Les torii, du fond vers l'avant : plus grands et plus écartés à chaque rang.
  const centre = DECOR_L / 2;
  for (let k = 0; k < 7; k++) {
    const e = 0.45 + k * 0.22;
    const demi = Math.round(9 * e + k * 2.2);
    const haut = Math.round(SOL - 3 - 15 * e);
    const pilier = Math.max(1, Math.round(e));
    const vermillon = melange('#9a2a12', '#e0461f', k / 5);
    r.push([centre - demi, haut, pilier, SOL - haut, vermillon], [centre + demi - pilier, haut, pilier, SOL - haut, vermillon]);
    r.push([centre - demi - Math.round(2 * e), haut - Math.round(2 * e), demi * 2 + Math.round(4 * e), Math.max(1, Math.round(e)), '#1d1410']);
    r.push([centre - demi - Math.round(e), haut - Math.round(e), demi * 2 + Math.round(2 * e), Math.max(1, Math.round(e * 0.8)), vermillon]);
    r.push([centre - demi, haut + Math.round(2 * e), demi * 2, Math.max(1, Math.round(e * 0.7)), vermillon]);
  }
  // Le chemin de pierre.
  for (let y = SOL; y < DECOR_H; y++) {
    const l = 12 + (y - SOL) * 3;
    r.push([0, y, DECOR_L, 1, '#4a5a3a'], [centre - l / 2, y, l, 1, y % 3 ? '#b8ab94' : '#a89a82']);
  }
  // Deux lanternes de pierre.
  for (const x of [22, 132])
    r.push(
      [x, 24, 7, 2, '#7d7568'],
      [x + 1, 26, 5, 4, '#968e80'],
      [x + 2, 27, 3, 2, '#ffd36a'],
      [x + 2, 30, 3, 6, '#7d7568'],
      [x, 35, 7, 1, '#6a6256'],
    );
  return r;
}

function yozakura(): R[] {
  const r: R[] = [...ciel('#141a3a', '#3a2a5a', 6)];
  const g = graine(3);
  for (let i = 0; i < 30; i++) r.push([Math.floor(g() * DECOR_L), Math.floor(g() * 20), 1, 1, '#ffffff', 0.4 + g() * 0.5]);
  r.push([58, 4, 6, 6, '#fff4d0'], [57, 5, 8, 4, '#fff4d0'], [56, 3, 10, 8, '#fff4d0', 0.15]);
  // Les troncs, puis les nuages de fleurs.
  for (const x of [18, 70, 140]) r.push([x, 10, 3, SOL - 10, '#2a1a1e'], [x - 6, 14, 7, 1, '#2a1a1e'], [x + 3, 12, 8, 1, '#2a1a1e']);
  for (let i = 0; i < 160; i++) {
    const cx = [18, 70, 140][i % 3];
    const x = cx + Math.round((g() - 0.5) * 40);
    const y = 2 + Math.round(g() * 14);
    r.push([x, y, 2, 2, g() < 0.5 ? '#ffb7c9' : g() < 0.5 ? '#ff9fbf' : '#ffe0ea', 0.9]);
  }
  // Le fil de lanternes.
  for (let x = 0; x < DECOR_L; x++) r.push([x, 18 + Math.round(Math.sin(x / 12) * 1.5), 1, 1, '#1d1410']);
  for (let x = 8; x < DECOR_L; x += 18) {
    const y = 19 + Math.round(Math.sin(x / 12) * 1.5);
    r.push([x - 4, y - 3, 10, 10, '#ff9a4a', 0.12], [x - 1, y, 4, 5, '#d0452b'], [x, y + 1, 2, 3, '#ffd36a'], [x - 1, y + 5, 4, 1, '#1d1410']);
  }
  for (let y = SOL; y < DECOR_H; y += 2) r.push([0, y, DECOR_L, 2, y % 4 ? '#2a2a3a' : '#24243a']);
  for (let i = 0; i < 50; i++) r.push([Math.floor(g() * DECOR_L), SOL + Math.floor(g() * 20), 2, 1, '#ffb7c9', 0.7]);
  return r;
}

function fuji(): R[] {
  const r: R[] = [...ciel('#3a2a6a', '#ffb070', 8)];
  r.push([97, 12, 10, 10, '#ff6a3a'], [96, 13, 12, 8, '#ff6a3a'], [99, 11, 6, 12, '#ff6a3a']);
  // La montagne, son cône de neige.
  for (let y = 8; y < SOL; y++) {
    const l = (y - 8) * 5.2;
    r.push([80 - l / 2, y, l, 1, y < 16 ? '#f4f6ff' : y < 18 ? (y % 2 ? '#f4f6ff' : '#5a6aa0') : '#4a5a90']);
  }
  for (const [x, y, l] of [
    [76, 16, 2],
    [82, 17, 3],
    [72, 18, 2],
  ] as const)
    r.push([x, y, l, 2, '#f4f6ff']);
  // Les nuages en bandes, le lac.
  for (const [x, y, l] of [
    [10, 20, 40],
    [110, 24, 44],
    [50, 27, 30],
  ] as const)
    r.push([x, y, l, 2, '#ffd9c0', 0.8], [x + 4, y - 1, l - 10, 1, '#ffe8d8', 0.8]);
  r.push([0, 30, DECOR_L, 6, '#2a3a5a']);
  for (let x = 0; x < DECOR_L; x += 7) r.push([x, 31 + (x % 3), 4, 1, '#ffb070', 0.5]);
  for (let y = SOL; y < DECOR_H; y += 2) r.push([0, y, DECOR_L, 2, y % 4 ? '#3a4a2a' : '#34442a']);
  r.push([0, SOL, DECOR_L, 1, '#5a6a3a']);
  return r;
}

function yukimi(): R[] {
  const r: R[] = [...ciel('#1a2440', '#4a5a7a', 6)];
  const g = graine(11);
  // Le sanctuaire sous la neige.
  r.push(
    [40, 14, 44, 3, '#f4f8ff'],
    [42, 17, 40, 2, '#2a1a14'],
    [46, 19, 32, 17, '#5a2a1a'],
    [58, 24, 8, 12, '#2a1410'],
    [60, 26, 4, 3, '#ffd36a', 0.7],
  );
  r.push([36, 12, 52, 2, '#ffffff'], [44, 10, 36, 2, '#ffffff']);
  // La lanterne de pierre allumée, et sa lueur.
  r.push([94, 20, 16, 16, '#ffd36a', 0.1], [96, 22, 12, 12, '#ffd36a', 0.1]);
  r.push([98, 21, 9, 2, '#ffffff'], [99, 23, 7, 5, '#7d8596'], [100, 24, 5, 3, '#ffd36a'], [101, 28, 3, 7, '#7d8596'], [98, 35, 9, 1, '#6a7286']);
  // Les arbres noirs, chargés de neige.
  for (const x of [14, 140])
    r.push([x, 6, 3, SOL - 6, '#1d1a22'], [x - 8, 10, 19, 2, '#ffffff'], [x - 5, 16, 13, 2, '#ffffff'], [x - 10, 22, 23, 2, '#ffffff']);
  for (let i = 0; i < 60; i++) r.push([Math.floor(g() * DECOR_L), Math.floor(g() * SOL), 1, 1, '#ffffff', 0.5 + g() * 0.5]);
  for (let y = SOL; y < DECOR_H; y++) r.push([0, y, DECOR_L, 1, y % 3 ? '#e8eef8' : '#dfe6f2']);
  r.push([0, SOL, DECOR_L, 1, '#ffffff']);
  return r;
}

const DESSINS: Record<string, () => R[]> = { dojo, chikurin, torii, yozakura, fuji, yukimi, ...SCENES };
const memo = new Map<string, R[]>();

const peindre = (ctx: CanvasRenderingContext2D, rs: R[], x0: number, y0: number, echelle: number) => {
  for (const [x, y, w, h, c, o] of rs) {
    if (o !== undefined && o <= 0) continue;
    ctx.globalAlpha = Math.min(1, o ?? 1);
    ctx.fillStyle = c;
    ctx.fillRect(x0 + Math.round(x) * echelle, y0 + Math.round(y) * echelle, Math.max(1, Math.round(w)) * echelle, Math.max(1, Math.round(h)) * echelle);
  }
  ctx.globalAlpha = 1;
};
const fond = (id: string) => {
  if (!memo.has(id)) memo.set(id, DESSINS[id]());
  return memo.get(id)!;
};

/** Le décor, posé derrière le renard : son sol tombe sous ses pattes si l'échelle est la même. `fige` : une vignette. */
export function Decor({ id, echelle = 6, fige, class: classe }: { id: string; echelle?: number; fige?: boolean; class?: string }): JSX.Element | null {
  const toile = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = toile.current;
    if (!c || !DESSINS[id]) return;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, DECOR_L, DECOR_H);
    peindre(ctx, fond(id), 0, 0, 1);
    const vie = VIE[id];
    if (!vie) return;
    peindre(ctx, vie(2600), 0, 0, 1);
    if (fige || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Le fond sur une toile à part : on ne le repeint pas rectangle par rectangle.
    const image = document.createElement('canvas');
    image.width = DECOR_L;
    image.height = DECOR_H;
    peindre(image.getContext('2d')!, fond(id), 0, 0, 1);
    let visible = true;
    const obs = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    obs.observe(c);
    let [n, avant] = [0, 0];
    const pas = (t: number) => {
      n = requestAnimationFrame(pas);
      if (!visible || t - avant < 95) return;
      avant = t;
      ctx.clearRect(0, 0, DECOR_L, DECOR_H);
      ctx.drawImage(image, 0, 0);
      peindre(ctx, vie(t), 0, 0, 1);
    };
    n = requestAnimationFrame(pas);
    return () => {
      cancelAnimationFrame(n);
      obs.disconnect();
    };
  }, [id, fige]);
  if (!DESSINS[id]) return null;
  return (
    <canvas
      ref={toile}
      class={`decor decor-${id}${classe ? ` ${classe}` : ''}`}
      width={DECOR_L}
      height={DECOR_H}
      style={{ width: `${DECOR_L * echelle}px`, height: `${DECOR_H * echelle}px`, imageRendering: 'pixelated' }}
      aria-hidden="true"
    />
  );
}

/** Dessine le décor sur un canvas (pour la photo). */
export function peindreDecor(ctx: CanvasRenderingContext2D, id: string, x0: number, y0: number, echelle: number, t = 2600) {
  if (!DESSINS[id]) return false;
  peindre(ctx, fond(id), x0, y0, echelle);
  if (VIE[id]) peindre(ctx, VIE[id](t), x0, y0, echelle);
  return true;
}
