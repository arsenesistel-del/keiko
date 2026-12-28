// Les bêtes et les gens du paysage : de petits volumes animés, dans la même matière que le renard.
// `p` est la phase du mouvement (0 à 1) ; chaque image est gardée, elle resservira.

import { agrandi, lueur, matiere, vers, type Repere, type Tampon, type V3 } from '../familier/rendu';
import { modeler, type Ambiance3d, type Modele } from './moteur';

export type Geste = 'marche' | 'court' | 'pose' | 'broute' | 'dort' | 'vole' | 'alerte';
type Peint = (t: Tampon, r: Repere, g: Geste, p: number, a: Ambiance3d) => void;
interface Espece {
  l: number;
  h: number;
  /** Combien d'images par cycle. */
  n: number;
  peint: Peint;
}

const ech = (r: Repere) => Math.hypot(r.m[0], r.m[3], r.m[6]);
const piece = (t: Tampon) => (t.p = (t.p + 1) % 19);
const tube = (t: Tampon, r: Repere, pts: V3[], e: number, m: number, e2 = e) => {
  const k = ech(r);
  t.tube(
    pts.map((q) => vers(r, ...q)),
    (u) => Math.max(0.5, (e + (e2 - e) * u) * k),
    m,
    0.8,
  );
};
const boule = (t: Tampon, r: Repere, c: V3, e: number, m: number) => t.boule(vers(r, ...c), Math.max(0.6, e * ech(r)), m);

/** Quatre pattes, un corps, une tête : tourné vers la droite. */
interface Bati {
  /** Longueur et hauteur du corps, épaisseur, longueur des pattes. */
  long: number;
  gros: number;
  pattes: number;
  fin: number;
  robe: number;
  ventre: number;
  pied: number;
}
const quatrePattes = (t: Tampon, r: Repere, b: Bati, g: Geste, p: number) => {
  const pas = g === 'court' ? 0.8 : g === 'marche' ? 0.45 : 0;
  const saut = g === 'court' ? Math.abs(Math.sin(p * 6.28)) * b.pattes * 0.45 : 0;
  const y = (g === 'dort' ? b.gros * 0.9 : b.pattes + b.gros * 0.7) + saut;
  if (g !== 'dort')
    [
      [0.34, 0, 0.4],
      [-0.36, 0.25, 0.4],
      [0.36, 0.5, -0.4],
      [-0.34, 0.75, -0.4],
    ].forEach(([x, d, z], i) => {
      const k = Math.sin((p + (g === 'court' ? (i % 2) * 0.5 : d)) * 6.28);
      const leve = Math.max(0, Math.cos((p + (g === 'court' ? (i % 2) * 0.5 : d)) * 6.28)) * pas * b.pattes * 0.35;
      piece(t);
      const x0 = x * b.long;
      tube(
        t,
        r,
        [
          [x0, y, z * b.gros],
          [x0 + k * pas * b.pattes * 0.3, y - b.pattes * 0.5, z * b.gros],
          [x0 + k * pas * b.pattes * 0.75, saut + leve, z * b.gros],
        ],
        b.fin * 1.3,
        i > 1 ? b.pied : b.robe,
        b.fin,
      );
    });
  piece(t);
  t.oeuf(r, [0, y, 0], [b.long * 0.52, b.gros, b.gros * 0.8], (_x, yy) => (yy < y - b.gros * 0.35 ? b.ventre : b.robe));
  return y;
};

const M = (c: string, o?: string) => matiere(c, o);
const oeil = (t: Tampon, r: Repere, p: V3, a: Ambiance3d, brille = false) =>
  t.point(vers(r, ...p), M(brille && a.nuit ? '#ffe08a' : '#1d1418'), brille && a.nuit ? 4 : 0, 2);

