// Ce qui fait une silhouette (姿), et de quoi en composer : le renard de base, les formes de queue,
// les moustaches. Les silhouettes elles-mêmes sont dans silhouettes.ts et silhouettes-rares.ts.

import type { Dessin } from './accroches';
import type { Matieres } from './corps';
import { lueur, vers, type Peau, type V3 } from './rendu';

const { sin, PI, max, min, pow } = Math;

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
  /** Le bout des pattes, s'il n'a pas la teinte sombre du pelage. */
  pieds?: (m: Matieres) => number;
  /** Pas de poil : écailles, bois, métal, plumes. */
  lisse?: boolean;
  /** Ce qui est peint sur tout le corps (rayures, taches, plaques), par-dessus le pelage ; -1 : le pelage. */
  robe?: (x: number, y: number, z: number, m: Matieres, tete: boolean) => number;
  /** Deux têtes de plus, de chaque côté. */
  tetes?: boolean;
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
export const forme = (s: Partial<Silhouette>): Silhouette => ({ ...RENARD, ...s });

/** Une queue pleine jusqu'au bout, effilée à la base. */
export const pleine = (u: number) =>
  0.35 + 0.65 * pow(sin(min(1, u * 1.25) * PI * 0.5), 0.9) * (u > 0.86 ? Math.sqrt(max(0, 1 - pow((u - 0.86) / 0.14, 2))) : 1);
/** Une queue fine, égale. */
export const fine = (u: number) => (u > 0.94 ? 0.8 : 1);
/** Un pompon. */
export const pompon = (u: number) => 0.45 + 0.55 * sin(min(1, 0.12 + u * 0.88) * PI);

/** Des moustaches, trois de chaque côté, qui partent vers l'arrière. */
export const moustaches: Dessin = (g, c, os) => {
  g.p = 8;
  const m = lueur('#a89488');
  for (const s of [1, -1]) {
    // Celles de l'autre joue se cachent quand il est de profil.
    if ((os.tete.m[6] * 0.5 + os.tete.m[8] * s) / os.k < 0.35) continue;
    for (let i = -1; i <= 1; i++)
      g.tube([vers(os.tete, 7.4, -3 + i * 0.8, s * 3.4), vers(os.tete, 5.6, -3.2 + i * 2.2 + sin(c.s / 420) * 0.4, s * 14.5)], () => 0.3, m, 0.7);
  }
};
