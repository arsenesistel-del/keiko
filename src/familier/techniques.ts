// 技 Ses techniques : une petite scène de deux à quatre secondes, où il bouge et où l'air autour de lui
// s'en mêle. Chacune dit, à chaque instant, sa pose (`pose`) et ce qui se peint derrière puis devant
// lui (`peint`), en pixels du renard, autour du point du sol. Celui qui le dessine (la vitrine, la
// promenade, la capsule) n'a qu'à suivre : voir `poseTechnique` et `peindreTechnique`.

import type { Yeux } from './corps';
import { glyphe } from './effets';
import { melange, teinte } from './rendu';
import type { Mouvement } from './squelette';

type Ctx = CanvasRenderingContext2D;
const { sin, cos, PI, abs, floor, max, min, hypot, sqrt, pow } = Math;
const TOUR = PI * 2;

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
const borne = (v: number) => max(0, min(1, v));
const monte = (t: number, a: number, b: number) => {
  const k = borne((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const cloche = (t: number, a: number, b: number, c: number, d: number) => monte(t, a, b) * (1 - monte(t, c, d));
/** Un hasard toujours le même. */
const h = (i: number, k = 0) => {
  const s = sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - floor(s);
};
const mod = (a: number, n: number) => ((a % n) + n) % n;

// ——— Le pinceau (au demi-pixel : la toile est deux fois plus fine) ———
const d2 = (v: number) => Math.round(v * 2) / 2;
const px = (c: Ctx, x: number, y: number, l: number, H: number, col: string, a = 1) => {
  if (a <= 0.01) return;
  c.globalAlpha = min(1, a);
  c.fillStyle = col;
  c.fillRect(d2(x), d2(y), max(0.5, d2(l)), max(0.5, d2(H)));
  c.globalAlpha = 1;
};
const disque = (c: Ctx, x: number, y: number, r: number, col: string, a = 1, ry = r) => {
  if (a <= 0.01 || r < 0.4) return;
  c.globalAlpha = min(1, a);
  c.fillStyle = col;
  for (let j = -ry; j <= ry; j += 0.5) {
    const l = r * sqrt(max(0, 1 - (j / ry) ** 2));
    if (l > 0.2) c.fillRect(d2(x - l), d2(y + j), d2(l * 2), 0.5);
  }
  c.globalAlpha = 1;
};
const anneau = (c: Ctx, x: number, y: number, r: number, e: number, col: string, a = 1, ry = r) => {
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
const trait = (c: Ctx, x0: number, y0: number, x1: number, y1: number, e0: number, e1: number, col: string, a = 1) => {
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
const VOILES = new Map<string, HTMLCanvasElement>();
/** La lumière baisse autour de lui (peinte une fois par couleur : elle est large). */
const voile = (l: Lieu, k: number, col = '#0a0718') => {
  if (k <= 0.01) return;
  let e = VOILES.get(col);
  if (!e) {
    e = document.createElement('canvas');
    e.width = e.height = 380;
    const c = e.getContext('2d')!;
    c.scale(2, 2);
    for (let i = 0; i < 26; i++) disque(c, 95, 95, 94 - i * 2.6, col, 0.046);
    VOILES.set(col, e);
  }
  l.ctx.globalAlpha = min(1, k);
  l.ctx.drawImage(e, l.x - 95, l.y - 24 - 95, 190, 190);
  l.ctx.globalAlpha = 1;
};
const eclair = (c: Ctx, x0: number, y0: number, x1: number, y1: number, g: number, col: string, clair: string, a = 1) => {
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
const FEU = ['#fff8d8', '#ffe27a', '#ffb03a', '#ff7a2a', '#e03a20', '#8a1c1c'];
const flammeche = (c: Ctx, x: number, y: number, r: number, u: number, cs = FEU, a = 1) => {
  const k = min(cs.length - 1, floor(u * cs.length));
  disque(c, x, y, r, cs[min(cs.length - 1, k + 1)], a * 0.8);
  disque(c, x, y + r * 0.2, r * 0.6, cs[k], a);
};
const FLEURS = ['#ffd0dc', '#ffa6c0', '#ff86aa', '#fff0f4'];
const petale = (c: Ctx, x: number, y: number, i: number, t: number, a = 1) => {
  const f = floor(t / 90 + i) % 4;
  const col = FLEURS[i % 4];
  if (f === 0) px(c, x - 1.5, y - 1, 3, 2, col, a);
  else if (f === 1) (px(c, x - 1, y - 1.5, 2, 3, col, a), px(c, x - 1, y - 1.5, 1, 1, '#ffffff', a));
  else if (f === 2) px(c, x - 1.5, y - 0.5, 3, 1, col, a);
  else (px(c, x - 1, y - 1, 1.5, 1.5, col, a), px(c, x, y, 1.5, 1.5, col, a));
};
const etoile = (c: Ctx, x: number, y: number, r: number, col: string, a = 1) => {
  px(c, x - r, y - 0.5, r * 2, 1, col, a);
  px(c, x - 0.5, y - r, 1, r * 2, col, a);
  px(c, x - r * 0.4, y - r * 0.4, r * 0.8, r * 0.8, '#ffffff', a);
};
const caractere = (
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
/** Une bouffée de fumée, en boules qui gonflent et s'effacent. */
const bouffee = (c: Ctx, x: number, y: number, u: number, R: number, soir: boolean, g = 0) => {
  if (u <= 0 || u >= 1) return;
  const cs = soir ? ['#5a5270', '#8d84a8', '#c8c0dc'] : ['#b8b0c4', '#dcd6e4', '#ffffff'];
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 9; i++) {
      const a = h(i, g) * TOUR;
      const q = R * pow(u, 0.5) * (0.35 + h(i, g + 1) * 0.65);
      const r = R * 0.42 * (0.6 + h(i, g + 2) * 0.6) * (1 - u * u) - k * 1.6;
      disque(c, x + cos(a) * q - k * 0.7, y + sin(a) * q * 0.8 - u * 8 - k * 1.1, r, cs[k], 1 - u * u * 0.6);
    }
};

const heureux = (m: Mouvement): Pose => ({ m, yeux: 'heureux' });
/** Un saut entre a et b, de hauteur H. */
const saut = (t: number, a: number, b: number, H: number) => {
  const k = borne((t - a) / (b - a));
  return { alt: 4 * k * (1 - k) * H, elan: 1 - 2 * k };
};

export const TECHNIQUES: Record<string, Technique> = {
  // ——— 並 ———
  kemuri: {
    duree: 2700,
    vue: 1560,
    coups: [420, 1500],
    pose: (t) => {
      if (t < 420) return { m: 'guette', yeux: 'malins' };
      if (t < 1540) return { m: 'assis', cache: t > 540 };
      return { m: t < 2000 ? 'leve' : 'fier', yeux: 'heureux' };
    },
    peint: ({ ctx, x, y, t, soir }, devant) => {
      if (!devant) return;
      // La bille tombe, éclate, et l'écran se remplit ; un éventail de feuilles au retour.
      if (t > 180 && t < 420) disque(ctx, x + 14, y - 26 + ((t - 180) / 240) ** 2 * 24, 2.2, '#3a3050');
      bouffee(ctx, x, y - 16, (t - 420) / 1000, 38, soir, 1);
      bouffee(ctx, x, y - 16, (t - 1440) / 800, 30, soir, 7);
      if (t > 1500)
        for (let i = 0; i < 9; i++) {
          const u = (t - 1500) / 1200;
          const a = -PI * (0.1 + (i / 8) * 0.8);
          px(
            ctx,
            x + cos(a) * u * 46 + sin(t / 130 + i) * 3,
            y - 22 + sin(a) * sin(u * PI * 0.7) * 34 + u * u * 24,
            3,
            1.5,
            i % 2 ? '#7fc84a' : '#4f8a30',
            1 - u * u,
          );
        }
    },
  },
  hanafubuki: {
    duree: 3000,
    vue: 1300,
    pose: (t) => (t < 2300 ? { m: 'danse', yeux: 'heureux' } : { m: 'salue', yeux: 'fermes' }),
    peint: ({ ctx, x, y, t }, devant) => {
      // Les pétales montent en vis autour de lui, puis éclatent et retombent.
      const k = monte(t, 0, 900);
      for (let i = 0; i < 74; i++) {
        const v = mod(i / 74 + t / 2600, 1);
        const a = v * TOUR * 2.6 + i * 2.4 + t / 420;
        if (sin(a) > 0 !== devant) continue;
        const r = (12 + v * 26) * k + monte(t, 2000, 3000) * (24 + h(i) * 40);
        petale(
          ctx,
          x + cos(a) * r,
          y - 3 - v * 62 + sin(a) * r * 0.28 + monte(t, 2000, 3000) * h(i, 3) * 26,
          i,
          t,
          k * (1 - monte(t, 2500, 3000)) * (v > 0.9 ? (1 - v) * 10 : 1),
        );
      }
    },
  },
  shabondama: {
    duree: 3400,
    vue: 1500,
    pose: (t) => (t < 1300 ? { m: 'kon', yeux: 'fermes' } : t < 2500 ? { m: 'regarde', yeux: 'etoiles' } : heureux('joue')),
    peint: ({ ctx, x, y, t, dir }, devant) => {
      if (!devant) return;
      for (let i = 0; i < 13; i++) {
        const ne = 250 + i * 95;
        const u = (t - ne) / (1700 + h(i) * 900);
        if (u <= 0) continue;
        const r = (3 + h(i, 2) * 6.5) * min(1, u * 5);
        const X = x + dir * (15 + u * (14 + h(i, 4) * 46)) + sin(t / 300 + i) * 3;
        const Y = y - 30 - u * (30 + h(i, 5) * 30) + sin(t / 400 + i * 2) * 2;
        if (u >= 1) {
          // Elle éclate : quelques gouttes.
          const v = (u - 1) * 9;
          if (v < 1) for (let j = 0; j < 7; j++) px(ctx, X + cos(j * 0.9) * (r + v * 6), Y + sin(j * 0.9) * (r + v * 6), 1, 1, '#ffffff', 1 - v);
          continue;
        }
        disque(ctx, X, Y, r, '#cdeeff', 0.16);
        anneau(ctx, X, Y, r, 0.8, teinte(mod(t / 9 + i * 50, 360), 0.8, 0.8), 0.9);
        px(ctx, X - r * 0.55, Y - r * 0.55, r * 0.34, r * 0.34, '#ffffff', 0.95);
        px(ctx, X + r * 0.4, Y + r * 0.4, 1, 1, '#ffffff', 0.7);
      }
    },
  },
  koma: {
    duree: 3000,
    vue: 1100,
    pose: (t) =>
      t < 300
        ? { m: 'guette' }
        : t < 1950
          ? {
              m: 'assis',
              yeux: 'fermes',
              tourne: pow(monte(t, 300, 1950), 0.9) * TOUR * 7,
              dx: sin((t - 300) / 260) * 9 * cloche(t, 300, 700, 1500, 1950),
            }
          : { m: 'vertige', yeux: 'spirale' },
    peint: ({ ctx, x, y, t, dir }, devant) => {
      const k = cloche(t, 350, 800, 1500, 2000);
      const X = x + dir * sin((t - 300) / 260) * 9 * k;
      for (let i = 0; i < 6; i++) {
        const a = t / 70 + i * 1.05;
        for (let j = 0; j < 9; j++) {
          const b = a - j * 0.16;
          if (sin(b) > 0 === devant)
            px(ctx, X + cos(b) * (20 + i * 1.6), y - 3 - i * 7 + sin(b) * 5, 2, 1, i % 2 ? '#ffffff' : '#ffd23e', k * (1 - j / 9) * 0.9);
        }
      }
      if (devant && k > 0.3)
        for (let i = 0; i < 8; i++) px(ctx, X + cos(i * 2 + t / 90) * 18, y + 1 - mod(t / 60 + i * 3, 8), 1.5, 1.5, '#e8d8b8', k * 0.8);
      if (devant && t > 2000)
        for (let i = 0; i < 3; i++)
          etoile(ctx, x + cos(t / 260 + i * 2.1) * 14, y - 46 + sin(t / 260 + i * 2.1) * 4, 2.5, '#ffd23e', 1 - monte(t, 2700, 3000));
    },
  },

  // ——— 上 ———
  bunshin: {
    duree: 3200,
    vue: 1500,
    coups: [450, 2350],
    pose: (t) => (t < 420 ? { m: 'guette', yeux: 'malins' } : t < 2400 ? { m: 'leve', yeux: 'malins' } : heureux('fier')),
    peint: ({ ctx, x, y, t, soir, renard }, devant) => {
      // Cinq doubles jaillissent, chacun dans sa bouffée, et rentrent en lui.
      const place = [-46, 46, -25, 25, 0];
      if (!devant) {
        place.slice(0, 4).forEach((p, i) => {
          const k = monte(t, 450 + i * 130, 800 + i * 130) * (1 - monte(t, 2050 + i * 60, 2400));
          if (k <= 0) return;
          const s = sin(t / 160 + i * 1.7) * 2;
          renard(p * k, -abs(s) - sin(k * PI) * 12 + (i < 2 ? 2 : -3), 0.82, p > 0);
        });
      } else {
        place.slice(0, 4).forEach((p, i) => bouffee(ctx, x + p, y - 16, (t - 560 - i * 130) / 620, 17, soir, i * 3));
        const u = (t - 2300) / 500;
        if (u > 0 && u < 1) anneau(ctx, x, y - 20, 10 + u * 46, 3 * (1 - u) + 0.5, '#ffffff', 1 - u);
      }
    },
  },
  hanabi: {
    duree: 3800,
    vue: 2050,
    coups: [900, 1450, 2000, 2550],
    pose: (t) =>
      t < 500
        ? { m: 'joue', yeux: 'heureux' }
        : { m: 'regarde', yeux: t < 2600 ? 'etoiles' : 'heureux', contre: ['#ffd23e', '#ff7a9a', '#8fe0ff', '#c88aff'][floor(t / 550) % 4] },
    peint: (l, devant) => {
      const { ctx, x, y, t } = l;
      if (devant) return;
      voile(l, cloche(t, 200, 700, 3200, 3800) * 0.8);
      const tirs: [number, number, number, string, string][] = [
        [380, -30, -84, '#ffd23e', '#fff6d0'],
        [930, 32, -92, '#ff6a8a', '#ffd8e2'],
        [1480, 0, -104, '#6ad0ff', '#e4f8ff'],
        [2030, -8, -80, '#b87aff', '#f0e0ff'],
      ];
      tirs.forEach(([t0, dx, dy, c1, c2], n) => {
        const u = (t - t0) / 520;
        if (u > 0 && u < 1) {
          const Y = y + dy * (1 - (1 - u) ** 2);
          trait(ctx, x + dx * u, Y + 9, x + dx * u, Y, 0.5, 1.5, '#ffe8b0', 0.9);
        }
        const v = (t - t0 - 520) / 1250;
        if (v <= 0 || v >= 1) return;
        const R = (n === 3 ? 46 : 32) * (1 - (1 - v) ** 3);
        if (v < 0.1) disque(ctx, x + dx, y + dy, 16 * (1 - v * 6), '#ffffff', 0.8);
        for (let i = 0; i < 54; i++) {
          const a = (i / 18) * TOUR + floor(i / 18) * 0.17;
          const r = R * (1 - floor(i / 18) * 0.3);
          const X = x + dx + cos(a) * r;
          const Y = y + dy + sin(a) * r + v * v * 20;
          const s = v > 0.55 ? (h(i, floor(t / 60)) > 0.4 ? 1 : 0.2) : 1;
          trait(ctx, X - cos(a) * 5 * (1 - v), Y - sin(a) * 5 * (1 - v), X, Y, 0.5, v < 0.5 ? 2 : 1, i % 3 ? c1 : c2, (1 - v * v) * s);
        }
      });
    },
  },
  katon: {
    duree: 2800,
    vue: 1500,
    coups: [760],
    pose: (t) => (t < 700 ? { m: 'regarde', yeux: 'fermes' } : t < 2000 ? { m: 'joue', yeux: 'malins', contre: '#ff9a3a' } : heureux('fier')),
    peint: ({ ctx, x, y, t, dir }, devant) => {
      if (!devant) return;
      const [gx, gy] = [x + dir * 17, y - 19];
      if (t < 760) {
        // Il aspire : l'air file vers sa gueule.
        for (let i = 0; i < 12; i++) {
          const u = mod(t / 420 + h(i), 1);
          const a = (h(i, 2) - 0.5) * 2.2;
          px(ctx, gx + dir * cos(a) * (1 - u) * 34, gy - 10 + sin(a) * (1 - u) * 30, 2, 1, i % 2 ? '#ffd23e' : '#ff8a3a', u * monte(t, 100, 400));
        }
        return;
      }
      const f = cloche(t, 740, 900, 1800, 2100);
      for (let i = 0; i < 64; i++) {
        const u = mod(t / 560 + i / 64, 1);
        const vivant = t - u * 560 > 740 && t - u * 560 < 1880;
        if (!vivant) continue;
        const large = 3 + u * 17;
        const X = gx + dir * u * 62;
        const Y = gy + (h(i, 1) - 0.5) * large * 1.7 - u * u * 13 + sin(t / 60 + i) * 1.4;
        flammeche(
          ctx,
          X,
          Y,
          (1.8 + sin(u * PI * 0.8) * 7) * (0.6 + h(i, 6) * 0.6),
          min(0.99, u * 0.8 + abs(h(i, 1) - 0.5) * 0.4),
          FEU,
          1 - max(0, u - 0.75) * 3.4,
        );
      }
      if (f > 0) disque(ctx, gx + dir * 20, gy, 30, '#ffb03a', 0.1 * f);
      // Un petit rond de fumée, content de lui.
      const v = (t - 2050) / 700;
      if (v > 0 && v < 1) anneau(ctx, gx + dir * (4 + v * 14), gy - 6 - v * 16, 2 + v * 5, 1.6, '#c8c0dc', 1 - v);
    },
  },
  naminori: {
    duree: 3400,
    vue: 1500,
    pose: (t) => {
      const k = cloche(t, 300, 900, 2500, 3050);
      return {
        m: k > 0.05 ? 'guette' : t < 400 ? 'joue' : 'ebroue',
        yeux: 'heureux',
        alt: k * 27 + sin(t / 210) * 2 * k,
        dx: sin((t - 300) / 520) * 10 * k,
      };
    },
    peint: ({ ctx, x, y, t, dir }, devant) => {
      const k = cloche(t, 250, 900, 2500, 3100);
      if (k <= 0) return;
      // La vague d'Hokusai : un ventre bleu à rayures, une crête d'écume en griffes.
      const [b, m2, c2, e] = ['#1f4a86', '#3a74b8', '#7fb0dc', '#fff8ea'];
      for (let i = -62; i <= 62; i++) {
        const u = i / 62;
        const H = (28 * pow(cos(u * PI * 0.5), 0.7) + sin(i * 0.16 - t / 150) * 2.4) * k;
        if (H < 1) continue;
        const X = x + i * dir;
        if (!devant) {
          px(ctx, X, y + 4 - H - 3, 1, H + 3, m2);
          continue;
        }
        const h0 = H - 5;
        if (h0 < 1) continue;
        px(ctx, X, y + 4 - h0, 1, h0, b);
        for (let j = 0; j < 4; j++) {
          const Y = h0 * (0.22 + j * 0.2) + sin(i * 0.13 - t / 170 + j) * 1.8;
          if (Y < h0 - 1) px(ctx, X, y + 4 - Y, 1, 1.5, j % 2 ? c2 : m2);
        }
        px(ctx, X, y + 4 - h0, 1, 2 + (mod(i + t / 90, 7) < 3 ? 2 : 0), e);
      }
      if (devant) {
        for (let i = 0; i < 26; i++) {
          const u = mod(t / 700 + h(i), 1);
          const X = x + dir * (20 + h(i, 1) * 44 - u * 10);
          px(
            ctx,
            X,
            y - 14 * k - sin(u * PI) * (12 + h(i, 2) * 14),
            1 + h(i, 3) * 1.5,
            1 + h(i, 3) * 1.5,
            i % 3 ? '#fff8ea' : '#9fd0f0',
            k * (1 - u * 0.6),
          );
        }
      }
    },
  },
  shunkan: {
    duree: 2900,
    vue: 1560,
    coups: [350, 700, 1050, 1400, 1750],
    pose: (t) => {
      const n = floor((t - 350) / 350);
      const place = [0, -40, 38, -18, 44, 0];
      const alts = [0, 18, 34, 48, 12, 0];
      if (t < 350) return { m: 'guette', yeux: 'malins' };
      if (n >= 5) return { m: 'fier', yeux: 'heureux' };
      const u = mod(t - 350, 350);
      return { m: 'saut', yeux: 'malins', elan: 0, dx: place[n + 1], alt: alts[n + 1], cache: u < 60, contre: '#6ad0ff' };
    },
    peint: ({ ctx, x, y, t, dir }, devant) => {
      if (!devant) return;
      const place = [0, -40, 38, -18, 44, 0];
      const alts = [0, 18, 34, 48, 12, 0];
      for (let n = 0; n < 5; n++) {
        const u = (t - 350 - n * 350) / 420;
        if (u < 0 || u > 1) continue;
        const [x0, y0, x1, y1] = [x + dir * place[n], y - 18 - alts[n], x + dir * place[n + 1], y - 18 - alts[n + 1]];
        // Le trait de lumière d'un point à l'autre, et l'éclat à l'arrivée.
        for (let j = -2; j <= 2; j++)
          trait(ctx, x0, y0 + j * 5, x1, y1 + j * 5, 0.5, 2 * (1 - u), j ? '#8fdcff' : '#ffffff', (1 - u) * (j ? 0.6 : 1));
        anneau(ctx, x1, y1, 6 + u * 20, 2 * (1 - u), '#bff0ff', 1 - u);
        for (let i = 0; i < 6; i++) etoile(ctx, x1 + cos(i * 1.05) * u * 24, y1 + sin(i * 1.05) * u * 24, 2 * (1 - u) + 0.5, '#bff0ff', 1 - u);
      }
    },
  },

  // ——— 特上 ———
  rakurai: {
    duree: 3400,
    vue: 1130,
    coups: [1050, 1180],
    pose: (t) => {
      if (t < 1000) return { m: 'regarde', yeux: 'malins' };
      if (t < 1300) return { m: 'leve', yeux: 'ronds', ombre: floor(t / 55) % 2 ? '#fffbd0' : '#2a2040' };
      return { m: t < 2600 ? 'fier' : 'ebroue', yeux: t < 2600 ? 'malins' : 'heureux', contre: '#ffe84a' };
    },
    peint: (l, devant) => {
      const { ctx, x, y, t } = l;
      const k = cloche(t, 100, 700, 2700, 3300);
      if (!devant) {
        voile(l, k * 1.2);
        // Les nuages noirs s'amassent au-dessus.
        for (let i = 0; i < 13; i++) {
          const X = x + (i - 6) * 11 * (0.6 + 0.4 * k) + sin(t / 700 + i) * 2;
          const Y = y - 84 + h(i) * 9;
          disque(ctx, X, Y, 9 + h(i, 2) * 6, '#2a2444', k);
          disque(ctx, X - 1, Y - 3, 7 + h(i, 2) * 4, '#4a4270', k);
          if (t < 1100 && h(i, floor(t / 110)) > 0.86) disque(ctx, X, Y, 6, '#fff2a0', 0.7 * k);
        }
        return;
      }
      if (t > 1030 && t < 1420) {
        const a = 1 - (t - 1030) / 390;
        const g = floor(t / 70);
        eclair(ctx, x + (h(g) - 0.5) * 26, y - 84, x, y - 4, g, '#ffd23e', '#ffffff', a + 0.2);
        eclair(ctx, x + (h(g, 4) - 0.5) * 60, y - 80, x + 4, y - 20, g + 31, '#c8a8ff', '#ffffff', a);
        disque(ctx, x, y - 2, 34 * (1.3 - a), '#fff6b0', a * 0.6, 7);
      }
      const u = (t - 1040) / 520;
      if (u > 0 && u < 1) anneau(ctx, x, y + 1, 10 + u * 62, 3 * (1 - u) + 0.5, '#fff2a0', 1 - u, 3 + u * 13);
      // Il reste chargé : des étincelles courent sur lui.
      if (t > 1300 && t < 2700)
        for (let i = 0; i < 4; i++) {
          const g = floor(t / 80) + i * 13;
          const a = h(g) * TOUR;
          const [X, Y] = [x + cos(a) * 17, y - 20 + sin(a) * 18];
          trait(ctx, X, Y, X + (h(g, 1) - 0.5) * 12, Y + (h(g, 2) - 0.5) * 12, 1.5, 0.5, i % 2 ? '#ffe84a' : '#ffffff', 0.95);
        }
    },
  },
  iai: {
    duree: 3300,
    vue: 1300,
    coups: [1250, 2050],
    pose: (t) => {
      if (t < 1230) return { m: 'guette', yeux: 'fermes', dx: -26 };
      if (t < 1330) return { m: 'saut', yeux: 'malins', dx: -26 + ((t - 1230) / 100) * 56, elan: 0.2, alt: 3 };
      if (t < 2700) return { m: 'assis', yeux: 'fermes', dx: 30 };
      return { m: 'fier', yeux: 'heureux', dx: 30 * (1 - monte(t, 2750, 3250)) };
    },
    peint: (l, devant) => {
      const { ctx, x, y, t, dir } = l;
      if (!devant) {
        voile(l, cloche(t, 300, 1000, 2000, 2300) * 1.1);
        // La lune, et les trois bambous qu'il va couper.
        const k = cloche(t, 300, 1000, 2000, 2400);
        disque(ctx, x, y - 48, 22, '#f8efc8', k * 0.9);
        disque(ctx, x + 5, y - 52, 5, '#e0d29a', k * 0.6);
        return;
      }
      for (let i = 0; i < 3; i++) {
        const X = x + dir * (-7 + i * 9);
        const v = monte(t, 100 + i * 90, 420 + i * 90) * (1 - monte(t, 2850, 3200));
        const coupe = t > 2050 ? pow((t - 2050) / 620, 2) : 0;
        const [bas, ht] = [20 + i * 5, 66];
        for (let j = 0; j < ht * v; j += 0.5) {
          const biais = bas;
          const haut = j > biais;
          const a = haut ? coupe * 1.3 : 0;
          const X2 = X + (haut ? dir * (sin(a) * (j - biais) + coupe * 9) : 0);
          const Y2 = y + 2 - (haut ? biais + cos(a) * (j - biais) - coupe * 26 : j);
          if (Y2 > y + 3) continue;
          const nd = mod(j, 13) < 1;
          px(ctx, X2 - 2, Y2, 4, 0.5, nd ? '#2f5f2a' : '#5f9a40');
          px(ctx, X2 - 1.5, Y2, 1, 0.5, nd ? '#4f8a3a' : '#a8d47a');
        }
      }
      // L'éclat du sabre : un trait blanc qui traverse tout, puis rien ; et tout tombe.
      const u = (t - 1240) / 260;
      if (u > 0 && u < 1) {
        trait(ctx, x - dir * 64, y - 30, x + dir * 68, y - 14, 0.5, 4 * (1 - u), '#ffffff', 1);
        trait(ctx, x - dir * 64, y - 31, x + dir * 68, y - 15, 0.5, 1.5, '#8fdcff', 1 - u);
      }
      if (t > 1230 && t < 1290) disque(ctx, x, y - 26, 90, '#ffffff', 0.75);
      if (t > 2050)
        for (let i = 0; i < 12; i++)
          petale(
            ctx,
            x + (h(i) - 0.5) * 90 + sin(t / 300 + i) * 4,
            y - 60 + ((t - 2050) / 1200) * 60 * (0.6 + h(i, 3)),
            i,
            t,
            1 - monte(t, 2900, 3250),
          );
      const v = (t - 2040) / 300;
      if (v > 0 && v < 1) etoile(ctx, x + dir * 38, y - 24, 9 * (1 - v), '#ffffff', 1 - v);
    },
  },
  tatsumaki: {
    duree: 3300,
    vue: 1600,
    pose: (t) => {
      const k = cloche(t, 300, 1100, 2100, 2700);
      return k > 0.03
        ? { m: 'vol', yeux: 'heureux', alt: k * 40 + sin(t / 180) * 3, tourne: t / 95, dx: sin(t / 230) * 7 * k }
        : t < 400
          ? { m: 'queue' }
          : { m: 'vertige', yeux: 'spirale' };
    },
    peint: ({ ctx, x, y, t, soir }, devant) => {
      const k = cloche(t, 150, 900, 2200, 3000);
      if (k <= 0) return;
      const cs = soir ? ['#e4ecff', '#a8b8e4', '#7284bc'] : ['#ffffff', '#b8c8e8', '#8898c4'];
      for (let i = 0; i < 26; i++) {
        const v = i / 25;
        const r = (5 + v * v * 30 + v * 8) * (0.4 + 0.6 * k);
        const X = x + sin(t / 260 + v * 4) * 6 * v;
        const Y = y + 2 - v * 84 * k;
        for (let j = 0; j < 22; j++) {
          const a = t / (70 + v * 60) + j * 0.12 + i * 1.9;
          if (sin(a) > 0 !== devant) continue;
          px(ctx, X + cos(a) * r, Y + sin(a) * r * 0.24, 2, 1, cs[(i + floor(j / 8)) % 3], k * (j / 22) * (devant ? 0.75 : 0.9));
        }
      }
      // Ce qu'elle emporte : des feuilles et des bouts de papier.
      ['#d86a2a', '#7fc84a', '#c8301e', '#5a9ae0', '#e8b840', '#7fc84a'].forEach((c, i) => {
        const v = mod(t / 1700 + i / 6, 1);
        const a = t / 150 + i * 2;
        if (sin(a) > 0 === devant)
          (px(ctx, x + cos(a) * (12 + v * 32), y - v * 80, 3.5, 2, c, k),
            px(ctx, x + cos(a) * (12 + v * 32) + 0.5, y - v * 80, 1.5, 0.5, '#ffffff', k * 0.6));
      });
    },
  },
  ryuusei: {
    duree: 3700,
    vue: 1400,
    coups: [900, 1200, 1500, 1800, 2100, 2500],
    pose: (t) => (t < 700 ? { m: 'kon', yeux: 'fermes' } : t < 2700 ? { m: 'regarde', yeux: 'etoiles', contre: '#ffb870' } : heureux('danse')),
    peint: (l, devant) => {
      const { ctx, x, y, t } = l;
      if (!devant) {
        const k = cloche(t, 200, 900, 3000, 3700);
        voile(l, k * 1.2, '#0a0a2a');
        for (let i = 0; i < 34; i++)
          px(ctx, x + (h(i) - 0.5) * 150, y - 20 - h(i, 1) * 90, 1, 1, i % 4 ? '#ffffff' : '#ffe8a0', k * (0.4 + 0.6 * abs(sin(t / 300 + i))));
      }
      for (let i = 0; i < 9; i++) {
        const derriere = i % 3 !== 0;
        if (derriere === devant) continue;
        const u = (t - 520 - i * 230) / 420;
        const X1 = x + [-44, 30, 54, -20, 48, -58, 16, -36, 60][i];
        const Y1 = y + (derriere ? -4 : 4);
        if (u > 0 && u < 1) {
          const [X, Y] = [X1 + (1 - u) * 60, Y1 - (1 - u) * 104];
          for (let j = 22; j >= 0; j--)
            disque(ctx, X + j * 1.05, Y - j * 1.82, 3.8 - j * 0.15, j ? FEU[min(5, 1 + floor(j / 4.5))] : '#ffffff', 1 - j * 0.032);
          disque(ctx, X, Y, 2.4, '#ffffff');
        }
        const v = (u - 1) * 0.9;
        if (v > 0 && v < 1) {
          disque(ctx, X1, Y1, 13 * (1 - v), '#fff2c0', (1 - v) * 0.8, 5 * (1 - v));
          anneau(ctx, X1, Y1, 4 + v * 20, 1.5, '#ffb03a', 1 - v, 2 + v * 5);
          for (let j = 0; j < 8; j++)
            px(ctx, X1 + cos(j * 0.8 + PI) * v * 20, Y1 - sin((j / 7) * PI) * sin(v * PI) * 16, 1.5, 1.5, FEU[1 + (j % 4)], 1 - v);
        }
      }
    },
  },
  kyodaika: {
    duree: 3600,
    vue: 2300,
    coups: [700, 1500, 1950],
    pose: (t) => {
      const g = 1 + 0.75 * cloche(t, 520, 860, 2700, 3000) + 0.12 * sin(borne((t - 860) / 300) * PI * 3) * (1 - borne((t - 860) / 300));
      if (t < 520) return { m: 'pense', yeux: 'malins', gros: g };
      if (t < 1350) return { m: 'leve', yeux: 'malins', gros: g };
      if (t < 2100) return { m: 'joue', yeux: 'malins', gros: g, ...saut(mod(t - 1350, 420), 0, 260, 7) };
      return t < 2750 ? { m: 'kon', yeux: 'fermes', gros: g } : { m: 'assis', yeux: 'heureux', gros: g };
    },
    peint: ({ ctx, x, y, t, soir }, devant) => {
      if (devant) {
        bouffee(ctx, x, y - 14, (t - 480) / 520, 30, soir, 2);
        bouffee(ctx, x, y - 20, (t - 2720) / 600, 36, soir, 5);
      }
      // Chaque pas fait trembler le sol.
      for (const d of [1610, 2030]) {
        const u = (t - d) / 460;
        if (u < 0 || u > 1) continue;
        if (!devant) anneau(ctx, x, y + 2, 18 + u * 56, 3 * (1 - u) + 0.5, soir ? '#c8b898' : '#a08a68', 1 - u, 4 + u * 11);
        else
          for (let i = 0; i < 10; i++)
            disque(ctx, x + (i - 4.5) * (8 + u * 6), y + 2 - sin(u * PI) * (3 + h(i) * 9), 1 + h(i, 1) * 2, soir ? '#8f8578' : '#cdbfa8', 1 - u);
      }
      // コン, écrit en énorme.
      const v = (t - 2180) / 560;
      if (devant && v > 0 && v < 1)
        for (let i = 0; i < 2; i++) caractere(ctx, i ? 'ン' : 'コ', 16, x + 34 + i * 17 + v * 8, y - 72 - i * 6, 1, '#ff5a3a', (1 - v * v) * 1);
    },
  },
  taisho: {
    duree: 3900,
    vue: 2500,
    coups: [2150],
    pose: (t) => {
      if (t < 350) return { m: 'guette', yeux: 'malins' };
      if (t < 2100)
        return {
          m: 'saut',
          yeux: 'malins',
          alt: 16 + sin((t - 350) / 210) * 14,
          dx: cos((t - 350) / 260) * 30,
          bascule: ((t - 350) / 1750) * TOUR * 2,
          elan: cos((t - 350) / 210),
        };
      return { m: t < 2900 ? 'assis' : 'salue', yeux: t < 2900 ? 'heureux' : 'fermes' };
    },
    peint: (l, devant) => {
      const { ctx, x, y, t, soir } = l;
      if (devant) {
        // L'encre qui gicle quand il pose le dernier trait, puis le sceau.
        const v = (t - 2120) / 500;
        if (v > 0 && v < 1)
          for (let i = 0; i < 16; i++)
            disque(
              ctx,
              x + cos(i * 0.4) * v * 60,
              y - 52 + sin(i * 0.4) * v * 44 + v * v * 18,
              2.4 * (1 - v) * (0.5 + h(i)),
              soir ? '#f2ead8' : '#1c1418',
              1 - v,
            );
        return;
      }
      // 狐, écrit en grand derrière lui : l'encre suit son bond, de gauche à droite et de haut en bas.
      const k = monte(t, 380, 2150);
      const a = 1 - monte(t, 3500, 3900);
      const garde = (u: number, v: number) => v * 0.35 + u * 0.65 < k * 1.05 + h(floor(u * 40), floor(v * 40)) * 0.03;
      caractere(ctx, '狐', 56, x + 1.5, y - 47, 1.5, soir ? '#0a0610' : '#d8c8a8', a * 0.7, garde);
      caractere(ctx, '狐', 56, x, y - 48.5, 1.5, soir ? '#f2ead8' : '#1c1418', a, garde);
      const s = monte(t, 2300, 2420);
      if (s > 0) {
        const e = 6 + (1 - s) * 8;
        px(ctx, x + 40 - e, y - 24 - e, e * 2, e * 2, '#d0341f', a * s);
        caractere(ctx, '技', 9, x + 40, y - 24, 1, '#fff0dc', a * s);
      }
    },
  },

  // ——— 極 ———
  shouryuu: {
    duree: 4600,
    vue: 2500,
    coups: [700, 2900],
    pose: (t) => {
      if (t < 700) return { m: 'guette', yeux: 'malins' };
      if (t < 2900) return { m: 'leve', yeux: 'malins', alt: monte(t, 800, 1600) * 10 + sin(t / 220) * 2, contre: '#5fe8c0' };
      return t < 3900 ? { m: 'regarde', yeux: 'etoiles', contre: '#5fe8c0', alt: 10 * (1 - monte(t, 2900, 3200)) } : heureux('fier');
    },
    peint: (l, devant) => {
      const { ctx, x, y, t } = l;
      if (!devant) voile(l, cloche(t, 200, 900, 3800, 4600) * 1.2, '#04101a');
      // Le dragon de lumière : il sort du sol, s'enroule trois fois autour de lui et file au ciel.
      const tete = monte(t, 500, 3300) * 4.4 + max(0, t - 2700) / 520;
      const cs = ['#0f6a5a', '#1fae8a', '#5fe8c0', '#d8fff0'];
      const pos = (s: number): [number, number, number] => {
        const a = s * TOUR * 0.72 + 0.6;
        const r = s < 3 ? 13 + s * 8 : 37 - min(30, (s - 3) * 11);
        return [x + cos(a) * r, y + 6 - s * 23 - max(0, s - 3) ** 2 * 5, sin(a)];
      };
      const a = 1 - monte(t, 3700, 4300);
      for (let j = 0; j < 474; j++) {
        // Trois passes : le bord sombre, le corps à écailles, le ventre clair et la crête.
        const passe = floor(j / 158);
        const i = 78.5 - (j % 158) / 2;
        const s = tete - i * 0.032;
        if (s < 0) continue;
        const [X, Y, z] = pos(s);
        if (z > 0 !== devant) continue;
        const r = (i < 5 ? 5.6 : 5.2 * pow(1 - i / 80, 0.55)) * (0.86 + z * 0.16);
        if (passe === 0) disque(ctx, X, Y, r + 1, cs[0], a);
        else if (passe === 1) disque(ctx, X, Y - 0.3, r, mod(i, 3) < 1 ? cs[2] : cs[1], a);
        else if (mod(i, 2) === 0) disque(ctx, X, Y + r * 0.55, r * 0.36, '#fff0b8', a);
        if (passe === 2 && mod(i, 4) === 0 && i > 5) trait(ctx, X, Y - r, X - 1.5, Y - r - 3.5, 1.5, 0.5, '#ffd23e', a);
      }
      const [hx, hy, hz] = pos(tete);
      if (tete > 0.1 && hz > 0 === devant) {
        const [nx, ny] = pos(tete + 0.08);
        const n = hypot(nx - hx, ny - hy) || 1;
        const [ux, uy] = [(nx - hx) / n, (ny - hy) / n];
        for (const s of [-1, 1]) {
          trait(ctx, hx - ux * 2, hy - uy * 2, hx - ux * 12 + uy * s * 7, hy - uy * 12 - ux * s * 7, 2, 0.5, '#ffd23e', a);
          trait(ctx, hx + ux * 7, hy + uy * 7, hx + ux * 2 + uy * s * 14, hy + uy * 2 - ux * s * 14 + sin(t / 120) * 2, 1, 0.5, '#fff0b8', a);
        }
        // La crinière, le crâne, le museau aux naseaux blancs, les yeux d'or.
        for (let i = 0; i < 7; i++)
          trait(
            ctx,
            hx - ux * 2,
            hy - uy * 2,
            hx - ux * (9 + (i % 2) * 4) + uy * (i - 3) * 3.4,
            hy - uy * (9 + (i % 2) * 4) - ux * (i - 3) * 3.4,
            3,
            0.5,
            i % 2 ? '#d8fff0' : cs[2],
            a,
          );
        disque(ctx, hx + ux * 2, hy + uy * 2, 8, cs[0], a);
        disque(ctx, hx + ux * 8.5, hy + uy * 8.5, 6, cs[0], a);
        disque(ctx, hx + ux * 2, hy + uy * 2, 7, cs[1], a);
        disque(ctx, hx + ux * 8.5, hy + uy * 8.5, 5, cs[2], a);
        for (const s of [-1, 1]) {
          disque(ctx, hx + ux * 11.5 + uy * s * 2.4, hy + uy * 11.5 - ux * s * 2.4, 1.6, '#ffffff', a);
          disque(ctx, hx + ux * 4 + uy * s * 4, hy + uy * 4 - ux * s * 4, 2, '#ffe24a', a);
          disque(ctx, hx + ux * 4.6 + uy * s * 4, hy + uy * 4.6 - ux * s * 4, 0.9, '#7a1010', a);
        }
      }
      if (devant)
        for (let i = 0; i < 30; i++) {
          const v = mod(t / 1300 + h(i), 1);
          px(
            ctx,
            x + (h(i, 1) - 0.5) * 80,
            y + 4 - v * 96,
            1,
            2 + h(i, 2) * 4,
            i % 3 ? cs[2] : '#ffffff',
            cloche(t, 600, 1200, 3600, 4300) * (1 - v),
          );
        }
    },
  },
  kyuubi: {
    duree: 4400,
    vue: 2200,
    coups: [1000, 1150],
    pose: (t) => {
      if (t < 950) return { m: 'guette', yeux: 'fermes' };
      if (t < 3300) return { m: 'fier', yeux: 'malins', alt: 3 * monte(t, 1000, 1500) + sin(t / 260) * 1.4, contre: '#ff9a3a' };
      return heureux('assis');
    },
    peint: (l, devant) => {
      const { ctx, x, y, t, dir } = l;
      const k = monte(t, 950, 1500) * (1 - monte(t, 3400, 4200));
      if (!devant) {
        voile(l, cloche(t, 100, 900, 3500, 4300) * 1.2, '#1a0408');
        // Neuf queues de feu, ouvertes en roue, qui ondulent chacune à leur rythme.
        for (let q = 0; q < 9; q++) {
          const f = (q - 4) / 4;
          const ordre = abs(q - 4) * 60;
          const K = monte(t, 950 + ordre, 1500 + ordre) * (1 - monte(t, 3400, 4100));
          // Le bord sombre d'abord, puis la flamme, puis son cœur : trois passes, sans anneaux.
          for (let j = 0; j < 93; j++) {
            const passe = floor(j / 31);
            const u = (j % 31) / 30;
            const a = -PI / 2 + f * 1.32 * (0.5 + 0.5 * u) - dir * 0.16 + sin(t / 260 - u * 3 + q * 1.3) * 0.17 * u;
            const L = u * (70 - abs(f) * 12) * K;
            const [X, Y] = [x - dir * 7 + cos(a) * L, y - 13 + sin(a) * L];
            const r = (1.6 + sin(pow(u, 0.8) * PI) * 6.6) * K;
            if (K <= 0) continue;
            if (passe === 0) disque(ctx, X, Y, r + 1.2, '#a8241c');
            else if (passe === 1) disque(ctx, X, Y, r, melange('#ff5a24', '#ffd85a', pow(u, 1.4)));
            else disque(ctx, X - 0.6, Y - 0.6, r * 0.5, melange('#ff9a34', '#fffbe0', u));
          }
        }
        return;
      }
      if (t < 1000)
        for (let i = 0; i < 20; i++) {
          const u = mod(t / 500 + h(i), 1);
          const a = h(i, 2) * TOUR;
          flammeche(ctx, x + cos(a) * (1 - u) * 46, y - 18 + sin(a) * (1 - u) * 36, 1 + u * 2, 0.3, FEU, u * monte(t, 100, 500));
        }
      if (t > 990 && t < 1060) disque(ctx, x, y - 24, 90, '#fff2d0', 0.7);
      for (const d of [1000, 1180]) {
        const u = (t - d) / 620;
        if (u > 0 && u < 1)
          (anneau(ctx, x, y - 14, 8 + u * 78, 4 * (1 - u) + 0.5, '#ffb03a', 1 - u),
            anneau(ctx, x, y + 2, 8 + u * 78, 3 * (1 - u) + 0.5, '#fff2c0', 1 - u, 2 + u * 16));
      }
      for (let i = 0; i < 26; i++) {
        const v = mod(t / 1100 + h(i), 1);
        flammeche(ctx, x + (h(i, 1) - 0.5) * 76 + sin(t / 200 + i) * 3, y + 2 - v * 78, 2 * (1 - v), v, FEU, k * (1 - v));
      }
    },
  },
  getsuei: {
    duree: 4600,
    vue: 1800,
    coups: [2500],
    pose: (t) => {
      if (t < 700) return { m: 'assis', yeux: 'fermes' };
      if (t < 2350) return { m: 'kon', yeux: 'fermes', ombre: '#0c0a20', alt: 6 * monte(t, 700, 1500) };
      if (t < 2800) return { m: 'saut', yeux: 'malins', ...saut(t, 2350, 2800, 30), bascule: borne((t - 2350) / 450) * TOUR, contre: '#cfe0ff' };
      return { m: t < 3900 ? 'fier' : 'assis', yeux: t < 3900 ? 'malins' : 'heureux', contre: '#cfe0ff' };
    },
    peint: (l, devant) => {
      const { ctx, x, y, t } = l;
      const k = cloche(t, 200, 1300, 3800, 4600);
      if (!devant) {
        voile(l, k * 1.5, '#06061c');
        // Une lune immense se lève derrière lui.
        const Y = y - 40 + (1 - monte(t, 200, 1500)) * 50;
        disque(ctx, x, Y, 47, '#8fa4e8', k * 0.2);
        disque(ctx, x, Y, 41, '#f4f0dc', k);
        for (const [a, b, r] of [
          [-14, -12, 8],
          [12, 6, 6],
          [-6, 16, 5],
          [18, -16, 4],
          [-24, 6, 4],
        ])
          disque(ctx, x + a, Y + b, r, '#d8d2b8', k * 0.8);
        for (let i = 0; i < 3; i++) {
          const X = x + mod(i * 60 + t / 60, 170) - 85;
          px(ctx, X, y - 22 - i * 16, 40, 2, '#2a2c5c', k * 0.85);
          px(ctx, X + 7, y - 24 - i * 16, 24, 2, '#2a2c5c', k * 0.85);
        }
        return;
      }
      // Le croissant de lumière qu'il lance.
      const u = (t - 2480) / 700;
      if (u > 0 && u < 1)
        for (let i = 0; i <= 160; i++) {
          const a = -PI * 0.95 + (i / 160) * PI * 0.9;
          const R = 24 + u * 58;
          const e = sin((i / 160) * PI) * 12 * (1 - u * 0.8);
          trait(
            ctx,
            x + cos(a) * (R - e),
            y - 20 + sin(a) * (R - e) * 0.9,
            x + cos(a) * R,
            y - 20 + sin(a) * R * 0.9,
            1.5,
            1.5,
            i % 8 < 5 ? '#ffffff' : '#cfe0ff',
            1 - u * u,
          );
        }
      for (let i = 0; i < 22; i++) {
        const v = mod(t / 2400 + h(i), 1);
        etoile(
          ctx,
          x + (h(i, 1) - 0.5) * 100,
          y - 6 - v * 80,
          1 + h(i, 2) * 2,
          i % 2 ? '#cfe0ff' : '#fff6d0',
          k * sin(v * PI) * (0.4 + 0.6 * abs(sin(t / 180 + i))),
        );
      }
    },
  },
};

/** Sa pose à cet instant, ou null si c'est fini. */
export const poseTechnique = (id: string, t: number): Pose | null => {
  const q = TECHNIQUES[id];
  return q && t < q.duree ? q.pose(t) : null;
};
