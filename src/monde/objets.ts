// Les choses du paysage, modelées en volume dans la même matière que le renard (qui mesure 46
// unités) : maisons, torii, lanternes, arbres, pagode, barques. L'origine est au sol, au milieu ;
// x va à droite, y monte, z vient vers nous.

import { lueur, matiere, vers, type Repere, type Tampon, type V3 } from '../familier/rendu';
import type { Ambiance3d, Modele } from './moteur';

type T = Tampon;
type Peau = number | ((u: number, v: number) => number);

const dir = (r: Repere, x: number, y: number, z: number): V3 => [
  r.m[0] * x + r.m[1] * y + r.m[2] * z,
  r.m[3] * x + r.m[4] * y + r.m[5] * z,
  r.m[6] * x + r.m[7] * y + r.m[8] * z,
];
const taille = (r: Repere) => Math.hypot(r.m[0], r.m[3], r.m[6]);
/** Pièce suivante : un trait d'ombre la séparera de ses voisines. */
const piece = (t: T) => (t.p = (t.p + 1) % 19);

/** Une boîte posée sur (x, y, z), par le milieu de sa base. */
export function boite(t: T, r: Repere, [x, y, z]: V3, [l, h, p]: V3, face: Peau, cote: Peau = face, dessus: Peau = cote) {
  piece(t);
  const [x0, x1, z0, z1] = [x - l / 2, x + l / 2, z - p / 2, z + p / 2];
  t.plan(vers(r, x0, y, z1), dir(r, l, 0, 0), dir(r, 0, h, 0), face);
  // Seul le flanc tourné vers nous se voit.
  if (dir(r, 1, 0, 0)[2] > 0) t.plan(vers(r, x1, y, z1), dir(r, 0, 0, -p), dir(r, 0, h, 0), cote);
  else t.plan(vers(r, x0, y, z0), dir(r, 0, 0, p), dir(r, 0, h, 0), cote);
  t.plan(vers(r, x0, y + h, z1), dir(r, l, 0, 0), dir(r, 0, 0, z0 - z1), dessus);
}
const barre = (t: T, r: Repere, a: V3, b: V3, e: number, m: number, e2 = e) => {
  const k = taille(r);
  piece(t);
  t.tube([vers(r, ...a), vers(r, ...b)], (u) => Math.max(0.55, (e + (e2 - e) * u) * k), m, 0.8);
};

/** Un toit à deux pentes creuses, faîte dans la longueur, bords relevés. */
export function toit(
  t: T,
  r: Repere,
  [x, y, z]: V3,
  l: number,
  h: number,
  p: number,
  a: Ambiance3d,
  o: { tuile: string; chaume?: boolean } = { tuile: '#55607a' },
) {
  const m = matiere(o.tuile);
  const m2 = matiere(o.chaume ? '#8f6b42' : '#465069');
  const neige = matiere('#f2f6fd', '#a9b6d8');
  const n = Math.round(l / (o.chaume ? 5 : 7));
  for (const s of [1, -1]) {
    piece(t);
    t.nappe(
      r,
      l * 1.15,
      Math.hypot(h, p / 2) * 1.15,
      (u, v) => {
        const k = u * 2 - 1;
        return [x + (k * l * (0.86 + v * 0.14)) / 2, y + h * Math.pow(1 - v, 1.45) + Math.abs(k) ** 4 * h * 0.16 * v, z + (s * p * v) / 2];
      },
      (u, v) => {
        if (v > 0.93) return a.hiver && Math.sin(u * 40) > 0.2 ? neige : m2;
        if (a.hiver && v < 0.72 + Math.sin(u * 23 + s) * 0.09) return neige;
        return Math.floor(u * n * 2) % 2 ? m2 : m;
      },
    );
  }
  // Le faîte.
  barre(t, r, [x - l * 0.44, y + h, z], [x + l * 0.44, y + h, z], h * 0.09, a.hiver ? neige : m2);
}

/** Un toit à quatre pentes (pagode, lanterne, petit autel). */
export function toit4(t: T, r: Repere, [x, y, z]: V3, haut: number, bas: number, h: number, a: Ambiance3d, tuile = '#55607a') {
  const m = matiere(tuile);
  const m2 = matiere('#3f4860');
  const neige = matiere('#f2f6fd', '#a9b6d8');
  for (let q = 0; q < 4; q++) {
    const [c, s] = [[1, 0, -1, 0][q], [0, 1, 0, -1][q]];
    if (dir(r, s, 0, c)[2] < -0.3) continue;
    piece(t);
    t.nappe(
      r,
      bas,
      Math.hypot(h, (bas - haut) / 2) * 1.2,
      (u, v) => {
        const k = u * 2 - 1;
        const w = (haut + (bas - haut) * v) / 2;
        const yy = y + h * Math.pow(1 - v, 1.7) + Math.abs(k) ** 3 * h * 0.3 * v;
        return [x + c * k * w + s * w, yy, z - s * k * w + c * w];
      },
      (u, v) => (a.hiver && v < 0.62 + Math.sin(u * 19 + q) * 0.1 ? neige : v > 0.92 || Math.floor(u * bas * 0.22) % 2 ? m2 : m),
    );
  }
}

