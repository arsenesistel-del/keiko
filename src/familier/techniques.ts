// 技 Ses techniques : une petite scène de deux à quatre secondes, où il bouge et où l'air autour de lui
// s'en mêle. Chacune dit, à chaque instant, sa pose (`pose`) et ce qui se peint derrière puis devant
// lui (`peint`), en pixels du renard, autour du point du sol. Celui qui le dessine (la vitrine, la
// promenade, la capsule) n'a qu'à suivre : voir `poseTechnique` et `peindreTechnique`.

import {
  TOUR,
  borne,
  monte,
  cloche,
  h,
  mod,
  px,
  disque,
  anneau,
  trait,
  voile,
  eclair,
  eclat,
  FEU,
  flammeche,
  petale,
  etoile,
  caractere,
  bouffee,
  heureux,
  lueur,
  saut,
  type Pose,
  type Technique,
} from './pinceaux';
import { poser } from './planches';
import { melange, teinte } from './rendu';
import { KIWAMI } from './techniques-kiwami';

export type { Lieu, Pose, Technique } from './pinceaux';
const { sin, cos, PI, abs, floor, max, min, pow, sqrt } = Math;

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
        lueur(ctx, x + dx, y + dy + v * 8, R * 2.1, c1, (1 - v) ** 1.4 * 0.8);
        if (v < 0.25) lueur(ctx, x + dx, y + dy, 40, '#ffffff', 1 - v * 4);
        lueur(ctx, x + dx * 0.6, y + 2, 70, c1, (1 - v) ** 2 * 0.45, 9);
        // Une boule d'étoiles, pas un cercle : chacune part dans l'espace, traîne sa braise, retombe et crépite.
        for (let i = 0; i < 96; i++) {
          const z = 1 - (2 * (i + 0.5)) / 96;
          const a = i * 2.39996;
          const e = sqrt(1 - z * z);
          const [vx, vy] = [cos(a) * e, sin(a) * e];
          const s = v > 0.5 ? (h(i, floor(t / 55)) > 0.45 ? 1 : 0.15) : 1;
          for (let j = 0; j < 5; j++) {
            const w = max(0, v - j * 0.035);
            const r = (n === 3 ? 50 : 36) * (1 - (1 - w) ** 3);
            px(
              ctx,
              x + dx + vx * r,
              y + dy + vy * r + w * w * 26,
              j ? 0.5 : 1 + (z > 0.3 ? 0.5 : 0),
              j ? 0.5 : 1 + (z > 0.3 ? 0.5 : 0),
              j === 0 ? (v < 0.35 || i % 4 === 0 ? c2 : c1) : c1,
              (1 - v * v) * s * (1 - j * 0.18) * (0.55 + 0.45 * (z > -0.2 ? 1 : 0)),
            );
          }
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
      // Le souffle jaillit, gronde, puis se détache et s'éteint au loin.
      const f = cloche(t, 740, 940, 1900, 2150);
      const part = monte(t, 1880, 2200);
      lueur(ctx, gx + dir * 36, gy - 4, 66, '#ff7a2a', 0.85 * f, 44);
      lueur(ctx, gx + dir * 40, y + 2, 60, '#ff6a1a', 0.6 * f, 9);
      if (f > 0.02)
        poser(ctx, 'jet', mod(t / 42, 12), gx + dir * part * 30, gy, {
          gros: (0.25 + 0.75 * monte(t, 740, 980)) * (1.02 + 0.05 * sin(t / 37)),
          miroir: dir < 0,
          a: 1 - part,
        });
      for (let i = 0; i < 40; i++) {
        const u = mod(t / 620 + h(i), 1);
        const X = gx + dir * (10 + u * 84);
        const Y = gy + (h(i, 1) - 0.5) * (6 + u * 46) - u * u * 20 + sin(t / 70 + i) * 1.4;
        flammeche(ctx, X, Y, (0.7 + h(i, 6) * 1.4) * (1 - u * 0.6), u * 0.8, FEU, monte(t, 800, 1100) * (1 - monte(t, 2100, 2500)) * (1 - u * u));
      }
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
        alt: k * 43 + sin(t / 210) * 2 * k,
        dx: sin((t - 300) / 520) * 10 * k,
      };
    },
    peint: ({ ctx, x, y, t, dir }, devant) => {
      const k = cloche(t, 250, 900, 2500, 3100);
      if (k <= 0) return;
      // La grande vague des estampes, à sa taille à lui : elle file, il tient sur son dos.
      const dx = sin((t - 300) / 520) * 10 * k;
      const i = k < 0.96 ? k * 8.9 : 9 + mod(t / 110, 5);
      const o = { gros: 0.5, miroir: dir > 0 };
      if (!devant) lueur(ctx, x, y - 14, 70, '#4aa8ff', k * 0.35, 40);
      if (devant) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 120, y - 100, 240, 104);
        ctx.clip();
        poser(ctx, 'oonami', i, x + dir * (dx + 11), y + 5 + (1 - k) * 16, o);
        ctx.restore();
      }
      if (devant) {
        for (let i = 0; i < 26; i++) {
          const u = mod(t / 700 + h(i), 1);
          const X = x + dir * (26 + h(i, 1) * 30 - u * 14);
          px(
            ctx,
            X,
            y - 30 * k - sin(u * PI) * (12 + h(i, 2) * 14) + u * 22,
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
        // Les nuages noirs s'amassent au-dessus, éclairés de l'intérieur.
        const g = floor(t / 110);
        for (const [i, sens] of [
          [0, 1],
          [1, -1],
        ])
          poser(ctx, 'kumo', 0, x + sens * (12 - k * 6) + sin(t / 900 + i) * 5, y - 88 + i * 11, {
            a: k,
            gros: 0.62 - i * 0.14,
            miroir: i > 0,
            teinte: ['#1a1430', 0.5],
          });
        if (t < 1100 && h(g) > 0.6) lueur(ctx, x + (h(g, 1) - 0.5) * 90, y - 84, 34, '#ffe89a', 0.8 * k, 18);
        lueur(ctx, x, y - 86, 80, '#8a7aff', k * 0.4 + max(0, 1 - abs(t - 1100) / 260), 30);
        return;
      }
      if (t > 1030 && t < 1650) {
        const a = 1 - ((t - 1030) / 620) ** 2;
        const g = floor(t / 90);
        // Un tronc épais (trois traits serrés), et deux branches qui cherchent le sol.
        for (let q = 0; q < 3; q++)
          eclair(ctx, x + (h(g) - 0.5) * 22 + (q - 1) * 3, y - 92, x, y + 1, g * 5 + q, q === 1 ? '#ffd23e' : '#c8a8ff', '#ffffff', a);
        eclair(ctx, x - 20, y - 84, x - 34 - h(g, 4) * 14, y + 2, g + 31, '#c8a8ff', '#ffffff', a * 0.8);
        eclair(ctx, x + 18, y - 78, x + 30 + h(g, 5) * 16, y + 3, g + 57, '#ffd23e', '#ffffff', a * 0.8);
        lueur(ctx, x, y - 40, 44, '#ffe27a', a, 90);
        lueur(ctx, x, y, 80, '#ffd23e', a * 0.9, 16);
        eclat(l, (t - 1030) / 260, '#fff0b0', 0.8);
      }
      const u = (t - 1040) / 520;
      if (u > 0 && u < 1) anneau(ctx, x, y + 1, 10 + u * 62, 3 * (1 - u) + 0.5, '#fff2a0', 1 - u, 3 + u * 13);
      if (u > 0 && u < 1) poser(ctx, 'explo', u * 12, x, y + 4, { gros: 0.62, a: 0.9 });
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
        lueur(ctx, x, y - 50, 62, '#ffe8b0', k * 0.55);
        poser(ctx, 'tsuki', 0, x, y - 50, { a: k, gros: 0.52, teinte: ['#ffe6a0', 0.28] });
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
          // Rond : un bord clair, un ventre, deux ombres ; un anneau pâle au-dessus de chaque nœud.
          const pale = mod(j, 13) >= 1 && mod(j, 13) < 1.6;
          px(ctx, X2 - 2.5, Y2, 5, 0.5, nd ? '#1c3f22' : '#2f6a34');
          px(ctx, X2 - 2, Y2, 3, 0.5, nd ? '#2f5f2a' : pale ? '#cfe8b0' : '#5f9a40');
          px(ctx, X2 - 1.5, Y2, 1.5, 0.5, nd ? '#4f8a3a' : pale ? '#f4ffe0' : '#8fc45a');
          px(ctx, X2 - 1.5, Y2, 0.5, 0.5, nd ? '#7ab05a' : '#e0f8a8');
        }
      }
      // L'éclat du sabre : un trait blanc qui traverse tout, puis rien ; et tout tombe.
      const u = (t - 1240) / 260;
      if (u > 0 && u < 1) {
        trait(ctx, x - dir * 64, y - 30, x + dir * 68, y - 14, 0.5, 4 * (1 - u), '#ffffff', 1);
        trait(ctx, x - dir * 64, y - 31, x + dir * 68, y - 15, 0.5, 1.5, '#8fdcff', 1 - u);
      }
      eclat(l, (t - 1230) / 260, '#dfe8ff');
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
    peint: ({ ctx, x, y, t }, devant) => {
      const k = cloche(t, 150, 900, 2200, 3000);
      if (k <= 0) return;
      if (!devant) lueur(ctx, x, y - 44, 62, '#7a94e0', k * 0.4, 66);
      // La poussière tourne à son pied ; la colonne a un dos et une face, il vole entre les deux.
      if (devant)
        for (let i = 0; i < 3; i++) {
          const u = mod(t / 760 + i / 3, 1);
          poser(ctx, 'fumee', 2 + u * 9.9, x + sin(i * 2.4 + t / 200) * 14 * u * 2, y + 1, { gros: 0.34 + u * 0.24, a: k * 0.75, miroir: i % 2 > 0 });
        }
      poser(ctx, 'tornade', mod(floor(t / 48), 12) + (devant ? 12 : 0), x + sin(t / 230) * 5 * k, y + 3, {
        gros: 0.95 * (0.35 + 0.65 * k),
        a: min(1, k * 1.6) * (devant ? 0.8 : 1),
      });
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
          const g = derriere ? 0.72 : 1.05;
          lueur(ctx, X + 8, Y - 14, 34 * g, '#ff8a2a', 0.75);
          lueur(ctx, X1, Y1, 34 * u, '#ff7a2a', u * 0.6, 7 * u);
          poser(ctx, 'comete', mod(t / 50 + i, 6), X, Y, { gros: g, tourne: -1.047 });
        }
        const v = (u - 1) * 0.9;
        if (v > 0 && v < 1) {
          const g = derriere ? 0.5 : 0.78;
          lueur(ctx, X1, Y1 - 6, 52 * g, '#ffa03a', (1 - v) ** 2, 40 * g);
          poser(ctx, 'explo', v * 12, X1, Y1 + 2, { gros: g, miroir: i % 2 > 0 });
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
        if (devant) for (const s of [-1, 1]) poser(ctx, 'fumee', u * 12, x + s * (22 + u * 26), y - 1, { gros: 0.42, miroir: s > 0, a: 0.85 });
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
    duree: 5600,
    vue: 2350,
    coups: [700, 2900, 3700],
    pose: (t) => {
      if (t < 700) return { m: 'guette', yeux: 'malins' };
      if (t < 2900) return { m: 'leve', yeux: 'malins', alt: monte(t, 800, 1600) * 10 + sin(t / 220) * 2, contre: '#5fe8c0' };
      return t < 4800
        ? { m: 'regarde', yeux: 'etoiles', contre: t < 3700 ? '#5fe8c0' : '#ffe27a', alt: 10 * (1 - monte(t, 2900, 3200)) }
        : heureux('fier');
    },
    peint: (l, devant) => {
      const { ctx, x, y, t } = l;
      // Le dragon de jade : il sort du sol, s'enroule autour de lui et file au ciel.
      const f = ((t - 560) / 3300) * 30;
      const dragon = (d: boolean) => f >= 0 && f < 30 && poser(ctx, 'shouryuu', f + (d ? 30 : 0), x, y - 50, { a: 1 - monte(t, 3700, 3860) });
      if (!devant) {
        voile(l, cloche(t, 200, 900, 4900, 5600) * 1.3, '#030d16');
        // Les nuages s'amassent, l'orage gronde ; il les perce, et le ciel s'ouvre sur l'or.
        const n = cloche(t, 300, 1200, 4800, 5500);
        const trou = monte(t, 3450, 3950);
        const gronde = max(0, ...[1100, 1900, 2500].map((d) => (t >= d ? 1 - (t - d) / 300 : 0)));
        lueur(ctx, x, y - 92, 100, '#5affd0', n * (0.18 + gronde * 0.8) * (1 - trou), 40);
        const jour = trou * (1 - monte(t, 4900, 5600));
        lueur(ctx, x, y - 60, 40 + 14 * trou, '#ffd86a', jour * 0.95, 96);
        lueur(ctx, x, y - 96, 90, '#fff0b0', jour * 0.8, 34);
        for (const s of [-1, 1]) {
          poser(ctx, 'kumo', 1, x + s * (44 + trou * 46) + sin(t / 900) * 4, y - 94, { a: n, gros: 0.62, miroir: s > 0 });
          poser(ctx, 'kumo', 1, x + s * (20 + trou * 58) - sin(t / 700) * 4, y - 86, { a: n, gros: 0.5, miroir: s < 0 });
        }
        for (const d of [1100, 1900, 2500]) {
          const u = (t - d) / 300;
          if (u > 0 && u < 1) eclair(ctx, x + (h(d) - 0.5) * 120, y - 88, x + (h(d, 1) - 0.5) * 150, y - 20, d % 7, '#5fe8c0', '#ffffff', 1 - u);
        }
        lueur(ctx, x, y - 40, 66, '#1ad8a0', cloche(t, 700, 1500, 3200, 3800) * 0.42);
        dragon(false);
        return;
      }
      dragon(true);
      // Là où il est sorti, l'eau jaillit ; là où il est passé, le ciel éclate.
      const s = (t - 700) / 700;
      if (s > 0 && s < 1)
        for (let i = 0; i < 40; i++) {
          const b = h(i) * TOUR;
          const R = sqrt(s) * (14 + h(i, 1) * 34);
          disque(
            ctx,
            x + cos(b) * R,
            y + 2 + sin(b) * R * 0.2 - sin(s * PI) * (10 + h(i, 2) * 26),
            1.8 * (1 - s) + 0.5,
            i % 3 ? '#a8fff0' : '#ffffff',
            1 - s,
          );
        }
      eclat(l, (t - 3700) / 600, '#ffe08a', 0.7);
      // La pluie, puis des écailles d'or qui descendent en tournant.
      const pluie = cloche(t, 700, 1300, 3300, 3700);
      for (let i = 0; i < 44; i++) {
        const v = mod(t / 2.4 + i * 31, 100);
        px(ctx, x + (h(i, 4) - 0.5) * 170 - v * 0.15, y - 94 + v, 0.5, 6, '#a8f0e0', pluie * 0.55);
      }
      for (let i = 0; i < 44; i++) {
        const v = mod((t - 3700) / 2400 + h(i, 5), 1);
        if (t < 3700) continue;
        const [X, Y, a] = [x + (h(i, 6) - 0.5) * 110 + sin(t / 260 + i) * 5, y - 94 + v * 98, (1 - v) * (1 - monte(t, 5000, 5600))];
        const q = abs(sin(t / 120 + i));
        if (q > 0.9) lueur(ctx, X, Y, 8, '#ffd23e', a);
        px(ctx, X - q * 1.5, Y, 0.5 + q * 3, 2, q > 0.7 ? '#fffbe0' : '#e8a020', a);
      }
      for (let i = 0; i < 26; i++) {
        const v = mod(t / 1300 + h(i), 1);
        const a = cloche(t, 600, 1200, 3600, 4300) * (1 - v);
        const X = x + (h(i, 1) - 0.5) * 90;
        lueur(ctx, X, y + 2 - v * 96, 6, '#2ae8b0', a * 0.7);
        px(ctx, X, y + 2 - v * 96, 1, 1 + h(i, 2) * 3, '#e8fff8', a);
      }
    },
  },
  kyuubi: {
    duree: 5400,
    vue: 2200,
    coups: [1000, 1150, 3500],
    pose: (t) => {
      if (t < 950) return { m: 'guette', yeux: 'fermes' };
      if (t < 3350) return { m: 'fier', yeux: 'malins', alt: 3 * monte(t, 1000, 1500) + sin(t / 260) * 1.4, contre: '#ff9a3a' };
      if (t < 4300) return { m: 'kon', yeux: 'fermes', alt: 3 * (1 - monte(t, 3500, 3700)), contre: '#fff2a0' };
      return heureux('assis');
    },
    peint: (l, devant) => {
      const { ctx, x, y, t, dir } = l;
      const k = monte(t, 950, 1500) * (1 - monte(t, 4300, 5200));
      if (!devant) {
        voile(l, cloche(t, 100, 900, 4500, 5300) * 1.2, '#1a0408');
        lueur(ctx, x - dir * 7, y - 36, 86, '#ff5a1a', k * (0.55 + 0.08 * sin(t / 130)));
        // Neuf queues de feu, ouvertes en roue, qui ondulent chacune à leur rythme.
        for (let q = 0; q < 9; q++) {
          const f = (q - 4) / 4;
          const ordre = abs(q - 4) * 60;
          const K = monte(t, 950 + ordre, 1500 + ordre) * (1 - monte(t, 4200, 5000)) * (1 + 0.16 * cloche(t, 3480, 3600, 3700, 4200));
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
      eclat(l, (t - 990) / 420, '#ffb45a');
      // Un feu follet au bout de chaque queue : ils tournent, se rassemblent, et tout part.
      if (t > 1900 && t < 3520)
        for (let q = 0; q < 9; q++) {
          const n = monte(t, 1900 + q * 70, 2200 + q * 70);
          const R = 52 * n * (1 - monte(t, 3050, 3500));
          const a = (q / 9) * TOUR + t / 420 + monte(t, 2700, 3500) * 5;
          for (let j = 5; j >= 0; j--)
            flammeche(
              ctx,
              x + cos(a - j * 0.09) * R,
              y - 26 + sin(a - j * 0.09) * R * 0.62,
              (4.6 - j * 0.6) * n,
              j / 6,
              ['#f0ffff', '#9af0ff', '#4aa8ff', '#3a4ae0'],
              1 - j * 0.14,
            );
        }
      const e = (t - 3500) / 900;
      if (e > 0 && e < 1) {
        eclat(l, e * 1.6, '#ffc86a');
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * TOUR;
          const R = 10 + sqrt(e) * (74 + (i % 4) * 5);
          flammeche(
            ctx,
            x + cos(a) * R,
            y - 6 + sin(a) * R * 0.34 - sin(e * PI) * 5,
            6 * (1 - e) + 0.6,
            e,
            i % 3 ? FEU : ['#f0ffff', '#9af0ff', '#4aa8ff', '#3a4ae0'],
            1 - e * e,
          );
        }
      }
      for (const d of [1000, 1180, 3500, 3640]) {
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
    duree: 5600,
    vue: 1800,
    coups: [2650, 3350],
    pose: (t) => {
      if (t < 700) return { m: 'assis', yeux: 'fermes' };
      if (t < 2300) return { m: 'kon', yeux: 'fermes', ombre: '#0c0a20', alt: 6 * monte(t, 700, 1500) };
      if (t < 3050) {
        // Il se ramasse, part en vrille, et retombe : un tour et demi, vite au milieu.
        const u = monte(t, 2360, 2960);
        return { m: 'saut', yeux: 'malins', ...saut(t, 2300, 3050, 42), bascule: u * TOUR, tourne: sin(u * PI) * 0.7, contre: '#cfe0ff' };
      }
      return { m: t < 4800 ? 'fier' : 'assis', yeux: t < 3500 ? 'fermes' : t < 4800 ? 'malins' : 'heureux', contre: '#cfe0ff' };
    },
    peint: (l, devant) => {
      const { ctx, x, y, t, dir } = l;
      const k = cloche(t, 200, 1300, 4800, 5600);
      if (!devant) {
        voile(l, k * 1.5, '#05051a');
        // Une lune immense se lève derrière lui.
        const Y = y - 44 + (1 - monte(t, 200, 1500)) * 50;
        lueur(ctx, x, Y, 92, '#7a94ff', k * (0.5 + 0.05 * sin(t / 400)));
        // Tranchée : un instant rien, puis les deux moitiés glissent le long de la coupe.
        const g = monte(t, 3350, 4500) * 13;
        const [ux, uy] = [cos(-0.5), sin(-0.5)];
        for (const s of g > 0 ? [-1, 1] : [0]) {
          ctx.save();
          if (s) {
            ctx.translate(ux * s * g - uy * s * g * 0.3, uy * s * g + ux * s * g * 0.3);
            ctx.beginPath();
            ctx.moveTo(x - ux * 90, Y - uy * 90);
            ctx.lineTo(x + ux * 90, Y + uy * 90);
            ctx.lineTo(x + ux * 90 + uy * -s * 90, Y + uy * 90 + ux * s * 90);
            ctx.lineTo(x - ux * 90 + uy * -s * 90, Y - uy * 90 + ux * s * 90);
            ctx.clip();
          }
          poser(ctx, 'tsuki', 0, x, Y, { a: k });
          ctx.restore();
        }
        if (g > 0) {
          // La lumière sort par la fente.
          ctx.save();
          ctx.translate(x, Y);
          ctx.rotate(-0.5);
          lueur(ctx, 0, 0, 60, '#cfe0ff', k * (1 - monte(t, 3500, 4600) * 0.6), 7);
          ctx.restore();
        }
        // Le trait de la lame, et la poussière de lune.
        const v = (t - 3260) / 460;
        if (v > 0 && v < 1) {
          const L = 78 * min(1, v * 4);
          trait(ctx, x - ux * L, Y - uy * L, x + ux * L, Y + uy * L, 3 * (1 - v) + 0.5, 1.5 * (1 - v) + 0.5, '#ffffff', 1 - v * v);
          lueur(ctx, x, Y, 70, '#ffffff', (1 - v) * 0.7);
        }
        if (t > 3350)
          for (let i = 0; i < 80; i++) {
            const w = mod((t - 3350) / 1900 + h(i, 7), 1);
            const q = (h(i, 8) - 0.5) * 82;
            const e = 0.5 + h(i, 3) * 1.5;
            px(
              ctx,
              x + ux * q + (h(i, 9) - 0.5) * 16 * w,
              Y + uy * q + w * w * 52,
              e,
              e,
              i % 3 ? '#f4f0dc' : '#9ab0e8',
              k * (1 - w) * monte(t, 3350, 3450),
            );
          }
        // Des bancs de nuages passent devant elle.
        for (let i = 0; i < 3; i++) {
          const X = x + mod(i * 83 + t / 70, 230) - 115;
          poser(ctx, 'kumo', 0, X, y - 16 - i * 24, { a: k * 0.92, gros: 0.3 + 0.06 * i, miroir: i % 2 > 0, teinte: ['#141a44', 0.55] });
        }
        return;
      }
      // Pendant qu'il tourne : ses ombres le suivent, et la lame laisse un croissant de lumière.
      l.sillage?.(cloche(t, 2360, 2480, 2900, 3150) * 0.75, '#8aa8ff');
      const u = (t - 2560) / 760;
      if (u > 0 && u < 1) {
        const cx = x + dir * u * 16;
        const cy = y - 26;
        lueur(ctx, cx, cy - 30, 60, '#8ab0ff', (1 - u) * 0.8, 40);
        // Il s'ouvre dans le sens du coup : plein et blanc devant, en fils bleus qui s'éteignent derrière.
        const ouvert = min(1, u * 3.2);
        for (let i = 0; i <= 230 * ouvert; i++) {
          const v = i / 230;
          const a = -PI * 1.06 + v * PI * 1.12;
          const R = 32 + u * 54;
          const large = sin(v * PI) ** 0.8 * 17 * (1 - u * 0.55);
          for (let q = 0; q < large; q += 0.75) {
            const w = q / large;
            if (w > 0.35 && h(floor(q * 1.4), 3) < 0.35 + u * 0.4) continue;
            const c = w < 0.16 ? '#ffffff' : w < 0.4 ? '#e4eeff' : w < 0.7 ? '#9ab8ff' : '#5a74e0';
            px(
              ctx,
              cx + dir * cos(a) * (R - q),
              cy + sin(a) * (R - q) * 0.92,
              1,
              1,
              c,
              (1 - u * u) * (1 - w * 0.75) * (0.5 + 0.5 * min(1, (ouvert - v) * 8 + 0.4)),
            );
          }
        }
        for (let i = 0; i < 26; i++) {
          const a = -PI * h(i);
          const R = 34 + u * (60 + h(i, 1) * 30);
          px(ctx, cx + cos(a) * R, cy + sin(a) * R * 0.92, 1 + h(i, 2) * 1.5, 1, i % 2 ? '#ffffff' : '#9ab8ff', 1 - u);
        }
      }
      for (let i = 0; i < 30; i++) {
        const v = mod(t / 2400 + h(i), 1);
        const [X, Y, a] = [x + (h(i, 1) - 0.5) * 130, y - 6 - v * 94, k * sin(v * PI) * (0.4 + 0.6 * abs(sin(t / 180 + i)))];
        lueur(ctx, X, Y, 6, '#8ab0ff', a * 0.6);
        etoile(ctx, X, Y, 0.8 + h(i, 2) * 1.8, i % 2 ? '#cfe0ff' : '#fff6d0', a);
      }
    },
  },
  ...KIWAMI,
};

/** Sa pose à cet instant, ou null si c'est fini. */
export const poseTechnique = (id: string, t: number): Pose | null => {
  const q = TECHNIQUES[id];
  return q && t < q.duree ? q.pose(t) : null;
};
