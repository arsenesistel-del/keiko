// 姿 Les silhouettes du second arrivage (28/12) : panda, tigre, cerf, axolotl, cerbère, phénix…
// Certaines peignent tout le corps par-dessus le pelage (`robe`), et l'une a trois têtes.

import type { Dessin } from './accroches';
import type { Corps, Os } from './corps';
import { enfant, lacet, lueur, matiere, roulis, tangage, vers, type Tampon, type V3 } from './rendu';
import { fine, forme, moustaches, pleine, pompon, type Silhouette } from './silhouette';

const { sin, cos, PI, abs, floor, max, min, pow, hypot } = Math;
const mod = (a: number, n: number) => ((a % n) + n) % n;
/** L'élan de sa course, de 0 à 1. */
const elan = (c: Corps) => (c.mouvement === 'galop' || c.mouvement === 'vol' ? 1 : c.mouvement === 'saut' ? 0.8 : c.mouvement === 'marche' ? 0.4 : 0);

/**
 * Deux ailes de plumes, attachées aux épaules : trois rangs, des courtes près de l'os aux longues du
 * bord, et chaque plume finit en pointe. `m(rang, u)` : la couleur, u vers le bout de la plume.
 */
function plumes(g: Tampon, c: Corps, os: Os, L: number, m: (rang: number, u: number, i: number) => number) {
  const v = elan(c);
  const bat = sin(c.s / (v ? 95 : 520)) * (v ? 0.55 : 0.1);
  const o = os.local[6];
  for (const s of [-1, 1]) {
    const r = enfant(os.tronc, [o[0] - 1, o[1] + 4.4, o[2] + s * 2.2], roulis(s * (0.46 - v * 0.1 - bat)), tangage(0.3 - v * 0.25));
    for (let rang = 2; rang >= 0; rang--) {
      g.p = (s < 0 ? 12 : 16) + rang;
      const n = 9 - rang * 2;
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1);
        // L'os de l'aile monte puis part vers l'arrière ; les plumes s'ouvrent en éventail.
        const a: V3 = [-k * L * 0.42, sin(k * PI * 0.62) * L * 0.5, 0];
        const an = 2.1 + k * 0.75 + rang * 0.05;
        const long = L * (0.52 + 0.36 * sin(k * PI * 0.8 + 0.4)) * (1 - rang * 0.3);
        g.tube(
          [
            vers(r, a[0], a[1], s * rang * 0.5),
            vers(r, a[0] + cos(an) * long * 0.6, a[1] + sin(an) * long * 0.5, s * (rang * 0.5 + 0.6)),
            vers(r, a[0] + cos(an) * long, a[1] + sin(an) * long * 0.72, s * rang * 0.4),
          ],
          (u) => (1.5 * sin(min(1, 0.2 + u) * PI * 0.86) + 0.35) * os.k,
          (u) => m(rang, u, i),
          0.8,
        );
      }
    }
  }
}

/** Une corne ou un bois : une suite de points de la tête, de plus en plus fins. */
const corne = (g: Tampon, os: Os, pts: V3[], r: number, m: number | ((u: number) => number)) =>
  g.tube(
    pts.map((p) => vers(os.tete, ...p)),
    (u) => (r - u * r * 0.72) * os.k,
    m,
    0.7,
  );
const deuxCotes = (f: (s: 1 | -1) => void) => {
  f(-1);
  f(1);
};
/** L'orbite sombre d'un œil : la distance à son centre, sur la tête. */
const orbite = (x: number, y: number, z: number) => (x > 1 ? hypot(y - 0.7, abs(z) - 4.5) : 9);

const criniere =
  (couleurs: string[], vive = false): Dessin =>
  (g, c, os) => {
    // Des mèches qui flottent, de la nuque au garrot.
    const ms = couleurs.map((h) => (vive ? lueur(h) : matiere(h)));
    const v = elan(c);
    for (let i = 0; i < 11; i++) {
      g.p = 13 + (i % 4);
      const k = i / 10;
      const a = k < 0.6 ? vers(os.tete, -2 - k * 9, 8.4 - k * 11, 0) : vers(os.tronc, os.local[8][0] - (k - 0.6) * 9, os.local[8][1] + 5.4, 0);
      const s = -(cos(c.cap()) >= 0 ? 1 : -1);
      const pts: V3[] = [a];
      for (let j = 1; j <= 4; j++)
        pts.push([
          a[0] + s * j * (1.5 + v * 1.7) * os.k,
          a[1] + (j * (0.7 - v * 0.1) - j * j * 0.42 * (1 - v)) * os.k + sin(c.s / (200 - v * 110) - j * 0.8 + i) * 0.5 * j * os.k * 0.5,
          a[2] + (i % 2 ? 1 : -1) * j * 0.8 * os.k,
        ]);
      g.tube(
        pts,
        (u) => (2.3 - u * 1.8) * os.k,
        (u) => ms[min(ms.length - 1, floor(u * ms.length * 0.99))],
        0.8,
      );
    }
  };