/** Une façade de bois et de papier : poteaux, shōji allumés le soir. */
const facade = (a: Ambiance3d, n: number, porte = -1): Peau => {
  const bois = matiere('#5d3f2e');
  const mur = matiere('#e6d9bd', '#a08a78');
  const papier = a.nuit ? lueur('#ffc873') : matiere('#fbf4e2', '#cdb9a0');
  const eteint = matiere('#4a4560');
  return (u, v) => {
    const k = u * n;
    const c = Math.floor(k);
    const x = k - c;
    if (x < 0.09 || x > 0.91 || v > 0.93 || v < 0.05) return bois;
    if (c === porte) return v < 0.74 ? (x < 0.5 ? matiere('#7a5338') : matiere('#6b4730')) : bois;
    if (v > 0.24 && v < 0.74) {
      if (Math.abs(x - 0.5) < 0.05 || Math.abs(v - 0.5) < 0.035) return bois;
      return a.nuit && (c * 7 + n) % 5 === 1 ? eteint : papier;
    }
    return v <= 0.24 ? matiere('#7a5a42') : mur;
  };
};

export const maison = (o: { l?: number; h?: number; p?: number; chaume?: boolean; n?: number; etage?: boolean } = {}): Modele => {
  const { l = 130, h = 52, p = 84, chaume, n = 4, etage } = o;
  return {
    id: `maison${l}${chaume}${etage}`,
    l: l * 0.75,
    h: h * (etage ? 3.3 : 2.4),
    tourne: true,
    peint(t, r, a) {
      boite(t, r, [0, 0, 0], [l * 1.06, 6, p * 1.08], matiere('#7b7a80'));
      boite(t, r, [0, 6, 0], [l, h, p], facade(a, n, 1), facade(a, 2));
      if (etage) {
        toit(t, r, [0, h + 4, 0], l * 1.28, 18, p * 1.4, a);
        boite(t, r, [0, h + 14, 0], [l * 0.74, h * 0.7, p * 0.7], facade(a, 3), facade(a, 2));
        toit(t, r, [0, h * 1.7 + 12, 0], l * 1.02, 34, p * 1.06, a);
      } else toit(t, r, [0, h + 4, 0], l * 1.3, chaume ? 62 : 44, p * 1.42, a, chaume ? { tuile: '#a98452', chaume } : undefined);
    },
  };
};

export const torii = (h = 150, rouge = '#d5402a'): Modele => ({
  id: `torii${h}`,
  l: h * 0.62,
  h: h * 1.08,
  tourne: true,
  peint(t, r, a) {
    const m = matiere(rouge);
    const noir = matiere('#33262e');
    const neige = matiere('#f2f6fd', '#a9b6d8');
    for (const s of [-1, 1]) {
      barre(t, r, [s * h * 0.36, 0, 0], [s * h * 0.36, 9, 0], h * 0.05, noir);
      barre(t, r, [s * h * 0.36, 8, 0], [s * h * 0.31, h * 0.86, 0], h * 0.037, m, h * 0.032);
    }
    boite(t, r, [0, h * 0.64, 0], [h * 0.84, h * 0.06, h * 0.045], m);
    boite(t, r, [0, h * 0.7, 0], [h * 0.05, h * 0.16, h * 0.05], matiere('#3a2a30'), m);
    // Les deux linteaux, creusés au milieu, relevés aux bouts.
    for (const [y, e, lg, mm] of [
      [0.86, 0.034, 0.5, m],
      [0.925, 0.036, 0.57, noir],
      ...(a.hiver ? [[0.97, 0.026, 0.55, neige] as const] : []),
    ] as const) {
      piece(t);
      const k = taille(r);
      t.tube(
        Array.from({ length: 9 }, (_, i) => {
          const u = i / 4 - 1;
          return vers(r, u * h * lg, h * (y + u * u * 0.055), 0);
        }),
        () => Math.max(0.8, h * e * k),
        mm,
        0.8,
      );
    }
    // La corde sacrée et ses papiers.
    piece(t);
    t.tube(
      Array.from({ length: 7 }, (_, i) => vers(r, (i / 3 - 1) * h * 0.3, h * (0.6 - (1 - (i / 3 - 1) ** 2) * 0.06), h * 0.05)),
      () => Math.max(0.6, h * 0.017 * taille(r)),
      matiere('#e2c98c'),
      0.8,
    );
    for (const x of [-0.16, 0, 0.16]) t.plan(vers(r, x * h - 3, h * 0.44, h * 0.06), dir(r, 6, 0, 0), dir(r, 0, h * 0.09, 0), matiere('#ffffff'));
  },
});

