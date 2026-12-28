// 姿 Les silhouettes : le même renard, qui se change en chat, en ours, en petit dragon. Ses mouvements,
// son pelage, ses queues (toujours au nombre de sa forme) et ce qu'il porte ne bougent pas ; ce qui
// change, ce sont les oreilles, la queue, les joues, le museau, et ce qu'on lui ajoute.
// Codées dans la tenue (« s:neko ») : tout ce qui dessine le renard les suit sans rien savoir.

import type { Dessin } from './accroches';
import type { Matieres } from './corps';
import { enfant, lacet, lueur, matiere, melange, tangage, vers, type Peau, type V3 } from './rendu';

const { sin, cos, PI, abs, floor, max, min, pow } = Math;

export interface Silhouette {
  oreille: { genre: 'pointe' | 'ronde' | 'longue' | 'aucune'; H: number; L: number; y?: number; z?: number; ecart?: number; bout?: boolean };
  /** Longueur, grosseur, enroulement ; `profil` : le rayon le long de la queue (0 à 1) ; `peau` : ses anneaux. */
  queue: {
    long: number;
    gros: number;
    enroule: number;
    pointe?: boolean;
    profil?: (u: number) => number;
    peau?: (u: number, m: Matieres) => number;
  };
  crane: V3;
  joues: number;
  touffes?: boolean;
  meche?: boolean;
  museau: V3;
  tronc: number;
  /** Grosseur des pattes ; 0 : il n'en a pas. */
  pattes: number;
  /** Une marque sur le crâne et les joues ; -1 : rien ici. */
  masque?: (x: number, y: number, z: number, m: Matieres) => number;
  nez?: (m: Matieres) => Peau;
  /** Des boutons cousus à la place des yeux. */
  boutons?: boolean;
  /** Ce qui s'ajoute : cornes, laine, clé… */
  plus?: Dessin;
}

export const RENARD: Silhouette = {
  oreille: { genre: 'pointe', H: 10.6, L: 4.6, bout: true },
  queue: { long: 1, gros: 1, enroule: 0, pointe: true },
  crane: [1, 1, 1],
  joues: 1,
  touffes: true,
  meche: true,
  museau: [1, 1, 1],
  tronc: 1,
  pattes: 1,
};
const forme = (s: Partial<Silhouette>): Silhouette => ({ ...RENARD, ...s });

/** Une queue pleine jusqu'au bout, effilée à la base. */
const pleine = (u: number) => 0.35 + 0.65 * pow(sin(min(1, u * 1.25) * PI * 0.5), 0.9) * (u > 0.86 ? Math.sqrt(max(0, 1 - pow((u - 0.86) / 0.14, 2))) : 1);
/** Une queue fine, égale. */
const fine = (u: number) => (u > 0.94 ? 0.8 : 1);
/** Un pompon. */
const pompon = (u: number) => 0.45 + 0.55 * sin(min(1, 0.12 + u * 0.88) * PI);

/** Des moustaches, trois de chaque côté, qui partent vers l'arrière. */
const moustaches: Dessin = (g, c, os) => {
  g.p = 8;
  const m = lueur('#a89488');
  for (const s of [1, -1]) {
    // Celles de l'autre joue se cachent quand il est de profil.
    if ((os.tete.m[6] * 0.5 + os.tete.m[8] * s) / os.k < 0.35) continue;
    for (let i = -1; i <= 1; i++)
      g.tube([vers(os.tete, 7.4, -3 + i * 0.8, s * 3.4), vers(os.tete, 5.6, -3.2 + i * 2.2 + sin(c.s / 420) * 0.4, s * 14.5)], () => 0.3, m, 0.7);
  }
};