export const ESPECES: Record<string, Espece> = {
  chat: {
    l: 26,
    h: 34,
    n: 8,
    peint(t, r, g, p, a) {
      const [b, blanc, roux] = [M('#f3ece2'), M('#ffffff'), M('#d98a45')];
      const y = quatrePattes(t, r, { long: 24, gros: 6, pattes: 8, fin: 1.7, robe: b, ventre: blanc, pied: M('#cfc4b6') }, g, p);
      boule(t, r, [-5, y + 2.5, 2], 5, roux);
      const bat = Math.sin(p * 6.28) * 3;
      piece(t);
      if (g === 'dort')
        tube(
          t,
          r,
          [
            [-12, y, 0],
            [-13, 2, 6],
            [2, 2, 8],
          ],
          2,
          roux,
        );
      else
        tube(
          t,
          r,
          [
            [-12, y + 2, 0],
            [-18, y + 6, bat * 0.4],
            [-17 + bat * 0.4, y + 15, bat],
          ],
          2,
          roux,
          1.5,
        );
      const [tx, ty] = g === 'dort' ? [11, y - 0.5] : [14, y + 7];
      piece(t);
      boule(t, r, [tx, ty, 2], 6.4, b);
      boule(t, r, [tx - 1, ty + 3, 4], 3.6, roux);
      for (const s of [-1, 1])
        tube(
          t,
          r,
          [
            [tx - 1, ty + 4, s * 3.6 + 2],
            [tx - 1, ty + 9.5, s * 4.6 + 2],
          ],
          2.2,
          s > 0 ? roux : b,
          0.5,
        );
      if (g !== 'dort') {
        oeil(t, r, [tx + 4, ty + 0.6, 6.5], a, true);
        oeil(t, r, [tx + 6, ty + 0.6, 1.5], a, true);
      }
    },
  },
  cerf: {
    l: 46,
    h: 84,
    n: 8,
    peint(t, r, g, p, a) {
      const [b, v, f] = [M('#a86f45'), M('#e8d4b8'), M('#7a4c30')];
      const y = quatrePattes(t, r, { long: 42, gros: 9.5, pattes: 26, fin: 1.9, robe: b, ventre: v, pied: f }, g, p);
      boule(t, r, [-22, y + 3, 0], 4, M('#ffffff'));
      if (!a.hiver) for (let i = 0; i < 7; i++) boule(t, r, [-14 + i * 4.4, y + 5 - (i % 2) * 4, 7], 1.1, v);
      const bas = g === 'broute';
      const [tx, ty] = bas ? [34, 8 + Math.sin(p * 6.28) * 2] : [30, y + 24];
      piece(t);
      tube(
        t,
        r,
        [
          [17, y + 3, 0],
          [bas ? 28 : 24, bas ? y - 6 : y + 13, 0],
          [tx, ty, 0],
        ],
        6,
        b,
        4,
      );
      piece(t);
      tube(
        t,
        r,
        [
          [tx - 2, ty + 1, 0],
          [tx + 5, ty - 1, 0],
          [tx + 11, ty - 4, 0],
        ],
        5,
        b,
        2.6,
      );
      boule(t, r, [tx + 11.5, ty - 4, 0], 1.7, M('#241a1c'));
      for (const s of [-1, 1]) {
        tube(
          t,
          r,
          [
            [tx - 3, ty + 3, s * 3],
            [tx - 8, ty + 6, s * 8],
          ],
          2,
          f,
          1,
        );
        const os = M('#d8c3a0');
        tube(
          t,
          r,
          [
            [tx - 1, ty + 4, s * 2],
            [tx - 4, ty + 14, s * 7],
            [tx + 2, ty + 23, s * 9],
          ],
          1.3,
          os,
          0.8,
        );
        tube(
          t,
          r,
          [
            [tx - 3, ty + 11, s * 6],
            [tx + 5, ty + 16, s * 7],
          ],
          1,
          os,
          0.7,
        );
      }
      oeil(t, r, [tx + 3, ty + 1.4, 4.6], a);
    },
  },
  lapin: {
    l: 18,
    h: 32,
    n: 6,
    peint(t, r, g, p, a) {
      const b = a.hiver ? M('#fbfbff', '#a9b6d8') : M('#b08a68');
      const y = g === 'court' ? 7 + Math.abs(Math.sin(p * 3.14)) * 9 : 7;
      piece(t);
      t.oeuf(r, [0, y, 0], [10, 7, 6.5], b);
      boule(t, r, [-10, y + 1, 0], 3.2, M('#ffffff'));
      piece(t);
      boule(t, r, [9, y + 6, 0], 5.2, b);
      const couche = g === 'court' ? -8 : 0;
      for (const s of [-1, 1])
        tube(
          t,
          r,
          [
            [8, y + 10, s * 2],
            [6 + couche * 0.6, y + 17, s * 3],
            [6 + couche, y + 22 + couche * 0.6, s * 3],
          ],
          1.7,
          b,
          1.1,
        );
      tube(
        t,
        r,
        [
          [4, y - 4, 3],
          [9, y - 6, 3],
        ],
        1.8,
        b,
      );
      tube(
        t,
        r,
        [
          [-6, y - 4, 3],
          [0, y - 6, 4],
        ],
        2.2,
        b,
      );
      oeil(t, r, [12, y + 7, 3.6], a);
    },
  },
  hibou: {
    l: 16,
    h: 30,
    n: 4,
    peint(t, r, _g, p, a) {
      const b = M('#8a6a50');
      t.oeuf(r, [0, 11, 0], [8, 11, 7], (_x, y) => (y % 4 < 1.5 ? M('#6d5140') : b));
      piece(t);
      const x = Math.sin(p * 6.28) * 2.5;
      t.oeuf(r, [x, 22, 1], [8.4, 6.6, 7], b);
      for (const s of [-1, 1]) {
        boule(t, r, [x + s * 3.4, 22.5, 6.4], 2.9, M('#f2e3b8'));
        t.point(vers(r, x + s * 3.4, 22.5, 10), M(p > 0.74 ? '#8a6a50' : a.nuit ? '#ffcf4a' : '#1d1418'), a.nuit ? 4 : 0, 2);
        tube(
          t,
          r,
          [
            [x + s * 5, 27, 1],
            [x + s * 7, 31, 1],
          ],
          1.6,
          b,
          0.6,
        );
      }
      t.point(vers(r, x, 20, 9), M('#e8a23a'), 3, 2);
    },
  },
  oiseau: {
    l: 13,
    h: 16,
    n: 4,
    peint(t, r, g, p, a) {
      const b = a.hiver ? M('#fbfbff', '#a9b6d8') : M('#9a6f4e');
      const pique = g === 'broute' && p > 0.5 ? -3 : 0;
      t.oeuf(r, [0, 5, 0], [6, 4.6, 4.4], (_x, y) => (y < 3.4 ? M('#ffffff') : b));
      boule(t, r, [5, 8 + pique, 0], 3.5, b);
      tube(
        t,
        r,
        [
          [-5, 5.5, 0],
          [-11, 7, 0],
        ],
        1.4,
        M('#4a3a3a'),
      );
      t.point(vers(r, 9, 7.6 + pique, 0), M('#e8a23a'), 3, 1);
      t.point(vers(r, 6.4, 9 + pique, 3.4), M('#1d1418'), 0, 2);
      if (g === 'vole') {
        const k = Math.sin(p * 6.28);
        for (const s of [-1, 1])
          tube(
            t,
            r,
            [
              [0, 7, s * 2],
              [-2, 8 + k * 6, s * 7],
              [-5, 8 + k * 9, s * 12],
            ],
            2.2,
            M('#6d5548'),
            1,
          );
      }
    },
  },
  grue: {
    l: 40,
    h: 46,
    n: 8,
    peint(t, r, _g, p) {
      const [b, n] = [M('#ffffff', '#9fb0d0'), M('#2c2a36')];
      const k = Math.sin(p * 6.28);
      t.oeuf(r, [0, 20, 0], [12, 5, 5], b);
      tube(
        t,
        r,
        [
          [10, 21, 0],
          [22, 24, 0],
          [30, 24, 0],
        ],
        2,
        b,
        1.6,
      );
      boule(t, r, [30, 25, 0], 2.4, M('#d8412a'));
      tube(
        t,
        r,
        [
          [31, 24.5, 0],
          [38, 23.5, 0],
        ],
        1,
        n,
        0.5,
      );
      tube(
        t,
        r,
        [
          [-11, 20, 0],
          [-30, 18, 0],
        ],
        0.9,
        n,
      );
      for (const s of [-1, 1]) {
        piece(t);
        t.nappe(
          r,
          24,
          14,
          (u, v) => [4 - v * 15 - u * 5, 22 + k * 17 * u ** 1.3, s * (3 + u * 27)],
          (u) => (u > 0.72 ? n : b),
        );
      }
    },
  },
  crabe: {
    l: 16,
    h: 14,
    n: 6,
    peint(t, r, _g, p) {
      const m = M('#e0542f');
      t.oeuf(r, [0, 5, 0], [8, 4, 6], m);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const k = Math.sin((p + i / 3) * 6.28) * 1.6;
          tube(
            t,
            r,
            [
              [s * 6, 5, 2 - i * 3],
              [s * 11, 6 + k, 3 - i * 3],
              [s * 14, 0, 4 - i * 3],
            ],
            1,
            m,
          );
        }
        tube(
          t,
          r,
          [
            [s * 6, 6, 4],
            [s * 10, 10, 6],
          ],
          1.2,
          m,
        );
        boule(t, r, [s * 10, 12 + Math.sin(p * 6.28) * 1.2, 6], 2.8, m);
        boule(t, r, [s * 2.4, 10, 4], 1, M('#1d1418'));
      }
    },
  },
  poisson: {
    l: 16,
    h: 18,
    n: 6,
    peint(t, r, _g, p) {
      const m = M('#e8703a');
      const an = (p - 0.5) * 2.4;
      const q = (x: number, y: number): V3 => [x * Math.cos(an) + y * Math.sin(an), 8 - x * Math.sin(an) + y * Math.cos(an), 0];
      tube(t, r, [q(8, 0), q(2, 0.6), q(-5, 0)], 3, m, 1.6);
      boule(t, r, q(2, 1), 3.8, M('#ffffff'));
      tube(t, r, [q(-5, 0), q(-11, 4)], 1.8, m);
      tube(t, r, [q(-5, 0), q(-11, -4)], 1.8, m);
    },
  },
  passant: {
    l: 36,
    h: 104,
    n: 8,
    peint: (t, r, g, p, a) => passant(t, r, g, p, a, '#4a5f94', '#d8412a'),
  },
  passante: {
    l: 36,
    h: 104,
    n: 8,
    peint: (t, r, g, p, a) => passant(t, r, g, p, a, '#c4607e', '#5f7fb0'),
  },
  marchand: {
    l: 36,
    h: 104,
    n: 8,
    peint: (t, r, g, p, a) => passant(t, r, g, p, a, '#4f7a58', '#e5b24a'),
  },
  enfant: {
    l: 26,
    h: 74,
    n: 8,
    peint: (t, r, g, p, a) => passant(t, agrandi(r, 0.68), g, p, a, '#d98a35', '#6f9a5a'),
  },
};

