// 極 Les techniques du second arrivage : chacune remplit la scène. Un cerisier qui pousse, une vague
// ouverte en deux, le dieu du tonnerre, le temps arrêté, l'oiseau de feu, le défilé des cent démons.

import {
  anneau,
  borne,
  caractere,
  cloche,
  disque,
  eclair,
  etoile,
  FEU,
  flammeche,
  h,
  heureux,
  mod,
  monte,
  petale,
  px,
  saut,
  TOUR,
  trait,
  voile,
  type Ctx,
  type Technique,
} from './pinceaux';
import { melange } from './rendu';

const { sin, cos, PI, abs, floor, max, min, sqrt, pow } = Math;

// ——— 満開 : le cerisier ———
interface Branche {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  e0: number;
  e1: number;
  /** Quand elle pousse, de 0 à 1. */
  ne: number;
}
const ARBRE: Branche[] = [];
const BOUQUETS: { x: number; y: number; r: number; i: number }[] = [];
(function pousse(x: number, y: number, a: number, L: number, e: number, n: number, g: number) {
  const [X, Y] = [x + cos(a) * L, y + sin(a) * L];
  ARBRE.push({ x0: x, y0: y, x1: X, y1: Y, e0: e, e1: e * 0.68, ne: n / 5 });
  if (n >= 2) BOUQUETS.push({ x: X, y: Y, r: 6 + h(g, 4) * 4, i: g });
  if (n >= 4) return;
  const k = n === 0 ? 3 : 2;
  for (let i = 0; i < k; i++) {
    const w = (i - (k - 1) / 2) * (n === 0 ? 0.95 : 0.85) + (h(g, i) - 0.5) * 0.4;
    pousse(X, Y, a + w - (a + w + PI / 2) * 0.12, L * (0.74 + h(g, i + 7) * 0.12), e * 0.68, n + 1, g * 3 + i + 1);
  }
})(0, 0, -PI / 2 - 0.12, 21, 8, 0, 1);
/** Toute la frondaison, peinte une fois : l'ombre, la masse, la lumière. */
let FRONDAISON: HTMLCanvasElement | null = null;
const frondaison = () => {
  if (FRONDAISON) return FRONDAISON;
  const e = document.createElement('canvas');
  e.width = 320;
  e.height = 260;
  const c = e.getContext('2d')!;
  c.scale(2, 2);
  c.translate(80, 122);
  for (const [dx, dy, dr, col] of [
    [0, 2.4, 1.6, '#a8406e'],
    [0, 0, 0.6, '#e87aa4'],
    [-1, -1.6, -1.6, '#ffa8c4'],
    [-1.8, -3.2, -4, '#ffd6e2'],
  ] as const)
    for (const b of BOUQUETS) disque(c, b.x + dx + (h(b.i, 9) - 0.5) * 3, b.y + dy, max(0.6, b.r + dr), col);
  for (let i = 0; i < 260; i++) {
    const b = BOUQUETS[floor(h(i) * BOUQUETS.length)];
    const [a, q] = [h(i, 1) * TOUR, h(i, 2) * b.r];
    px(c, b.x + cos(a) * q, b.y + sin(a) * q, 1, 1, ['#ffffff', '#ffe8f0', '#d8588a'][i % 3]);
  }
  return (FRONDAISON = e);
};

// ——— 大波 : la vague ———
const EAU = ['#0c2a5a', '#184a8a', '#2a72b8', '#5aa8dc'];
/** Un côté de la vague : une muraille qui se dresse et se recourbe vers lui, des griffes d'écume au bord. */
const muraille = (c: Ctx, x: number, y: number, s: 1 | -1, k: number, ecart: number, t: number, a: number) => {
  if (k <= 0.02 || a <= 0.01) return;
  const W = 92;
  for (let i = 0; i < W; i++) {
    const u = i / W;
    const X = x + s * (ecart + i);
    // Elle retombe vers les bords : elle ne s'arrête pas net.
    const H = k * (30 + 58 * sin(min(1, u * 1.5 + 0.12) * PI * 0.62)) * (1 - monte(u, 0.52, 1) * 0.94) + sin(t / 170 + i * 0.16) * 1.6;
    const cs = [
      [1, EAU[0]],
      [0.88, EAU[1]],
      [0.62, EAU[2]],
    ] as const;
    for (const [q, col] of cs) px(c, X, y + 4 - H * q, 1.5, H * q, col, a);
    // Les veines claires qui montent le long de la vague.
    for (let q = 0; q < 4; q++) {
      const v = 0.2 + q * 0.18 + sin(u * 9 + q * 1.7 + t / 420) * 0.07;
      if (sin(u * 17 + q * 2.3 - t / 300) > -0.35) px(c, X, y + 4 - H * v, 1.5, 0.5 + q * 0.35, q > 1 ? '#a8dcf8' : EAU[3], a * 0.9);
    }
    if (i % 3 === 0) disque(c, X, y + 3 - H, 2.6 + sin(i * 1.7 + t / 120) * 1.2, '#ffffff', a);
  }
  // La crête qui se recourbe, et ses griffes.
  for (let j = 0; j < 40; j++) {
    const u = j / 39;
    const b = PI * (0.5 + u * 0.86);
    const R = 25 * k;
    const X = x + s * (ecart + 24 * k + cos(b) * R * 1.15);
    const Y = y + 8 - 66 * k - sin(b) * R * 0.62;
    disque(c, X, Y + 4, 6.4 * (1 - u * 0.62) * k, EAU[1], a);
    disque(c, X, Y + 1.6, 4.4 * (1 - u * 0.62) * k, EAU[2], a);
    disque(c, X, Y - 2.4, 3.4 * (1 - u * 0.4) * k, '#ffffff', a);
    if (j % 5 === 2) {
      const g = 5 + 4 * sin(t / 150 + j);
      trait(c, X, Y, X - s * (3 + u * 5), Y + g, 2.6, 0.5, '#ffffff', a);
      trait(c, X - s * 2, Y + g * 0.5, X - s * 7, Y + g * 0.7, 1.4, 0.5, '#d8f0ff', a);
    }
  }
};
const fuji = (c: Ctx, x: number, y: number, a: number) => {
  for (let j = 0; j < 26; j += 0.5) {
    const l = 5 + pow(j / 26, 1.3) * 40;
    px(c, x - l, y - 26 + j, l * 2, 0.5, j < 9 + sin(j * 3) ? '#f4f8ff' : melange('#5a6aa8', '#8a94c8', j / 26), a);
  }
};

