// Les cinq lieux de la voie : ce qui s'y trouve, et où. X en unités (0 au milieu), f la taille
// apparente (1 tout devant). Au centre, ce qui compte ; sur les côtés, de quoi remplir un écran
// large et la course du regard.

import { bruit, crete, montagnes, type Ambiance3d, type Cadre, type Lointain, type Modele, type Terrain } from './moteur';
import {
  arbre,
  autel,
  barque,
  cedre,
  clocher,
  etal,
  foyer,
  jizo,
  lanterne,
  maison,
  pagode,
  palissade,
  pin,
  pont,
  porte,
  potence,
  rocher,
  tas,
  torii,
} from './objets';
import { hex, mix, type Rvb } from './lumiere';
import { RUES } from './rues';

export interface Place {
  m: Modele;
  X: number;
  f: number;
  /** Le nom de la chose avec laquelle on peut jouer. */
  id?: string;
  alt?: number;
  cap?: number;
  t?: number;
  /** Lumière au sol, la nuit : rayon et couleur. */
  lampe?: [number, string];
  /** Le halo d'une lampe, la nuit : où (depuis son pied), et son rayon. */
  foyer?: [number, number, number];
  /** À quelle hauteur on peut s'y percher (unités), et de part et d'autre du milieu. */
  perchoir?: [number, number];
  /** L'ombre au sol (demi-largeur) ; 0 : aucune. */
  ombre?: number;
}

export interface Lieu {
  ja: string;
  lointains(k: Cadre, a: Ambiance3d, r: () => number): Lointain[];
  places(a: Ambiance3d, r: () => number, large: number): Place[];
  terrain(a: Ambiance3d): Terrain;
  /** Où l'eau commence (f), s'il y en a. */
  rive?: number;
  /** Ce qui l'attend derrière le portail (voir rues.ts). */
  rue: (typeof RUES)[number];
  /** Le portail qu'on franchit pour entrer. Où viser, et jusqu'où avancer (en profondeur, 1/f). */
  entree: { X: number; d: number };
  /** Où le renard et l'ancienne forme peuvent se promener : entre deux profondeurs. */
  promenade: [number, number];
}

const HERBE: Record<string, [string, string]> = {
  printemps: ['#a9c27e', '#8fae6a'],
  ete: ['#86ad5e', '#6f9850'],
  automne: ['#c2a566', '#a88a50'],
  hiver: ['#eef3fc', '#d3def2'],
};
const plan = 130;
/** De la neige ou de l'herbe, bosselée, avec ses touffes. */
const pre = (a: Ambiance3d) => {
  const [c1, c2] = HERBE[a.s].map(hex);
  const [clair, sombre] = [mix(c1, [255, 255, 255], 0.35), mix(c2, [40, 50, 80], a.hiver ? 0.12 : 0.22)];
  return (X: number, prof: number): Rvb => {
    const z = prof * plan;
    const n = bruit(X / 46, z / 34, 1) * 0.65 + bruit(X / 13, z / 11, 2) * 0.35;
    if (n > 0.68) return clair;
    if (n < 0.3) return sombre;
    return n > 0.5 ? c1 : c2;
  };
};
/** Un chemin : sa ligne, sa largeur, ses pierres ou sa terre. */
const chemin = (a: Ambiance3d, ligne: (prof: number) => number, l: number, pierre = false) => {
  const c = pierre ? hex('#b9b4b0') : a.hiver ? hex('#c3bfcb') : hex('#d9c49a');
  const c2 = mix(c, [70, 55, 60], 0.24);
  return (X: number, prof: number): Rvb | null => {
    const d = X - ligne(prof);
    const z = prof * plan;
    const bord = l * (0.86 + bruit(X / 9, z / 9, 5) * 0.3);
    if (Math.abs(d) > bord) return null;
    if (pierre) {
      const rang = Math.floor(z / 15);
      const p = ((d + (rang % 2) * 12 + 500) % 25) / 25;
      if (p < 0.09 || (z / 15) % 1 < 0.16) return c2;
      return bruit(rang, Math.floor((d + (rang % 2) * 12) / 25), 8) > 0.6 ? mix(c, [255, 255, 255], 0.2) : c;
    }
    return bruit(X / 7, z / 7, 6) > 0.62 || Math.abs(d) > bord * 0.86 ? c2 : c;
  };
};

