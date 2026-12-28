// Ce qui sert à peindre les techniques (techniques.ts, techniques-kiwami.ts) : la pose et le lieu, le
// temps, et des formes au demi-pixel (disque, anneau, trait, éclair, flamme, pétale, fumée).

import { poser } from './planches';
import type { Yeux } from './corps';
import { glyphe } from './effets';
import type { Mouvement } from './squelette';

export type Ctx = CanvasRenderingContext2D;
const { sin, PI, abs, floor, max, min, hypot, sqrt } = Math;
export const TOUR = PI * 2;

export interface Pose {
  m: Mouvement;
  yeux?: Yeux;
  /** Au-dessus du sol, et de côté (dans le sens où il regarde). */
  alt?: number;
  dx?: number;
  /** Salto, tour sur lui-même (radians). */
  bascule?: number;
  tourne?: number;
  /** Il grandit (1 : sa taille). */
  gros?: number;
  /** On ne le voit plus. */
  cache?: boolean;
  /** Il n'est qu'une ombre de cette couleur. */
  ombre?: string;
  /** L'élan d'un saut, de 1 (il monte) à -1. */
  elan?: number;
  /** La lumière qui l'éclaire par-derrière. */
  contre?: string;
}
/** Où peindre : le point du sol sous lui, le temps depuis le début, le sens où il regarde. */
export interface Lieu {
  ctx: Ctx;
  x: number;
  y: number;
  t: number;
  dir: 1 | -1;
  soir: boolean;
  /** Le revoilà, ailleurs : décalé, plus ou moins visible (pour les ombres et les images rémanentes). */
  renard: (dx: number, dy: number, alpha: number, miroir?: boolean) => void;
  /** Ses dernières images, là où il était, baignées d'une couleur. */
  sillage?: (alpha: number, col: string) => void;
}
export interface Technique {
  duree: number;
  /** Son plus bel instant (ms), pour les vignettes. */
  vue: number;
  pose: (t: number) => Pose;
  peint: (l: Lieu, devant: boolean) => void;
  /** Les moments où quelque chose claque (ms) : un son, une vibration, l'écran qui tremble. */
  coups?: number[];
}