// ——— 雷神 : le masque du dieu ———
const masque = (c: Ctx, x: number, y: number, k: number, ouvre: number, t: number) => {
  // Les cheveux dressés, en flammes sombres.
  for (let i = 0; i < 15; i++) {
    const b = PI * (1.02 + (i / 14) * 0.96);
    const L = 34 + (i % 2) * 9 + sin(t / 110 + i) * 2.5;
    trait(c, x + cos(b) * 20, y + sin(b) * 18, x + cos(b) * L, y + sin(b) * L * 0.94, 9, 0.5, i % 2 ? '#e8f0ff' : '#9ab4ec', k);
  }
  for (const s of [-1, 1]) {
    trait(c, x + s * 11, y - 17, x + s * 19, y - 32, 6.5, 3, '#c88a1c', k);
    trait(c, x + s * 11, y - 18, x + s * 16, y - 38, 5, 0.5, '#ffd75a', k);
  }
  disque(c, x, y, 26, '#1c2c6e', k, 24);
  disque(c, x, y - 1, 24.4, '#3450a8', k, 22);
  disque(c, x, y - 5, 19, '#4a6cc8', k, 15);
  for (const s of [-1, 1]) {
    // Les sourcils, les yeux d'or, les pommettes.
    trait(c, x + s * 4, y - 5.5, x + s * 19, y - 14, 5.5, 2, '#e8f0ff', k);
    disque(c, x + s * 11, y - 2, 6.4, '#101a48', k, 4.6);
    disque(c, x + s * 10.6, y - 2, 5.4 * min(1, ouvre * 1.4), '#ffe24a', k * ouvre, 3.8 * ouvre);
    disque(c, x + s * 9.6, y - 2, 1.8, '#c81e1e', k * ouvre, 2.4 * ouvre);
    disque(c, x + s * 16, y + 7, 4.4, '#5c80dc', k, 3);
  }
  disque(c, x, y + 4, 5.6, '#5c80dc', k, 3.8);
  for (const s of [-1, 1]) disque(c, x + s * 2.6, y + 5.4, 1.3, '#101a48', k);
  // La gueule, et ses crocs.
  const g = 3 + ouvre * 5 + sin(t / 60) * ouvre;
  disque(c, x, y + 13, 14, '#101a48', k, g);
  disque(c, x, y + 14, 11, '#a81e2c', k, g * 0.66);
  for (const s of [-1, 1])
    for (const [q, H] of [
      [10, 7],
      [5, 3.4],
    ]) {
      trait(c, x + s * q, y + 13 - g, x + s * q, y + 13 - g + H, 3, 0.5, '#fffbe8', k);
      trait(c, x + s * q * 0.8, y + 13 + g, x + s * q * 0.8, y + 13 + g - H * 0.8, 2.6, 0.5, '#fffbe8', k);
    }
};
const tambour = (c: Ctx, x: number, y: number, r: number, k: number, coup: number, a: number) => {
  disque(c, x, y, r + 1.4, '#5a1c14', a);
  disque(c, x, y, r + 0.4, '#ffcf4a', a);
  disque(c, x, y, r - 1, coup > 0 ? melange('#fff2d8', '#ffffff', coup) : '#f0dcb8', a);
  // 巴 : trois virgules qui tournent.
  for (let i = 0; i < 3; i++) {
    const b = k + (i / 3) * TOUR;
    disque(c, x + cos(b) * r * 0.42, y + sin(b) * r * 0.42, r * 0.26, '#1c2c6e', a);
    disque(c, x + cos(b + 0.7) * r * 0.56, y + sin(b + 0.7) * r * 0.56, r * 0.14, '#1c2c6e', a);
  }
  if (coup > 0) anneau(c, x, y, r + (1 - coup) * 12, 1.4, '#fff2a0', coup);
};

