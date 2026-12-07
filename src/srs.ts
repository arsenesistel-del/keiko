// Répétition espacée de Keiko, séparée d'Anki : une carte FSRS par exercice et par canal
// (écrit au clavier maintenant, oral avec le micro en séance 3).
// - Pas d'étapes d'apprentissage dans la journée : un raté revient 3 à 5 cartes plus loin
//   dans la séance (géré par la séance), puis le lendemain selon FSRS.
// - Un raté ne compte qu'une fois par jour.
// - La journée commence à 4 h : une carte est due si son jour d'échéance est passé.

import { createEmptyCard, fsrs, generatorParameters, Rating, type Card } from 'ts-fsrs';
import { cleJour } from './temps';

export type Canal = 'ecrit' | 'oral';
export type Resultat = 'juste' | 'aide' | 'faux';

/** Carte FSRS telle qu'on la garde (dates en texte). */
export interface CarteFsrs extends Omit<Card, 'due' | 'last_review'> {
  due: string;
  last_review?: string;
}

export interface EtatCarte {
  fsrs: CarteFsrs;
  /** Dernier résultat, qui décide de la forme suivante. */
  dernier?: Resultat;
  /** Jour du dernier raté compté. */
  rateLe?: string;
  /** Jours où la carte a été réussie du premier coup, sans indice (pour les paliers). */
  nets?: string[];
  /** Seulement pour la clé « saut:<kata> » : paliers sautés au placement. */
  saut?: number;
}

const planificateur = fsrs(generatorParameters({ enable_short_term: false, enable_fuzz: true }));

export const cle = (id: string, canal: Canal) => `${id}:${canal}`;

function versCard(c: CarteFsrs): Card {
  return { ...c, due: new Date(c.due), last_review: c.last_review ? new Date(c.last_review) : undefined };
}
function depuisCard(c: Card): CarteFsrs {
  const { due, last_review, ...reste } = c;
  return { ...reste, due: due.toISOString(), last_review: last_review?.toISOString() };
}

const NOTE: Record<Resultat, Rating.Again | Rating.Hard | Rating.Good> = {
  juste: Rating.Good,
  aide: Rating.Hard,
  faux: Rating.Again,
};

/** Applique un résultat à une carte. Un deuxième raté le même jour ne change rien. */
export function noter(etat: EtatCarte | undefined, resultat: Resultat, maintenant: Date): EtatCarte {
  const jour = cleJour(maintenant);
  if (etat && resultat === 'faux' && etat.rateLe === jour) return { ...etat, dernier: 'faux' };
  const avant = etat ? versCard(etat.fsrs) : createEmptyCard(maintenant);
  const { card } = planificateur.next(avant, maintenant, NOTE[resultat]);
  const nets = etat?.nets ?? [];
  return {
    fsrs: depuisCard(card),
    dernier: resultat,
    rateLe: resultat === 'faux' ? jour : etat?.rateLe,
    nets: resultat === 'juste' && !nets.includes(jour) ? [...nets, jour] : nets,
  };
}

export function estDue(etat: EtatCarte, maintenant: Date): boolean {
  return cleJour(new Date(etat.fsrs.due)) <= cleJour(maintenant);
}

/** Petit mélange stable (même ordre d'un jour à l'autre pour les nouvelles). */
export function hache(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Taille d'une séance, et minimum du jour pour l'anneau. */
export const TAILLE_SEANCE = 10;
/** Où remettre une carte ratée dans la file : 3 à 5 cartes plus loin (ou à la fin). */
export function placeDuRate(longueurRestante: number, hasard = Math.random()): number {
  const ecart = 3 + Math.floor(hasard * 3);
  return Math.min(ecart, longueurRestante);
}