export const lanterne = (allumee = true): Modele => ({
  id: `lanterne${allumee}`,
  l: 26,
  h: 84,
  tourne: true,
  peint(t, r, a) {
    const p = matiere('#9a9ca6');
    const f = matiere('#83858f');
    const feu = allumee ? lueur(a.nuit ? '#ffc45e' : '#ffe2a0') : matiere('#3c3a48');
    boite(t, r, [0, 0, 0], [34, 7, 34], p, f);
    barre(t, r, [0, 6, 0], [0, 36, 0], 6.5, f, 5.5);
    boite(t, r, [0, 35, 0], [28, 6, 28], p, f);
    const jour = (u: number, v: number) => (u > 0.24 && u < 0.76 && v > 0.16 && v < 0.84 ? feu : f);
    boite(t, r, [0, 41, 0], [21, 18, 21], jour, jour);
    toit4(t, r, [0, 59, 0], 6, 42, 14, a, '#9a9ca6');
    t.boule(vers(r, 0, 76, 0), 4 * taille(r), a.hiver ? matiere('#f2f6fd') : p);
  },
});

/** Une lanterne de papier au bout d'une potence. */
export const potence = (allumee = true): Modele => ({
  id: `potence${allumee}`,
  l: 30,
  h: 92,
  tourne: true,
  peint(t, r, a) {
    const b = matiere('#5d3f2e');
    barre(t, r, [-14, 0, 0], [-14, 88, 0], 3.2, b);
    barre(t, r, [-18, 82, 0], [14, 82, 0], 2.4, b);
    barre(t, r, [-13, 70, 0], [-2, 81, 0], 1.7, b);
    papier(t, r, [10, 60, 0], 1, a, allumee);
  },
});
/** 行灯 Une lanterne de rue : un pied de bois, une boîte de papier, un petit toit. Allumée, on la voit de loin. */
export const andon = (laque: string, allumee: boolean): Modele => ({
  id: `andon${laque}${allumee}`,
  l: 25,
  h: 104,
  tourne: true,
  peint(t, r, a) {
    const b = matiere(laque);
    const n = matiere('#3a2620');
    const papier1 = allumee ? lueur(a.nuit ? '#ffcf72' : '#ffd982') : matiere('#efe6d2', '#a99c92');
    const papier2 = allumee ? lueur(a.nuit ? '#ff9f45' : '#ffb650') : matiere('#dccfb8', '#94877f');
    boite(t, r, [0, 0, 0], [30, 6, 30], n);
    barre(t, r, [0, 5, 0], [0, 46, 0], 4.6, b);
    boite(t, r, [0, 45, 0], [32, 5, 32], n, b);
    // Le papier, tenu par ses montants ; le bas, plus près de la flamme, est plus chaud.
    const cote = (u: number, v: number) =>
      u < 0.09 || u > 0.91 || v < 0.06 || v > 0.94 || Math.abs(u - 0.5) < 0.035 || Math.abs(v - 0.62) < 0.03 ? b : v < 0.4 ? papier2 : papier1;
    boite(t, r, [0, 50, 0], [28, 32, 28], cote, b);
    toit4(t, r, [0, 82, 0], 7, 46, 14, a, '#4a4048');
    t.boule(vers(r, 0, 98, 0), 3.4 * taille(r), a.hiver ? matiere('#f2f6fd') : n);
  },
});
/** Le corps d'une lanterne de papier, côtelé. */
export function papier(t: T, r: Repere, [x, y, z]: V3, e: number, a: Ambiance3d, allumee: boolean, rouge = true) {
  const c = rouge
    ? allumee && a.nuit
      ? lueur('#ff7a3a')
      : matiere('#d8412a')
    : allumee && a.nuit
      ? lueur('#ffdf9a')
      : matiere('#f6ead0', '#c0a888');
  const c2 = rouge ? (allumee && a.nuit ? lueur('#ffb14e') : matiere('#b8301f')) : allumee && a.nuit ? lueur('#ffc873') : matiere('#e0cfae');
  piece(t);
  t.oeuf(r, [x, y, z], [10 * e, 13.5 * e, 10 * e], (_x, yy) => (Math.abs((yy - y) % (5.4 * e)) < 1.3 * e ? c2 : c));
  for (const s of [-1, 1]) boite(t, r, [x, y + s * 13 * e - (s > 0 ? 0 : 3 * e), z], [11 * e, 3 * e, 11 * e], matiere('#33262e'));
}

const FEUILLES: Record<string, string[]> = {
  printemps: ['#f6b6c6', '#ffd3dc', '#ec92ab'],
  ete: ['#5f8f52', '#78a962', '#48774a'],
  automne: ['#d8552e', '#eb8a3a', '#b93a2a'],
  hiver: ['#e8eef9', '#ffffff', '#cbd6ee'],
};

