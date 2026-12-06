// Ce qui s'accumule et ne redescend jamais.

import { CATALOGUE } from './kata/catalogue';
import { etatKata, estCommence } from './kata/moteur';
import type { Donnees } from './stockage';

export function compteurs(d: Donnees) {
  const etats = CATALOGUE.map((k) => etatKata(k, d.cartes));
  const ecritsKata = Object.entries(d.cartes).filter(([k, e]) => k.startsWith('kata:') && e.nets?.length).length;
  return {
    /** Phrases d'Anki importées. */
    lit: d.phrases.length,
    /** Phrases produites au clavier, justes et sans indice. */
    ecrit: ecritsKata + d.ecrites.length,
    /** Paliers de kata acquis, au total. */
    paliers: etats.reduce((n, e) => n + e.acquis, 0),
    commences: etats.filter(estCommence).length,
    kata: CATALOGUE.length,
  };
}
