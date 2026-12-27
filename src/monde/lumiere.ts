// L'heure, la saison et le temps qu'il fait : ce qui colore le monde. Rien n'est tiré au sort à
// chaque ouverture : un même jour garde son ciel du matin au soir.

import { hache } from '../srs';
import { cleJour, type Ambiance } from '../temps';

export type Rvb = [number, number, number];
export const hex = (h: string): Rvb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rvb;
export const mix = (a: Rvb, b: Rvb, k: number): Rvb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** ABGR, comme ImageData. */
export const paquet = (c: Rvb, a = 255) => ((a << 24) | (borne(c[2]) << 16) | (borne(c[1]) << 8) | borne(c[0])) >>> 0;
const borne = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);
export const css = (c: Rvb, a = 1) => `rgba(${borne(c[0])},${borne(c[1])},${borne(c[2])},${a})`;

export type Saison = 'hiver' | 'printemps' | 'ete' | 'automne';
export const saisonDu = (d: Date): Saison =>
  (['hiver', 'hiver', 'printemps', 'printemps', 'printemps', 'ete', 'ete', 'ete', 'automne', 'automne', 'automne', 'hiver'] as const)[d.getMonth()];

/** Phase de la lune, de 0 (nouvelle) à 1, 0,5 étant la pleine lune. */
export const phaseLune = (d: Date) => (((((+d - Date.UTC(2000, 0, 6, 18, 14)) / 86400_000) % 29.530588) + 29.530588) % 29.530588) / 29.530588;

/** Un tirage qui rejoue toujours la même suite. */
export function graine(n: number) {
  let s = n >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Lumiere {
  /** Le ciel, du haut vers l'horizon. */
  ciel: Rvb[];
  /** La brume : la couleur vers laquelle tout s'efface au loin. */
  brume: Rvb;
  /** Ce que la lumière laisse des couleurs. */
  ambiant: Rvb;
  astre: Rvb;
  nuit: boolean;
  /** La lumière rase du matin et du soir allonge les ombres. */
  ombre: number;
}
const L = (ciel: string[], brume: string, ambiant: Rvb, astre: string, ombre: number, nuit = false): Lumiere => ({
  ciel: ciel.map(hex),
  brume: hex(brume),
  ambiant,
  astre: hex(astre),
  ombre,
  nuit,
});
const LUMIERES = {
  aube: L(['#d3dce6', '#e9dfe0', '#f8d8c4', '#fbc3a2'], '#f6dccb', [1.02, 0.93, 0.9], '#e2583a', 0.9),
  jour: L(['#bcd6e2', '#d3e4e4', '#eaeee2', '#f8f0dc'], '#e6ebe2', [1, 1, 1], '#d8442c', 0.5),
  dore: L(['#d5dcd8', '#f0dfbf', '#f8cf9a', '#f4ae78'], '#f3d2a6', [1.05, 0.93, 0.8], '#de4a2a', 1),
  crepuscule: L(['#17172b', '#3a2440', '#7d3440', '#d0593a'], '#4a2c3e', [0.62, 0.47, 0.56], '#f4a070', 0.9, true),
  nuit: L(['#080a16', '#0f1226', '#1b1a36', '#2f2442'], '#1d1c34', [0.36, 0.4, 0.62], '#f6ecd2', 0.35, true),
};

/** La lumière du moment, dans les limites de l'ambiance choisie : claire le jour, sombre le soir. */
export function lumiere(ambiance: Ambiance, h: number): Lumiere {
  if (ambiance === 'soir') return (h >= 17 && h < 19.5) || (h >= 5.5 && h < 8) ? LUMIERES.crepuscule : LUMIERES.nuit;
  if (h < 9) return LUMIERES.aube;
  return h >= 15.5 ? LUMIERES.dore : LUMIERES.jour;
}

/** Le temps du jour. */
export interface Meteo {
  /** Ce qui tombe : 0 rien, 1 beaucoup. */
  chute: number;
  pluie: boolean;
  vent: number;
  brume: number;
  mot: string;
}
export function meteoDu(d: Date, force?: string | null): Meteo {
  const s = saisonDu(d);
  const r = graine(hache(`ciel ${cleJour(d)}`));
  const k = r();
  const vent = 0.25 + r() * 0.5;
  const genre = force ?? (k < 0.42 ? 'clair' : k < 0.72 ? 'chute' : k < 0.86 ? 'vent' : 'brume');
  // L'été, ce qui tombe est la pluie ; au printemps et à l'automne, des pétales et des feuilles, ou la pluie.
  const pluie = genre === 'pluie' || (genre === 'chute' && (s === 'ete' || r() < 0.3) && s !== 'hiver');
  if (genre === 'chute' || genre === 'pluie')
    return { chute: 1, pluie, vent, brume: 0.35, mot: pluie ? '雨' : s === 'hiver' ? '雪' : s === 'printemps' ? '花吹雪' : '落ち葉' };
  if (genre === 'vent') return { chute: 0.6, pluie: false, vent: 1.25, brume: 0.1, mot: '風' };
  if (genre === 'brume') return { chute: 0.25, pluie: false, vent: 0.15, brume: 1, mot: '霧' };
  return { chute: 0.3, pluie: false, vent, brume: 0.15, mot: '晴れ' };
}
