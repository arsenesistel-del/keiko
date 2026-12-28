// 箱庭 Ce qui pousse dans le jardin quand un chapitre est fini. L'ordre des chapitres ne compte pas.

export type Pousse = 'carillon' | 'chemin' | 'cerisier' | 'carpes' | 'cascade' | 'bambou' | 'guirlande' | 'bougies' | 'gardiens';

/** Par chapitre : ce qu'il fait apparaître, et comment on l'annonce. */
export const POUSSES: Record<string, { id: Pousse; ja: string; fr: string }> = {
  te: {
    id: 'carillon',
    ja: '風鈴[ふうりん]',
    fr: 'Un carillon de verre sous le toit',
  },
  particules: { id: 'chemin', ja: '灯[あか]りの道[みち]', fr: 'De petites lanternes le long du chemin' },
  pot: { id: 'cerisier', ja: '桜[さくら]の木[き]', fr: 'Un cerisier près de la maison' },
  hoshii: { id: 'carpes', ja: 'こいのぼり', fr: 'Des carpes qui nagent au vent' },
  ba: { id: 'cascade', ja: '滝[たき]', fr: 'Une cascade dans l’étang' },
  hazu: { id: 'bambou', ja: '竹[たけ]とししおどし', fr: 'Des bambous, et celui qui bascule' },
  paires: { id: 'guirlande', ja: '提灯[ちょうちん]', fr: 'Une guirlande de lanternes' },
  nuit: { id: 'bougies', ja: '灯籠流[とうろうなが]し', fr: 'Des lumières sur l’eau' },
  finale: { id: 'gardiens', ja: 'お稲荷[いなり]さん', fr: 'Les deux renards de pierre du sanctuaire' },
};
/** Ce qui a poussé jusqu'ici : un chapitre fini, une chose de plus au jardin, pour toujours. */
export const poussesDe = (finis: (chapitre: string) => boolean): Set<Pousse> =>
  new Set(Object.entries(POUSSES).flatMap(([c, p]) => (finis(c) ? [p.id] : [])));
export const TOUTES_POUSSES = Object.values(POUSSES).map((p) => p.id);
