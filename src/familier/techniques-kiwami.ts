// 極 Les techniques du second arrivage : chacune remplit la scène. Un cerisier qui pousse, une vague
// ouverte en deux, le dieu du tonnerre, le temps arrêté, l'oiseau de feu, le défilé des cent démons.
// Ce qui a un corps est sculpté et rendu d'avance (planches.ts) ; ici, la mise en scène, la lumière et l'air.

import {
  anneau,
  borne,
  caractere,
  cloche,
  disque,
  eclair,
  eclat,
  FEU,
  flammeche,
  h,
  heureux,
  lueur,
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
import { poser } from './planches';

const { sin, cos, PI, abs, floor, max, min, sqrt } = Math;

/** Une braise, une goutte, une poussière : un point et sa petite lumière. */
const braise = (c: Ctx, x: number, y: number, r: number, col: string, clair: string, a: number) => {
  lueur(c, x, y, r * 4, col, a * 0.55);
  px(c, x - r / 2, y - r / 2, r, r, clair, a);
};
const DEMONS = 8;

export const KIWAMI: Record<string, Technique> = {
  mankai: {
    duree: 5600,
    vue: 3500,
    coups: [700, 2300],
    pose: (t) => {
      if (t < 700) return { m: 'saut', yeux: 'malins', ...saut(t, 150, 700, 16) };
      if (t < 2300) return { m: 'kon', yeux: 'fermes', contre: '#ffc8dc' };
      return t < 4600 ? { m: 'regarde', yeux: 'etoiles', contre: '#ff9ac0' } : heureux('danse');
    },
    peint: (l, devant) => {
      const { ctx, x, y, t, dir } = l;
      const a = 1 - monte(t, 4900, 5600);
      const fl = borne((t - 2280) / 620);
      const [X, Y] = [x - dir * 12, y + 1];
      if (!devant) {
        voile(l, cloche(t, 100, 900, 4700, 5600) * 1.2, '#1c0a24');
        // La pleine lune derrière les branches.
        const lune = monte(t, 500, 1600) * a;
        lueur(ctx, X + 20 * dir, Y - 74, 62, '#ffd0e4', lune * (0.35 + fl * 0.25));
        poser(ctx, 'tsuki', 0, X + 20 * dir, Y - 74 + (1 - lune) * 20, { a: lune, gros: 0.5 });
        // Il pousse branche après branche, frémit, puis fleurit d'un seul coup.
        const i = t < 2280 ? borne((t - 700) / 1500) * 5.99 : 6 + fl * 5.99;
        if (t > 700) {
          lueur(ctx, X, Y - 58, 74, '#ff8ab4', fl * a * (0.3 + 0.06 * sin(t / 300)), 56);
          poser(ctx, 'mankai', i, X + sin(t / 700) * 0.6, Y, { a, gros: 0.8 + 0.04 * sin(fl * PI), miroir: dir < 0 });
        }
        return;
      }
      // Les bourgeons luisent avant d'éclore tous ensemble.
      const k = borne((t - 1300) / 900);
      if (k > 0 && fl < 1)
        for (let i = 0; i < 26; i++)
          braise(ctx, X + (h(i, 1) - 0.5) * 92, Y - 40 - h(i, 2) * 50, 1 + abs(sin(t / 120 + i)), '#ff9ac8', '#fff0f6', k * (1 - fl) * h(i, 3));
      const v = (t - 2300) / 900;
      eclat(l, v * 1.4, '#ffb0d0');
      if (v > 0 && v < 1)
        for (let i = 0; i < 70; i++) {
          // Une couronne de pétales soufflés.
          const b = (i / 70) * TOUR + h(i) * 0.2;
          const R = 12 + sqrt(v) * (70 + h(i, 1) * 34);
          petale(ctx, X + cos(b) * R, Y - 50 + sin(b) * R * 0.75, i, t, 1 - v * v);
        }
      for (let i = 0; i < 84; i++) {
        const u = mod((t - 2300) / (2100 + h(i, 3) * 900) + h(i), 1);
        if (t < 2300 + h(i) * 900) continue;
        petale(ctx, X + (h(i, 1) - 0.5) * 140 + sin(t / 420 + i) * 9 - u * 22 * dir, Y - 92 + u * 98, i, t, a * min(1, (1 - u) * 5));
        // Quelques-uns passent tout près, plus gros.
        if (i % 14 === 0) {
          const q = mod((t - 2300) / 1500 + h(i, 6), 1);
          px(
            ctx,
            x + 90 - q * 190,
            y - 100 + q * 110 + sin(q * 9 + i) * 6,
            4 + abs(sin(t / 130 + i)) * 2,
            3,
            i % 28 ? '#ffc0d6' : '#ff9ac0',
            a * 0.85,
          );
        }
      }
      // Le tapis rose qui se dépose.
      for (let i = 0; i < 70; i++)
        px(ctx, x + (h(i, 5) - 0.5) * 130, y + 1 + h(i, 6) * 5, 2, 1, i % 3 ? '#ffa6c0' : '#ffe0ea', a * monte(t, 2900 + i * 18, 3300 + i * 18));
    },
  },
  oonami: {
    duree: 5600,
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
      // Elle se dresse des deux côtés ; il lève la patte, et la mer s'ouvre.
      const ouvre = monte(t, 2650, 3050);
      const tombe = monte(t, 4000, 4700);
      const ecart = 37 + ouvre * 17 + tombe * 16;
      if (!devant) {
        voile(l, cloche(t, 100, 900, 4600, 5500) * 1.25, '#06142c');
        const ciel = cloche(t, 300, 1100, 4400, 5200);
        lueur(ctx, x + 20, y - 58, 46, '#ff9a7a', ciel * 0.6);
        disque(ctx, x + 20, y - 58, 9, '#ffd0a8', ciel);
        poser(ctx, 'fuji', 0, x, y + 1, { a: ciel });
        // Le chemin de lumière entre les deux.
        lueur(ctx, x, y - 44, 34 * ouvre, '#c8f4ff', ouvre * (1 - tombe) * 0.8, 84);
        const i = t < 2300 ? borne((t - 500) / 1800) * 8.99 : 9 + mod((t - 2300) / 130, 5);
        if (t > 500) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(x - 200, y - 200, 400, 203);
          ctx.clip();
          for (const s of [-1, 1])
            poser(ctx, 'oonami', s < 0 && t > 2300 ? 9 + mod(floor(t / 130) + 2, 5) : i, x + s * ecart, y + 2 + tombe * 96, {
              miroir: s < 0,
              gros: 0.92,
              a: 1 - monte(t, 4400, 4900),
            });
          ctx.restore();
        }
        return;
      }
      const u = (t - 2660) / 700;
      eclat(l, u, '#bfeaff', 0.9);
      if (u > 0 && u < 1) {
        // Le trait qui fend la mer.
        lueur(ctx, x, y - 50, 16 * (1 - u) + 2, '#ffffff', 1 - u, 90);
        for (let i = 0; i < 46; i++) {
          const b = h(i) * TOUR;
          const R = 6 + sqrt(u) * (40 + h(i, 1) * 50);
          disque(
            ctx,
            x + cos(b) * R,
            y + 1 + sin(b) * R * 0.2 - sin(u * PI) * 12 * h(i, 2),
            2.4 * (1 - u) + 0.5,
            i % 3 ? '#ffffff' : '#9ad8ff',
            1 - u,
          );
        }
      }
      // Les embruns qui retombent en pluie fine, puis l'eau à ses pieds.
      for (let i = 0; i < 90; i++) {
        const w = mod((t - 900) / (700 + h(i, 5) * 600) + h(i), 1);
        const f = cloche(t, 900, 1600, 4200, 4900);
        const s = i % 2 ? 1 : -1;
        const X = x + s * (ecart * 0.4 + h(i, 1) * 60);
        px(ctx, X - s * w * 14, y - 92 * (1 - h(i, 2) * 0.4) + w * w * 90, 1, 1 + w * 3, i % 4 ? '#e8fbff' : '#8ad0ff', f * (1 - w) * 0.9);
      }
      const eau = cloche(t, 500, 1000, 4800, 5500);
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 40; i++) {
          const X = x + (i - 19.5) * 4.6 + sin(t / 260 + j * 2) * 3;
          const v = sin(t / 180 + i * 0.8 + j * 1.7);
          px(
            ctx,
            X,
            y + 1.5 + j * 1.6 + v * 0.8,
            3.5 + v * 1.5,
            0.5 + (v > 0.6 ? 0.5 : 0),
            v > 0.6 ? '#ffffff' : j % 2 ? '#5aa8dc' : '#2a78c0',
            eau * (0.9 - j * 0.14),
          );
        }
      // Après la vague, un arc-en-ciel dans les gouttes.
      const r = cloche(t, 4100, 4500, 5000, 5600);
      if (r > 0)
        for (let j = 0; j < 150; j++) {
          const b = PI + (j / 149) * PI;
          ['#ff6a6a', '#ffb04a', '#ffe86a', '#6ae08a', '#6ab4ff', '#b08aff'].forEach((c, i) =>
            px(ctx, x + cos(b) * (54 - i * 1.5), y - 6 + sin(b) * (54 - i * 1.5), 1.5, 1.5, c, r * (0.35 + 0.3 * sin(j * 0.7 + t / 200))),
          );
        }
    },
  },
  raijin: {
    duree: 5800,
    vue: 3450,
    coups: [1500, 2100, 2700, 3400],
    pose: (t) => {
      if (t < 900) return { m: 'guette', yeux: 'fermes' };
      if (t < 3400) return { m: 'fier', yeux: 'malins', contre: '#ffe86a', alt: 2 * monte(t, 1000, 1500) };
      if (t < 4100) return { m: 'kon', yeux: 'fermes', contre: '#fff6b0', ombre: mod(t, 120) < 50 && t < 3700 ? '#1a1440' : undefined };
      return heureux('fier');
    },
    peint: (l, devant) => {
      const { ctx, x, y, t } = l;
      const k = cloche(t, 700, 1500, 4600, 5500);
      const COUPS = [1500, 2100, 2700, 3400];
      const vif = max(0, ...COUPS.map((d) => (t >= d ? 1 - (t - d) / 420 : 0)));
      if (!devant) {
        voile(l, cloche(t, 100, 900, 4800, 5800) * 1.5, '#05051a');
        const Y = y - 42 + (1 - monte(t, 700, 1500)) * 30 + sin(t / 500);
        // L'orage derrière lui, éclairé de l'intérieur à chaque coup.
        poser(ctx, 'kumo', 0, x - 16 + sin(t / 1300) * 5, y - 70, { a: k, gros: 0.9 });
        lueur(ctx, x, y - 60, 90, '#7a8aff', k * (0.25 + vif * 0.75), 60);
        const c = COUPS.findIndex((d, j) => t >= d - 40 && t < d + (j === 3 ? 900 : 330));
        poser(ctx, 'raijin', c < 0 ? 0 : c === 3 ? 4 : c + 1, x, Y, { a: k, gros: 0.75 * (1 + vif * 0.03) });
        if (c === 3) lueur(ctx, x, Y - 2, 26, '#ffe89a', vif * 0.9);
        poser(ctx, 'kumo', 0, x + 14 - sin(t / 1100) * 6, y - 8, { a: k, gros: 0.86, miroir: true });
      }
      COUPS.forEach((d, j) => {
        const u = (t - d) / 460;
        if (u < 0 || u > 1) return;
        const ou = [-36, 36, -18, 0][j];
        if ((j === 3) === devant)
          for (let q = 0; q < (j === 3 ? 4 : 2); q++) {
            const X = x + ou + (j === 3 ? (q - 1.5) * 34 : 0);
            lueur(ctx, X, y - 40, 22, '#ffd86a', (1 - u) * 0.8, 74);
            eclair(ctx, X + ou * -0.2 + (q - 1) * 6, y - 110, X, y + 2, j * 7 + q + floor(u * 5) * 13, '#ffc83a', '#ffffff', 1 - u * u);
          }
        if (devant) {
          eclat(l, u * 1.6, '#cfd8ff', j === 3 ? 1 : 0.5);
          // L'éclair s'étale au sol en filaments, et la terre saute.
          for (let i = 0; i < 9; i++) {
            const b = (i / 9) * TOUR + j;
            const R = (j === 3 ? 74 : 34) * sqrt(u);
            const [X, Y] = [x + ou + cos(b) * R, y + 2 + sin(b) * R * 0.18];
            trait(
              ctx,
              x + ou + cos(b) * R * 0.45,
              y + 2 + sin(b) * R * 0.08,
              X,
              Y + (h(i, floor(u * 6)) - 0.5) * 4,
              1.6,
              0.5,
              i % 2 ? '#fff6c0' : '#ffd23e',
              1 - u,
            );
          }
          for (let i = 0; i < 22; i++)
            braise(ctx, x + ou + cos(i * 2.1) * u * (20 + h(i, 4) * 24), y - sin(u * PI) * (6 + h(i, j) * 30), 1.4, '#ffd23e', '#fffbe0', 1 - u);
        }
      });
      if (devant && t > 3400 && t < 5300)
        // Il en garde dans les poils.
        for (let i = 0; i < 6; i++) {
          if (mod(floor(t / 70) + i * 3, 5) > 1) continue;
          const b = h(i, floor(t / 70)) * TOUR;
          const a = 1 - monte(t, 4700, 5300);
          const P = [0, 0.35, 0.7].map((q, j) => [x + cos(b + q) * (13 + j * 4), y - 14 + sin(b + q) * (12 + j * 3 + h(i, j) * 4)]);
          trait(ctx, P[0][0], P[0][1], P[1][0], P[1][1], 1.5, 1, '#fff6a0', a);
          trait(ctx, P[1][0], P[1][1], P[2][0], P[2][1], 1, 0.5, '#ffffff', a);
          lueur(ctx, P[1][0], P[1][1], 9, '#ffe05a', a * 0.7);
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
        lueur(ctx, cx, cy, 62, '#5a3ae0', c * 0.8);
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
          eclat(l, u * 3, '#c8b8ff');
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
    duree: 5800,
    vue: 2100,
    coups: [900, 3700],
    pose: (t) => {
      if (t < 900) return { m: 'guette', yeux: 'fermes', contre: '#ff9a3a' };
      if (t < 3700) return { m: 'saut', cache: true, alt: 40 };
      if (t < 4100) return { m: 'atterrit', yeux: 'malins', contre: '#ffd25a' };
      return { m: t < 5000 ? 'fier' : 'assis', yeux: t < 5000 ? 'malins' : 'heureux', contre: t < 5000 ? '#ffb03a' : undefined };
    },
    peint: (l, devant) => {
      const { ctx, x, y, t, dir } = l;
      if (!devant) voile(l, cloche(t, 100, 900, 4800, 5700) * 1.4, '#1a0508');
      // La colonne de feu, au départ et au retour.
      for (const [d, F] of [
        [860, 0.8],
        [3680, 1.05],
      ]) {
        const u = (t - d) / 900;
        if (u < 0 || u > 1) continue;
        if (!devant) {
          lueur(ctx, x, y - 30, 70 * F, '#ff7a2a', (1 - u) * 0.9);
          const g = F * min(1, 0.35 + u * 3.4) * (1 - monte(u, 0.55, 1) * 0.5);
          for (const s of [-1, 1])
            poser(ctx, 'colonne', mod(t / 45 + s * 5, 16), x + s * 13 * F, y + 3, { a: 1 - monte(u, 0.5, 0.95), gros: g * 0.7, miroir: s > 0 });
          poser(ctx, 'colonne', mod(t / 45, 16), x, y + 4, { a: 1 - monte(u, 0.55, 1), gros: g });
        } else {
          eclat(l, u * 1.7, '#ffb45a');
          for (let i = 0; i < 60; i++) {
            const b = (i / 60) * TOUR;
            const R = (8 + sqrt(u) * 78) * F;
            flammeche(ctx, x + cos(b) * R, y + 2 + sin(b) * R * 0.2 - sin(u * PI) * 6 * h(i), 4.4 * (1 - u) * F, u * 0.9, FEU, 1 - u * u);
          }
        }
      }
      // Il devient l'oiseau : il monte, fait le tour du ciel, et revient en piqué.
      if (t > 940 && t < 3760 && devant) {
        const u = (t - 900) / 2800;
        const pique = monte(u, 0.86, 1);
        const ou = (v: number): [number, number] => [
          x + sin(borne((v - 0.3) / 0.54) * TOUR) * 30 * dir,
          y - 14 - 38 * monte(v, 0, 0.26) - sin(borne((v - 0.3) / 0.54) * PI) * 8 + monte(v, 0.86, 1) * 34,
        ];
        const [X, Y] = ou(u);
        // Son sillage : le feu qu'il laisse là où il vient de passer.
        for (let i = 26; i > 0; i--) {
          const [a, b] = ou(u - i * 0.011);
          flammeche(ctx, a + (h(i, floor(t / 60)) - 0.5) * 30, b + 14 + i * 1.3, 4.6 * (1 - i / 28), i / 27, FEU, 0.75 * monte(t, 940, 1200));
        }
        lueur(ctx, X, Y, 78, '#ff8a2a', 0.62 + 0.1 * sin(t / 90));
        const vite = u < 0.28 ? 46 : 84;
        const image = pique > 0.05 ? 5 : mod(t / vite, 12);
        const penche = cos(borne((u - 0.3) / 0.54) * TOUR) * 0.22 * dir * (u > 0.3 && u < 0.84 ? 1 : 0);
        poser(ctx, 'hinotori', image, X, Y, { a: monte(t, 940, 1100), gros: 0.8 + 0.1 * sin(borne(u) * PI), tourne: penche });
      }
      // L'oiseau reste un moment derrière lui, en lumière, ailes ouvertes.
      const r = cloche(t, 3800, 4150, 4800, 5400);
      if (!devant && r > 0) {
        lueur(ctx, x, y - 34, 74, '#ff7a2a', r * 0.6);
        poser(ctx, 'hinotori', 2 + 2 * (0.5 - 0.5 * cos(t / 260)), x, y - 34, { a: r * 0.92, gros: 0.72 });
      }
      if (devant)
        for (let i = 0; i < 46; i++) {
          const v = mod(t / 1700 + h(i), 1);
          const a = cloche(t, 1100, 1700, 5000, 5700);
          const X = x + (h(i, 1) - 0.5) * 130;
          if (i % 5 === 0) {
            // Une plume qui descend en se balançant.
            const [q, z] = [X + sin(t / 300 + i) * 9, y - 90 + v * 92];
            const p = cos(t / 300 + i) * 0.8;
            lueur(ctx, q, z, 8, '#ff8a2a', a * 0.5 * (1 - v));
            trait(ctx, q - cos(p) * 4, z - sin(p) * 3, q + cos(p) * 4, z + sin(p) * 3, 0.5, 2.6, FEU[2], a * (1 - v * v));
            trait(ctx, q - cos(p) * 4, z - sin(p) * 3, q + cos(p) * 3, z + sin(p) * 2, 0.5, 1, FEU[0], a * (1 - v * v));
          } else braise(ctx, X + sin(t / 220 + i) * 5, y + 2 - v * 92, 0.8 + h(i, 3), '#ff7a2a', i % 2 ? '#ffe27a' : '#fff8d8', a * (1 - v));
        }
    },
  },
  hyakki: {
    duree: 6000,
    vue: 3500,
    coups: [2500, 4700],
    pose: (t) => {
      if (t < 700) return { m: 'kon', yeux: 'fermes', contre: '#9a6af0' };
      if (t < 4600) return { m: 'marche', yeux: 'malins', contre: '#9af0e0', alt: abs(sin(t / 190)) * 2.4 };
      return t < 5400 ? { m: 'kon', yeux: 'fermes', contre: '#9af0e0' } : { m: 'assis', yeux: 'heureux' };
    },
    peint: (l, devant) => {
      const { ctx, x, y, t, dir } = l;
      const k = cloche(t, 200, 1000, 4900, 5700);
      const parti = monte(t, 4700, 5200);
      if (!devant) {
        voile(l, k * 1.6, '#0a0418');
        // Une lune de sang.
        lueur(ctx, x + 40, y - 78, 48, '#ff3a4a', k * 0.6);
        poser(ctx, 'tsuki', 0, x + 40, y - 78, { a: k, gros: 0.42, teinte: ['#e01c30', 0.62] });
        // Le squelette géant sort de terre, se penche, et rit.
        const m = monte(t, 1700, 2600) * (1 - monte(t, 4650, 5300));
        if (m > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(x - 200, y - 200, 400, 203);
          ctx.clip();
          const rit = t > 2900 && t < 4700 ? [0, 1, 2, 3][floor(t / 130) % 4] : 0;
          const Y = y + 4 + (1 - m) * 112 + sin(t / 420);
          poser(ctx, 'gasha', rit, x + sin(t / 800) * 2, Y, { a: k, gros: 0.8 });
          lueur(ctx, x, Y - 66, 30, '#4affe0', m * k * (0.4 + 0.15 * sin(t / 90)), 16);
          ctx.restore();
        }
      }
      // Le cortège : un rang derrière lui, un devant, dans le sens de sa marche. Au cri, tous s'envolent en fumée.
      for (let i = 0; i < DEMONS + 2; i++) {
        const avant = i % 5 === 2;
        if (avant !== devant) continue;
        const T = 300;
        const d = mod(i * (T / (DEMONS + 2)) + t / 26, T) - T / 2;
        const a = k * min(1, (T / 2 - abs(d)) / 34) * (1 - parti);
        if (a <= 0.02) continue;
        const X = x + d * dir;
        const g = avant ? 0.78 : 0.62 + 0.1 * h(i);
        const Y = y + (avant ? 9 : -3 - h(i, 2) * 4) - parti * 16;
        disque(ctx, X, y + (avant ? 9 : -3), 13 * g, '#05020c', a * 0.4, 2.2);
        const flotte = (i * 3) % DEMONS;
        poser(ctx, 'hyakki', flotte * 4 + mod(floor(t / 150) + i, 4), X, Y - (flotte === 1 || flotte === 7 ? 4 + sin(t / 300 + i) * 2 : 0), {
          a,
          gros: g,
          miroir: dir < 0,
        });
        if (flotte === 1) lueur(ctx, X, Y - 18, 30, '#ff8a2a', a * (0.6 + 0.12 * sin(t / 110 + i)));
      }
      if (devant) {
        // La brume rampe entre leurs pieds.
        for (let i = 0; i < 12; i++)
          lueur(ctx, x + mod(i * 31 + t / 30, 240) - 120, y + 3 + (i % 3) * 2, 26 + (i % 4) * 5, i % 2 ? '#5a3aa8' : '#3a6ab0', k * 0.42, 9);
        const u = (t - 4700) / 800;
        eclat(l, u * 1.5, '#8affe8', 0.8);
        if (u > 0 && u < 1)
          for (let i = 0; i < 90; i++)
            flammeche(
              ctx,
              x + (h(i) - 0.5) * 190 + sin(u * 5 + i) * 6,
              y - 4 - h(i, 1) * 44 - u * 52,
              (3 + h(i, 2) * 3) * (1 - u),
              u,
              ['#e8fff8', '#7af0e0', '#3a9ae0', '#5a34b0'],
              1 - u,
            );
      }
      // Des feux follets les accompagnent.
      for (let i = 0; i < 12; i++) {
        if ((i % 2 === 0) !== devant) continue;
        const v = t / 900 + i * 0.63;
        const [X, Y] = [x + cos(v) * (44 + i * 5), y - 36 + sin(v * 1.6) * 18 - i];
        lueur(ctx, X, Y, 13, '#2a8aff', k * 0.8);
        for (let j = 0; j < 4; j++)
          flammeche(ctx, X + sin(t / 90 + i + j) * 0.8, Y - j * 2, 2.6 - j * 0.55, 0.15 + j * 0.22, ['#e8ffff', '#7ae8ff', '#3a8af0', '#3a34b0'], k);
      }
    },
  },
};