/** Un arbre à fleurs, à feuilles ou nu, selon la saison. */
export const arbre = (h = 170): Modele => ({
  id: `arbre${h}`,
  l: h * 0.62,
  h: h * 1.15,
  souple: 0.9,
  peint(t, r, a, q) {
    const b = matiere('#5a4038');
    const neige = matiere('#f2f6fd', '#a9b6d8');
    const k = taille(r);
    const bouts: V3[] = [];
    const branche = (p: V3, az: number, el: number, l: number, e: number, n: number) => {
      const fin: V3 = [p[0] + Math.cos(el) * Math.cos(az) * l, p[1] + Math.sin(el) * l, p[2] + Math.cos(el) * Math.sin(az) * l];
      t.tube([vers(r, ...p), vers(r, ...fin)], (u) => Math.max(0.5, e * (1 - u * 0.4) * k), b, 0.8);
      if (a.hiver && n < 4)
        t.tube([vers(r, p[0], p[1] + e, p[2]), vers(r, fin[0], fin[1] + e * 0.7, fin[2])], () => Math.max(0.5, e * 0.6 * k), neige, 0.8);
      if (n <= 1) bouts.push(fin);
      if (!n) return;
      const nb = n > 2 ? 3 : 2;
      for (let i = 0; i < nb; i++)
        branche(fin, az + (i / nb) * Math.PI * 2 + q() * 0.9, el * 0.62 + 0.18 + q() * 0.2, l * (0.66 + q() * 0.14), e * 0.6, n - 1);
    };
    piece(t);
    branche([0, 0, 0], q() * 6, 1.4, h * 0.34, h * 0.05, 4);
    if (a.hiver) return;
    const c = FEUILLES[a.s].map((x) => matiere(x));
    bouts.forEach((p, i) => {
      if (i % 2) piece(t);
      t.boule(vers(r, p[0], p[1], p[2]), h * (0.055 + q() * 0.05) * k, c[Math.floor(q() * 3)]);
    });
  },
});

export const cedre = (h = 190, nu = 0): Modele => ({
  id: `cedre${h}${nu}`,
  l: h * 0.3,
  h: h * 1.04,
  souple: 0.45,
  peint(t, r, a, q) {
    const k = taille(r);
    barre(t, r, [0, 0, 0], [0, h * 0.95, 0], h * 0.03, matiere('#5b4136'), h * 0.008);
    const v = matiere(a.s === 'automne' ? '#4d6b45' : '#3f6b52', '#1f3a40');
    const v2 = matiere('#356048', '#1c3239');
    const neige = matiere('#f0f5fd', '#93a6cf');
    const n = 8;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      if (u > 1 - nu) break;
      const y = h * (0.99 - u * 0.78);
      const ray = h * (0.045 + u * 0.21) * (0.9 + q() * 0.2);
      const ph = q() * 6;
      piece(t);
      t.nappe(
        r,
        ray * 5,
        h * 0.2,
        (p, d) => {
          const an = p * Math.PI * 2;
          const dent = 0.8 + 0.2 * Math.cos(an * 7 + ph);
          return [Math.cos(an) * ray * d * dent, y - d * h * 0.15 * (0.7 + 0.3 * dent) - d * d * h * 0.02, Math.sin(an) * ray * d * dent];
        },
        (p, d) => (a.hiver && d < 0.52 + 0.3 * Math.cos(p * Math.PI * 14 + ph) ? neige : d > 0.8 ? v2 : v),
      );
    }
    t.boule(vers(r, 0, h, 0), Math.max(0.6, h * 0.012 * k), a.hiver ? neige : v);
  },
});

/** Un pin tordu, ses nuages d'aiguilles étagés. */
export const pin = (h = 170, s = 1): Modele => ({
  id: `pin${h}${s}`,
  l: h * 0.85,
  h: h * 1.1,
  souple: 0.55,
  peint(t, r, a, q) {
    const k = taille(r);
    const b = matiere('#6a4638');
    const v = matiere('#3f7056', '#1d3b40');
    const neige = matiere('#f2f6fd', '#9fb0d6');
    const P = (x: number, y: number, z = 0) => vers(r, s * x * h, y * h, z * h);
    const tr: V3[] = [P(0, 0), P(0.03, 0.16), P(0.15, 0.34), P(0.26, 0.5), P(0.24, 0.68), P(0.32, 0.86)];
    piece(t);
    t.tube(tr, (u) => Math.max(0.7, h * 0.048 * (1 - u * 0.65) * k), b, 0.8);
    for (const [p, fin] of [
      [P(0.17, 0.38), P(0.6, 0.47, 0.1)],
      [P(0.26, 0.52), P(-0.16, 0.64, 0.08)],
      [P(0.25, 0.64), P(0.54, 0.75, -0.1)],
    ])
      t.tube([p, fin], (u) => Math.max(0.6, h * 0.02 * (1 - u * 0.5) * k), b, 0.8);
    for (const [x, y, z, l] of [
      [0.62, 0.5, 0.1, 0.25],
      [0.42, 0.53, 0.16, 0.17],
      [-0.2, 0.67, 0.08, 0.22],
      [0.02, 0.72, 0.14, 0.15],
      [0.56, 0.78, -0.08, 0.2],
      [0.34, 0.92, 0, 0.27],
      [0.14, 0.86, 0.08, 0.14],
    ]) {
      piece(t);
      const [lx, ly] = [l * h, l * h * 0.36];
      for (let i = 0; i < 4; i++) {
        const o = (i - 1.5) * 0.5;
        const c: V3 = [s * x * h + o * lx, y * h + (1.4 - Math.abs(i - 1.5)) * ly * 0.3, z * h + (q() - 0.5) * lx * 0.4];
        t.oeuf(r, c, [lx * 0.45, ly * (0.8 + q() * 0.3), lx * 0.5], (_x, yy) => (a.hiver && yy - c[1] > ly * (0.12 + q() * 0.2) ? neige : v));
      }
    }
  },
});

