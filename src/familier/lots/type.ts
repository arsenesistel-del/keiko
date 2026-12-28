// Ce qui se gagne au ガチャ : la rareté, comme sur la carte d'un restaurant de sushis (並, 上, 特上),
// puis 極, au-delà. Rien de tout cela ne se gagne autrement, et rien de ce qui se gagne par
// l'effort (paliers, jours, rang) ne sort de la machine.

export type Rarete = 1 | 2 | 3 | 4;

/** Le genre d'un lot : pelage, accessoire, traînée, décor, silhouette (姿), aura (後光), technique (技). */
export type Genre = 'p' | 'a' | 't' | 'd' | 's' | 'o' | 'w';

/** Ce que tous les lots ont en commun. */
export interface EnMachine {
  rarete: Rarete;
  /** Son code dans la machine et dans l'album (« p:goma »). */
  lot: string;
  /** Sa lecture : le nom se dit à voix haute quand la capsule s'ouvre. */
  lu: string;
  condition: string;
  cle: 'jours';
  seuil: number;
}

/** Complète un lot : jamais débloqué par un compteur, seulement par la machine. */
export const enMachine = <T extends { id: string; rarete: Rarete; lu: string }>(genre: Genre, xs: T[]): (T & EnMachine)[] =>
  xs.map((x) => ({ ...x, lot: `${genre}:${x.id}`, condition: 'Une capsule du ガチャ', cle: 'jours' as const, seuil: Infinity }));