/** Des arbres de part et d'autre, pour que le lieu ne s'arrête jamais au bord de l'écran. */
const lisiere = (r: () => number, large: number, dedans: number, f: number, pas: number, faire: () => Modele): Place[] => {
  const p: Place[] = [];
  for (const s of [-1, 1])
    for (let X = dedans + r() * pas * 0.5; X < large / f; X += pas * (0.75 + r() * 0.6))
      p.push({ m: faire(), X: s * X, f: f * (0.94 + r() * 0.12), t: 0.85 + r() * 0.35 });
  return p;
};

const BLEU = hex('#8fa3b8');
const VERT = hex('#7f9a86');

const collines = (k: Cadre, a: Ambiance3d, r: () => number, loin: Rvb = BLEU, h = 1): Lointain[] => [
  montagnes(k, a, r, { f: 0.03, haut: 74 * h, rudesse: 0.52, couleur: loin, neige: a.hiver ? 0.75 : 0.18 }),
  montagnes(k, a, r, {
    f: 0.09,
    haut: 44 * h,
    rudesse: 0.55,
    couleur: a.s === 'automne' ? hex('#b98a64') : a.hiver ? hex('#8a9cb4') : VERT,
    neige: a.hiver ? 0.5 : 0,
  }),
];

export const LIEUX: Lieu[] = [
  // 里 Le village
  {
    ja: '里',
    lointains: (k, a, r) => collines(k, a, r),
    entree: { X: 16, d: 2.1 },
    rue: RUES[0],
    promenade: [0.5, 0.86],
    places: (a, r, large) => [
      ...lisiere(r, large, 150, 0.17, 62, () => cedre(150 + r() * 60)),
      ...lisiere(r, large, 330, 0.3, 90, () => cedre(170 + r() * 60)),
      { m: maison({ chaume: true, l: 120 }), X: -330, f: 0.34, cap: 0.3, lampe: [120, '#ff9a4a'], ombre: 80 },
      {
        m: maison({ chaume: true, l: 140, h: 54 }),
        X: 330,
        f: 0.42,
        cap: -0.35,
        id: 'maison2',
        perchoir: [122, 60],
        lampe: [130, '#ff9a4a'],
        ombre: 95,
      },
      { m: maison({ l: 138, h: 56, n: 5 }), X: -176, f: 0.5, cap: 0.32, id: 'maison', perchoir: [106, 62], lampe: [150, '#ff9a4a'], ombre: 95 },
      { m: torii(168), X: 16, f: 0.54, id: 'torii', perchoir: [163, 61], ombre: 48 },
      { foyer: [0, 34, 46], m: autel(), X: 142, f: 0.45, cap: -0.35, id: 'autel', lampe: [80, '#ffb050'], ombre: 48 },
      { foyer: [10, 60, 44], m: potence(), X: -232, f: 0.6, id: 'lanterne', lampe: [110, '#ff8a4a'], ombre: 14 },
      { m: arbre(176), X: 262, f: 0.66, id: 'arbre', ombre: 34 },
      { m: palissade(), X: -270, f: 0.66, cap: 0.2, ombre: 50 },
      { m: tas(), X: 178, f: 0.76, id: 'tas', ombre: 34 },
      ...(a.hiver ? [] : [{ m: rocher(44, 24), X: -210, f: 0.8, ombre: 28 }]),
      ...lisiere(r, large, 470, 0.56, 130, () => (r() < 0.5 ? cedre(190 + r() * 40) : arbre(150 + r() * 30))),
    ],
    terrain: (a) => {
      const p = pre(a);
      const c = chemin(a, (z) => (z < 1.85 ? 16 - 40 * Math.sin((z - 1.85) * 0.9) : 16), 32);
      return (X, _f, z) => ({ c: c(X, z) ?? p(X, z) });
    },
  },
  // 杉道 Le chemin des cèdres
  {
    ja: '杉道',
    lointains: (k, a, r) => [
      montagnes(k, a, r, { f: 0.03, haut: 84, rudesse: 0.5, couleur: BLEU, neige: a.hiver ? 0.7 : 0.1 }),
      montagnes(k, a, r, { f: 0.08, haut: 58, rudesse: 0.62, couleur: hex('#6f8f86'), neige: a.hiver ? 0.35 : 0 }),
    ],
    entree: { X: 0, d: 3.1 },
    rue: RUES[1],
    promenade: [0.46, 0.86],
    places: (_a, r, large) => [
      ...lisiere(r, large, 130, 0.15, 44, () => cedre(200 + r() * 90)),
      ...lisiere(r, large, 210, 0.24, 60, () => cedre(230 + r() * 80)),
      ...lisiere(r, large, 150, 0.36, 92, () => cedre(260 + r() * 70)),
      { m: torii(168), X: 0, f: 0.35, cap: 0, ombre: 40 },
      { foyer: [0, 50, 40], m: lanterne(), X: -74, f: 0.4, lampe: [100, '#ffb050'], ombre: 20 },
      { foyer: [0, 50, 34], m: lanterne(false), X: 82, f: 0.46, id: 'pierre2', ombre: 20 },
      { foyer: [0, 50, 34], m: lanterne(false), X: -92, f: 0.62, id: 'pierre1', ombre: 20 },
      { m: jizo(), X: 126, f: 0.6, id: 'jizo', ombre: 16 },
      { m: jizo(), X: 154, f: 0.61, t: 0.8, ombre: 13 },
      { m: jizo(), X: 176, f: 0.6, t: 0.7, ombre: 12 },
      { m: cedre(330), X: -190, f: 0.56, id: 'hibou', ombre: 50 },
      { m: cedre(350), X: 262, f: 0.58, ombre: 52 },
      { m: tas(), X: -20, f: 0.8, id: 'tas', ombre: 34 },
      { m: rocher(56, 32), X: 216, f: 0.74, ombre: 36 },
      ...lisiere(r, large, 380, 0.6, 150, () => cedre(320 + r() * 60)),
    ],
    terrain: (a) => {
      const p = pre(a);
      const c = chemin(a, (z) => (z < 2.62 ? 14 * Math.sin(z * 1.2) : 0), 36, true);
      return (X, _f, z) => ({ c: c(X, z) ?? p(X, z) });
    },
  },
  // 峠 Le col
  {
    ja: '峠',
    lointains: (k, a, r) => [
      // Le Fuji : un cône creux, presque sans relief.
      montagnes(k, a, r, {
        f: 0.02,
        haut: 118,
        rudesse: 0.5,
        couleur: hex('#7f93b4'),
        neige: a.s === 'ete' ? 0.14 : a.hiver ? 0.52 : 0.34,
        profil: (x) => {
          const d = Math.abs(x + 26) / 172;
          return d < 0.055 ? 0.975 + bruit(x / 3, 0, 4) * 0.025 : Math.max(0.03, Math.pow(Math.max(0, 1 - (d - 0.055)), 2.5));
        },
      }),
      montagnes(k, a, r, { f: 0.07, haut: 30, rudesse: 0.6, couleur: hex('#7f98a6'), neige: a.hiver ? 0.3 : 0 }),
      montagnes(k, a, r, { f: 0.12, haut: 20, rudesse: 0.66, couleur: hex('#66877e'), neige: a.hiver ? 0.25 : 0 }),
    ],
    entree: { X: -60, d: 2.8 },
    rue: RUES[2],
    promenade: [0.52, 0.88],
    places: (_a, r, large) => [
      ...lisiere(r, large, 260, 0.2, 60, () => cedre(130 + r() * 50)),
      {
        m: maison({ chaume: true, l: 116, h: 46, n: 3 }),
        X: -286,
        f: 0.44,
        cap: 0.4,
        id: 'maison',
        perchoir: [114, 48],
        lampe: [130, '#ff9a4a'],
        ombre: 84,
      },
      { m: torii(164), X: -60, f: 0.39, cap: 0, ombre: 36 },
      { m: rocher(96, 62), X: 238, f: 0.5, ombre: 58 },
      { m: pin(196, -1), X: 214, f: 0.62, id: 'pin', ombre: 54 },
      { m: foyer(), X: -96, f: 0.72, id: 'feu', lampe: [140, '#ff8a3a'], ombre: 24 },
      { m: rocher(70, 40), X: 76, f: 0.8, id: 'echo', perchoir: [38, 12], ombre: 42 },
      { m: tas(), X: -198, f: 0.8, id: 'tas', ombre: 34 },
      { m: palissade(), X: -400, f: 0.6, cap: 0.2, ombre: 50 },
      ...lisiere(r, large, 420, 0.5, 150, () => (r() < 0.5 ? pin(150 + r() * 40, r() < 0.5 ? 1 : -1) : cedre(170 + r() * 40))),
    ],
    terrain: (a) => {
      const p = pre(a);
      const c = chemin(a, (z) => (z < 2.56 ? -60 + 50 * Math.sin((z - 1) * 2.014) : -60), 30);
      return (X, _f, z) => ({ c: c(X, z) ?? p(X, z) });
    },
  },
  // 海 La côte
  {
    ja: '海',
    rive: 0.56,
    lointains: (k, a, r) => [
      montagnes(k, a, r, {
        f: 0.02,
        haut: 66,
        rudesse: 0.5,
        couleur: hex('#8296b6'),
        neige: a.hiver ? 0.5 : 0.3,
        profil: (x) => {
          const d = Math.abs(x + 62) / 104;
          return d < 0.06 ? 0.98 : Math.max(0, Math.pow(Math.max(0, 1 - (d - 0.06)), 2.4));
        },
      }),
      montagnes(k, a, r, {
        f: 0.05,
        haut: 15,
        rudesse: 0.6,
        couleur: hex('#7f98a6'),
        neige: 0,
        profil: (x) => Math.max(0, bruit(x / 40, 1, 7) * 1.7 - 0.75),
      }),
    ],
    entree: { X: 60, d: 2.75 },
    rue: RUES[3],
    promenade: [0.64, 0.88],
    places: (_a, r, large) => [
      { m: barque(), X: -230, f: 0.17, id: 'voile1', ombre: 0 },
      { m: barque(), X: 280, f: 0.12, id: 'voile2', ombre: 0 },
      { m: torii(176), X: 60, f: 0.4, id: 'toriimer', ombre: 0 },
      { m: rocher(90, 46), X: 330, f: 0.46, ombre: 0 },
      { m: rocher(56, 26), X: 286, f: 0.5, ombre: 0 },
      { m: barque(false), X: -96, f: 0.5, cap: 0.3, id: 'barque', ombre: 0 },
      { foyer: [10, 60, 44], m: potence(), X: 176, f: 0.68, id: 'lanterne', lampe: [110, '#ff8a4a'], ombre: 14 },
      { m: pin(186, 1), X: -262, f: 0.66, id: 'pin', ombre: 54 },
      { m: rocher(64, 34), X: 262, f: 0.78, ombre: 40 },
      { m: tas(), X: -150, f: 0.84, id: 'tas', ombre: 34 },
      ...lisiere(r, large, 390, 0.66, 170, () => pin(150 + r() * 40, r() < 0.5 ? 1 : -1)),
    ],
    terrain: (a) => {
      const sable = a.hiver ? hex('#dfdfe6') : hex('#ead6a8');
      const sable2 = mix(sable, [120, 90, 90], 0.18);
      const mouille = mix(sable, [70, 80, 110], 0.42);
      const [bois, bois3, bois2] = [hex('#a87f58'), hex('#94694a'), hex('#5f4234')];
      const allee = chemin(a, () => 60, 30, true);
      const eau = a.nuit ? hex('#4d6da8') : hex('#6fa9b8');
      const [fond, clair] = [mix(eau, [20, 40, 90], 0.3), mix(eau, [255, 255, 255], 0.35)];
      const ciel = a.l.ciel[a.l.ciel.length - 1];
      return (X, f, z) => {
        // L'île du village, derrière le torii, et le ponton qui y mène.
        const [dx, dz] = [X - 60, z - 2.75];
        const rivage = 1.34 + (bruit(X / 40, 9, 2) - 0.5) * 0.2 + (dx / 260) ** 2;
        if (dz > rivage && z < 8.5) {
          if (dz < rivage + 0.05) return { c: [246, 250, 255] };
          if (dz < rivage + 0.13) return { c: mouille };
          return { c: allee(X, z) ?? (bruit(X / 15, (z * plan) / 9, 3) > 0.62 ? sable2 : sable) };
        }
        if (z > 1.72 && dz <= rivage && Math.abs(dx) < 27) {
          const p = (z * plan) / 9;
          return { c: Math.abs(dx) > 23 || p % 1 < 0.16 ? bois2 : bruit(Math.floor(p), 1, 6) > 0.5 ? bois : bois3 };
        }
        const bord = 0.56 + (bruit(X / 60, 3, 2) - 0.5) * 0.035;
        if (f > bord + 0.035) return { c: bruit(X / 15, (z * plan) / 9, 3) > 0.62 ? sable2 : sable };
        if (f > bord + 0.012) return { c: mouille };
        if (f > bord) return { c: [246, 250, 255] };
        const v = bruit(X / (26 * Math.min(3, z * 0.4 + 0.5)), z * 9, 4);
        const c = v > 0.72 ? clair : v < 0.32 ? fond : eau;
        // Au loin, l'eau prend la couleur du ciel.
        return { c: mix(c, ciel, Math.min(0.75, (z - 1.6) * 0.07)), l: Math.min(0.55, z * 0.03) };
      };
    },
  },
  // 都 La capitale
  {
    ja: '都',
    lointains: (k, a, r) => {
      const l = collines(k, a, r, BLEU, 0.85);
      // Les toits de la ville, par milliers, au pied des collines.
      const pts = crete(r, 256, 0.9);
      l.push(
        montagnes(k, a, r, {
          f: 0.13,
          haut: 26,
          rudesse: 0.9,
          couleur: hex('#5f6b86'),
          neige: a.hiver ? 0.5 : 0,
          profil: (x) => 0.32 + 0.4 * pts[Math.abs(Math.floor(x / 9)) % 256] + (Math.abs(((x + 9000) % 18) - 9) / 9) * 0.22,
        }),
      );
      return l;
    },
    entree: { X: -36, d: 3.3 },
    rue: RUES[4],
    promenade: [0.52, 0.88],
    places: (_a, r, large) => [
      ...[-500, -380, 260, 380, 500].map((X) => ({
        m: maison({ l: 110 + Math.floor(r() * 3) * 14, h: 50, etage: r() < 0.5, n: 4 }),
        X: X + r() * 20,
        f: 0.3 + r() * 0.03,
        cap: X < 0 ? 0.4 : -0.4,
        lampe: [110, '#ff9a4a'] as [number, string],
        ombre: 76,
      })),
      { m: pagode(350), X: 190, f: 0.38, id: 'pagode', lampe: [170, '#ff9a4a'], ombre: 90 },
      {
        m: maison({ etage: true, l: 132, h: 54, n: 5 }),
        X: -196,
        f: 0.48,
        cap: 0.5,
        id: 'maison',
        perchoir: [139, 40],
        lampe: [150, '#ff9a4a'],
        ombre: 92,
      },
      { m: maison({ etage: true, l: 126, h: 54, n: 4 }), X: 356, f: 0.5, cap: -0.55, lampe: [150, '#ff9a4a'], ombre: 92 },
      { id: 'pont', m: pont(), X: -36, f: 0.42, cap: 1.571, ombre: 0 },
      { m: porte(225), X: -36, f: 0.33, lampe: [120, '#ff8a4a'], foyer: [0, 126, 60], ombre: 60 },
      { m: clocher(), X: 232, f: 0.6, cap: -0.3, id: 'cloche', ombre: 60 },
      { foyer: [0, 56, 70], m: etal(), X: -118, f: 0.66, cap: 0.25, id: 'etal', lampe: [130, '#ff9a4a'], ombre: 56 },
      { m: arbre(180), X: -300, f: 0.66, id: 'arbre', ombre: 34 },
      { m: tas(), X: 118, f: 0.8, id: 'tas', ombre: 34 },
      ...lisiere(r, large, 520, 0.44, 150, () => maison({ l: 120, h: 50, etage: r() < 0.6 })),
    ],
    terrain: (a) => {
      const p = pre(a);
      const c = chemin(a, (z) => Math.max(-36, -20 - 16 * (z - 1)), 70, true);
      const eau = a.nuit ? hex('#4d6da8') : hex('#6fa9b8');
      return (X, _f, z) => {
        // Le canal passe sous le pont.
        const d = z - 2.42 - Math.sin(X / 160) * 0.06;
        if (Math.abs(d) < 0.16) return { c: bruit(X / 22, z * 20, 4) > 0.66 ? mix(eau, [255, 255, 255], 0.4) : eau, l: 0.3 };
        if (Math.abs(d) < 0.2) return { c: hex('#8d8c94') };
        return { c: c(X, z) ?? p(X, z) };
      };
    },
  },
];