export const pagode = (h = 330): Modele => ({
  id: `pagode${h}`,
  l: h * 0.34,
  h: h * 1.05,
  tourne: true,
  cap: 0.5,
  peint(t, r, a) {
    const m = matiere('#c9402c');
    const f = a.nuit ? lueur('#ffb95e') : matiere('#f6ead0');
    boite(t, r, [0, 0, 0], [h * 0.4, h * 0.03, h * 0.4], matiere('#8b8b94'));
    for (let i = 0; i < 5; i++) {
      const l = h * (0.27 - i * 0.03);
      const y = h * (0.03 + i * 0.152);
      const mur = (u: number, v: number) => {
        const x = (u * 3) % 1;
        if (x < 0.14 || x > 0.86 || v > 0.86) return m;
        return v > 0.2 && v < 0.72 ? f : matiere('#e9dcc2');
      };
      boite(t, r, [0, y, 0], [l, h * 0.1, l], mur, mur);
      toit4(t, r, [0, y + h * 0.088, 0], l * 0.62, h * (0.47 - i * 0.045), h * 0.068, a, '#4f5b78');
    }
    barre(t, r, [0, h * 0.78, 0], [0, h * 1.0, 0], h * 0.007, matiere('#d9a441'));
    for (let i = 0; i < 6; i++)
      barre(t, r, [-h * 0.018, h * (0.83 + i * 0.022), 0], [h * 0.018, h * (0.83 + i * 0.022), 0], h * 0.006, matiere('#d9a441'));
  },
});

/** Un petit autel, sa corde et son grelot. */
export const autel = (): Modele => ({
  id: 'autel',
  l: 52,
  h: 104,
  tourne: true,
  peint(t, r, a) {
    boite(t, r, [0, 0, 0], [74, 12, 60], matiere('#8b8b94'), matiere('#777883'));
    boite(t, r, [0, 12, 26], [30, 6, 20], matiere('#777883'));
    const v = matiere('#c9402c');
    const dedans = a.nuit ? lueur('#ffb95e') : matiere('#3a2a30');
    boite(
      t,
      r,
      [0, 12, 0],
      [52, 44, 40],
      (u, w) => (u < 0.1 || u > 0.9 || w > 0.88 ? v : u > 0.26 && u < 0.74 && w < 0.8 ? dedans : matiere('#e9dcc2')),
      (u) => (u < 0.1 || u > 0.9 ? v : matiere('#e9dcc2')),
    );
    toit(t, r, [0, 56, 0], 82, 32, 78, a);
    barre(t, r, [0, 24, 28], [0, 54, 30], 2.2, matiere('#e2c98c'));
    t.boule(vers(r, 0, 54, 31), 4.5 * taille(r), matiere('#e5b24a'));
  },
});

/** Une cloche de temple sous son abri, et la poutre qui la frappe. */
export const clocher = (): Modele => ({
  id: 'clocher',
  l: 66,
  h: 140,
  tourne: true,
  peint(t, r, a) {
    boite(t, r, [0, 0, 0], [96, 10, 74], matiere('#8b8b94'), matiere('#777883'));
    const b = matiere('#6b4433');
    for (const [x, z] of [
      [-36, -26],
      [36, -26],
      [-36, 26],
      [36, 26],
    ])
      barre(t, r, [x, 10, z], [x * 0.92, 92, z * 0.92], 4, b);
    boite(t, r, [0, 84, 0], [84, 7, 64], b);
    toit(t, r, [0, 90, 0], 126, 40, 104, a);
    piece(t);
    const br = matiere('#5f8a78', '#2c4a4a');
    const k = taille(r);
    t.tube(
      [vers(r, 0, 38, 0), vers(r, 0, 70, 0)],
      (u) => (17 - u * 3.5) * k,
      (u) => (u < 0.12 || (u > 0.45 && u < 0.52) ? matiere('#7fa893') : br),
      0.8,
    );
    barre(t, r, [28, 52, 10], [66, 52, 10], 4, matiere('#a87848'));
  },
});

