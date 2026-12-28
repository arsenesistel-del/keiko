// Derrière le portail : dans chaque lieu, une petite rue habitée. On l'aperçoit de l'accueil, on y
// entre en touchant « Commencer », et la leçon s'y passe. X depuis le milieu de la rue, `z` la
// distance (1 : juste devant nous ; plus grand : plus loin).

import type { Ambiance3d } from './moteur';
import type { Place } from './lieux';
import { andon, arbre, autel, barque, cedre, etal, foyer, guirlande, jizo, lanterne, maison, nobori, pagode, pin, potence, rocher } from './objets';

export type PlaceRue = Omit<Place, 'f'> & { z: number };
/** Qui y vit : l'espèce, sa place, et vers où il va (0 : il reste là). */
export type Habitant = [espece: string, X: number, z: number, dir: -1 | 0 | 1];
type Rue = (a: Ambiance3d, r: () => number) => PlaceRue[];

const ORANGE = '#ff9a4a';
/** Une maison au bord de la rue, tournée vers elle. */
const bord = (X: number, z: number, o: Parameters<typeof maison>[0] = {}, cap = 0.72): PlaceRue => ({
  m: maison({ l: 118, h: 54, n: 4, ...o }),
  X: X * 1.12,
  z,
  // Un peu plus hautes que celles du dehors : on est au pied.
  t: 1.28,
  cap: X < 0 ? cap : -cap,
  lampe: [120, ORANGE],
  ombre: 74,
});
/** Une lanterne de rue de chaque côté. */
const lampes = (l: number, ...zs: number[]): PlaceRue[] =>
  zs.flatMap((z, i) =>
    [-1, 1].map((s) => ({
      m: andon((i + (s > 0 ? 1 : 0)) % 2 ? '#34558a' : '#a8362b', true),
      X: s * l,
      z: z + (s > 0 ? 0.12 : 0),
      t: 0.62,
      cap: -s * 0.3,
      foyer: [0, 41, 34] as [number, number, number],
      lampe: [70, '#ffa040'] as [number, string],
      ombre: 14,
    })),
  );
const guirlandes = (l: number, ...zs: number[]): PlaceRue[] => zs.map((z) => ({ m: guirlande(l), X: 0, z, ombre: 0 }));

