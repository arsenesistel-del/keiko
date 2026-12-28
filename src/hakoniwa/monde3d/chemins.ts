// 箱庭 Où chacun se tient, et par où il passe : la porte, le pont, le tour de l'étang.

import { Vector3 } from 'three';
import type { Lieu } from '../lexique';
import { ETANG, MAISON } from './decor';

/** Un pas à côté du voisin ; le troisième nombre, quand il est là, est la hauteur. */
export type Pas = [number, number, number?][];
export const PAS_ETRE: Pas = [
  [0, 0],
  [0.95, 0.15],
  [-0.95, 0.1],
  [0.45, -0.75],
  [-0.5, -0.7],
  [0.2, 0.95],
  [1.4, -0.7],
];
export const PAS_CHOSE: Pas = [
  [0.62, 0.62],
  [-0.62, 0.66],
  [0.05, 0.95],
  [1.15, 0.45],
  [-1.15, 0.5],
];
/** Sur le rocher ou la boîte, il n'y a qu'une place : les autres restent au pied. */
export const AUTOUR: Partial<Record<Lieu, Pas>> = {
  iwa: [
    [0, 0],
    [1.3, 0.35, 0],
    [0.7, 1.15, 0],
    [0.5, -1.05, 0],
  ],
  'hako-haut': [
    [0, 0],
    [1.05, 0.2, 0],
    [-1.05, 0.3, 0],
  ],
  hako: [
    [0, 0],
    [0.32, 0.05],
    [-0.32, 0.05],
  ],
  'ki-haut': [
    [0, 0],
    [0.75, -0.35, 2.55],
    [-0.5, 0.35, 2.05],
  ],
  hashi: [
    [0, 0],
    [-0.85, 0, 0.5],
    [0.85, 0, 0.5],
  ],
  ike: [
    [0, 0],
    [-0.8, 0.1],
    [0.75, 0.05],
  ],
  toit: [
    [0, 0],
    [1, 0],
    [-1, 0],
  ],
  onsen: [
    [-0.05, 0.05],
    [0.42, 0.2],
    [-0.45, 0.12],
    [0.15, -0.35],
    [1.15, 0.2, 0],
  ],
  torii: [
    [0, 0.1],
    [0.95, 0.35],
    [-0.9, 0.4],
    [0.2, 1.0],
  ],
  'ie-devant': [
    [0, 0],
    [0.95, 0.2],
    [-0.95, 0.15],
    [1.75, 0],
  ],
};
export const CHOSES: Partial<Record<Lieu, Pas>> = {
  ie: [
    [-0.95, 0.15],
    [0.9, 0.55],
    [1.05, -0.4],
    [0.2, 0.85],
  ],
  hako: [
    [0, 0],
    [0.3, 0.1],
    [-0.3, 0.1],
  ],
  'hako-haut': [
    [0, 0],
    [0.35, 0.1],
    [-0.35, 0.1],
  ],
  iwa: [
    [0.35, 0.3],
    [-0.4, 0.3],
    [0, 0.45],
  ],
  hashi: [
    [0.55, 0.1],
    [-0.55, 0.1],
    [1.1, 0.1, 0.4],
  ],
  'ki-haut': [
    [-0.35, 0.35],
    [0.2, 0.4],
  ],
  ike: [
    [-0.5, 0.3],
    [0.5, 0.35],
    [0, -0.4],
  ],
  toit: [
    [0.7, 0.5],
    [-0.7, 0.5],
  ],
  onsen: [
    [0.55, 0.55, 0.05],
    [-0.5, -0.4],
  ],
  torii: [
    [0.72, 0.55],
    [-0.72, 0.6],
    [0, 1],
  ],
};
/** Là où l'on n'entre qu'en sautant. */
export const SAUT = new Set<Lieu>(['ike', 'iwa', 'hako', 'hako-haut', 'ki-haut', 'toit', 'onsen']);

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const PORTE_DEHORS = v(MAISON.x, 0, -0.62);
export const PORTE_DEDANS = v(MAISON.x, 0.24, MAISON.z + MAISON.p / 2 - 0.15);
/** Le pied de ce qu'on escalade, et de ce dans quoi on saute. */
export const PIED: Partial<Record<Lieu, Vector3>> = {
  'ki-haut': v(2.35, 0, -1.3),
  toit: v(-0.75, 0, -1.4),
  ike: v(0.6, 0, 2.1),
  onsen: v(-3.05, 0, 2.35),
};

export const surLEau = (x: number, z: number, marge = 0) => ((x - ETANG.x) / (ETANG.rx + marge)) ** 2 + ((z - ETANG.z) / (ETANG.rz + marge)) ** 2 < 1;
const dansLaMaison = (x: number, z: number) => x > -4.6 && x < -0.95 && z < -1.0 && z > -3.7;

/** Le trajet, point par point : par la porte, par le pont, en évitant l'eau et les murs. */
export function chemin(de: Lieu | null, vers: Lieu, a: Vector3, b: Vector3): Vector3[] {
  const pts: Vector3[] = [];
  if (de === 'ie') pts.push(PORTE_DEDANS, PORTE_DEHORS);
  if (de === 'hashi') pts.push(b.x > 2 && b.z < 0.5 ? v(4.55, 0.05, 0.95) : v(0.45, 0.05, 0.95));
  if (de === 'ike') pts.push(v(0.55, 0, 2.2));
  if (de === 'onsen') pts.push(PIED.onsen!);
  if (de === 'ki-haut') pts.push(PIED['ki-haut']!);
  if (de === 'toit') pts.push(PIED.toit!);
  const fin: Vector3[] = [];
  if (vers === 'ie') fin.push(PORTE_DEHORS, PORTE_DEDANS);
  if (vers === 'hashi') fin.push(a.x > 2 && a.z < 0.6 ? v(4.55, 0.05, 0.95) : v(0.5, 0.05, 0.95));
  if (PIED[vers]) fin.push(PIED[vers]!);
  const p1 = pts[pts.length - 1] ?? a;
  const p2 = fin[0] ?? b;
  const gene = (k: number) => {
    const x = p1.x + (p2.x - p1.x) * k;
    const z = p1.z + (p2.z - p1.z) * k;
    return surLEau(x, z, 0.15) || dansLaMaison(x, z);
  };
  if ([0.2, 0.35, 0.5, 0.65, 0.8].some(gene)) pts.push(v(-0.1, 0, 0.1));
  return [...pts, ...fin, b].map((p) => p.clone());
}
/** Ce qui se passe à l'abri de la pluie. */
export const ABRITE = new Set<Lieu>(['ie', 'hako']);