export const rocher = (l = 60, h = 34): Modele => ({
  id: `rocher${l}${h}`,
  l: l * 0.8,
  h: h * 1.3,
  peint(t, r, a, q) {
    const m = matiere('#7f818c');
    const n = matiere('#f2f6fd', '#a9b6d8');
    for (let i = 0; i < 4; i++) {
      piece(t);
      const x = (q() - 0.5) * l * 0.8;
      const hh = h * (0.55 + q() * 0.45);
      t.oeuf(r, [x, hh * 0.35, (q() - 0.5) * l * 0.3], [l * (0.24 + q() * 0.14), hh * 0.65, l * 0.3], (_x, y) => (a.hiver && y > hh * 0.62 ? n : m));
    }
  },
});

/** Une barque et sa voile carrée. */
export const barque = (voile = true): Modele => ({
  id: `barque${voile}`,
  l: 64,
  h: 118,
  tourne: true,
  cap: 0.35,
  peint(t, r, a) {
    const b = matiere('#7a5038');
    piece(t);
    t.nappe(
      r,
      110,
      26,
      (u, v) => {
        const k = u * 2 - 1;
        return [k * 54 * (0.82 + v * 0.18), v * 16 + Math.abs(k) ** 3 * 15, (1 - k * k) * 16 * (0.5 + v * 0.5)];
      },
      (_u, v) => (v > 0.82 ? matiere('#a87848') : b),
    );
    if (!voile) {
      if (a.nuit) papier(t, r, [38, 40, 0], 0.7, a, true);
      return;
    }
    barre(t, r, [0, 10, 0], [0, 112, 0], 2, matiere('#5d3f2e'));
    piece(t);
    t.nappe(
      r,
      62,
      74,
      (u, v) => [(u - 0.5) * 62, 30 + v * 76, 4 + Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 13],
      (u) => (Math.floor(u * 6) % 2 ? matiere('#f3e8d0', '#b09a86') : matiere('#fff8ea', '#c0aa94')),
    );
  },
});

/** L'étal du soir : un auvent, une lanterne, de la vapeur. */
export const etal = (): Modele => ({
  id: 'etal',
  l: 62,
  h: 110,
  tourne: true,
  peint(t, r, a) {
    const b = matiere('#7a5338');
    boite(t, r, [0, 0, 0], [94, 36, 40], (u, v) => (v > 0.84 ? matiere('#a87848') : Math.floor(u * 9) % 2 ? b : matiere('#6b4730')));
    for (const s of [-1, 1]) for (const z of [-18, 18]) barre(t, r, [s * 45, 34, z], [s * 45, 84, z], 2.4, b);
    boite(t, r, [0, 36, -18], [88, 46, 2], a.nuit ? lueur('#ffb95e') : matiere('#c79a68'));
    boite(t, r, [-18, 36, 4], [24, 12, 22], matiere('#4a4a56'));
    for (let i = 0; i < 3; i++) t.boule(vers(r, 14 + i * 10, 41, 8), 4.4 * taille(r), matiere(['#f6b6c6', '#fff8ea', '#9cc77a'][i]));
    piece(t);
    t.nappe(
      r,
      112,
      40,
      (u, v) => [(u - 0.5) * 112, 92 - v * 16, -22 + v * 52],
      (u) => (Math.floor(u * 8) % 2 ? matiere('#d8412a') : matiere('#fbf1dc')),
    );
    // Le rideau de tissu.
    for (let i = 0; i < 4; i++) t.plan(vers(r, -42 + i * 21.5, 62, 28), dir(r, 19, 0, 0), dir(r, 0, 16, 0), matiere('#2f4a7a'));
    papier(t, r, [54, 66, 24], 0.7, a, true);
  },
});

/** Un jizō de pierre et son bavoir rouge. */
export const jizo = (): Modele => ({
  id: 'jizo',
  l: 20,
  h: 58,
  peint(t, r, a) {
    const p = matiere('#a3a4ac');
    boite(t, r, [0, 0, 0], [30, 7, 24], matiere('#83858f'));
    piece(t);
    t.oeuf(r, [0, 20, 0], [11, 17, 9], p);
    piece(t);
    t.oeuf(r, [0, 28, 3], [10, 7, 8], matiere('#d8412a'));
    piece(t);
    t.boule(vers(r, 0, 41, 1), 9 * taille(r), p);
    for (const s of [-1, 1]) t.point(vers(r, s * 3.4, 41, 10), matiere('#33262e'), 0, 1);
    if (a.hiver) t.oeuf(r, [0, 48, 0], [8, 3.4, 8], matiere('#f2f6fd'));
  },
});