// ——— 百鬼夜行 : les cent démons ———
const FANTOMES = ['chouchin', 'kasa', 'hitotsume', 'neko', 'tenome', 'chouchin', 'hitodama', 'kasa', 'oni'] as const;
const demon = (c: Ctx, quoi: (typeof FANTOMES)[number], x: number, y: number, t: number, i: number, a: number) => {
  const saute = abs(sin(t / 190 + i * 1.3)) * 4;
  const Y = y - saute;
  const langue = (lx: number, ly: number, L: number) => {
    for (let j = 0; j < L; j++) disque(c, lx + j * 0.9, ly + sin(j / 2.4 + t / 130) * 1.6 + j * 0.3, 1.5, '#ff5a7a', a);
  };
  const oeil = (ex: number, ey: number, r: number) => {
    const clos = mod(t + i * 700, 2600) < 130;
    disque(c, ex, ey, r, clos ? '#2a1a3a' : '#ffffff', a, clos ? 0.5 : r);
    if (!clos) (disque(c, ex + r * 0.3, ey, r * 0.55, '#e83a2a', a), disque(c, ex + r * 0.4, ey, r * 0.25, '#1a0a14', a));
  };
  if (quoi === 'chouchin') {
    // La lanterne fendue, qui tire la langue.
    disque(c, x, Y - 13, 15, '#ffb03a', a * 0.16);
    disque(c, x, Y - 13, 7.6, '#c83a1c', a, 9.6);
    disque(c, x, Y - 13.6, 6.6, '#ff8a3a', a, 8.6);
    for (let j = -3; j <= 3; j++) px(c, x - 6.4, Y - 13 + j * 2.4, 12.8, 0.5, '#a82c14', a);
    px(c, x - 4, Y - 23.6, 8, 2, '#2a1a24', a);
    px(c, x - 4, Y - 4.6, 8, 2, '#2a1a24', a);
    oeil(x + 1.4, Y - 16.4, 2.8);
    disque(c, x + 1, Y - 9.6, 4.8, '#3a0a14', a, 1.8);
    langue(x + 2, Y - 9, 9);
  } else if (quoi === 'kasa') {
    // Le parapluie à une jambe.
    for (let j = 0; j < 17; j += 0.5) px(c, x - 1 - j * 0.52, Y - 25 + j, 2 + j * 1.04, 0.5, floor(j / 4) % 2 ? '#8a4ac0' : '#a868dc', a);
    for (let j = -2; j <= 2; j++) disque(c, x + j * 3.6, Y - 8.4, 1.9, '#6a34a0', a, 1.2);
    oeil(x + 1, Y - 15, 2.6);
    langue(x + 2, Y - 10, 7);
    trait(c, x, Y - 8, x, Y - 1, 2, 1.6, '#f0c8a0', a);
    px(c, x - 1.5, Y - 1, 5, 1.2, '#3a2418', a);
  } else if (quoi === 'hitotsume') {
    // Le petit moine à l'œil unique.
    disque(c, x, Y - 5, 6, '#2f6a8a', a, 7);
    disque(c, x, Y - 15, 6, '#ffdcb8', a);
    oeil(x + 1.4, Y - 15.4, 3.6);
    px(c, x, Y - 10.8, 4, 1, '#8a3a2a', a);
    disque(c, x + 6, Y - 6, 2.6, '#f4f4ec', a, 2);
  } else if (quoi === 'neko') {
    // Le chat à deux queues, debout.
    disque(c, x, Y - 6, 5, '#3a3050', a, 7);
    disque(c, x + 1, Y - 15, 5.4, '#4a3e66', a, 4.8);
    for (const s of [-1, 1]) {
      trait(c, x + 1 + s * 3.4, Y - 18, x + 1 + s * 4.8, Y - 23, 3, 0.5, '#4a3e66', a);
      disque(c, x + 1.6 + s * 2.2, Y - 15.4, 1.3, '#ffe24a', a);
      for (let j = 0; j < 12; j++)
        disque(c, x - 4 - j * 0.7, Y - 3 - j * (0.9 + s * 0.3) + sin(t / 200 + j * 0.4 + s) * 1.4, 1.5 - j * 0.06, '#4a3e66', a);
      flammeche(c, x - 12.4, Y - 14 - s * 3.6 + sin(t / 200 + 4.8 + s) * 1.4, 2.2, 0.3, ['#e0fbff', '#5ad8ff', '#2a7ae0'], a);
    }
  } else if (quoi === 'tenome') {
    // Le drap qui flotte.
    disque(c, x, Y - 14, 6, '#e4e8f8', a);
    for (let j = -6; j <= 6; j++) px(c, x + j, Y - 14, 1, 11 + sin(j * 1.3 + t / 130) * 2.4, j % 3 ? '#e4e8f8' : '#c0c8e4', a);
    for (const s of [-1, 1]) disque(c, x + 1.6 + s * 2.2, Y - 14.6, 1.2, '#1a1430', a, 1.8);
    disque(c, x + 1.6, Y - 10.6, 1.4, '#1a1430', a, 1.8);
  } else if (quoi === 'oni') {
    disque(c, x, Y - 7, 8, '#b82a24', a, 9);
    disque(c, x + 1, Y - 18, 6.6, '#d83a2e', a, 6);
    for (const s of [-1, 1]) {
      trait(c, x + 1 + s * 3, Y - 22, x + 1 + s * 4.6, Y - 28, 2.6, 0.5, '#ffe8a0', a);
      disque(c, x + 1.6 + s * 2.4, Y - 18.6, 1.4, '#ffe24a', a);
      px(c, x + 1 + s * 2.6, Y - 15, 1, 2.4, '#ffffff', a);
    }
    for (let j = 0; j < 4; j++) px(c, x - 7 + j * 4, Y - 3, 2, 3, '#ffc83e', a);
    trait(c, x + 9, Y - 2, x + 14, Y - 24, 3, 5, '#5a5a6e', a);
  } else {
    for (let j = 6; j >= 0; j--)
      flammeche(c, x - j * 2.2, Y - 18 + sin(t / 160 + j * 0.7) * 3, 4.6 - j * 0.6, j / 7, ['#f0ffff', '#8af0ff', '#3aa8f0', '#2a4ac0'], a);
  }
};
/** がしゃどくろ : le squelette immense qui se lève derrière tout le monde. */
const gashadokuro = (c: Ctx, x: number, y: number, k: number, t: number) => {
  if (k <= 0.01) return;
  const [os, om, cr] = ['#d8d0ec', '#8478b4', '#160c2a'];
  for (let i = 0; i < 4; i++) {
    const Y = y + 32 + i * 6;
    for (const s of [-1, 1])
      for (let j = 0; j < 22; j++)
        disque(c, x + s * (2 + j * 1.35), Y - sin((j / 21) * PI * 0.9) * 5 + j * 0.24, 1.9 - j * 0.04, j % 7 === 6 ? om : os, k * 0.9);
  }
  disque(c, x, y, 25, om, k, 22);
  disque(c, x - 0.6, y - 1, 23.4, os, k, 20.6);
  disque(c, x, y + 16, 15, om, k, 9);
  disque(c, x, y + 15, 14, os, k, 8.4);
  const feu = 0.8 + 0.2 * sin(t / 90);
  for (const s of [-1, 1]) {
    disque(c, x + s * 9.6, y + 1, 7, cr, k, 6.4);
    disque(c, x + s * 9.6, y + 1.4, 3.6 * feu, '#3ae0c0', k);
    disque(c, x + s * 9.6, y + 1.4, 1.8 * feu, '#e8fff8', k);
  }
  disque(c, x, y + 9.4, 2.2, cr, k, 2.8);
  const g = 1.4 + 1.6 * abs(sin(t / 260));
  px(c, x - 11, y + 16 - g / 2, 22, g, cr, k);
  for (let i = -5; i <= 5; i++) px(c, x + i * 2.1 - 0.25, y + 13, 0.5, 7, om, k);
  // Les mains, posées sur l'horizon.
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      trait(c, x + s * (38 + i * 4.4), y + 38, x + s * (36 + i * 5.4), y + 26 + abs(i - 1.4) * 2.4, 2.6, 1.8, i % 2 ? os : '#c4bae0', k);
};

