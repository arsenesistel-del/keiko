// La séance en cours, gardée sur l'appareil : on peut quitter à 8 / 16, faire une pause, et
// reprendre au même exercice, avec le même contenu, tant que la journée n'a pas changé (4 h).
// Le compte affiché ne grossit pas avec les reprises : une faute revient « en retour », hors total.

import { kataParId, type Kata } from './kata/catalogue';
import { EXERCICES, type Item } from './kata/moteur';
import { cleJour } from './temps';

const CLE = 'keiko.seance';

export interface Bilan {
  exercices: number;
  justes: number;
  reflexes: number;
}

export interface SeanceSauvee {
  jour: string;
  /** '' pour la séance du jour, sinon le kata (ou 'saga') demandé depuis sa page. */
  focus: string;
  file: Item[];
  i: number;
  bilan: Bilan;
  gagnes: { kata: Kata; palier: number }[];
  serie: number;
  meilleure: number;
  forceAvant: number;
  /** Une séance de bonus, après la leçon du jour. */
  bonus?: boolean;
}

/** Les kata et exercices relus retrouvent leurs objets d'origine (le moteur compare par identité). */
const kataDe = (k: Kata): Kata => (k.etiquette ? k : (kataParId.get(k.id) ?? k));

function rehydrater(it: Item): Item {
  if (it.type === 'intro') return { ...it, kata: kataDe(it.kata) };
  if (it.type !== 'ex') return it;
  const connu = EXERCICES.get(it.ex.id);
  if (connu) return { ...it, ex: connu };
  const ex = { ...it.ex, kata: kataDe(it.ex.kata) };
  EXERCICES.set(ex.id, ex);
  return { ...it, ex };
}

/** Une étape compte dans le total : tout sauf les présentations et les retours d'une faute. */
export const compte = (it: Item) => it.type !== 'intro' && !(it.type === 'ex' && it.essai === 2);

/** Où on en est : étapes faites, total annoncé (qui ne bouge pas quand une faute revient). */
export function avancee(file: Item[], i: number) {
  const total = file.filter(compte).length;
  const faites = file.slice(0, i).filter(compte).length;
  return { faites, total };
}

/** Toutes les étapes sont passées : ne restent que des fautes à reprendre, la leçon est faite. */
export const etapesFinies = (file: Item[], i: number) => i > 0 && file.some(compte) && !file.slice(i).some(compte);

export function lireSeance(focus = '', maintenant = new Date()): SeanceSauvee | null {
  try {
    const s = JSON.parse(localStorage.getItem(CLE) ?? 'null') as SeanceSauvee | null;
    if (!s || s.jour !== cleJour(maintenant) || s.focus !== focus || !Array.isArray(s.file) || s.i >= s.file.length) return null;
    return { ...s, file: s.file.map(rehydrater), gagnes: (s.gagnes ?? []).map((g) => ({ ...g, kata: kataDe(g.kata) })) };
  } catch {
    return null;
  }
}

export function garderSeance(s: SeanceSauvee) {
  try {
    if (s.i >= s.file.length) localStorage.removeItem(CLE);
    else localStorage.setItem(CLE, JSON.stringify(s));
  } catch {
    /* stockage plein : tant pis, la séance continue */
  }
}

export function oublierSeance() {
  localStorage.removeItem(CLE);
}