export const SILHOUETTES_RARES: Record<string, Silhouette> = {
  's:panda': forme({
    oreille: { genre: 'ronde', H: 7.2, L: 3.9, y: 5, z: 6, bout: true },
    queue: { long: 0.3, gros: 0.8, enroule: 0.3, profil: pompon },
    crane: [1.03, 1.03, 1.08],
    joues: 1.2,
    touffes: false,
    meche: false,
    museau: [0.88, 1.06, 1.06],
    nez: (m) => () => m.W,
    tronc: 1.26,
    pattes: 1.28,
    // Les taches d'encre autour des yeux, qui tombent un peu.
    masque: (x, y, z, m) => {
      const u = abs(z) - 4.6 - (0.7 - y) * 0.2;
      return x > 0 && hypot(u / 2.5, (y - 0.3) / 3.1) < 1 ? m.encre : y < -4 && x > 1 ? m.W : -1;
    },
    robe: (x, y, _z, m, tete) => (!tete && x > 14.5 && x < 20.5 && y > -9 ? m.encre : -1),
    plus: (g, _c, os) => {
      // Une tige de bambou au coin de la bouche.
      g.p = 14;
      const v = matiere('#6fb04a');
      const n = matiere('#4a8030');
      g.tube(
        [vers(os.tete, 8.2, -4.6, 1.4), vers(os.tete, 7, -5.4, 8.4)],
        () => 0.75 * os.k,
        (u) => (abs(u - 0.55) < 0.07 ? n : v),
        0.6,
      );
      for (const s of [-1, 1]) g.oeuf(enfant(os.tete, [7, -5.2 + s * 1.2, 9.4], lacet(-0.3), roulis(s * 0.5)), [0, 0, 0], [0.5, 0.8, 2.1], v);
    },
  }),
  's:ressa': forme({
    oreille: { genre: 'pointe', H: 7.6, L: 4.6, y: 4.6, z: 6, ecart: 0.24 },
    queue: { long: 1.18, gros: 1.02, enroule: 0.4, profil: pleine, peau: (u, m) => (floor(u * 11) % 2 ? m.D : -1) },
    joues: 1.14,
    meche: false,
    museau: [0.84, 0.94, 0.96],
    tronc: 1.06,
    pattes: 1.04,
    // Le masque du petit panda : sourcils blancs, larmes rousses jusqu'au menton.
    masque: (x, y, z, m) => {
      const az = abs(z);
      if (x > 1 && y > 3 && y < 5.6 && abs(az - 4) < 1.7) return m.W;
      if (x > 2 && y < -0.4 && abs(az - 5 - y * 0.16) < 0.95) return m.D;
      return x > 2 && y < -1 && az > 1.4 ? m.W : -1;
    },
  }),
  's:harinezumi': forme({
    oreille: { genre: 'ronde', H: 5, L: 2.6, y: 3.6, z: 6.6 },
    queue: { long: 0.16, gros: 0.5, enroule: 0, profil: pompon },
    crane: [0.98, 0.95, 0.98],
    joues: 1.02,
    touffes: false,
    meche: false,
    museau: [1.02, 0.72, 0.66],
    tronc: 1.1,
    pattes: 0.74,
    masque: (x, y, _z, m) => (x > 2.4 && y < 3.4 ? m.W : -1),
    plus: (g, c, os, _a, m) => {
      // Les piquants : serrés, clairs au bout, ils se dressent quand il a peur.
      const [a, b] = [m?.D ?? matiere('#6a4a36'), matiere('#fff0d2')];
      const h = 5.2 + max(0, c.p.ob) * 2.4;
      for (let i = 0; i <= 9; i++)
        for (let j = -3; j <= 3; j++) {
          const p = os.local[min(8, i)];
          const an = j * 0.5 + (i % 2 ? 0.25 : 0);
          const [y, z] = [cos(an), sin(an)];
          g.p = 12 + ((i * 3 + j + 9) % 7);
          const x = p[0] + (i === 9 ? 1.6 : 0);
          g.tube(
            [vers(os.tronc, x, p[1] + y * 4.6, z * 4.6), vers(os.tronc, x - h * 0.62, p[1] + y * (4.6 + h), z * (4.6 + h * 0.9))],
            (u) => (1.5 - u * 1.25) * os.k,
            (u) => (u > 0.68 ? b : a),
            0.8,
          );
        }
      for (let i = 0; i < 3; i++)
        for (let j = -3; j <= 3; j++) {
          const an = j * 0.44 + (i % 2) * 0.2;
          g.p = 12 + ((i * 2 + j + 8) % 7);
          const [y, z] = [cos(an), sin(an)];
          const x = 2.4 - i * 3.4;
          g.tube(
            [vers(os.tete, x, y * 7, z * 8), vers(os.tete, x - 4.4, y * (8 + h * 0.8), z * (9 + h * 0.6))],
            (u) => (1.4 - u * 1.15) * os.k,
            (u) => (u > 0.68 ? b : a),
            0.8,
          );
        }
    },
  }),
  's:ushi': forme({
    oreille: { genre: 'pointe', H: 7.4, L: 2.8, y: 2.8, z: 7.4, ecart: 1.2 },
    queue: {
      long: 0.96,
      gros: 0.52,
      enroule: -0.5,
      profil: (u) => (u < 0.76 ? 0.42 : 0.42 + 1.2 * sin(((u - 0.76) / 0.24) * PI)),
      peau: (u, m) => (u > 0.76 ? m.D : -1),
    },
    crane: [1, 0.98, 1.02],
    joues: 1.04,
    touffes: false,
    meche: true,
    museau: [0.98, 1.18, 1.2],
    nez: () => () => matiere('#f0b0a4'),
    tronc: 1.2,
    pattes: 1.08,
    robe: (x, y, z, m) => (sin(x * 0.34 + sin(z * 0.4 + y * 0.3) * 1.2 + 1) * 0.6 + sin(y * 0.5 + x * 0.16 + z * 0.3) * 0.4 > 0.42 ? m.D : -1),
    plus: (g, c, os) => {
      const co = matiere('#f2e4c4');
      const bo = matiere('#8a6a4a');
      deuxCotes((s) => {
        g.p = 14;
        corne(
          g,
          os,
          [
            [-0.6, 6.4, s * 4.6],
            [-0.8, 9.2, s * 7.4],
            [0.4, 12, s * 7],
          ],
          1.9,
          (u) => (u > 0.72 ? bo : co),
        );
        g.p = 8;
        g.oeuf(os.tete, [10.6, -2.4, s * 1.4], [0.6, 0.6, 0.5], matiere('#8a4a48'));
      });
      // La cloche, qui balance quand il marche.
      g.p = 16;
      const b = enfant({ o: vers(os.poitrail, 7.4, -1.4, 0), m: os.sol.m }, [0, 0, 0], roulis(sin(c.s / 210) * (0.1 + elan(c) * 0.4)));
      g.oeuf(b, [0, -1.4, 0], [2.2, 2.6, 2.4], (_x, y) => (y < -3 ? matiere('#7a5a18') : matiere('#e8b840')));
    },
  }),
  's:tora': forme({
    oreille: { genre: 'ronde', H: 7, L: 3.6, y: 5, z: 5.8 },
    queue: { long: 1.3, gros: 0.56, enroule: 0.7, profil: fine, peau: (u, m) => (u > 0.9 || floor(u * 13) % 3 === 0 ? m.D : -1) },
    crane: [1.02, 0.98, 1.06],
    joues: 1.18,
    touffes: true,
    meche: false,
    museau: [0.96, 1.1, 1.14],
    tronc: 1.14,
    pattes: 1.22,
    // Les rayures ; au front, le caractère 王, le roi.
    robe: (x, y, z, m, tete) => {
      const az = abs(z);
      if (tete) {
        if (x > 0.5 && ((abs(az) < 0.5 && y > 5 && y < 9.6) || (az < 2.4 - abs(y - 7.3) * 0.2 && mod(y - 5, 2.1) < 0.75 && y > 5 && y < 10)))
          return m.D;
        return az > 6 && mod(y + az * 0.5, 3.2) < 1.1 && y < 6 ? m.D : -1;
      }
      const w = mod(x + sin(y * 0.55 + az * 0.4) * 1.3, 4.6);
      return w < 1.5 * min(1, max(0, (y + 3) / 5)) + (y > 3 ? 0.3 : 0) ? m.D : -1;
    },
    plus: (g, c, os, a, m) => {
      moustaches(g, c, os, a, m);
      g.p = 8;
      deuxCotes((s) => g.oeuf(os.tete, [8.8, -5, s * 1.7], [0.7, 1.4, 0.6], lueur('#ffffff')));
    },
  }),
  's:shika': forme({
    oreille: { genre: 'pointe', H: 9, L: 3.2, y: 3.6, z: 6.8, ecart: 0.78 },
    queue: { long: 0.34, gros: 0.72, enroule: 0.2, profil: pompon, peau: (_u, m) => m.W },
    crane: [0.96, 0.96, 0.94],
    joues: 0.92,
    touffes: false,
    meche: false,
    museau: [1, 0.96, 0.9],
    tronc: 0.96,
    pattes: 0.8,
    // Les taches du faon, sur le dos seulement.
    robe: (x, y, z, m, tete) =>
      !tete && y > 1.6 && hypot(mod(x + floor(abs(z) / 2.6) * 1.9, 3.8) - 1.9, mod(abs(z) + 0.4, 2.6) - 1.3) < 0.85 ? m.W : -1,
    plus: (g, c, os) => {
      const [b, d] = [matiere('#b08858'), matiere('#7a5634')];
      const f = [matiere('#ff9ab4'), matiere('#ffd0dc')];
      deuxCotes((s) => {
        g.p = 14 + (s > 0 ? 1 : 0);
        const t: V3[] = [
          [-1, 6.6, s * 2.8],
          [-3.4, 11, s * 5.6],
          [-3, 16, s * 8],
          [-0.4, 20, s * 8.4],
        ];
        corne(g, os, t, 1.7, (u) => (u < 0.1 ? d : b));
        corne(g, os, [t[1], [0.6, 14, s * 6.4], [2, 15.6, s * 6]], 1.15, b);
        corne(g, os, [t[2], [-6, 18, s * 9.4], [-6.6, 20.4, s * 8.8]], 1.05, b);
        // Des fleurs de cerisier ont poussé sur les bois.
        [t[1], t[2], [2, 15.6, s * 6] as V3].forEach((p, i) => {
          const o = vers(os.tete, p[0] + 0.8, p[1] + 0.4, p[2]);
          g.p = 17;
          for (let j = 0; j < 5; j++) {
            const an = (j / 5) * 2 * PI + i;
            g.boule([o[0] + cos(an) * 1.3 * os.k, o[1] + sin(an) * 1.3 * os.k, o[2] + 1.4], 0.95 * os.k, f[j % 2]);
          }
          g.boule([o[0], o[1], o[2] + 2.6], 0.6 * os.k, lueur('#ffe27a'));
        });
      });
      // Un pétale se détache de temps en temps.
      const v = mod(c.s / 2600, 1);
      const o = vers(os.tete, -2, 15, 6);
      g.boule([o[0] + sin(v * 9) * 3 * os.k - v * 7 * os.k, o[1] - v * 24 * os.k, o[2] + 4], (v < 0.9 ? 0.8 : 0) * os.k, f[0]);
    },
  }),
  's:uupa': forme({
    lisse: true,
    oreille: { genre: 'aucune', H: 0, L: 0 },
    queue: { long: 1.12, gros: 0.9, enroule: -0.3, profil: (u) => 0.95 - u * 0.75 },
    crane: [1.02, 0.86, 1.18],
    joues: 1.12,
    touffes: false,
    meche: false,
    museau: [0.62, 0.86, 1.4],
    nez: (m) => (x, y, z) => m.B(x, y, z, true),
    tronc: 0.96,
    pattes: 0.78,
    masque: (x, y, z, m) => (y > -3.4 ? m.B(x, y + 2, z, true) : m.W),
    plus: (g, c, os) => {
      // Les branchies : trois plumes roses de chaque côté, qui ondulent comme dans l'eau.
      const [r, k] = [matiere('#f0567a'), matiere('#ffa0b8')];
      deuxCotes((s) => {
        for (let i = 0; i < 3; i++) {
          const an = 0.95 - i * 0.55;
          const o = sin(c.s / 380 + i * 1.1) * 0.9;
          const pts: V3[] = [];
          for (let j = 0; j <= 5; j++)
            pts.push(vers(os.tete, -3 - j * 1.5 + o * j * 0.12, 3.4 - i * 2.4 + sin(an) * j * 2.1, s * (8 + cos(an) * j * 1.4)));
          g.p = 13 + i;
          g.tube(pts, (u) => (1.25 - u * 0.7) * os.k, r, 0.8);
          for (let j = 1; j <= 5; j++)
            for (const w of [-1, 1]) {
              const p = pts[j];
              g.tube([p, [p[0] - 0.8 * os.k, p[1] + w * (2.2 - j * 0.16) * os.k, p[2] + 0.5]], (u) => (0.8 - u * 0.5) * os.k, k, 0.8);
            }
        }
      });
      // La nageoire du dos et de la queue, presque transparente.
      const q = c.queues;
      const na = matiere('#ffc4d4');
      for (let i = 0; i <= 8; i++) {
        g.p = 17;
        const p = os.local[i];
        g.tube(
          [vers(os.tronc, p[0], p[1] + 4.4, 0), vers(os.tronc, p[0] - 1, p[1] + 6.4 + sin((1 - i / 8) * PI * 0.5) * 1.8, 0)],
          (u) => (1.2 - u * 0.7) * os.k,
          na,
          0.8,
        );
      }
      q.forEach((t) => {
        for (let i = 0; i < 7; i++) {
          const o: V3 = [t.p[i * 3], t.p[i * 3 + 1], t.p[i * 3 + 2]];
          const l = (3 + sin((i / 7) * PI) * 3) * os.k;
          g.tube([o, [o[0], o[1] + l * 1.5, o[2]]], (u) => (1.3 - u * 0.8) * os.k, na, 0.8);
        }
      });
    },
  }),
  's:shachi': forme({
    lisse: true,
    pieds: (m) => m.encre,
    oreille: { genre: 'aucune', H: 0, L: 0 },
    queue: { long: 0.98, gros: 0.92, enroule: 0.6, profil: (u) => (u < 0.8 ? 1.05 - u * 0.95 : 0.3), peau: (_u, m) => m.encre },
    crane: [1.06, 0.98, 1],
    joues: 1.04,
    touffes: false,
    meche: false,
    museau: [0.92, 1.1, 1.26],
    tronc: 1.16,
    pattes: 0.86,
    // La tache blanche derrière l'œil, le menton blanc, la selle grise.
    masque: (x, y, z, m) => (y < -2.6 ? m.W : hypot((y - 4 - (2 - x) * 0.2) / 1.7, (abs(z) - 6) / 2.2) < 1 && x < 6 ? m.W : m.encre),
    robe: (_x, y, _z, m, tete) => (tete ? m.encre : y < -2.2 ? m.W : m.encre),
    plus: (g, c, os, _a, m) => {
      const d = m?.encre ?? matiere('#1c2436');
      // L'aileron, haut et courbé.
      g.p = 15;
      const p = os.local[5];
      g.nappe(enfant(os.tronc, [p[0], p[1] + 4.4, 0]), 8, 13, (u, v) => [(u - 0.5) * 8 * (1 - v * 0.86) - v * v * 5, v * 12.5, 0], d);
      // La nageoire au bout de chaque queue : deux lobes.
      c.queues.forEach((q, i) => {
        g.p = 14 + (i % 3);
        const o: V3 = [q.p[21], q.p[22], q.p[23]];
        for (const s of [-1, 1])
          g.tube(
            [o, [o[0] - 1.5 * os.k, o[1] + 2.6 * os.k, o[2] + s * 4.6 * os.k], [o[0] + s * 4.8 * os.k, o[1] + 4.4 * os.k, o[2] + s * 5 * os.k]],
            (u) => (2.1 - u * 1.7) * os.k,
            d,
            0.8,
          );
      });
      // Le souffle : un petit jet d'eau, toutes les quatre secondes.
      const v = mod(c.s, 4200) / 900;
      if (v < 1) {
        const [e1, e2] = [lueur('#bfe8ff'), lueur('#ffffff')];
        const t = vers(os.tete, -1, 8, 0);
        g.p = 17;
        for (let i = 0; i < 14; i++) {
          const w = i / 14;
          const s = (i % 2 ? 1 : -1) * w * 5 * v * os.k;
          const h = (sin(min(1, w * 1.1 + v * 0.3) * PI * 0.7) * 11 * min(1, v * 3) - max(0, v - 0.5) * 14 * w) * os.k;
          if (h > 0) g.boule([t[0] + s, t[1] + h, t[2]], (1.2 - v * 0.7) * os.k, i % 3 ? e1 : e2);
        }
      }
    },
  }),
  's:komainu': forme({
    lisse: true,
    oreille: { genre: 'pointe', H: 5.4, L: 3.6, y: 3, z: 7.6, ecart: 1.1 },
    queue: { long: 1, gros: 1.1, enroule: 2.7, profil: pleine, peau: (u, m) => (floor(u * 10) % 3 === 0 ? m.D : -1) },
    crane: [1.03, 1, 1.05],
    joues: 1.14,
    touffes: false,
    meche: false,
    museau: [0.98, 1.24, 1.26],
    tronc: 1.2,
    pattes: 1.26,
    plus: (g, _c, os, _a, m) => {
      // La crinière : des boucles sculptées, en colimaçon.
      const [a, b] = [m?.D ?? matiere('#7d8596'), m?.B(18, 4, 4) ?? matiere('#c0c6d0')];
      const boucle = (o: V3, r: number, i: number) => {
        g.p = 12 + (i % 7);
        g.boule(o, r * os.k, (x, y) => (mod(hypot(x, y) / os.k / 1.05 - Math.atan2(y, x) / (2 * PI), 1) < 0.42 ? a : b));
      };
      for (let i = 0; i < 12; i++) {
        const an = (i / 12) * 2 * PI;
        if (cos(an) < -0.75) continue;
        boucle(vers(os.tete, -3.4, 1 + cos(an) * 8.2, sin(an) * 9.4), 3.3, i);
      }
      for (let i = 0; i < 9; i++) {
        const an = (i / 9) * 2 * PI + 0.3;
        boucle(vers(os.poitrail, 1.4, 1 + cos(an) * 5.6, sin(an) * 6.2), 2.9, i + 3);
      }
      for (let i = -1; i <= 1; i++) boucle(vers(os.tete, 3.8, 7, i * 3.6), 2.2, i + 5);
      g.p = 8;
      deuxCotes((s) => g.oeuf(os.tete, [9, -4.8, s * 2.2], [0.7, 1.3, 0.7], lueur('#ffffff')));
      // Les sourcils épais des gardiens.
      deuxCotes((s) => g.tube([vers(os.tete, 8, 4.2, s * 1.9), vers(os.tete, 6.4, 5.2, s * 6.4)], (u) => (1.4 - u * 0.5) * os.k, a, 0.8));
    },
  }),
  's:tenma': forme({
    oreille: { genre: 'pointe', H: 8.2, L: 2.7, y: 5.4, z: 4 },
    queue: {
      long: 1.24,
      gros: 0.98,
      enroule: -0.6,
      profil: (u) => 0.4 + 0.75 * pow(sin(min(1, u * 1.1) * PI * 0.82), 0.8),
      peau: (u, m) => (floor(u * 40) % 5 === 0 ? m.W : m.M),
    },
    crane: [0.98, 0.98, 0.9],
    joues: 0.88,
    touffes: false,
    meche: false,
    museau: [1.02, 1.12, 0.98],
    tronc: 1.02,
    pattes: 0.86,
    plus: (g, c, os, a, m) => {
      criniere(['#ffffff', '#e4ecff', '#b8ccff', '#8fa8f0'])(g, c, os, a, m);
      const [b, p, d] = [matiere('#ffffff', '#b4c2e6'), matiere('#e8f0ff', '#a4b4e0'), matiere('#ffe6a8', '#d0a040')];
      plumes(g, c, os, 27, (rang, u, i) => (u > 0.82 ? d : (rang + i) % 2 ? b : p));
      // Les sabots d'or.
      const or = matiere('#f0c860');
      for (const q of os.pattes) {
        g.p = 14;
        g.oeuf(q.rep, [0.9, -0.2, 0], [2.7, 2.1, 2.5], or);
      }
    },
  }),
  's:houou': forme({
    lisse: true,
    oreille: { genre: 'aucune', H: 0, L: 0 },
    queue: {
      long: 1.42,
      gros: 0.78,
      enroule: 0.5,
      // Une plume de paon : la tige fine, puis l'œil au bout.
      profil: (u) => 0.4 + 0.34 * sin(min(1, u * 1.05) * PI * 0.8),
      peau: (u) => lueur(u > 0.6 ? '#ffb03a' : u > 0.3 ? '#ff7a2a' : '#e8402a'),
    },
    crane: [0.94, 0.96, 0.92],
    joues: 0.9,
    touffes: false,
    meche: false,
    museau: [0.84, 0.72, 0.5],
    nez: () => (_x, y) => matiere(y < -3 ? '#c88a20' : '#ffc83e'),
    tronc: 0.94,
    pattes: 0.7,
    plus: (g, c, os) => {
      const feu = ['#ffe88a', '#ffb03a', '#ff7a2a', '#e8402a', '#b8203a'].map((h) => lueur(h));
      plumes(g, c, os, 28, (rang, u, i) => feu[min(4, floor(u * 3.4) + (i % 2) + (rang ? 0 : 1))]);
      // L'aigrette : trois longues plumes sur la tête.
      for (let i = -1; i <= 1; i++) {
        g.p = 14 + i;
        const o = sin(c.s / 300 + i) * 0.8;
        g.tube(
          [vers(os.tete, 0, 7, i), vers(os.tete, -3, 12.4 + o * 0.4, i * 2.6), vers(os.tete, -7.4 + o, 15 - abs(i) * 2, i * 4.6)],
          (u) => (u > 0.78 ? 1.9 * sin(((u - 0.7) / 0.3) * PI) + 0.3 : 0.85 - u * 0.3) * os.k,
          (u) => (u > 0.9 ? feu[0] : u > 0.78 ? lueur('#5fe0d0') : feu[2]),
          0.7,
        );
      }
      // L'œil au bout de chaque plume de la queue.
      const oeil = ['#ff8a3a', '#ffd23e', '#5fe0d0', '#2a6af0'].map((h) => lueur(h));
      c.queues.forEach((q, i) => {
        g.p = 20 + i;
        const o: V3 = [q.p[21], q.p[22], q.p[23]];
        oeil.forEach((m, j) => g.boule([o[0], o[1] - j * 0.35 * os.k, o[2] + j * 1.9 * os.k], (4.1 - j * 1) * os.k, m));
      });
      // Des braises montent de lui.
      for (let i = 0; i < 6; i++) {
        const v = mod(c.s / 1500 + i / 6, 1);
        const p = os.echine[i + 1];
        g.p = 17;
        g.boule(
          [p[0] + sin(v * 7 + i * 2) * 4 * os.k, p[1] + (4 + v * 24) * os.k, p[2] + 5],
          (1.2 - v * 1.1) * os.k,
          feu[v < 0.4 ? 0 : v < 0.7 ? 1 : 3],
        );
      }
    },
  }),
  's:gaikotsu': forme({
    lisse: true,
    pieds: () => matiere('#d8ccb4', '#8a7c6c'),
    oreille: { genre: 'pointe', H: 10, L: 3.7 },
    queue: {
      long: 1.08,
      gros: 0.62,
      enroule: 0.35,
      profil: (u) => (floor(u * 26) % 3 === 2 ? 0.42 : 1.05 - u * 0.6),
      peau: (u) => (floor(u * 26) % 3 === 2 ? matiere('#2a2238') : matiere('#f4ecd8', '#a89a88')),
    },
    crane: [0.98, 0.98, 0.96],
    joues: 0.94,
    touffes: false,
    meche: false,
    museau: [0.96, 0.86, 0.84],
    nez: () => (x, y, z) => (y < -3.4 && mod(z + 9, 1.3) < 0.5 && x > 6 ? matiere('#2a2238') : matiere('#f4ecd8', '#a89a88')),
    tronc: 0.9,
    pattes: 0.76,
    // Le crâne, les orbites ; plus bas, les côtes sur l'ombre.
    masque: (x, y, z) =>
      orbite(x, y, z) < 3.1 ? matiere('#1a1326') : abs(z) < 0.4 && y > 4 && sin(y * 3) > -0.4 ? matiere('#a89a88') : matiere('#f4ecd8', '#a89a88'),
    robe: (x, y, z, _m, tete) => {
      if (tete) return matiere('#e8deca', '#a89a88');
      const os = matiere('#f4ecd8', '#a89a88');
      if (y > 4 || y === 0) return os;
      const cote = x > 9 && x < 21 && mod(x + abs(y) * 0.16, 3) < 1.35 && y > -4.4;
      return cote || (x < 8.6 && (abs(y) < 1.6 || (abs(z) > 4.4 && x < 5))) ? os : matiere('#2a2238');
    },
    plus: (g, c, os) => {
      // Le feu au fond des orbites, et l'âme qui brûle entre les côtes.
      const [f, k] = [lueur('#4ae0c0'), lueur('#d8fff4')];
      const b = 1 + sin(c.s / 160) * 0.12;
      const [p, q] = [os.local[5], vers(os.tronc, os.local[5][0], os.local[5][1] - 1, 0)];
      g.p = 13;
      for (let i = 0; i < 4; i++) {
        const v = mod(c.s / 800 + i / 4, 1);
        g.boule(vers(os.tronc, p[0] + sin(i * 2 + v * 5) * 2, p[1] + 5 + v * 6, 0), (1.8 - v * 1.7) * os.k, v < 0.4 ? k : f);
      }
      g.boule([q[0], q[1], q[2] + 5.2 * os.k], 1.7 * b * os.k, f);
      g.boule([q[0], q[1], q[2] + 6.4 * os.k], 0.9 * b * os.k, k);
    },
  }),
  's:kishin': forme({
    lisse: true,
    oreille: { genre: 'pointe', H: 11.4, L: 3.2, y: 5, z: 5.4, ecart: 0.12, bout: true },
    queue: {
      long: 1.06,
      gros: 0.8,
      enroule: 0.5,
      profil: (u) => (floor(u * 21) % 5 === 4 ? 0.5 : 1.05 - u * 0.35),
      peau: (u) => (floor(u * 21) % 5 === 4 ? lueur('#3ad8ff') : -1),
    },
    crane: [1, 0.98, 1],
    joues: 1.02,
    touffes: false,
    meche: false,
    museau: [1.02, 1, 0.92],
    tronc: 1.08,
    pattes: 1.14,
    // Le blindage : des plaques, leurs joints, et la lumière qui passe entre elles.
    robe: (x, y, z, m, tete) => {
      const jo = matiere('#2a3040');
      if (tete) return abs(abs(z) - 2.4) < 0.36 && y > 3 ? jo : y > 9 ? m.M : -1;
      // Les pattes n'ont pas de hauteur : seulement leurs articulations.
      if (y === 0) return mod(x, 4) < 0.5 ? jo : -1;
      const l = mod(x, 7.4);
      if (l < 0.6) return jo;
      if (abs(y - 0.4) < 0.5 && l > 1.6) return lueur('#3ad8ff');
      if (abs(y - 3.4) < 0.3) return jo;
      return y > 3.6 && l > 3 && l < 5 ? m.M : -1;
    },
    masque: (x, y, z, m) => {
      // La visière sombre où brillent les yeux.
      if (x > 1.5 && abs(y - 0.7) < 2.7 - abs(z) * 0.08) return matiere('#1c2232');
      return y < -4.6 && x > 0 ? m.W : -1;
    },
    plus: (g, c, os) => {
      const k = os.k;
      const [or, fer, bl, cl] = [matiere('#f0c040'), matiere('#8a94a8'), lueur('#3ad8ff'), lueur('#e0fbff')];
      // Le V d'or au front, un cristal au milieu.
      g.p = 14;
      deuxCotes((s) =>
        corne(
          g,
          os,
          [
            [7, 4.6, s * 0.8],
            [6.4, 8.4, s * 4.6],
            [4.8, 12.4, s * 8.4],
          ],
          1.5,
          or,
        ),
      );
      g.oeuf(os.tete, [7.6, 4.8, 0], [1.3, 1.7, 1.3], lueur('#ff4a5a'));
      // Les réacteurs sur les épaules : ils crachent quand il court.
      const v = elan(c);
      deuxCotes((s) => {
        g.p = 15;
        const p = os.local[6];
        const r = enfant(os.tronc, [p[0], p[1] + 4.6, s * 4.8], tangage(0.35));
        g.tube(
          [vers(r, 3, 0, 0), vers(r, -6, 0, 0)],
          (u) => (2.3 + u * 0.7) * k,
          (u) => (u > 0.86 ? or : abs(u - 0.35) < 0.06 ? bl : fer),
          0.8,
        );
        const L = (2 + v * 9) * (1 + sin(c.s / 28 + s) * 0.22);
        g.p = 16;
        g.tube(
          [vers(r, -6.4, 0, 0), vers(r, -6.4 - L, 0, 0)],
          (u) => (2.2 - u * 2) * k,
          (u) => (u < 0.4 ? cl : bl),
          0.8,
        );
      });
      // Le cœur, dans le poitrail.
      g.p = 17;
      const o = vers(os.poitrail, 7, 0.6, 0);
      g.boule(o, 2.3 * k, fer);
      g.boule([o[0], o[1], o[2] + 0.9 * k], (1.6 + sin(c.s / 260) * 0.2) * k, bl);
      g.boule([o[0], o[1], o[2] + 1.8 * k], 0.8 * k, cl);
      for (const q of os.pattes) {
        g.p = 14;
        g.boule(q.genou, 2.3 * k, or);
        g.boule([q.genou[0], q.genou[1], q.genou[2] + 1.4 * k], 1.1 * k, bl);
      }
    },
  }),
  's:keruberosu': forme({
    tetes: true,
    oreille: { genre: 'pointe', H: 9.4, L: 3.8, y: 5, z: 5, bout: true },
    queue: {
      long: 1.12,
      gros: 0.86,
      enroule: 0.5,
      profil: (u) => 1.1 - u * 0.6,
      peau: (u) => (u > 0.8 ? lueur(u > 0.9 ? '#ffe27a' : '#ff8a2a') : -1),
    },
    crane: [0.98, 0.96, 0.94],
    joues: 1.02,
    meche: false,
    museau: [1.02, 1.08, 0.98],
    tronc: 1.26,
    pattes: 1.26,
    plus: (g, c, os) => {
      const k = os.k;
      const [fer, pic] = [matiere('#4a4452'), matiere('#d8dce8')];
      // Le collier à pointes.
      for (let i = 0; i < 12; i++) {
        const an = (i / 12) * 2 * PI;
        g.p = 14 + (i % 2);
        const [y, z] = [cos(an) * 7, sin(an) * 7.6];
        g.boule(vers(os.poitrail, 0.6, 2 + y, z), 1.9 * k, fer);
        g.tube([vers(os.poitrail, 0.6, 2 + y * 1.1, z * 1.1), vers(os.poitrail, 0.8, 2 + y * 1.6, z * 1.6)], (u) => (1.1 - u * 0.95) * k, pic, 0.7);
      }
      // Le feu des enfers court sur son dos.
      const feu = ['#fff2b0', '#ffc23e', '#ff7a2a', '#e03020'].map((h) => lueur(h));
      for (let i = 0; i < 7; i++) {
        g.p = 15 + (i % 3);
        const p = os.local[i];
        const v = mod(c.s / 620 + i * 0.37, 1);
        for (let j = 0; j < 4; j++) {
          const u = j / 3;
          g.boule(vers(os.tronc, p[0] - u * 3 - v * 2 + sin(c.s / 120 + i + j) * 0.8, p[1] + 5.6 + u * (6 + v * 3), 0), (2.8 - u * 2.1) * k, feu[j]);
        }
      }
    },
  }),
  's:oni': forme({
    oreille: { genre: 'pointe', H: 7.4, L: 4, y: 3, z: 7, ecart: 0.9 },
    queue: { long: 0.94, gros: 1, enroule: 0.9, profil: pleine, peau: (u, m) => (floor(u * 14) % 4 === 0 ? m.encre : -1) },
    crane: [1.04, 1, 1.06],
    joues: 1.12,
    touffes: false,
    meche: false,
    museau: [0.98, 1.2, 1.22],
    tronc: 1.24,
    pattes: 1.3,
    // Les peintures de guerre, qui descendent des yeux.
    masque: (x, y, z) => (x > 2 && abs(abs(z) - 5.4 - (0.5 - y) * 0.16) < 0.75 && y < 1 && y > -5.4 ? matiere('#c8281e') : -1),
    // Le pagne en peau de tigre.
    robe: (x, y, z, _m, tete) => {
      if (tete || y === 0 || x > 12.5) return -1;
      return sin(x * 1.7 + abs(z) * 0.5 + y * 0.9) > 0.45 ? matiere('#2a1a14') : matiere('#f0b02a');
    },
    plus: (g, c, os) => {
      const k = os.k;
      // La tignasse rouge, qui se dresse et bouge comme un feu.
      const poil = ['#5a0e12', '#a81a1a', '#e03a24', '#ff7a4a'].map((h) => matiere(h));
      for (let i = 0; i < 17; i++) {
        const an = -1.9 + (i / 16) * 3.8;
        const L = 7.4 + (i % 3) * 2.2;
        g.p = 12 + (i % 3);
        const o = sin(c.s / 240 + i * 1.7) * 0.9;
        g.tube(
          [
            vers(os.tete, -2, 1 + cos(an) * 6.4, sin(an) * 7),
            vers(os.tete, -5, 1.6 + cos(an) * (6.4 + L * 0.55), sin(an) * (7 + L * 0.4)),
            vers(os.tete, -7.6 + o, 2.6 + cos(an) * (6.4 + L), sin(an) * (7 + L * 0.72)),
          ],
          (u) => (2.7 - u * 2.4) * k,
          (u) => poil[min(3, floor(u * 3.4) + (i % 2))],
          0.8,
        );
      }
      // Deux cornes annelées, et les crocs du bas.
      const [corneA, corneB] = [matiere('#fff0c0', '#c8963a'), matiere('#e0b050', '#9a6a20')];
      deuxCotes((s) => {
        g.p = 17;
        corne(
          g,
          os,
          [
            [3.6, 6.6, s * 3.4],
            [4.8, 11, s * 6],
            [3.4, 16.4, s * 6.2],
            [1.4, 19.6, s * 4.4],
          ],
          2.5,
          (u) => (floor(u * 13) % 3 === 0 && u < 0.7 ? corneB : corneA),
        );
        g.p = 18;
        g.tube([vers(os.tete, 9, -5, s * 2.7), vers(os.tete, 10.2, -1.6, s * 3.5)], (u) => (1.1 - u * 0.9) * k, matiere('#ffffff'), 0.6);
      });
      // Les perles noires autour du cou.
      for (let i = 0; i < 12; i++) {
        const an = (i / 12) * 2 * PI;
        g.p = 14 + (i % 2);
        g.boule(vers(os.poitrail, 1, 2 + cos(an) * 7, sin(an) * 7.6), (i % 3 ? 1.6 : 2.1) * k, i % 3 ? matiere('#3a2430') : matiere('#f0c040'));
      }
      for (const q of os.pattes) {
        g.p = 14;
        g.boule(q.genou, 2.5 * k, matiere('#f0c040'));
      }
    },
  }),
  's:kairyuu': forme({
    lisse: true,
    oreille: { genre: 'aucune', H: 0, L: 0 },
    queue: {
      long: 1.5,
      gros: 0.86,
      enroule: 0.8,
      profil: (u) => 1.25 - u * 0.95,
      peau: (u, m) => (floor(u * 24) % 3 === 0 ? m.D : -1),
    },
    crane: [1, 0.98, 0.94],
    joues: 0.94,
    touffes: false,
    meche: false,
    museau: [1.04, 1.02, 1.06],
    tronc: 1.02,
    pattes: 0.98,
    // Les écailles en éventail, le ventre clair à anneaux.
    robe: (x, y, z, m, tete) => {
      if (tete || y === 0) return -1;
      if (y < -3.6) return mod(x, 2.4) < 0.6 ? m.M : m.W;
      const r = floor((y + 9) / 2.2);
      const u = mod(x + (r % 2) * 1.7, 3.4) - 1.7;
      const v = mod(y + 9, 2.2);
      return hypot(u / 1.7, v / 2.2) > 0.94 && abs(z) < 9 ? m.D : -1;
    },
    plus: (g, c, os) => {
      const k = os.k;
      const [bord, voile, arete] = [lueur('#7af0f0'), lueur('#2ab0c8'), matiere('#0e5a80', '#083a5a')];
      const [perle, blanc] = [lueur('#d8fbff'), lueur('#ffffff')];
      const eventail = (pts: { a: V3; b: V3 }[], r: number) => {
        // La membrane d'abord, puis ses arêtes, puis la lumière au bord.
        for (let i = 0; i < pts.length - 1; i++)
          for (let j = 0; j <= 7; j++) {
            const w = j / 7;
            const m = (o: V3, q: V3): V3 => [o[0] + (q[0] - o[0]) * w, o[1] + (q[1] - o[1]) * w, o[2] + (q[2] - o[2]) * w];
            g.tube(
              [m(pts[i].a, pts[i + 1].a), m(pts[i].b, pts[i + 1].b)],
              () => 0.62 * k,
              (u) => (u > 0.86 ? bord : voile),
              0.6,
            );
          }
        g.p++;
        for (const q of pts)
          g.tube(
            [q.a, q.b],
            (u) => (r - u * r * 0.6) * k,
            (u) => (u > 0.92 ? perle : arete),
            0.7,
          );
      };
      const bat = sin(c.s / 420) * 0.12;
      // Les nageoires à la place des oreilles.
      deuxCotes((s) => {
        g.p = 14;
        eventail(
          [0, 1, 2, 3].map((i) => {
            const an = 1.5 - i * 0.55 + bat;
            const L = 11.5 - i * 1.6;
            return {
              a: vers(os.tete, -1.6 - i * 0.5, 5 - i * 2, s * 6.4),
              b: vers(os.tete, -4 - i * 0.8, 5 - i * 2 + sin(an) * L, s * (6.4 + cos(an - 0.5) * L * 0.8)),
            };
          }),
          0.9,
        );
      });
      // La grande voile du dos.
      g.p = 13;
      eventail(
        Array.from({ length: 8 }, (_, i) => {
          const p = os.local[i + 1];
          const H = 5 + sin((i / 7) * PI) * 6.5;
          return {
            a: vers(os.tronc, p[0], p[1] + 4.6, 0),
            b: vers(os.tronc, p[0] - 3.4 + sin(c.s / 360 - i * 0.6) * 0.8, p[1] + 4.6 + H, sin(c.s / 420 + i * 0.5) * 1.2),
          };
        }),
        0.9,
      );
      // La queue finit en nageoire de poisson.
      c.queues.forEach((q, i) => {
        const [o, a]: V3[] = [
          [q.p[21], q.p[22], q.p[23]],
          [q.p[18], q.p[19], q.p[20]],
        ];
        const n = hypot(o[0] - a[0], o[1] - a[1]) || 1;
        const [ux, uy] = [(o[0] - a[0]) / n, (o[1] - a[1]) / n];
        g.p = 20 + i * 2;
        eventail(
          [-2, -1, 0, 1, 2].map((j) => {
            const L = (6.6 + abs(j) * 2.4) * k;
            const w = j * 0.42 + bat;
            return { a: o, b: [o[0] + (ux * cos(w) - uy * sin(w)) * L, o[1] + (ux * sin(w) + uy * cos(w)) * L, o[2] + 1] as V3 };
          }),
          0.8,
        );
      });
      // Deux longs barbillons, la perle au front, et des bulles.
      deuxCotes((s) => {
        g.p = 17;
        const pts: V3[] = [vers(os.tete, 7, -6, s * 4)];
        for (let i = 1; i <= 6; i++) pts.push(vers(os.tete, 7 - i * 1.7, -6.4 - i * 1.3 + sin(c.s / 280 - i + s) * 1.2, s * (4 + i * 0.7)));
        g.tube(pts, (u) => 0.75 - u * 0.4, bord, 0.7);
      });
      g.p = 18;
      g.boule(vers(os.tete, 6.4, 6, 0), (1.9 + sin(c.s / 300) * 0.15) * k, bord);
      g.boule(vers(os.tete, 7.2, 6.4, 0), 1 * k, blanc);
      for (let i = 0; i < 7; i++) {
        const v = mod(c.s / 2600 + i / 7, 1);
        const p = os.echine[1 + (i % 4)];
        g.p = 19;
        g.boule(
          [p[0] + (i % 2 ? 9 : -9) * k + sin(v * 9 + i) * 2 * k, p[1] + (v * 26 - 6) * k, p[2] + 6],
          (0.7 + (i % 3) * 0.4) * sin(v * PI) * k,
          i % 2 ? perle : bord,
        );
      }
    },
  }),
  's:hyourou': forme({
    oreille: { genre: 'pointe', H: 11.6, L: 4.2, y: 5, z: 5, bout: true },
    queue: { long: 1.16, gros: 1.12, enroule: 0.1, pointe: true },
    crane: [0.98, 0.98, 0.98],
    joues: 1.14,
    museau: [1.08, 0.96, 0.9],
    tronc: 1.14,
    pattes: 1.16,
    masque: (x, y, z) => (x > 3 && abs(z) < 1.1 - (7 - y) * 0.06 && y > 2.4 ? lueur('#a8f0ff') : -1),
    plus: (g, c, os) => {
      const k = os.k;
      const [glace, clair, ombre, coeur] = [
        matiere('#8ad8f8', '#3a86c8'),
        matiere('#e0f8ff', '#8ac8f0'),
        matiere('#4a9ad8', '#2a5a9a'),
        lueur('#ffffff'),
      ];
      const luit = lueur('#a8f0ff');
      /** Un cristal : une arête claire, un flanc sombre, une pointe qui luit. */
      const cristal = (a: V3, b: V3, r: number, i: number) => {
        g.tube(
          [a, b],
          (u) => (u < 0.62 ? r * (0.8 + u * 0.32) : r * (1 - (u - 0.62) / 0.38) + 0.1) * k,
          (u) => (u > 0.86 ? coeur : i % 3 === 0 ? ombre : glace),
          0.55,
        );
        const m = (q: V3): V3 => [q[0] - 0.35 * r * k, q[1] + 0.2 * k, q[2] + 0.7 * r * k];
        g.tube([m(a), m(b)], (u) => max(0.1, r * 0.42 * (1 - u)) * k, clair, 0.5);
      };
      // La crinière de glace : des éclats en couronne autour du cou, puis tout le long du dos.
      for (let i = 0; i < 15; i++) {
        const an = -2.2 + (i / 14) * 4.4;
        const L = 7 + (i % 2) * 3.6 + (i % 5) * 0.5;
        g.p = 12 + (i % 4);
        cristal(vers(os.tete, -4, cos(an) * 6.4, sin(an) * 7), vers(os.tete, -7.4, cos(an) * (6.4 + L), sin(an) * (7 + L * 0.8)), 1.7, i);
      }
      for (let i = 0; i < 8; i++) {
        const p = os.local[i];
        const L = 6 + sin((i / 7) * PI) * 6 + (i % 2) * 2.4;
        g.p = 16 + (i % 2);
        cristal(vers(os.tronc, p[0], p[1] + 4, (i % 2 ? 1 : -1) * 1.4), vers(os.tronc, p[0] - 3.6, p[1] + 4 + L, (i % 2 ? 1 : -1) * 3), 1.8, i);
      }
      // Trois éclats au bout de la queue, des bracelets de givre.
      c.queues.forEach((q, i) => {
        const o: V3 = [q.p[18], q.p[19], q.p[20]];
        for (let j = -1; j <= 1; j++) {
          g.p = 20 + i;
          cristal(o, [o[0] + (j * 5 - 2) * k, o[1] + (8 - abs(j) * 2.4) * k, o[2] + 2 * k], 1.5, j + 1);
        }
      });
      for (const q of os.pattes)
        for (let j = 0; j < 4; j++) {
          g.p = 14;
          const an = (j / 4) * 2 * PI;
          const o = q.genou;
          cristal(o, [o[0] + cos(an) * 3.4 * k, o[1] + 2.6 * k, o[2] + sin(an) * 3.4 * k], 0.9, j);
        }
      // Son souffle gèle ; trois flocons tournent autour de lui.
      const v = mod(c.s, 3000) / 1500;
      if (v < 1)
        for (let i = 0; i < 6; i++) {
          g.p = 18;
          g.boule(
            vers(os.tete, 8 + v * 9 + i * 0.8, -10 - v * 3 + sin(i * 2.4) * 2 * v, cos(i * 2.4) * 2 * v),
            (1.5 - v) * (1 - i * 0.08) * k * 0.8,
            i % 2 ? luit : coeur,
          );
        }
      for (let i = 0; i < 5; i++) {
        const an = c.s / 1300 + (i / 5) * 2 * PI;
        const p = vers(os.tronc, os.local[4][0] + cos(an) * 19, 6 + sin(an * 2 + i) * 6, sin(an) * 17);
        g.p = 19;
        for (const [a, b] of [
          [1.6, 0],
          [0, 1.6],
          [1.1, 1.1],
          [1.1, -1.1],
        ])
          g.tube(
            [
              [p[0] - a * k, p[1] - b * k, p[2]],
              [p[0] + a * k, p[1] + b * k, p[2]],
            ],
            () => 0.34 * k,
            i % 2 ? luit : coeur,
            0.5,
          );
      }
    },
  }),
};
