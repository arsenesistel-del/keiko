// Une carte de production au clavier : ce qu'on montre, ce qu'on attend, les indices, le jugement.

import { phraseJa, type Phrase } from './anki/notes';
import { estJuste, mores, normaliser } from './kana';
import type { Forme } from './srs';

export interface Attendu {
  ja: string;
  kana?: string;
}

/** Ce qu'il faut taper : les mots cibles (Trou) ou la phrase entière (Inverse). */
export function attendus(p: Phrase, forme: Forme): Attendu[] {
  if (forme === 'inverse') return [{ ja: phraseJa(p), kana: p.kana }];
  return p.segments.filter((s) => s.cible).map((s) => ({ ja: s.ja, kana: s.kana }));
}

/** Lecture complète de la réponse attendue, si on la connaît. */
export function lectureAttendue(a: Attendu[]): string | undefined {
  return a.every((x) => x.kana) ? a.map((x) => x.kana).join('　') : undefined;
}

const SEPARATEURS = /[\s　、,・/／]+/;

/** Juge une réponse. Plusieurs trous : séparés par une espace, ou collés dans l'ordre. */
export function juger(reponse: string, a: Attendu[]): boolean {
  if (a.length === 1) return estJuste(reponse, a[0].ja, a[0].kana);
  const parts = reponse.split(SEPARATEURS).filter(Boolean);
  if (parts.length === a.length) return parts.every((r, i) => estJuste(r, a[i].ja, a[i].kana));
  const ja = a.map((x) => x.ja).join('');
  const kana = a.every((x) => x.kana) ? a.map((x) => x.kana).join('') : undefined;
  return estJuste(reponse, ja, kana);
}

export const NB_INDICES = 3;

/**
 * Indices progressifs (DESIGN.md, section 5) : la première more, puis le nombre de mores,
 * puis la lecture en kana de la phrase sans le mot cible.
 */
export function indices(p: Phrase, forme: Forme): string[] {
  const a = attendus(p, forme);
  const lecture = lectureAttendue(a);
  const res: string[] = [];
  if (lecture) {
    const ms = a.map((x) => mores(x.kana!));
    res.push(ms.map((m) => m[0] + '…').join('　'));
    res.push(ms.map((m) => m[0] + '○'.repeat(m.length - 1)).join('　'));
  } else {
    res.push(a.map((x) => [...x.ja][0] + '…').join('　'));
  }
  if (p.kana) {
    let ligne = p.kana;
    for (const s of p.segments) if (s.cible && s.kana) ligne = ligne.replace(s.kana, '＿'.repeat(Math.min(6, mores(s.kana).length)));
    if (forme === 'inverse' || ligne !== p.kana) res.push(ligne);
  }
  return res;
}

/** Nombre de caractères japonais tapés (pour le compteur à vie). */
export const caracteresJaponais = (s: string) => [...normaliser(s)].filter((c) => /[぀-ヿ一-鿿]/.test(c)).length;