/** Le bonhomme de neige, qui avance d'une étape à chaque visite du renard. */
export const bonhomme = (n: number): Modele => ({
  id: `bonhomme${n}`,
  l: 26,
  h: 78,
  peint(t, r) {
    const b = matiere('#f4f8ff', '#a9b6d8');
    const k = taille(r);
    if (n < 1) {
      t.oeuf(r, [0, 5, 0], [15, 9, 13], b);
      return;
    }
    t.boule(vers(r, 0, 16, 0), 19 * k, b);
    if (n < 2) return;
    piece(t);
    t.boule(vers(r, 0, 43, 0), 14 * k, b);
    if (n < 3) return;
    const noir = matiere('#2c2430');
    for (const s of [-1, 1]) t.boule(vers(r, s * 5, 46, 13), Math.max(0.7, 2 * k), noir);
    t.tube([vers(r, 0, 42, 13), vers(r, 3, 41, 23)], (u) => Math.max(0.6, 2.4 * k * (1 - u * 0.6)), matiere('#f08a3a'), 0.7);
    for (const s of [-1, 1]) barre(t, r, [s * 15, 24, 2], [s * 30, 36, 5], 1.4, matiere('#5d3f2e'));
    if (n < 4) return;
    piece(t);
    t.tube(
      Array.from({ length: 9 }, (_, i) => vers(r, Math.cos((i / 8) * 3.6 - 0.2) * 14, 32, Math.sin((i / 8) * 3.6 - 0.2) * 14)),
      () => 3.2 * k,
      matiere('#d8412a'),
      0.8,
    );
    t.tube([vers(r, 9, 31, 13), vers(r, 13, 16, 18)], () => 3 * k, matiere('#d8412a'), 0.8);
    // Le seau, un peu de travers.
    t.tube([vers(r, -1, 54, 0), vers(r, -5, 69, 0)], (u) => (9 + u * 2) * k, matiere('#5f7fb0'), 0.8);
  },
});

/** Le tas de la saison : neige, pétales, feuilles, herbes hautes. */
export const tas = (): Modele => ({
  id: 'tas',
  l: 36,
  h: 32,
  peint(t, r, a, q) {
    const c = a.hiver ? ['#f2f6fd', '#ffffff', '#dfe8f8'] : a.s === 'ete' ? ['#6f9f58', '#86b568', '#578848'] : FEUILLES[a.s];
    const m = c.map((x) => matiere(x, a.hiver ? '#a9b6d8' : undefined));
    t.oeuf(r, [0, 2, 0], [31, 17, 20], m[0]);
    const k = taille(r);
    for (let i = 0; i < (a.hiver ? 10 : 70); i++) {
      const an = q() * 6.3;
      const d = Math.sqrt(q());
      const p: V3 = [Math.cos(an) * d * 31, 2 + 18 * Math.sqrt(1 - d * d * 0.9), Math.sin(an) * d * 18 + 4];
      if (a.s === 'ete') t.tube([vers(r, p[0], 0, p[2]), vers(r, p[0] + (q() - 0.5) * 12, p[1] + 9, p[2])], () => 0.7, m[i % 3], 0.8);
      else t.boule(vers(r, ...p), (a.hiver ? 5 + q() * 4 : 2.2 + q()) * k, m[i % 3]);
    }
  },
});

/** Des bûches qui brûlent dans un cercle de pierres (la flamme, elle, est vivante). */
export const foyer = (): Modele => ({
  id: 'foyer',
  l: 26,
  h: 16,
  peint(t, r) {
    const k = taille(r);
    for (let i = 0; i < 9; i++) {
      piece(t);
      t.boule(vers(r, Math.cos((i / 9) * 6.28) * 19, 3, Math.sin((i / 9) * 6.28) * 14), 5 * k, matiere('#83858f'));
    }
    for (const s of [-1, 1]) barre(t, r, [s * 14, 3, 5], [-s * 9, 11, -4], 3.4, matiere('#5d3a2a'));
  },
});

/** Un petit pont rouge, en dos d'âne. */
export const pont = (): Modele => ({
  id: 'pont',
  l: 92,
  h: 66,
  tourne: true,
  peint(t, r) {
    const y = (x: number) => 26 * (1 - (x / 84) ** 2);
    const m = matiere('#d5402a');
    piece(t);
    t.nappe(
      r,
      170,
      44,
      (u, v) => [(u - 0.5) * 164, y((u - 0.5) * 164) + 3, (v - 0.5) * 44],
      (u) => (Math.floor(u * 22) % 2 ? matiere('#a87848') : matiere('#94683e')),
    );
    for (const z of [-22, 22]) {
      for (let i = 0; i <= 6; i++) {
        const x = (i / 3 - 1) * 78;
        barre(t, r, [x, y(x), z], [x, y(x) + 24, z], 2.2, m);
        t.boule(vers(r, x, y(x) + 26, z), 3 * taille(r), matiere('#e5b24a'));
      }
      piece(t);
      t.tube(
        Array.from({ length: 9 }, (_, i) => vers(r, (i / 4 - 1) * 80, y((i / 4 - 1) * 80) + 20, z)),
        () => Math.max(0.7, 2 * taille(r)),
        m,
        0.8,
      );
      t.tube(
        Array.from({ length: 9 }, (_, i) => vers(r, (i / 4 - 1) * 80, y((i / 4 - 1) * 80), z)),
        () => Math.max(0.8, 3.4 * taille(r)),
        m,
        0.8,
      );
    }
  },
});

