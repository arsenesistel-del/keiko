// La lecture en kana d'un texte japonais (kuromoji) : pour juger ce que dit le micro, que
// Chrome écrit avec ses propres kanji, et pour diagnostiquer une réponse tapée en kanji.
// Le dictionnaire (12 Mo) se charge à la demande, puis reste en cache hors ligne.

import type { IpadicFeatures, Tokenizer } from 'kuromoji';
import { versHiragana } from './kana';

export type Lecteur = (texte: string) => string;

/** Lecture en hiragana : chaque mot par sa lecture, sinon tel qu'écrit. */
export function lecteurDe(t: Tokenizer<IpadicFeatures>): Lecteur {
  return (texte) =>
    versHiragana(
      t
        .tokenize(texte.normalize('NFKC'))
        .map((m) => (m.reading && m.reading !== '*' ? m.reading : m.surface_form))
        .join(''),
    );
}

let chargement: Promise<Lecteur> | null = null;
let pret: Lecteur | null = null;

/** Charge le dictionnaire (une seule fois). */
export function chargerLecteur(dicPath = `${import.meta.env.BASE_URL}dict/`): Promise<Lecteur> {
  // La version déjà empaquetée pour le navigateur (celle de src/ appelle path.join).
  chargement ??= import('kuromoji/build/kuromoji.js').then(
    (k) =>
      new Promise<Lecteur>((ok, ko) =>
        ((k as { default?: typeof import('kuromoji') }).default ?? (k as unknown as typeof import('kuromoji'))).builder({ dicPath }).build((err, t) => {
          if (err) {
            chargement = null;
            return ko(err);
          }
          pret = lecteurDe(t);
          ok(pret);
        }),
      ),
  );
  return chargement;
}

/** Le lecteur s'il est déjà chargé. */
export const lecteur = () => pret;