// ——— Le temps ———
export const borne = (v: number) => max(0, min(1, v));
export const monte = (t: number, a: number, b: number) => {
  const k = borne((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const cloche = (t: number, a: number, b: number, c: number, d: number) => monte(t, a, b) * (1 - monte(t, c, d));
/** Un hasard toujours le même. */
export const h = (i: number, k = 0) => {
  const s = sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - floor(s);
};
export const mod = (a: number, n: number) => ((a % n) + n) % n;

// ——— Le pinceau (au demi-pixel : la toile est deux fois plus fine) ———
export const d2 = (v: number) => Math.round(v * 2) / 2;
export const px = (c: Ctx, x: number, y: number, l: number, H: number, col: string, a = 1) => {
  if (a <= 0.01) return;
  c.globalAlpha = min(1, a);
  c.fillStyle = col;
  c.fillRect(d2(x), d2(y), max(0.5, d2(l)), max(0.5, d2(H)));
  c.globalAlpha = 1;
};
export const disque = (c: Ctx, x: number, y: number, r: number, col: string, a = 1, ry = r) => {
  if (a <= 0.01 || r < 0.4) return;
  c.globalAlpha = min(1, a);
  c.fillStyle = col;
  for (let j = -ry; j <= ry; j += 0.5) {
    const l = r * sqrt(max(0, 1 - (j / ry) ** 2));
    if (l > 0.2) c.fillRect(d2(x - l), d2(y + j), d2(l * 2), 0.5);
  }
  c.globalAlpha = 1;
};
export const anneau = (c: Ctx, x: number, y: number, r: number, e: number, col: string, a = 1, ry = r) => {
  if (a <= 0.01) return;
  c.globalAlpha = min(1, a);
  c.fillStyle = col;
  const ri = max(0, r - e);
  const riy = max(0.01, ry - e * (ry / max(1, r)));
  for (let j = -ry; j <= ry; j += 0.5) {
    const l = r * sqrt(max(0, 1 - (j / ry) ** 2));
    const li = abs(j) < riy ? ri * sqrt(1 - (j / riy) ** 2) : 0;
    c.fillRect(d2(x - l), d2(y + j), max(0.5, d2(l - li)), 0.5);
    c.fillRect(d2(x + li), d2(y + j), max(0.5, d2(l - li)), 0.5);
  }
  c.globalAlpha = 1;
};
/** Un trait épais, qui s'amincit de `e0` à `e1`. */
export const trait = (c: Ctx, x0: number, y0: number, x1: number, y1: number, e0: number, e1: number, col: string, a = 1) => {
  if (a <= 0.01) return;
  c.globalAlpha = min(1, a);
  c.fillStyle = col;
  const n = max(1, Math.ceil(hypot(x1 - x0, y1 - y0) * 1.6));
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const e = max(0.5, e0 + (e1 - e0) * u);
    c.fillRect(d2(x0 + (x1 - x0) * u - e / 2), d2(y0 + (y1 - y0) * u - e / 2), max(0.5, d2(e)), max(0.5, d2(e)));
  }
  c.globalAlpha = 1;
};
const LUEURS = new Map<string, HTMLCanvasElement>();
/** Une lumière sans bord, qui s'ajoute à ce qu'elle touche (peinte une fois par couleur). */
export const lueur = (c: Ctx, x: number, y: number, r: number, col: string, a = 1, ry = r, ajoute = true) => {
  if (a <= 0.01 || r < 1) return;
  let e = LUEURS.get(col);
  if (!e) {
    e = document.createElement('canvas');
    e.width = e.height = 96;
    const g = e.getContext('2d')!;
    const d = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [q, o] of [
      [0, 'ff'],
      [0.25, 'c4'],
      [0.5, '66'],
      [0.75, '1f'],
      [1, '00'],
    ] as const)
      d.addColorStop(q, col + o);
    g.fillStyle = d;
    g.fillRect(0, 0, 96, 96);
    LUEURS.set(col, e);
  }
  c.save();
  c.globalAlpha *= min(1, a);
  if (ajoute) c.globalCompositeOperation = 'lighter';
  c.imageSmoothingEnabled = true;
  c.drawImage(e, x - r, y - ry, r * 2, ry * 2);
  c.restore();
};
/** Tout s'illumine un instant. */
export const eclat = (l: Lieu, u: number, col: string, force = 1) => {
  if (u < 0 || u >= 1) return;
  lueur(l.ctx, l.x, l.y - 30, 120, col, force * (1 - u) ** 2);
  lueur(l.ctx, l.x, l.y - 24, 60, '#ffffff', force * (1 - u) ** 3);
};
/** La lumière baisse autour de lui. */
export const voile = (l: Lieu, k: number, col = '#0a0718') => lueur(l.ctx, l.x, l.y - 34, 150, col, min(1, k), 128, false);
export const eclair = (c: Ctx, x0: number, y0: number, x1: number, y1: number, g: number, col: string, clair: string, a = 1) => {
  const n = 9;
  let [x, y] = [x0, y0];
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    const X = x0 + (x1 - x0) * u + (i < n ? (h(i, g) - 0.5) * 18 : 0);
    const Y = y0 + (y1 - y0) * u;
    trait(c, x, y, X, Y, 3.4, 3, col, a);
    trait(c, x, y, X, Y, 1.4, 1.2, clair, a);
    if (h(i, g + 5) > 0.62) trait(c, X, Y, X + (h(i, g + 9) - 0.5) * 30, Y + 10 + h(i, g + 3) * 12, 1.4, 0.5, col, a);
    [x, y] = [X, Y];
  }
};
/** Une langue de feu : du plus clair au cœur au plus sombre au bord. */
export const FEU = ['#fff8d8', '#ffe27a', '#ffb03a', '#ff7a2a', '#e03a20', '#8a1c1c'];
export const flammeche = (c: Ctx, x: number, y: number, r: number, u: number, cs = FEU, a = 1) => {
  const k = min(cs.length - 1, floor(u * cs.length));
  disque(c, x, y, r, cs[min(cs.length - 1, k + 1)], a * 0.8);
  disque(c, x, y + r * 0.2, r * 0.6, cs[k], a);
};
export const FLEURS = ['#ffd0dc', '#ffa6c0', '#ff86aa', '#fff0f4'];
export const petale = (c: Ctx, x: number, y: number, i: number, t: number, a = 1) => {
  const f = floor(t / 90 + i) % 4;
  const col = FLEURS[i % 4];
  if (f === 0) px(c, x - 1.5, y - 1, 3, 2, col, a);
  else if (f === 1) (px(c, x - 1, y - 1.5, 2, 3, col, a), px(c, x - 1, y - 1.5, 1, 1, '#ffffff', a));
  else if (f === 2) px(c, x - 1.5, y - 0.5, 3, 1, col, a);
  else (px(c, x - 1, y - 1, 1.5, 1.5, col, a), px(c, x, y, 1.5, 1.5, col, a));
};
export const etoile = (c: Ctx, x: number, y: number, r: number, col: string, a = 1) => {
  px(c, x - r, y - 0.5, r * 2, 1, col, a);
  px(c, x - 0.5, y - r, 1, r * 2, col, a);
  px(c, x - r * 0.4, y - r * 0.4, r * 0.8, r * 0.8, '#ffffff', a);
};
export const caractere = (
  c: Ctx,
  ch: string,
  taille: number,
  x: number,
  y: number,
  e: number,
  col: string,
  a = 1,
  garde?: (u: number, v: number) => boolean,
) => {
  if (a <= 0.01) return;
  const m = glyphe(ch, taille);
  c.globalAlpha = min(1, a);
  c.fillStyle = col;
  const n = m.length;
  m.forEach((l, j) => {
    for (let i = 0; i < l.length; i++)
      if (l[i] === 'X' && (!garde || garde(i / n, j / n))) c.fillRect(d2(x + (i - n / 2) * e), d2(y + (j - n / 2) * e), max(0.5, e), max(0.5, e));
  });
  c.globalAlpha = 1;
};
/** Une bouffée de fumée, qui gonfle, roule et se troue (planche). */
export const bouffee = (c: Ctx, x: number, y: number, u: number, R: number, _soir: boolean, g = 0) => {
  if (u <= 0 || u >= 1) return;
  poser(c, 'fumee', u * 12, x, y, { gros: R / 26, miroir: g % 2 > 0, a: 1 - max(0, u - 0.7) * 2 });
};
export const heureux = (m: Mouvement): Pose => ({ m, yeux: 'heureux' });
/** Un saut entre a et b, de hauteur H. */
export const saut = (t: number, a: number, b: number, H: number) => {
  const k = borne((t - a) / (b - a));
  return { alt: 4 * k * (1 - k) * H, elan: 1 - 2 * k };
};

/** L'image se fond dans le décor : sans cela, le noir et les lueurs d'une technique dessineraient un rectangle. */
export function fondreBords(c: Ctx, L: number, H: number, sol: number) {
  c.save();
  c.globalCompositeOperation = 'destination-out';
  const bande = (x0: number, y0: number, x1: number, y1: number) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    for (const [u, a] of [
      [0, 1],
      [0.35, 0.65],
      [0.7, 0.18],
      [1, 0],
    ])
      g.addColorStop(u, `rgba(0,0,0,${a})`);
    c.fillStyle = g;
    c.fillRect(min(x0, x1), min(y0, y1), abs(x1 - x0) || L, abs(y1 - y0) || H);
  };
  bande(0, 0, L * 0.13, 0);
  bande(L, 0, L * 0.87, 0);
  bande(0, 0, 0, H * 0.16);
  bande(0, H, 0, min(H - 1, sol + 2));
  c.restore();
}