/** Une corde de lanternes tendue au-dessus de la rue, entre deux mâts. `l` : la demi-largeur. */
export const guirlande = (l: number): Modele => ({
  id: `guirlande${l}`,
  l: l + 14,
  h: 150,
  tourne: true,
  peint(t, r, a) {
    const b = matiere('#5d3f2e');
    for (const s of [-1, 1]) {
      barre(t, r, [s * l, 0, 0], [s * l, 146, 0], 2.8, b, 2);
      if (a.hiver) t.boule(vers(r, s * l, 147, 0), 3.4 * taille(r), matiere('#f2f6fd', '#a9b6d8'));
    }
    const y = (u: number) => 140 - (1 - u * u) * 17;
    piece(t);
    t.tube(
      Array.from({ length: 11 }, (_, i) => vers(r, (i / 5 - 1) * l, y(i / 5 - 1), 0)),
      () => Math.max(0.5, 1.1 * taille(r)),
      b,
      0.8,
    );
    for (let i = 0; i < 6; i++) {
      const u = (i - 2.5) / 3.1;
      papier(t, r, [u * l, y(u) - 14, 0], 0.72, a, true, i % 2 === 0);
    }
  },
});

/** Une bannière de tissu, haute et étroite, devant une boutique. */
export const nobori = (c: string): Modele => ({
  id: `nobori${c}`,
  l: 22,
  h: 112,
  tourne: true,
  souple: 0.5,
  peint(t, r) {
    const b = matiere('#7a5338');
    barre(t, r, [0, 0, 0], [0, 106, 0], 1.8, b);
    barre(t, r, [-1, 103, 0], [21, 103, 0], 1.2, b);
    piece(t);
    const [m, clair] = [matiere(c), matiere('#fbf1dc')];
    t.nappe(
      r,
      20,
      76,
      (u, v) => [1.5 + u * 18.5, 102 - v * 74, Math.sin(v * 5 + u * 2) * 2.4],
      (u, v) => (v < 0.07 || v > 0.93 || (Math.abs(u - 0.5) < 0.24 && (v * 5) % 1 > 0.24 && (v * 5) % 1 < 0.76 && v > 0.14 && v < 0.86) ? clair : m),
    );
  },
});

/** 門 La porte de la ville : quatre piliers rouges, un toit de tuiles, une grande lanterne. */
export const porte = (h = 190): Modele => ({
  id: `porte${h}`,
  l: h * 0.66,
  h: h * 1.1,
  tourne: true,
  peint(t, r, a) {
    const m = matiere('#c9402c');
    const n = matiere('#33262e');
    for (const z of [-16, 16])
      for (const s of [-1, 1]) {
        boite(t, r, [s * h * 0.36, 0, z], [h * 0.12, h * 0.05, h * 0.12], matiere('#8b8b94'));
        barre(t, r, [s * h * 0.36, h * 0.04, z], [s * h * 0.36, h * 0.72, z], h * 0.04, m);
      }
    boite(t, r, [0, h * 0.6, 0], [h * 0.92, h * 0.05, 40], m);
    boite(t, r, [0, h * 0.65, 0], [h * 0.8, h * 0.09, 34], (u) => ((u * 9) % 1 < 0.18 ? m : matiere('#f1e4c8')), m);
    boite(t, r, [0, h * 0.74, 0], [h * 0.96, h * 0.035, 44], n);
    toit(t, r, [0, h * 0.77, 0], h * 1.12, h * 0.25, h * 0.52, a);
    papier(t, r, [0, h * 0.545, 14], h * 0.0048, a, true);
  },
});

/** Une palissade de bois, trois pans. */
export const palissade = (): Modele => ({
  id: 'palissade',
  l: 56,
  h: 36,
  tourne: true,
  peint(t, r, a) {
    const b = matiere('#8a6248');
    for (let i = 0; i < 9; i++) boite(t, r, [-48 + i * 12, 0, 0], [7, 28 + (i % 2) * 3, 3], b);
    boite(t, r, [0, 9, -2], [104, 4, 2], matiere('#6b4730'));
    boite(t, r, [0, 21, -2], [104, 4, 2], matiere('#6b4730'));
    if (a.hiver) for (let i = 0; i < 9; i++) t.oeuf(r, [-48 + i * 12, 29 + (i % 2) * 3, 0], [4.6, 2.6, 3], matiere('#f2f6fd'));
  },
});