export const SILHOUETTES: Record<string, Silhouette> = {
  's:shiba': forme({
    oreille: { genre: 'pointe', H: 7.6, L: 4.2, y: 5, z: 5 },
    queue: { long: 1.05, gros: 0.92, enroule: 3.3, pointe: true, profil: pleine },
    joues: 1.16,
    meche: false,
    museau: [1, 1.08, 1.08],
    tronc: 1.06,
    masque: (x, y, z, m) => (x > 4 && y > 3.4 && y < 5.2 && abs(abs(z) - 3.2) < 1.2 ? m.W : -1),
  }),
  's:neko': forme({
    oreille: { genre: 'pointe', H: 7.8, L: 4.8, y: 4.8, z: 5.4, ecart: 0.06 },
    queue: { long: 1.32, gros: 0.4, enroule: 0.9, profil: fine },
    crane: [1, 0.95, 1.05],
    touffes: false,
    meche: false,
    joues: 1.04,
    museau: [0.82, 0.86, 1.04],
    tronc: 0.92,
    pattes: 0.88,
    plus: moustaches,
  }),
  's:usagi': forme({
    oreille: { genre: 'longue', H: 17, L: 3.3, y: 5.4, z: 3.4, ecart: -0.1 },
    queue: { long: 0.34, gros: 0.92, enroule: 0.4, profil: pompon, peau: (_u, m) => m.W },
    touffes: false,
    meche: false,
    joues: 1.14,
    museau: [0.78, 0.96, 1],
    tronc: 1.05,
    plus: (g, _c, os) => {
      g.p = 8;
      // Les deux dents de devant.
      g.oeuf(os.tete, [9.2, -5.2, 0], [0.8, 1, 1.1], lueur('#ffffff'));
    },
  }),
  's:tanuki': forme({
    oreille: { genre: 'ronde', H: 7.4, L: 3.8, y: 4.6, z: 6, bout: true },
    queue: { long: 0.94, gros: 1.16, enroule: 0.2, profil: pleine, peau: (u, m) => (floor(u * 6.5) % 2 ? m.D : -1) },
    joues: 1.2,
    meche: false,
    museau: [0.96, 0.92, 0.94],
    tronc: 1.16,
    // Le loup sombre autour des yeux.
    masque: (x, y, z, m) => {
      const az = abs(z);
      if (x > 1.5 && y < 3 - az * 0.12 && y > -2.2 - az * 0.42 && az > 1.7) return m.D;
      return x > 3 && y >= 3 - az * 0.12 && y < 4.7 - az * 0.12 && az > 1.4 ? m.W : -1;
    },
  }),
  's:risu': forme({
    oreille: { genre: 'pointe', H: 8.8, L: 2.9, y: 5.4, z: 5 },
    queue: { long: 1.42, gros: 1.3, enroule: 2.3, profil: pleine, peau: (u, m) => (u > 0.86 ? m.W : floor(u * 9) % 3 === 2 ? m.D : -1) },
    joues: 1.17,
    touffes: false,
    meche: false,
    museau: [0.82, 0.92, 0.92],
    tronc: 0.92,
    pattes: 0.88,
    masque: (x, y, z, m) => (y > 4.4 && abs(z) < 1.1 && x < 6 ? m.D : -1),
  }),
  's:kuma': forme({
    oreille: { genre: 'ronde', H: 7, L: 3.7, y: 5, z: 6 },
    queue: { long: 0.3, gros: 0.8, enroule: 0.3, profil: pompon },
    crane: [1.02, 1.02, 1.06],
    joues: 1.16,
    touffes: false,
    meche: false,
    museau: [0.96, 1.16, 1.12],
    nez: (m) => () => m.W,
    tronc: 1.24,
    pattes: 1.24,
    // Toute la face est brune, seul le museau est clair.
    masque: (x, y, z, m) => (y < 3 ? m.B(x, y + 2, z, true) : -1),
  }),
  's:fennec': forme({
    oreille: { genre: 'pointe', H: 17.5, L: 7.2, y: 3.6, z: 6, ecart: 0.24 },
    queue: { long: 0.94, gros: 0.88, enroule: 0 },
    crane: [0.95, 0.94, 0.95],
    joues: 0.98,
    museau: [0.88, 0.82, 0.8],
    tronc: 0.86,
    pattes: 0.84,
  }),
  's:hitsuji': forme({
    oreille: { genre: 'pointe', H: 7.4, L: 2.7, y: 2.4, z: 7.6, ecart: 1.35 },
    queue: { long: 0.3, gros: 0.9, enroule: 0, profil: pompon, peau: (_u, m) => m.W },
    touffes: false,
    meche: false,
    museau: [0.88, 1, 1],
    tronc: 1.08,
    plus: (g, _c, os) => {
      const l = [matiere('#fffaf0', '#cbbba6'), matiere('#f3e8d6', '#bfae98')];
      const k = os.k;
      // La toison, en boules serrées sur le tronc et sur le front.
      g.p = 13;
      for (let i = 0; i <= 8; i++)
        for (let j = -2; j <= 2; j++) {
          const p = os.local[i];
          const an = j * 0.72 + (i % 2 ? 0.3 : -0.06);
          g.p = 13 + ((i + j + 2) % 3);
          g.boule(vers(os.tronc, p[0], p[1] + cos(an) * 5.4, p[2] + sin(an) * 5.2), (3.4 - abs(j) * 0.16) * k, l[(i + j + 2) % 2]);
        }
      for (let j = -2; j <= 2; j++) g.boule(vers(os.tete, 2.6 - abs(j) * 0.7, 7.4 - abs(j) * 0.7, j * 2.7), 2.7 * k, l[(j + 2) % 2]);
      // Les cornes, en escargot de chaque côté.
      const c = matiere('#c8a878');
      const c2 = matiere('#8f7048');
      for (const s of [1, -1]) {
        g.p = 17;
        const pts: V3[] = [];
        for (let i = 0; i <= 14; i++) {
          const a = 1.9 + (i / 14) * 5.2;
          const r = 4.6 - (i / 14) * 2.9;
          pts.push(vers(os.tete, -2.4 + cos(a) * r, 3.2 + sin(a) * r, s * (8.4 + i * 0.16)));
        }
        g.tube(
          pts,
          (u) => (2 - u * 1.1) * k,
          (u) => (floor(u * 11) % 3 === 2 ? c2 : c),
          0.7,
        );
      }
    },
  }),
  's:ookami': forme({
    oreille: { genre: 'pointe', H: 11.4, L: 4, y: 5, z: 4.8, ecart: -0.06, bout: true },
    queue: { long: 1.04, gros: 1.04, enroule: -0.35, pointe: true },
    crane: [1.02, 0.97, 1],
    joues: 1.1,
    museau: [1.04, 1.08, 0.96],
    tronc: 1.1,
    pattes: 1.12,
    plus: (g, c, os, _a, m) => {
      // La crinière : des mèches en couronne autour du cou, qui bougent quand il respire.
      if (!m) return;
      for (let i = 0; i < 13; i++) {
        const a = (i / 13) * 2 * PI;
        g.p = 12 + (i % 3);
        const b = sin(c.s / 300 + i) * 0.35;
        const [y, z] = [cos(a), sin(a)];
        g.tube(
          [vers(os.poitrail, 2.4, 1.6 + y * 5, z * 5), vers(os.poitrail, -1.6, 2 + y * 8.8 + b, z * 8.4), vers(os.poitrail, -6.4, 1.4 + y * 10.4 + b, z * 9.4)],
          (u) => (3.1 - u * 2.6) * os.k,
          y < -0.45 ? m.W : i % 2 ? m.D : m.B(18, y * 5, z * 5),
          0.9,
        );
      }
      // Les crocs.
      g.p = 8;
      for (const s of [1, -1]) g.oeuf(os.tete, [8.6, -4.8, s * 1.8], [0.7, 1.2, 0.6], lueur('#ffffff'));
    },
  }),
  's:nuigurumi': forme({
    oreille: { genre: 'ronde', H: 7.6, L: 4, y: 4.8, z: 5.8 },
    queue: { long: 0.72, gros: 1.02, enroule: 0.5, profil: pleine, peau: (u) => (floor(u * 30) % 6 === 0 ? matiere('#fff3dc') : -1) },
    crane: [1.02, 1.02, 1.04],
    joues: 1.1,
    touffes: false,
    meche: false,
    museau: [0.84, 1.02, 1.08],
    tronc: 1.12,
    pattes: 1.22,
    boutons: true,
    // Une couture au milieu du front, une pièce rapportée sur la joue.
    masque: (x, y, z, m) => {
      if (abs(z) < 0.62 && y > 1.4) return floor((y + 20) * 0.9) % 2 ? matiere('#fff3dc') : -1;
      if (z < -3.4 && z > -8.4 && y > 3 && y < 7) return floor(y) % 2 === floor(abs(z)) % 2 ? matiere('#d0607a') : matiere('#ffe0c0');
      return x < 0 && y < -4 ? m.W : -1;
    },
    plus: (g, _c, os) => {
      // La couture du ventre et l'étiquette.
      g.p = 16;
      for (let i = 1; i < 8; i++) {
        const p = os.local[i];
        g.tube([vers(os.tronc, p[0] - 0.7, p[1] + 5, 4.4), vers(os.tronc, p[0] + 0.7, p[1] + 3.2, 5.4)], () => 0.4, matiere('#fff3dc'), 0.6);
      }
    },
  }),
  's:ryuuko': forme({
    oreille: { genre: 'pointe', H: 9.6, L: 3, y: 2.8, z: 7.2, ecart: 0.85 },
    queue: {
      long: 1.3,
      gros: 0.66,
      enroule: 0.7,
      profil: (u) => (u < 0.8 ? 1.25 - u * 0.95 : 0.5 + 1.35 * sin(((u - 0.8) / 0.2) * PI)),
      peau: (u, m) => (u > 0.8 ? m.M : floor(u * 16) % 4 === 0 ? m.D : -1),
    },
    joues: 0.98,
    touffes: false,
    meche: false,
    museau: [1.02, 1.06, 1.1],
    tronc: 1,
    pattes: 1.06,
    plus: (g, c, os, _a, m) => {
      const k = os.k;
      const t = os.tete;
      const or = matiere('#f0c860');
      const or2 = matiere('#b88420');
      // Les bois, comme un cerf ; les longues moustaches qui ondulent vers l'arrière.
      for (const s of [1, -1]) {
        g.p = 14;
        const a = vers(t, 0.4, 7, s * 3.2);
        const b = vers(t, -2.6, 11.6, s * 5);
        const d = vers(t, -6.4, 14.6, s * 5.4);
        g.tube(
          [a, b, d],
          (u) => (1.5 - u * 0.9) * k,
          (u) => (u < 0.12 ? or2 : or),
          0.8,
        );
        g.tube([b, vers(t, 0.8, 14.4, s * 5.6)], (u) => (1.1 - u * 0.6) * k, or, 0.8);
        g.p = 15;
        const pts: V3[] = [vers(t, 9, -2.8, s * 3)];
        for (let i = 1; i <= 7; i++) pts.push(vers(t, 9 - i * 2.4, -3 + sin(c.s / 300 - i * 0.9 + s) * 1.5 + i * 0.4, s * (4 + i * 1.5)));
        g.tube(pts, (u) => 0.75 - u * 0.35, or, 0.7);
      }
      // La crête, de la nuque à la croupe.
      const cr = m?.M ?? or;
      for (let i = 0; i <= 8; i++) {
        g.p = 16 + (i % 2);
        const p = os.local[i];
        const h = 3.6 + sin((i / 8) * PI) * 1.2;
        g.tube([vers(os.tronc, p[0], p[1] + 5, p[2]), vers(os.tronc, p[0] - 1.8, p[1] + 5 + h, p[2])], (u) => (1.5 - u * 1.1) * k, cr, 0.7);
      }
      for (let i = 0; i < 4; i++) {
        const y = 7.4 - i * 2.2;
        g.tube([vers(t, -5.6 - i * 0.9, y, 0), vers(t, -8.4 - i * 1.1, y + 1.8, 0)], (u) => (2 - u * 1.4) * k, cr, 0.8);
      }
    },
  }),
  's:kirin': forme({
    oreille: { genre: 'pointe', H: 8.4, L: 2.8, y: 4, z: 6.4, ecart: 0.6 },
    queue: {
      long: 1.18,
      gros: 0.9,
      enroule: 1.2,
      profil: (u) => (u < 0.55 ? 0.5 : 0.5 + 0.85 * pow(sin(((u - 0.55) / 0.45) * PI), 0.7)),
      peau: (u, m) => (u > 0.55 ? m.M : -1),
    },
    touffes: false,
    meche: false,
    joues: 0.94,
    museau: [1.02, 1, 0.92],
    tronc: 0.96,
    pattes: 0.94,
    plus: (g, c, os) => {
      const k = os.k;
      const t = os.tete;
      const or = lueur('#ffd76a');
      const cl = lueur('#fff6cc');
      // La corne unique, torsadée, qui luit.
      g.p = 14;
      g.tube(
        [vers(t, 5, 6.4, 0), vers(t, 6, 11.4, 0), vers(t, 5.6, 17, 0)],
        (u) => (1.7 - u * 1.3) * k,
        (u) => (floor(u * 10) % 2 ? or : cl),
        0.6,
      );
      // La crinière et les flammes des épaules : des langues qui montent et s'éteignent.
      const feu = ['#fff6c8', '#ffd76a', '#ff9a4a', '#ff6a6a'].map((h) => lueur(h));
      for (let i = 0; i < 9; i++) {
        g.p = 15 + (i % 3);
        const v = (((c.s / 700 + i * 0.37) % 1) + 1) % 1;
        const a = i < 5 ? vers(t, -3.6 - i * 1.2, 7.4 - i * 2.4, 0) : vers(os.tronc, os.local[8 - (i - 5) * 2][0], os.local[8 - (i - 5) * 2][1] + 5.4, 0);
        for (let j = 0; j < 4; j++) {
          const u = j / 3;
          g.boule([a[0] - (u * 3.6 + v) * k + sin(c.s / 130 + i + j) * 0.7, a[1] + (u * 6.4 + v * 1.8) * k, a[2] + 3 - u * 2], (3.2 - u * 2.4) * k, feu[j]);
        }
      }
    },
  }),
  's:karakuri': forme({
    oreille: { genre: 'pointe', H: 9.8, L: 4, y: 4.8, z: 5.2, bout: true },
    queue: { long: 1, gros: 0.8, enroule: 0.5, profil: (u) => (floor(u * 24) % 4 === 3 ? 0.45 : 0.95 - u * 0.3), peau: (u) => (floor(u * 24) % 4 === 3 ? matiere('#5a4a3a') : -1) },
    touffes: false,
    meche: false,
    museau: [0.96, 1.02, 1],
    tronc: 1.02,
    pattes: 1.02,
    // Des plaques vissées.
    masque: (x, y, z) => {
      if (abs(y - 2.9) < 0.42 || (abs(z) < 0.42 && y > 2.9)) return matiere('#4a3a30');
      // La mâchoire articulée des marionnettes.
      if (abs(abs(z) - 4.2) < 0.5 && y < -2 && x > 2) return matiere('#4a3a30');
      return Math.hypot(y - 5, abs(z) - 5.4) < 0.8 && x > -2 ? lueur('#ffe08a') : -1;
    },
    plus: (g, c, os) => {
      const k = os.k;
      const or = matiere('#d8a840');
      const fer = matiere('#8a929c');
      // Les joints des pattes.
      for (const p of os.pattes) {
        g.p = 14;
        g.boule(p.genou, 2 * k, or);
        g.pixel(Math.round(g.cx + p.genou[0]), Math.round(g.cy - p.genou[1]), p.genou[2] + 4, matiere('#4a3a30'), 1);
      }
      // La clé dans le dos : elle tourne.
      g.p = 15;
      const p = os.local[2];
      const r = enfant(os.tronc, [p[0], p[1] + 5, p[2]], lacet(c.s / 420));
      g.tube([vers(r, 0, 0, 0), vers(r, 0, 7, 0)], () => 1.1 * k, fer, 0.8);
      for (const s of [1, -1]) {
        const pts: V3[] = [];
        for (let i = 0; i <= 12; i++) pts.push(vers(r, 0, 9.6 + sin((i / 12) * 2 * PI) * 3.4, s * 3.6 + cos((i / 12) * 2 * PI) * 3.4));
        g.tube(pts, () => 0.95 * k, or, 0.8);
      }
      // Une plaque de verre sur le flanc : le mécanisme tourne derrière.
      g.p = 16;
      const f = os.local[5];
      const h = enfant(os.tronc, [f[0], f[1] + 0.6, 0]);
      const a = c.s / 500;
      for (const s of [1, -1])
        g.nappe(
          h,
          7,
          7,
          (u, v) => [(u - 0.5) * 7, (v - 0.5) * 7, s * 6.3],
          (u, v) => {
            const [x, y] = [u - 0.5, v - 0.5];
            const d = Math.hypot(x, y) * 2;
            if (d > 1) return -1;
            if (d > 0.8) return or;
            return d < 0.2 || (d < 0.72 && abs(sin(Math.atan2(y, x) * 3 + a)) > 0.62) ? lueur('#ffd76a') : matiere('#3a2c24');
          },
          2,
        );
    },
  }),
  's:yuurei': forme({
    oreille: { genre: 'pointe', H: 9.6, L: 4.4 },
    queue: { long: 1.2, gros: 0.94, enroule: 0.5 },
    joues: 1.04,
    touffes: false,
    meche: false,
    museau: [0.88, 0.94, 0.98],
    tronc: 1.02,
    // Pas de pattes : le corps finit en brume.
    pattes: 0,
    plus: (g, c, os, _a, m) => {
      if (!m) return;
      const k = os.k;
      const bl = lueur(melange(m.vivant ? '#dfe8ff' : '#eef4ff', '#9fc0ff', 0.12));
      const b2 = lueur('#b9cdf6');
      const base = os.local;
      for (let i = 0; i < 6; i++) {
        g.p = 12 + (i % 3);
        const p = base[1 + i];
        const pts: V3[] = [];
        const long = 9 + sin(c.s / 500 + i * 1.7) * 2;
        for (let j = 0; j <= 4; j++) pts.push(vers(os.tronc, p[0] - j * 1.1 + sin(c.s / 260 + i + j * 0.8) * j * 0.45, p[1] - 3 - (j / 4) * long, (i % 2 ? 1 : -1) * 1.8));
        g.tube(
          pts,
          (u) => (4.2 - u * 3.7) * k,
          (u) => (u > 0.62 ? b2 : bl),
          0.9,
        );
      }
      // Le triangle blanc au front, et deux âmes qui tournent.
      g.p = 16;
      const f = enfant(os.tete, [7.4, 5.4, 0], tangage(0.3));
      g.nappe(
        f,
        5,
        4.6,
        (u, v) => [0.9, v * 4.4 - 1.2, (u - 0.5) * 5 * (1 - v)],
        lueur('#ffffff'),
        2,
      );
      for (let i = 0; i < 2; i++) {
        const a = c.s / 900 + i * PI;
        const o: V3 = [(cos(a) * 17 - 5 * (cos(c.cap()) >= 0 ? 1 : -1)) * k, (19 + sin(c.s / 420 + i) * 3) * k, sin(a) * 15];
        g.p = 17;
        g.boule(o, 2.7 * k, lueur('#8fd0ff'));
        g.boule([o[0], o[1], o[2] + 1.6], 1.5 * k, lueur('#f0fbff'));
        g.tube([o, [o[0] + sin(a) * 3, o[1] + 4 * k, o[2]], [o[0] + sin(a) * 6, o[1] + 6.4 * k, o[2]]], (u) => (2 - u * 1.8) * k, lueur('#5a9cf0'), 0.8);
      }
    },
  }),
};

