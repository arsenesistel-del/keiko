// 聞 Les dictées : des phrases que Keiko lit, qu'on tape comme on les entend. Elles viennent
// des kata commencés, des phrases d'Anki et de l'article de Riho : du connu, à reconnaître à l'oreille.

import type { Phrase } from './anki/notes';
import { difference, normaliser, type Morceau } from './kana';
import { CATALOGUE } from './kata/catalogue';
import { estCommence, etatKata, exercicesDuKata } from './kata/moteur';
import type { SuiviArticle } from './riho';
import { phrasesDe } from './riho';
import type { EtatCarte } from './srs';

export interface PhraseDictee {
  ja: string;
  fr?: string;
  /** D'où elle vient : 型 kata, 暗 Anki, 読 Riho. */
  source: '型' | '暗' | '読' | '聞';
  /** Lecture en kana si on la connaît (sinon kuromoji). */
  kana?: string;
}

export const TAILLE_DICTEE = 8;

const longueurOk = (s: string) => {
  const n = [...s].length;
  return n >= 6 && n <= 40;
};

function melanger<T>(t: T[], hasard: () => number): T[] {
  const r = [...t];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** Les phrases des kata : l'exemple, et les phrases entières des paliers 1 et 3. */
export function phrasesDesKata(cartes: Record<string, EtatCarte>): PhraseDictee[] {
  const commences = CATALOGUE.filter((k) => estCommence(etatKata(k, cartes)));
  const kata = commences.length ? commences : CATALOGUE.slice(0, 4);
  return kata.flatMap((k) => [
    { ja: k.exemple[0], fr: k.exemple[1], source: '型' as const },
    ...exercicesDuKata(k)
      .filter((e) => e.palier === 1 || e.palier === 3)
      .map((e) => ({
        ja: e.palier === 1 ? `${e.avant ?? ''}${e.reponses[0].ja}${e.apres ?? ''}` : e.reponses[0].ja,
        fr: e.fr,
        source: '型' as const,
      })),
  ]);
}

export const phrasesAnki = (phrases: Phrase[]): PhraseDictee[] =>
  phrases.map((p) => ({ ja: p.segments.map((s) => s.ja).join(''), fr: p.fr, kana: p.kana, source: '暗' as const }));

export const phrasesRiho = (riho: SuiviArticle[]): PhraseDictee[] =>
  riho.flatMap((s) => [
    ...s.article.phrases_cles.map((p) => ({ ja: p.ja, fr: p.fr, source: '読' as const })),
    ...s.article.paragraphes.flatMap(phrasesDe).map((ja) => ({ ja, source: '読' as const })),
  ]);

/** Une dictée : à peu près moitié kata, puis Anki et Riho, sans doublon, de longueur raisonnable. */
export function composerDictee(
  sources: { kata: PhraseDictee[]; anki: PhraseDictee[]; riho: PhraseDictee[] },
  n = TAILLE_DICTEE,
  hasard: () => number = Math.random,
): PhraseDictee[] {
  const parts = { kata: Math.ceil(n / 2), anki: Math.floor(n / 4), riho: n - Math.ceil(n / 2) - Math.floor(n / 4) };
  const vues = new Set<string>();
  const pris: PhraseDictee[] = [];
  const prendre = (t: PhraseDictee[], combien: number) => {
    for (const p of melanger(t.filter((x) => longueurOk(x.ja)), hasard)) {
      if (combien <= 0) break;
      const cle = sansPonctuation(p.ja);
      if (vues.has(cle)) continue;
      vues.add(cle);
      pris.push(p);
      combien--;
    }
  };
  prendre(sources.riho, parts.riho);
  prendre(sources.anki, parts.anki);
  prendre(sources.kata, n - pris.length);
  // S'il manque encore (peu d'Anki, pas d'article), on complète avec tout le reste.
  if (pris.length < n) prendre([...sources.anki, ...sources.riho], n - pris.length);
  return melanger(pris, hasard);
}

export const sansPonctuation = normaliser;

export type Note = 'juste' | 'presque' | 'faux';

export interface Corrige {
  note: Note;
  /** Part des kana attendus retrouvés. */
  part: number;
  /** La lecture attendue, morceau par morceau : retrouvé, manqué, en trop. */
  morceaux: Morceau[];
}

/** Compare, en kana, ce qu'on a tapé avec la phrase lue. Kanji ou kana, peu importe. */
export function corrigerDictee(attendu: PhraseDictee, donne: string, lire: (s: string) => string): Corrige {
  const a = sansPonctuation(attendu.kana ?? lire(attendu.ja));
  const d = sansPonctuation(lire(donne));
  const morceaux = difference(a, d);
  const pareil = morceaux.filter((m) => m.etat === 'pareil').reduce((n, m) => n + [...m.texte].length, 0);
  const enTrop = morceaux.filter((m) => m.etat === 'enTrop').reduce((n, m) => n + [...m.texte].length, 0);
  const la = [...a].length || 1;
  const part = pareil / la;
  const exact = sansPonctuation(attendu.ja) === sansPonctuation(donne) || a === d;
  const note: Note = exact ? 'juste' : part >= 0.85 && enTrop / la <= 0.15 ? 'presque' : 'faux';
  return { note, part, morceaux };
}
