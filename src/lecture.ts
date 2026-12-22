// La lecture en kana d'un texte japonais (kuromoji) : pour juger ce que dit le micro, que
// Chrome écrit avec ses propres kanji, et pour diagnostiquer une réponse tapée en kanji.
// Le dictionnaire (12 Mo) se charge à la demande, puis reste en cache hors ligne.

import type { IpadicFeatures, Tokenizer } from 'kuromoji';
import { versHiragana } from './kana';
import { corrigerLectures } from './lectures-courantes';

export type Lecteur = (texte: string) => string;

const CHIFFRES = '〇一二三四五六七八九';
/** 2026 → 二千二十六 : le micro écrit les nombres en chiffres, que le dictionnaire ne sait pas lire. */
export function nombreEnKanji(n: number): string {
  if (n === 0) return '〇';
  let r = '';
  for (const [v, u] of [
    [10000, '万'],
    [1000, '千'],
    [100, '百'],
    [10, '十'],
  ] as const) {
    const q = Math.floor(n / v);
    if (q) r += (v === 10000 ? nombreEnKanji(q) : q > 1 ? CHIFFRES[q] : '') + u;
    n %= v;
  }
  return r + (n ? CHIFFRES[n] : '');
}
const sansChiffres = (s: string) => s.replace(/\d{1,8}/g, (d) => nombreEnKanji(Number(d)));

/** Les mots d'un texte et leur lecture, corrigée pour les mots courants que le dictionnaire lit mal. */
const lire = (t: Tokenizer<IpadicFeatures>, texte: string) =>
  corrigerLectures(
    t.tokenize(texte).map((m) => ({
      surface: m.surface_form,
      lecture: m.reading && m.reading !== '*' ? versHiragana(m.reading) : '',
      base: m.basic_form,
    })),
  );

/** Lecture en hiragana : chaque mot par sa lecture, sinon tel qu'écrit. */
export function lecteurDe(t: Tokenizer<IpadicFeatures>): Lecteur {
  return (texte) =>
    versHiragana(
      lire(t, sansChiffres(texte.normalize('NFKC')))
        .map((m) => m.lecture || m.surface)
        .join(''),
    );
}

let chargement: Promise<Lecteur> | null = null;
let pret: Lecteur | null = null;
let tk: Tokenizer<IpadicFeatures> | null = null;

/** Un mot et sa lecture en hiragana (vide si pas de lecture). */
export interface Mot {
  surface: string;
  lecture: string;
}
/** Découpe un texte en mots avec leur lecture (dictionnaire chargé), pour les furigana. */
export function mots(texte: string): Mot[] | null {
  if (!tk) return null;
  return lire(tk, texte).map(({ surface, lecture }) => ({ surface, lecture }));
}

/** Charge le dictionnaire (une seule fois). */
export function chargerLecteur(dicPath = `${import.meta.env.BASE_URL}dict/`): Promise<Lecteur> {
  // La version déjà empaquetée pour le navigateur (celle de src/ appelle path.join).
  chargement ??= import('kuromoji/build/kuromoji.js').then(
    (k) =>
      new Promise<Lecteur>((ok, ko) =>
        ((k as { default?: typeof import('kuromoji') }).default ?? (k as unknown as typeof import('kuromoji')))
          .builder({ dicPath })
          .build((err, t) => {
            if (err) {
              chargement = null;
              return ko(err);
            }
            tk = t;
            pret = lecteurDe(t);
            ok(pret);
          }),
      ),
  );
  return chargement;
}

/** Le lecteur s'il est déjà chargé. */
export const lecteur = () => pret;

/** Un mot de kuromoji réduit à ce qu'il faut pour couper une phrase en morceaux. */
export interface Jeton {
  surface: string;
  pos: string;
  detail: string;
}

const AUTONOMES = new Set(['名詞', '動詞', '形容詞', '副詞', '連体詞', '接続詞', '感動詞', '接頭詞', 'フィラー']);

/**
 * Coupe une phrase en morceaux de sens (à peu près des bunsetsu) : un mot plein suivi de ses
 * particules, auxiliaires et suffixes. Sert de béquille « les mots en vrac ». La ponctuation saute.
 */
export function grouper(jetons: Jeton[]): string[] {
  const out: string[] = [];
  let prefixe = false;
  let sahen = false;
  for (const j of jetons) {
    if (j.pos === '記号') continue;
    // 勉強 + する : un seul morceau.
    const colle = !AUTONOMES.has(j.pos) || j.detail === '非自立' || j.detail === '接尾' || (j.pos === '動詞' && sahen);
    if (out.length && (colle || prefixe)) out[out.length - 1] += j.surface;
    else out.push(j.surface);
    prefixe = j.pos === '接頭詞';
    sahen = j.pos === '名詞' && j.detail === 'サ変接続';
  }
  return out;
}

/** Les morceaux d'une phrase, ou null tant que le dictionnaire n'est pas chargé. */
export function morceaux(texte: string): string[] | null {
  if (!tk) return null;
  return grouper(tk.tokenize(texte.normalize('NFKC')).map((m) => ({ surface: m.surface_form, pos: m.pos, detail: m.pos_detail_1 })));
}