export const RUES: Rue[] = [
  // 里 La rue du village
  () => [
    bord(-142, 1.08, { etage: true }),
    bord(140, 1.32, { chaume: true, h: 50 }),
    bord(-134, 1.86, { chaume: true, h: 50 }),
    bord(136, 2.2, { etage: true }),
    bord(-132, 2.85, {}),
    bord(130, 3.3, { chaume: true, h: 50 }),
    bord(-126, 4.2, { etage: true }),
    bord(124, 4.9, {}),
    { m: etal(), X: 88, z: 1.72, cap: -0.5, t: 0.9, foyer: [0, 56, 60], lampe: [110, ORANGE], ombre: 48 },
    { m: nobori('#c8402c'), X: -74, z: 1.42, ombre: 5 },
    { m: nobori('#34558a'), X: 62, z: 2.5, ombre: 5 },
    { m: autel(), X: 0, z: 6.6, t: 1.7, foyer: [0, 58, 70], lampe: [130, '#ffb050'], ombre: 60 },
    ...lampes(58, 1.62, 2.5, 3.6),
    ...guirlandes(74, 1.5, 2.65, 4.2),
  ],
  // 杉道 Le hameau sous les cèdres
  (_a, r) => [
    bord(-146, 1.2, { chaume: true, h: 50, l: 126 }),
    bord(144, 1.55, { chaume: true, h: 50 }),
    bord(-138, 2.35, { l: 108 }),
    bord(136, 2.95, { chaume: true, h: 50 }),
    { m: etal(), X: 90, z: 1.1, cap: -0.6, t: 0.85, foyer: [0, 56, 60], lampe: [110, ORANGE], ombre: 44 },
    ...[-1, 1].flatMap((s) =>
      [1.66, 2.3, 3, 4].map((z, i) => ({
        m: lanterne(true),
        X: s * 60,
        z: z + (s > 0 ? 0.2 : 0),
        t: 0.8,
        foyer: [0, 40, 34] as [number, number, number],
        lampe: [80, '#ffb050'] as [number, string],
        ombre: 16,
        cap: i * 0.1,
      })),
    ),
    { m: jizo(), X: -84, z: 1.72, ombre: 14 },
    { m: jizo(), X: -100, z: 1.74, t: 0.8, ombre: 12 },
    { m: autel(), X: 0, z: 5, t: 1.9, foyer: [0, 64, 76], lampe: [140, '#ffb050'], ombre: 70 },
    ...[-1, 1].flatMap((s) => [1.75, 2.6, 3.6].map((z) => ({ m: cedre(330 + Math.floor(r() * 40)), X: s * (236 + r() * 30), z, ombre: 50 }))),
    ...guirlandes(76, 2.5),
  ],
  // 峠 Les auberges du col
  () => [
    bord(-144, 1.12, { etage: true }),
    bord(144, 1.42, { chaume: true, h: 50 }),
    bord(-136, 2.05, { chaume: true, h: 50 }),
    bord(136, 2.5, { etage: true }),
    bord(-130, 3.4, {}),
    { m: foyer(), X: 66, z: 1.62, foyer: [0, 14, 60], lampe: [130, '#ff8a3a'], ombre: 22 },
    { m: pin(190, 1), X: -226, z: 1.6, ombre: 50 },
    { m: pin(180, -1), X: 220, z: 1.95, ombre: 50 },
    { m: nobori('#3f7a5c'), X: -72, z: 1.5, ombre: 5 },
    { m: nobori('#c8402c'), X: 70, z: 2.15, ombre: 5 },
    { m: rocher(50, 26), X: 70, z: 3.4, ombre: 30 },
    ...lampes(58, 1.7, 2.5),
    ...guirlandes(74, 1.75, 3),
  ],
  // 海 Le port des pêcheurs, au bout du ponton
  () => [
    bord(-136, 1.75, { h: 50 }),
    bord(138, 1.95, { chaume: true, h: 50 }),
    bord(-128, 2.6, { chaume: true, h: 50 }),
    bord(130, 2.95, { etage: true }),
    { m: barque(false), X: -104, z: 0.98, cap: 0.7, ombre: 0 },
    { m: barque(false), X: 112, z: 1.16, cap: -0.6, ombre: 0 },
    { m: etal(), X: 82, z: 1.62, cap: -0.5, t: 0.85, foyer: [0, 56, 60], lampe: [110, ORANGE], ombre: 44 },
    { m: potence(), X: -52, z: 1.28, foyer: [10, 60, 44], lampe: [100, '#ff8a4a'], ombre: 0 },
    { m: nobori('#34558a'), X: -72, z: 1.9, ombre: 5 },
    { m: nobori('#c8402c'), X: 64, z: 2.4, ombre: 5 },
    { m: pin(170, 1), X: -200, z: 2.9, ombre: 46 },
    { m: pin(180, -1), X: 206, z: 3.1, ombre: 46 },
    { m: autel(), X: 0, z: 4, t: 1.4, foyer: [0, 48, 60], lampe: [110, '#ffb050'], ombre: 56 },
    ...lampes(54, 2.05, 2.9),
    ...guirlandes(72, 2, 3.1),
  ],
  // 都 La rue marchande
  () => [
    bord(-140, 1, { etage: true, l: 124, n: 5 }),
    bord(142, 1.2, { etage: true }),
    bord(-136, 1.72, { etage: true }),
    bord(136, 1.95, { etage: true, l: 124, n: 5 }),
    bord(-130, 2.55, { etage: true }),
    bord(130, 2.85, { etage: true }),
    bord(-126, 3.6, { etage: true }),
    bord(124, 4, { etage: true }),
    { m: etal(), X: -86, z: 1.42, cap: 0.5, t: 0.85, foyer: [0, 56, 60], lampe: [110, ORANGE], ombre: 44 },
    { m: etal(), X: 86, z: 1.62, cap: -0.5, t: 0.85, foyer: [0, 56, 60], lampe: [110, ORANGE], ombre: 44 },
    { m: pagode(350), X: 0, z: 5.6, t: 1.3, lampe: [180, ORANGE], ombre: 110 },
    { m: nobori('#c8402c'), X: -68, z: 2, ombre: 5 },
    { m: nobori('#d89a2e'), X: 66, z: 2.35, ombre: 5 },
    { m: arbre(150), X: 78, z: 3.4, ombre: 26 },
    ...lampes(58, 1.72, 2.5, 3.2),
    ...guirlandes(76, 1.32, 2.1, 3.1, 4.3),
  ],
];

export const HABITANTS: Habitant[][] = [
  [
    ['marchand', 74, 1.22, 0],
    ['passante', -74, 1.26, 0],
    ['enfant', -56, 1.18, 0],
    ['passant', 40, 2.2, -1],
    ['passante', -30, 3, 1],
  ],
  [
    ['passante', -70, 1.24, 0],
    ['enfant', -52, 1.18, 0],
    ['marchand', 56, 1.3, 0],
    ['cerf', 62, 2.6, 0],
    ['passant', -40, 2.1, 1],
  ],
  [
    ['passant', 76, 1.26, 0],
    ['enfant', 58, 1.2, 0],
    ['passante', -72, 1.24, 0],
    ['marchand', -40, 2.2, 1],
  ],
  [
    ['marchand', 60, 1.72, 0],
    ['enfant', -56, 1.66, 0],
    ['passante', -74, 1.72, 0],
    ['passant', 40, 2.2, -1],
  ],
  [
    ['passante', -74, 1.22, 0],
    ['enfant', -56, 1.16, 0],
    ['marchand', 74, 1.26, 0],
    ['passant', 44, 1.9, -1],
    ['passante', -36, 2.4, 1],
    ['marchand', 30, 3, -1],
  ],
];
