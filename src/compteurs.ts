// Ce qui s'accumule et ne redescend jamais.

import { CATALOGUE } from './kata/catalogue';
import { etatKata, estCommence } from './kata/moteur';
import type { Donnees } from './stockage';

export function compteurs(d: Donnees) {
  const etats = CATALOGUE.map((k) => etatKata(k, d.cartes));
  const nets = (fin: string) => Object.entries(d.cartes).filter(([k, e]) => k.startsWith('kata:') && k.endsWith(fin) && e.nets?.length).length;
  const ecritsKata = nets(':ecrit');
  return {
    /** Phrases d'Anki importées. */
    lit: d.phrases.length,
    /** Phrases produites au clavier, justes et sans indice. */
    ecrit: ecritsKata + d.ecrites.length,
    /** Phrases dites au micro, justes et sans indice. */
    dit: nets(':oral'),
    /** Paliers de kata acquis, au total. */
    paliers: etats.reduce((n, e) => n + e.acquis, 0),
    commences: etats.filter(estCommence).length,
    kata: CATALOGUE.length,
  };
}
