// La leçon du jour : une séance calibrée, numérotée, qui se ferme pour de bon. Une fois faite,
// l'accueil le dit (完), et tout ce qu'on refait le même jour est du bonus, compté à part.
// Les jours d'avant cette règle comptent comme leçons s'ils avaient une séance complète.

import { type Journee } from './journal';
import { TAILLE_SEANCE } from './srs';
import { cleJour } from './temps';

export type Duree = 'courte' | 'normale' | 'longue';

/** neufsMin : les places gardées au neuf quand les révisions débordent, pour qu'on avance toujours. */
export const DUREES: Record<Duree, { taille: number; nouveaux: number; neufsMin: number; nom: string; dit: string }> = {
  courte: { taille: 10, nouveaux: 8, neufsMin: 3, nom: 'Courte', dit: 'environ 9 min' },
  normale: { taille: 16, nouveaux: 12, neufsMin: 4, nom: 'Normale', dit: 'environ 14 min' },
  longue: { taille: 24, nouveaux: 18, neufsMin: 6, nom: 'Longue', dit: 'environ 21 min' },
};

const CLE = 'keiko.duree';

export function dureeChoisie(): Duree {
  try {
    const v = localStorage.getItem(CLE);
    return v === 'courte' || v === 'longue' ? v : 'normale';
  } catch {
    return 'normale';
  }
}

export const choisirDuree = (d: Duree) => localStorage.setItem(CLE, d);

/** Avant ce jour, une journée avec une séance complète compte comme une leçon faite. */
export const DEBUT_LECONS = '2026-12-15';

/** Leçon finie, dont la marque a pu être effacée par une synchro (bogue corrigé le 27/12). */
const LECONS_RATTRAPEES = new Set(['2026-12-27']);

export function leconFaite(j: Journee | undefined, jour: string): boolean {
  if (!j) return false;
  if (j.lecon) return true;
  return (jour < DEBUT_LECONS || LECONS_RATTRAPEES.has(jour)) && j.cartes >= TAILLE_SEANCE;
}

/** Leçons faites avant ce jour (exclu). */
export function leconsAvant(journal: Record<string, Journee>, jour: string): number {
  return Object.entries(journal).filter(([k, j]) => k < jour && leconFaite(j, k)).length;
}

export const leconsFaites = (journal: Record<string, Journee>) => Object.entries(journal).filter(([k, j]) => leconFaite(j, k)).length;

/** Le numéro de la leçon du jour : celle qu'on va faire, ou celle qu'on a faite aujourd'hui. */
export const numeroLecon = (journal: Record<string, Journee>, maintenant: Date) => leconsAvant(journal, cleJour(maintenant)) + 1;

/** 第12課 */
export const leconJa = (n: number) => `第${n}課`;
