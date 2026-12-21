// 乱取り : comme au dojo, le combat libre après les formes. Une phrase qu'il a déjà réussie avec
// la structure annoncée revient sans l'annoncer : à lui de trouver laquelle sert. C'est le pas
// entre « je sais faire cet exercice » et « ça sort en parlant ». La dose grandit avec la voie.

import { CATALOGUE, type Kata } from './kata/catalogue';
import { cleExercice, etatKata, exercicesDuKata, NETS_POUR_OUVRIR, type Exercice } from './kata/moteur';
import { hache, type Canal, type EtatCarte } from './srs';
import { cleJour } from './temps';

export const KATA_RANDORI: Kata = {
  id: 'randori',
  ja: '乱取り',
  famille: 'nuancer',
  sens: 'Trouver soi-même la structure, sans qu’elle soit annoncée',
  jointures: [],
  exemple: ['', ''],
  cherche: [],
  p1: [],
  p2: [],
  etiquette: '乱取り',
};

const versRandori = (e: Exercice): Exercice => ({ ...e, id: `randori.${e.id}`, kata: KATA_RANDORI });

/** Toutes les phrases à construire du catalogue, sans leur structure : le moteur les retrouve pour les révisions. */
export const EXERCICES_RANDORI = CATALOGUE.flatMap((k) =>
  exercicesDuKata(k)
    .filter((e) => e.palier === 3)
    .map(versRandori),
);

const nets = (id: string, cartes: Record<string, EtatCarte>) => [
  ...(cartes[cleExercice(id, 'ecrit')]?.nets ?? []),
  ...(cartes[cleExercice(id, 'oral')]?.nets ?? []),
];

/**
 * Les phrases du jour : déjà réussies avant aujourd'hui avec la structure annoncée, sur un kata
 * dont les béquilles sont tombées, une seule par kata. L'ordre change chaque jour.
 */
export function exercicesRandori(cartes: Record<string, EtatCarte>, n: number, canal: Canal, maintenant: Date): Exercice[] {
  if (n <= 0) return [];
  const jour = cleJour(maintenant);
  const res: Exercice[] = [];
  for (const k of CATALOGUE) {
    if (etatKata(k, cartes).nets[3] < NETS_POUR_OUVRIR) continue;
    const e = exercicesDuKata(k).find(
      (x) => x.palier === 3 && nets(x.id, cartes).some((j) => j < jour) && !cartes[cleExercice(`randori.${x.id}`, canal)],
    );
    if (e) res.push(versRandori(e));
  }
  return res.sort((a, b) => hache(a.id + jour) - hache(b.id + jour)).slice(0, n);
}
