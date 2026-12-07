// 行 Mains libres : une voix pose la question (l'idée en français, ou une question en japonais),
// on répond à voix haute, Keiko juge et redit la bonne phrase. En mode discret, on répond dans
// sa tête : la voix laisse un temps, puis donne la réponse.

import { CATALOGUE } from './kata/catalogue';
import { estCommence, etatKata, exercicesDuKata, type Exercice } from './kata/moteur';
import type { EtatCarte } from './srs';

export type ModeTrajet = 'voix' | 'discret';
export const TAILLE_TRAJET = 10;
/** Secondes laissées pour répondre. */
export const DELAI_REPONSE = { voix: 14, discret: 7 } as const;

/** Paliers 3 (construire) et 4 (répondre) des kata commencés : de vraies phrases à produire. */
export function composerTrajet(cartes: Record<string, EtatCarte>, n = TAILLE_TRAJET, hasard: () => number = Math.random): Exercice[] {
  const commences = CATALOGUE.filter((k) => estCommence(etatKata(k, cartes)));
  const kata = commences.length ? commences : CATALOGUE.slice(0, 4);
  const pool = kata.flatMap((k) => exercicesDuKata(k).filter((e) => e.palier === 3 || e.palier === 4));
  const r = [...pool];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  // Pas deux fois de suite le même kata quand c'est possible.
  const res: Exercice[] = [];
  while (res.length < n && r.length) {
    const i = r.findIndex((e) => e.kata !== res[res.length - 1]?.kata);
    res.push(r.splice(i < 0 ? 0 : i, 1)[0]);
  }
  return res;
}

/** Ce que la voix dit pour poser la question : [texte, langue]. */
export function consigneDite(e: Exercice): [string, 'ja-JP' | 'fr-FR'][] {
  if (e.palier === 4) return [[e.base ?? '', 'ja-JP'], [e.consigne ?? '', 'fr-FR']];
  return [[e.fr, 'fr-FR']];
}