// ——— 火の鳥 ———
const oiseau = (c: Ctx, x: number, y: number, bat: number, t: number, a: number) => {
  // La traîne : cinq longues plumes à œil.
  for (let q = -2; q <= 2; q++)
    for (let j = 26; j >= 0; j--) {
      const u = j / 26;
      const X = x + q * (2 + u * 11) + sin(t / 170 - u * 4 + q) * 3 * u;
      const Y = y + 6 + u * (40 - abs(q) * 5);
      disque(c, X, Y, 3 * (1 - u * 0.75) + (j === 26 ? 2.6 : 0), j === 26 ? '#5fe8d8' : FEU[min(4, 1 + floor(u * 4))], a);
      if (j === 26) disque(c, X, Y, 1.5, '#fff8d8', a);
    }
  // Les ailes : trois rangs de plumes, du sombre au clair.
  for (const s of [-1, 1])
    for (let rang = 0; rang < 3; rang++)
      for (let i = 0; i < 11 - rang * 2; i++) {
        const u = i / (10 - rang * 2);
        const [bx, by] = [x + s * (4 + u * 30), y - 4 - sin(u * PI * 0.72) * 15 * bat];
        const b = -PI / 2 + s * (0.55 + (1 - u) * 1.5) + s * (1 - bat) * 0.5;
        const L = (18 + sin(u * PI * 0.8) * 15) * (1 - rang * 0.29);
        trait(
          c,
          bx,
          by,
          bx + cos(b) * L * 0.75 + s * u * 9,
          by - sin(b) * L * 0.4 * (0.4 + u) * bat + (1 - u) * 8,
          4.6 - rang * 0.7,
          0.8,
          FEU[4 - rang - (i % 2 ? 0 : 1)],
          a,
        );
      }
  disque(c, x, y, 7.6, '#ff7a2a', a, 10);
  disque(c, x, y - 1, 5.6, '#ffb03a', a, 8);
  disque(c, x, y - 2, 3.2, '#fff2b8', a, 5.4);
  disque(c, x, y - 13, 4.8, '#ff9a34', a);
  disque(c, x, y - 13.4, 3.4, '#ffe27a', a);
  trait(c, x, y - 11.6, x, y - 7.6, 2.8, 0.5, '#fff8e0', a);
  for (const s of [-1, 1]) disque(c, x + s * 2, y - 13.6, 0.9, '#7a1010', a);
  for (let q = -1; q <= 1; q++) trait(c, x, y - 17, x + q * 5, y - 25 + abs(q) * 2 + sin(t / 140 + q) * 1, 2, 0.6, q ? '#ff7a2a' : '#ffe27a', a);
};

