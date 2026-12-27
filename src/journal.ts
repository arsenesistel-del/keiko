// Le journal : une ligne par journée de pratique. Rien ne redescend jamais :
// rater un jour ne fait perdre que ce jour.

import { TAILLE_SEANCE } from './srs';
import { cleJour } from './temps';

export interface Journee {
  anki?: boolean;
  saga?: boolean;
  /** En plus, pour la trace : une vidéo écoutée, un texte lu (Seidoku, article…). */
  video?: boolean;
  texte?: boolean;
  /** Cartes Keiko répondues (premier essai seulement). */
  cartes: number;
  justes: number;
  nouvelles: number;
  /** Caractères japonais tapés. */
  caracteres: number;
  /** Exercices faits au micro. */
  dites?: number;
  /** Dictées faites, et justes au mot près. */
  dictees?: number;
  dicteesJustes?: number;
  /** Rounds de 組手 faits. */
  kumite?: number;
  /** La leçon du jour est faite (完) : ce qui suit est du bonus. */
  lecon?: boolean;
  /** Étapes de la leçon du jour, comptées comme pendant la leçon (une rafale vaut une étape). */
  leconEtapes?: number;
  /** Exercices faits en bonus, après la leçon. */
  bonus?: number;
  /** L'espagnol, à part : sa leçon, ses exercices. */
  es?: JourneeEs;
  /** 瞬間作文 Phrases dites en rafale, justes, justes commencées en moins de 3 s, et temps avant de parler (ms). */
  rafales?: number;
  rafalesJustes?: number;
  rafalesReflexes?: number;
  rafaleTemps?: number[];
  /** 活用 Formes dites à l'échauffement, justes, et justes commencées en moins de 3 s. */
  formes?: number;
  formesJustes?: number;
  formesReflexes?: number;
  /** 決まり Questions de règles dites (règle du jour et rappels), et justes. */
  regles?: number;
  reglesJustes?: number;
  /** 先生の言葉 Phrases de Riho redites de mémoire, et justes. */
  redites?: number;
  reditesJustes?: number;
  /** 箱庭 Scènes jouées, et dites sans voir la phrase. */
  scenes?: number;
  scenesJustes?: number;
  /** 覚え書き Fiches mémo relues pendant la leçon, et celles sues du premier coup. */
  fiches?: number;
  fichesSues?: number;
  /** 4・3・2 faits ; vitesse du 3e tour (kana/min, le meilleur du jour) et sa part de français (0 à 1). */
  recits?: number;
  recitDebit?: number;
  recitFrancais?: number;
  /** Temps avant de commencer à répondre (ms), réponses justes. */
  reactions?: number[];
}

export interface JourneeEs {
  cartes: number;
  justes: number;
  nouvelles: number;
  dites?: number;
  lecon?: boolean;
  bonus?: number;
}

export const journeeVide = (): Journee => ({ cartes: 0, justes: 0, nouvelles: 0, caracteres: 0 });

/** Le minimum de Keiko pour l'anneau : une séance. */
export const MINIMUM_KEIKO = TAILLE_SEANCE;

export function anneau(j: Journee | undefined) {
  // Un round de 組手, c'est une vraie séance d'oral : il remplit la part de Keiko.
  const keiko = j?.kumite || j?.lecon || j?.recits ? 1 : Math.min(1, (j?.cartes ?? 0) / MINIMUM_KEIKO);
  return { anki: !!j?.anki, saga: !!j?.saga, keiko, complet: !!j?.anki && !!j?.saga && keiko >= 1 };
}

export const estPratique = (j: Journee | undefined) =>
  !!j && (j.cartes > 0 || (j.es?.cartes ?? 0) > 0 || !!j.kumite || !!j.recits || !!j.anki || !!j.saga || !!j.video || !!j.texte);

export function totaux(journal: Record<string, Journee>) {
  const jours = Object.values(journal);
  return {
    jours: jours.filter(estPratique).length,
    cartes: jours.reduce((n, j) => n + j.cartes, 0),
    caracteres: jours.reduce((n, j) => n + j.caracteres, 0),
  };
}

const LETTRES = ['月', '火', '水', '木', '金', '土', '日'];

/** La semaine en cours, du lundi au dimanche, avec les jours pratiqués. */
export function semaine(journal: Record<string, Journee>, maintenant: Date) {
  const [a, m, j] = cleJour(maintenant).split('-').map(Number);
  const aujourdhui = new Date(a, m - 1, j, 12);
  const decalage = (aujourdhui.getDay() + 6) % 7; // lundi = 0
  return LETTRES.map((lettre, i) => {
    const d = new Date(a, m - 1, j - decalage + i, 12);
    const k = cleJour(d);
    return { cle: k, lettre, pratique: estPratique(journal[k]), aujourdhui: i === decalage, futur: i > decalage };
  });
}

/** Objectif : 5 jours sur 7. */
export const OBJECTIF_SEMAINE = 5;

/** La semaine type d'Arsène (DESIGN.md, section 4), indexée par getDay(). */
export const SEMAINE_TYPE = [
  'Anki, Saga, Seidoku',
  'Anki, Saga, vidéo',
  'Anki, Saga · jour creux',
  'Anki, Saga, Seidoku',
  'Anki, Saga, vidéo',
  'Anki, Saga si l’énergie · jour léger',
  'Cours avec Riho, ou jour creux',
];