/** Quelqu'un en kimono, sous son ombrelle quand il tombe quelque chose, une lanterne à la main la nuit. */
function passant(t: Tampon, r: Repere, g: Geste, p: number, a: Ambiance3d, kimono: string, ombrelle: string) {
  const [k, peau, noir] = [M(kimono), M('#f0c8a4'), M('#241c26')];
  const marche = g === 'marche';
  const pas = marche ? Math.sin(p * 6.28) * 5 : 0;
  const y = marche ? Math.abs(Math.cos(p * 6.28)) * 1.4 : 0;
  for (const s of [-1, 1])
    tube(
      t,
      r,
      [
        [s * pas, 7, s * 4],
        [s * pas + 3, 1.5, s * 4],
      ],
      2.4,
      M('#5d3f2e'),
    );
  piece(t);
  tube(
    t,
    r,
    [
      [0, 6 + y, 0],
      [0, 26 + y, 0],
      [0, 46 + y, 0],
    ],
    11.5,
    k,
    8.5,
  );
  t.oeuf(r, [0, 30 + y, 0], [10.6, 4.4, 9.6], M('#e5b24a'));
  piece(t);
  boule(t, r, [1, 58 + y, 0], 8, peau);
  t.oeuf(r, [-1, 61.5 + y, -0.5], [8.6, 7, 8.8], (x, yy) => (yy > 58 + y || x < -3 ? noir : peau));
  if (kimono === '#c4607e') boule(t, r, [-5, 69 + y, 0], 4.4, noir);
  t.point(vers(r, 6, 57 + y, 5), noir, 0, 2);
  piece(t);
  tube(
    t,
    r,
    [
      [1, 43 + y, 8],
      [6, 33 + y, 11],
      [12, 34 + y, 9],
    ],
    4,
    k,
    3,
  );
  if (a.meteo.chute > 0.5) {
    tube(
      t,
      r,
      [
        [11, 34 + y, 9],
        [6, 88 + y, 3],
      ],
      1,
      M('#5d3f2e'),
    );
    piece(t);
    const [c, d] = [M(ombrelle), a.hiver ? M('#f2f6fd', '#a9b6d8') : M('#fbf1dc')];
    t.oeuf(r, [5, 83 + y, 2], [27, 11, 24], (x, yy) => (yy < 82 + y ? c : (Math.abs(x - 5) * 0.3) % 3 < 1 || (a.hiver && yy > 90 + y) ? d : c));
  }
  if (a.nuit) {
    tube(
      t,
      r,
      [
        [12, 34 + y, 9],
        [22, 37 + y, 9],
      ],
      0.9,
      M('#5d3f2e'),
    );
    t.oeuf(r, [22, 28 + y, 9], [5.4, 7.4, 5.4], () => LUMIGNON());
  }
}
let lumignon = -1;
const LUMIGNON = () => (lumignon < 0 ? (lumignon = lueur('#ffb85a')) : lumignon);

type Image = ReturnType<typeof modeler>;
const images = new Map<string, Image>();
/** L'image d'une bête dans ce geste, à cette échelle : rendue une fois, puis gardée. */
export function imageDe(espece: string, g: Geste, phase: number, dir: 1 | -1, e: number, f: number, a: Ambiance3d, cle: string): Image {
  const m = ESPECES[espece];
  const p = Math.floor((((phase % 1) + 1) % 1) * m.n);
  const [E, F] = [Math.round(e * 50) / 50, Math.round(f * 12) / 12];
  const k = `${cle}|${espece}|${g}|${p}|${dir}|${E}|${F}`;
  let i = images.get(k);
  if (!i) {
    if (images.size > 420) images.delete(images.keys().next().value!);
    const modele: Pick<Modele, 'l' | 'h' | 'peint'> = { l: m.l, h: m.h, peint: (t, r) => m.peint(t, r, g, p / m.n, a) };
    i = modeler(modele, E, dir === 1 ? 0.35 : Math.PI - 0.35, F, a);
    images.set(k, i);
  }
  return i;
}