export const KIWAMI: Record<string, Technique> = {
  mankai: {
    duree: 5200,
    vue: 3300,
    coups: [700, 2300],
    pose: (t) => {
      if (t < 700) return { m: 'saut', yeux: 'malins', ...saut(t, 150, 700, 16) };
      if (t < 2300) return { m: 'kon', yeux: 'fermes', contre: '#ffc8dc' };
      return t < 4200 ? { m: 'regarde', yeux: 'etoiles', contre: '#ff9ac0' } : heureux('danse');
    },
    peint: (l, devant) => {
      const { ctx, x, y, t } = l;
      const a = 1 - monte(t, 4500, 5200);
      const k = borne((t - 700) / 1500);
      const fl = monte(t, 2280, 2640);
      const vent = sin(t / 700) * 1.2;
      const [X, Y] = [x - l.dir * 12, y + 1];
      if (!devant) {
        voile(l, cloche(t, 100, 900, 4300, 5200) * 1.1, '#1c0a24');
        // La pleine lune derrière les branches.
        disque(ctx, X + 10, Y - 62, 30, '#ffd8e8', fl * a * 0.14);
        disque(ctx, X + 10, Y - 62, 22, '#fff4e4', monte(t, 600, 1600) * a * 0.9);
        for (const passe of [0, 1])
          for (const b of ARBRE) {
            const u = borne((k * 1.25 - b.ne) / 0.24);
            if (u <= 0) continue;
            const [x1, y1] = [b.x0 + (b.x1 - b.x0) * u, b.y0 + (b.y1 - b.y0) * u];
            const w = vent * b.ne;
            if (passe === 0) trait(ctx, X + b.x0 + w, Y + b.y0, X + x1 + w, Y + y1, b.e0 + 1.4, (b.e1 + 1.2) * u, '#2a141c', a);
            else trait(ctx, X + b.x0 + w - 0.5, Y + b.y0, X + x1 + w - 0.5, Y + y1, b.e0 * 0.6, b.e1 * 0.5 * u, '#6e4038', a);
          }
        if (fl > 0) {
          const e = 0.55 + 0.45 * fl + sin(borne((t - 2300) / 500) * PI) * 0.09;
          ctx.save();
          ctx.globalAlpha = min(1, fl * 1.4) * a;
          ctx.translate(X + vent, Y - 46);
          ctx.scale(e, e);
          ctx.drawImage(frondaison(), -80, -122 + 46, 160, 130);
          ctx.restore();
        }
        return;
      }
      // Les bourgeons luisent avant d'éclore tous ensemble.
      if (k > 0.5 && fl < 1)
        for (const b of BOUQUETS) if (b.i % 2) etoile(ctx, X + b.x, Y + b.y, 1 + 2 * abs(sin(t / 120 + b.i)), '#ffd0e0', (k - 0.5) * 2 * (1 - fl));
      const v = (t - 2300) / 800;
      if (v > 0 && v < 1) {
        disque(ctx, X, Y - 46, 70 * sqrt(v), '#fff0f6', (1 - v) * 0.45);
        anneau(ctx, X, Y - 46, 16 + v * 78, 3 * (1 - v) + 0.5, '#ffa6c0', 1 - v);
      }
      for (let i = 0; i < 64; i++) {
        const u = mod((t - 2300) / (2100 + h(i, 3) * 900) + h(i), 1);
        if (t < 2300 + h(i) * 900) continue;
        petale(ctx, X + (h(i, 1) - 0.5) * 120 + sin(t / 420 + i) * 9 - u * 22 * l.dir, Y - 92 + u * 98, i, t, a * min(1, (1 - u) * 5));
      }
      // Le tapis rose qui se dépose.
      for (let i = 0; i < 40; i++)
        px(ctx, x + (h(i, 5) - 0.5) * 110, y + 1 + h(i, 6) * 5, 2, 1, i % 3 ? '#ffa6c0' : '#ffe0ea', a * monte(t, 2900 + i * 30, 3300 + i * 30));
    },
  },
  oonami: {
    duree: 5400,
    vue: 3050,
    coups: [900, 2700, 2860],
    pose: (t) => {
      if (t < 900) return { m: 'regarde', yeux: 'ronds' };
      if (t < 2650) return { m: 'guette', yeux: 'malins', contre: '#8ad0ff' };
      if (t < 4300) return { m: 'leve', yeux: 'malins', contre: '#d8f4ff', alt: 5 * cloche(t, 2650, 2850, 3900, 4300) };
      return heureux('ebroue');
    },
    peint: (l, devant) => {
      const { ctx, x, y, t } = l;
      const a = 1 - monte(t, 4500, 5300);
      const k = monte(t, 500, 2300) * (1 - monte(t, 3900, 4700) * 0.94);
      // Il lève la patte, et la mer s'ouvre.
      const ouvre = monte(t, 2650, 3050);
      const ecart = -6 + ouvre * 27;
      if (!devant) {
        voile(l, cloche(t, 100, 900, 4400, 5300) * 1.25, '#081a34');
        fuji(ctx, x, y - 8, cloche(t, 300, 1100, 4300, 5000));
        disque(ctx, x + 26, y - 50, 9, '#ffb08a', cloche(t, 300, 1100, 4300, 5000) * (1 - ouvre * 0.4));
        muraille(ctx, x, y, 1, k * 1.02, ecart, t, a);
        muraille(ctx, x, y, -1, k * 0.94, ecart, t + 900, a);
        // Le chemin de lumière entre les deux.
        if (ouvre > 0)
          for (let i = 0; i < 5; i++)
            for (let j = 0; j < 24; j++)
              px(
                ctx,
                x - (3 + i * 3.6) * ouvre,
                y - 92 + j * 4,
                (6 + i * 7.2) * ouvre,
                4,
                '#e8fbff',
                a * 0.13 * sin(((j + 1) / 25) * PI) * (1 - monte(t, 3100, 3900)),
              );
        return;
      }
      const u = (t - 2660) / 640;
      if (u > 0 && u < 1) {
        px(ctx, x - 1.5 * (1 - u) * 4, y - 100, 12 * (1 - u), 104, '#ffffff', 1 - u);
        anneau(ctx, x, y + 2, 8 + u * 74, 3 * (1 - u) + 0.5, '#e8fbff', 1 - u, 2 + u * 13);
      }
      for (let i = 0; i < 56; i++) {
        const w = (t - 2650 - h(i) * 1300) / 900;
        if (w < 0 || w > 1) continue;
        const s = i % 2 ? 1 : -1;
        disque(
          ctx,
          x + s * (10 + ouvre * 12 + w * (10 + h(i, 1) * 42)),
          y - 26 - h(i, 2) * 42 - sin(w * PI) * 16 + w * w * 46,
          1.8 * (1 - w) + 0.5,
          i % 3 ? '#ffffff' : '#9ad8ff',
          a,
        );
      }
      // L'eau à ses pieds, et des embruns.
      for (let i = 0; i < 30; i++) {
        const X = x + (i - 14.5) * 6.4;
        px(ctx, X, y + 3 + sin(t / 180 + i * 0.8) * 1.4, 5, 1.2, i % 2 ? '#5aa8dc' : '#ffffff', cloche(t, 500, 1000, 4500, 5200) * 0.9);
      }
      // Après la vague, un arc-en-ciel.
      const r = cloche(t, 3900, 4300, 4900, 5400);
      if (r > 0)
        ['#ff6a6a', '#ffb04a', '#ffe86a', '#6ae08a', '#6ab4ff', '#b08aff'].forEach((c, i) => {
          for (let j = 0; j < 120; j++) {
            const b = PI + (j / 119) * PI;
            px(ctx, x + cos(b) * (46 - i * 1.6), y - 8 + sin(b) * (46 - i * 1.6), 1.5, 1.5, c, r * 0.75);
          }
        });
    },
  },
  raijin: {
    duree: 5400,
    vue: 2700,
    coups: [1500, 2100, 2700, 3400],
    pose: (t) => {
      if (t < 900) return { m: 'guette', yeux: 'fermes' };
      if (t < 3400) return { m: 'fier', yeux: 'malins', contre: '#ffe86a', alt: 2 * monte(t, 1000, 1500) };
      if (t < 4100) return { m: 'kon', yeux: 'fermes', contre: '#fff6b0', ombre: mod(t, 120) < 50 && t < 3700 ? '#1a1440' : undefined };
      return heureux('fier');
    },
    peint: (l, devant) => {
      const { ctx, x, y, t } = l;
      const k = cloche(t, 700, 1500, 4300, 5200);
      const COUPS = [1500, 2100, 2700, 3400];
      if (!devant) {
        voile(l, cloche(t, 100, 900, 4500, 5400) * 1.6, '#06061e');
        const Y = y - 55 + (1 - monte(t, 700, 1500)) * 24;
        // Les nuages d'orage, qu'il pousse des épaules.
        for (let i = 0; i < 16; i++)
          disque(ctx, x + (i - 7.5) * 9 + sin(t / 600 + i) * 3, Y + 30 + (i % 3) * 5, 11 + (i % 4) * 2, i % 2 ? '#20265a' : '#2c3474', k);
        // Huit tambours en arc : ils sonnent à chaque coup.
        for (let i = 0; i < 9; i++) {
          const b = PI * (0.96 + (i / 8) * 1.08);
          const c = max(0, ...COUPS.map((d, j) => (j === 3 || i % 3 === j ? 1 - abs(t - d - 90) / 260 : 0)));
          tambour(ctx, x + cos(b) * 45, Y + 2 + sin(b) * 43, 6.6 + c * 1.6, t / 700, c, k);
        }
        masque(ctx, x, Y, k, monte(t, 1350, 1560), t);
        for (let i = 0; i < 14; i++)
          disque(ctx, x + (i - 6.5) * 10 + sin(t / 500 + i * 2) * 3, Y + 41 + (i % 2) * 4, 9 + (i % 3) * 2, i % 2 ? '#3a4690' : '#4c5aac', k * 0.92);
      }
      COUPS.forEach((d, j) => {
        const u = (t - d) / 420;
        if (u < 0 || u > 1) return;
        const ou = [-36, 36, -18, 0][j];
        if ((j === 3) === devant) {
          for (let q = 0; q < (j === 3 ? 3 : 1); q++)
            eclair(
              ctx,
              x + ou * 0.7 + (q - 1) * (j === 3 ? 9 : 0),
              y - 104,
              x + ou,
              y + 2,
              j * 7 + q + floor(u * 4) * 13,
              '#ffd23e',
              '#ffffff',
              1 - u * u,
            );
        }
        if (devant) {
          anneau(ctx, x + ou, y + 2, 4 + u * (j === 3 ? 80 : 30), 3 * (1 - u) + 0.5, '#fff2a0', 1 - u, 1 + u * (j === 3 ? 16 : 7));
          if (u < 0.2) disque(ctx, x, y - 30, 95, '#fffbe0', j === 3 ? 0.75 : 0.32);
          for (let i = 0; i < 12; i++)
            px(ctx, x + ou + cos(i * 2.1) * u * 30, y - sin(u * PI) * (6 + h(i, j) * 22), 1.5, 1.5, i % 2 ? '#ffe86a' : '#ffffff', 1 - u);
        }
      });
      if (devant && t > 3400 && t < 5000)
        // Il en garde dans les poils.
        for (let i = 0; i < 5; i++) {
          if (mod(floor(t / 70) + i * 3, 5) > 1) continue;
          const b = h(i, floor(t / 70)) * TOUR;
          trait(
            ctx,
            x + cos(b) * 13,
            y - 14 + sin(b) * 12,
            x + cos(b + 0.4) * 21,
            y - 14 + sin(b + 0.4) * 19,
            1.5,
            0.5,
            '#fff6a0',
            1 - monte(t, 4500, 5000),
          );
        }
    },
  },
  jikan: {
    duree: 5200,
    vue: 2500,
    coups: [900, 4000],
    pose: (t) => {
      if (t < 900) return { m: 'saut', yeux: 'malins', ...saut(t, 200, 1100, 24) };
      // Tout s'arrête, sauf lui.
      if (t < 1300) return { m: 'atterrit', yeux: 'malins', contre: '#d8c8ff', alt: 12 * (1 - monte(t, 900, 1300)) };
      if (t < 2300) return { m: 'marche', yeux: 'malins', dx: -26 * monte(t, 1300, 2300), contre: '#d8c8ff' };
      if (t < 2900) return { m: 'renifle', yeux: 'ronds', dx: -26, contre: '#d8c8ff' };
      if (t < 3900) return { m: 'marche', yeux: 'heureux', dx: -26 + 26 * monte(t, 2900, 3900), contre: '#d8c8ff' };
      return { m: t < 4500 ? 'kon' : 'fier', yeux: t < 4500 ? 'fermes' : 'malins' };
    },
    peint: (l, devant) => {
      const { ctx, x, y, t } = l;
      const fige = t >= 900 && t < 4000;
      const k = cloche(t, 860, 1000, 4000, 4500);
      // Le temps des choses : il court, s'arrête net, puis rattrape son retard.
      const T = t < 900 ? t : fige ? 900 + (t - 900) * 0.012 : 940 + (t - 4000) * 1.8;
      if (!devant) {
        voile(l, max(cloche(t, 100, 800, 4600, 5200) * 0.7, k * 1.5), '#120c30');
        const [cx, cy] = [x, y - 38];
        const c = k * 0.95;
        // L'horloge immense : le cadran aux douze signes, deux couronnes dentées, les aiguilles.
        anneau(ctx, cx, cy, 46, 3, '#b49af0', c);
        anneau(ctx, cx, cy, 41.5, 1, '#efe6ff', c);
        disque(ctx, cx, cy, 40, '#2a1e62', c * 0.62);
        for (let i = 0; i < 60; i++) {
          const b = (i / 60) * TOUR;
          px(ctx, cx + cos(b) * 38 - 0.5, cy + sin(b) * 38 - 0.5, i % 5 ? 0.5 : 1.5, i % 5 ? 0.5 : 1.5, '#efe6ff', c);
        }
        [...'子丑寅卯辰巳午未申酉戌亥'].forEach((ch, i) => {
          const b = (i / 12) * TOUR - PI / 2;
          caractere(ctx, ch, 12, cx + cos(b) * 31, cy + sin(b) * 31, 0.62, i % 3 ? '#cdb8ff' : '#ffe08a', c);
        });
        for (const [R, n, v] of [
          [17, 16, 1],
          [9, 9, -1.8],
        ]) {
          anneau(ctx, cx, cy, R, 1.5, '#8a6ae0', c * 0.8);
          for (let i = 0; i < n; i++) {
            const b = (i / n) * TOUR + (v * T) / 260;
            px(ctx, cx + cos(b) * (R + 1) - 1, cy + sin(b) * (R + 1) - 1, 2, 2, '#8a6ae0', c * 0.8);
          }
        }
        const A = T / 90 + (fige ? sin(t / 55) * 0.02 : 0);
        for (const [L, e, b, col] of [
          [20, 3, A / 12 - 0.9, '#ffe08a'],
          [33, 2, A - PI / 2, '#ffffff'],
        ] as const)
          trait(ctx, cx - cos(b) * 5, cy - sin(b) * 5, cx + cos(b) * L, cy + sin(b) * L, e, 0.8, col, c);
        disque(ctx, cx, cy, 2.4, '#ffe08a', c);
      }
      // L'onde qui fige le monde, puis celle qui le rend.
      for (const [d, col] of [
        [900, '#d8c8ff'],
        [4000, '#ffe8a0'],
      ] as const) {
        const u = (t - d) / 600;
        if (u > 0 && u < 1 && devant) {
          if (u < 0.12) disque(ctx, x, y - 30, 95, '#ffffff', 0.6);
          for (let i = 0; i < 3; i++)
            anneau(ctx, x, y - 20, max(1, u * 104 - i * 8), 2.5 * (1 - u) + 0.5, i ? col : '#ffffff', (1 - u) * (1 - i * 0.25));
        }
      }
      // Des feuilles et des gouttes tombaient : les voilà suspendues.
      for (let i = 0; i < 40; i++) {
        if ((i % 3 === 0) !== devant) continue;
        const v = mod(T / 1500 + h(i), 1);
        const [X, Y] = [x + (h(i, 1) - 0.5) * 130 + sin(T / 200 + i) * 4, y - 86 + v * 88];
        const a = cloche(t, 100, 600, 4700, 5200) * min(1, (1 - v) * 6);
        if (i % 2) petale(ctx, X, Y, i, T * 1.2, a);
        else px(ctx, X, Y, 1, fige ? 1.5 : 4, '#bfe4ff', a);
        if (fige && i % 5 === 0) anneau(ctx, X + 0.5, Y + 0.5, 3.4 + sin(t / 300 + i) * 0.4, 0.5, '#d8c8ff', a * 0.7);
      }
      // Ses pas laissent de petites heures.
      if (devant && fige)
        for (let i = 0; i < 6; i++) {
          const n = 1400 + i * 420;
          const u = (t - n) / 900;
          const dx = n < 2300 ? -26 * monte(n, 1300, 2300) : n < 2900 ? -26 : -26 + 26 * monte(n, 2900, 3900);
          if (u > 0 && u < 1) anneau(ctx, x + dx * l.dir, y + 2, 3 + u * 12, 1, '#ffe08a', 1 - u, 1 + u * 3);
        }
    },
  },
  hinotori: {
    duree: 5600,
    vue: 2500,
    coups: [900, 3700],
    pose: (t) => {
      if (t < 900) return { m: 'guette', yeux: 'fermes', contre: '#ff9a3a' };
      if (t < 3700) return { m: 'saut', cache: true, alt: 40 };
      if (t < 4100) return { m: 'atterrit', yeux: 'malins', contre: '#ffd25a' };
      return { m: t < 5000 ? 'fier' : 'assis', yeux: t < 5000 ? 'malins' : 'heureux', contre: t < 5000 ? '#ffb03a' : undefined };
    },
    peint: (l, devant) => {
      const { ctx, x, y, t, dir } = l;
      if (!devant) voile(l, cloche(t, 100, 900, 4600, 5500) * 1.4, '#1e0608');
      // Il devient l'oiseau : il monte, fait le tour du ciel, et revient en piqué.
      if (t > 880 && t < 3760 && devant) {
        const u = (t - 900) / 2800;
        const pique = monte(u, 0.84, 1);
        const X = x + sin(borne((u - 0.4) / 0.44) * TOUR) * 32 * dir;
        const Y = y - 12 - 36 * monte(u, 0, 0.3) - sin(borne((u - 0.4) / 0.44) * PI) * 12 + pique * 36;
        for (let i = 16; i > 0; i--) flammeche(ctx, X + (h(i, floor(t / 60)) - 0.5) * 34, Y + 8 + i * 2.6, 3.6 * (1 - i / 18), i / 17, FEU, 0.8);
        disque(ctx, X, Y - 4, 36, '#ffb03a', 0.1);
        disque(ctx, X, Y - 4, 24, '#ffe27a', 0.13);
        const bat = pique > 0 ? 0.35 : 0.72 + 0.38 * sin(t / (u < 0.3 ? 95 : 190));
        oiseau(ctx, X, Y, bat, t, monte(t, 880, 1060));
      }
      // La colonne de feu, au départ et au retour.
      for (const [d, F] of [
        [900, 1],
        [3700, 1.5],
      ]) {
        const u = (t - d) / 760;
        if (u < 0 || u > 1) continue;
        if (!devant)
          for (let i = 0; i < 80; i++) {
            const v = mod(h(i) + u * 1.6, 1);
            flammeche(
              ctx,
              x + (h(i, 1) - 0.5) * 24 * F * (1 - v * 0.75),
              y + 2 - v * v * 40 - v * 44,
              8.4 * (1 - v * 0.85) * F,
              v * 0.8,
              FEU,
              1 - u * u,
            );
          }
        else {
          if (u < 0.1) disque(ctx, x, y - 26, 95, '#fff2c8', 0.7);
          anneau(ctx, x, y + 2, 6 + u * 72 * F, 4 * (1 - u) + 0.5, '#ffb03a', 1 - u, 2 + u * 14 * F);
          anneau(ctx, x, y + 2, 4 + u * 52 * F, 2 * (1 - u) + 0.5, '#fff2c0', 1 - u, 1 + u * 10 * F);
        }
      }
      // Des ailes de feu lui restent un moment, puis des plumes qui tombent.
      const r = cloche(t, 3760, 4000, 4700, 5200);
      if (!devant && r > 0)
        for (const s of [-1, 1])
          for (let i = 0; i < 9; i++) {
            const b = -PI / 2 + s * (0.35 + i * 0.17) + sin(t / 210 + i * 0.3) * 0.06 * s;
            const L = (44 - abs(i - 3) * 4) * r;
            trait(ctx, x + s * 3, y - 15, x + cos(b) * L, y - 15 + sin(b) * L, 5.5, 0.8, FEU[4 - (i % 3)], r);
            trait(ctx, x + s * 3, y - 15, x + cos(b) * L * 0.7, y - 15 + sin(b) * L * 0.7, 2.4, 0.6, FEU[1], r);
          }
      if (devant)
        for (let i = 0; i < 34; i++) {
          const v = mod(t / 1700 + h(i), 1);
          const a = cloche(t, 1100, 1700, 4900, 5600);
          if (i % 4 === 0)
            trait(
              ctx,
              x + (h(i, 1) - 0.5) * 110,
              y - 84 + v * 88,
              x + (h(i, 1) - 0.5) * 110 + sin(t / 260 + i) * 5,
              y - 80 + v * 88,
              2,
              0.5,
              FEU[1 + (i % 3)],
              a * (1 - v * v),
            );
          else flammeche(ctx, x + (h(i, 1) - 0.5) * 110 + sin(t / 220 + i) * 4, y + 2 - v * 86, 1.7 * (1 - v), v, FEU, a * (1 - v));
        }
    },
  },
  hyakki: {
    duree: 6000,
    vue: 3500,
    coups: [2500, 4600],
    pose: (t) => {
      if (t < 700) return { m: 'kon', yeux: 'fermes', contre: '#9a6af0' };
      if (t < 4500) return { m: 'marche', yeux: 'malins', contre: '#9af0e0', alt: abs(sin(t / 190)) * 2.4 };
      return t < 5300 ? { m: 'kon', yeux: 'fermes', contre: '#9af0e0' } : { m: 'assis', yeux: 'heureux' };
    },
    peint: (l, devant) => {
      const { ctx, x, y, t, dir } = l;
      const k = cloche(t, 200, 1000, 4700, 5500);
      if (!devant) {
        voile(l, k * 1.7, '#0c0620');
        disque(ctx, x + 24, y - 58, 12, '#e8485a', k * 0.95);
        disque(ctx, x + 21.6, y - 59.6, 9, '#ff7a7a', k * 0.5);
        gashadokuro(ctx, x, y - 44 + (1 - monte(t, 1900, 2700)) * 44, monte(t, 1900, 2500) * (1 - monte(t, 4550, 5100)), t);
      }
      // Le cortège : un rang derrière lui, un devant, dans le sens de sa marche. Au cri, tous s'envolent en fumée.
      const parti = monte(t, 4600, 5100);
      FANTOMES.forEach((q, i) => {
        const avant = i % 4 === 3;
        if (avant !== devant) return;
        const d = mod(i * 27 + t / 24, 243) - 121;
        const X = x + d * dir;
        const a = k * min(1, (121 - abs(d)) / 26) * (1 - parti);
        if (a <= 0.02) return;
        demon(ctx, q, X, y + (avant ? 7 : -3) - parti * 18, t, i, a);
      });
      if (devant) {
        for (let i = 0; i < 16; i++)
          disque(ctx, x + mod(i * 23 + t / 34, 190) - 95, y + 5 + (i % 3) * 2, 11 + (i % 4) * 2, i % 2 ? '#3a2470' : '#54389a', k * 0.3, 4);
        const u = (t - 4600) / 700;
        if (u > 0 && u < 1)
          for (let i = 0; i < 40; i++)
            flammeche(
              ctx,
              x + (h(i) - 0.5) * 170,
              y - 6 - h(i, 1) * 26 - u * 40,
              3.4 * (1 - u),
              u,
              ['#e8fff8', '#7af0e0', '#3a9ae0', '#5a34b0'],
              1 - u,
            );
      }
      for (let i = 0; i < 10; i++) {
        if ((i % 2 === 0) !== devant) continue;
        const v = t / 900 + i * 0.63;
        flammeche(ctx, x + cos(v) * (40 + i * 5), y - 34 + sin(v * 1.6) * 16 - i, 2.6, 0.35, ['#e8ffff', '#7ae8ff', '#3a8af0', '#3a34b0'], k);
      }
    },
  },
};
