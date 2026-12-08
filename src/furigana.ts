// Les furigana : la lecture au-dessus des kanji seulement, l'okurigana restant en dehors
// (食べる → 食[た]べる, お茶 → お茶[ちゃ], 取り扱い → 取[と]り扱[あつか]い).

import type { Mot } from './lecture';

export interface Segment {
  texte: string;
  ruby?: string;
}

const KANJI = /[㐀-鿿々〆ヶ]/;
const estKana = (c: string) => /[ぁ-ゟ゠-ヿ]/.test(c);
const hira = (c: string) => c.replace(/[ァ-ヶ]/g, (x) => String.fromCharCode(x.charCodeAt(0) - 0x60));

/** Aligne un mot sur sa lecture : les kana du mot servent d'ancres. */
export function aligner(surface: string, lecture: string): Segment[] {
  if (!KANJI.test(surface) || !lecture) return [{ texte: surface }];
  // Découpe en blocs : kanji ou kana.
  const blocs: { t: string; kana: boolean }[] = [];
  for (const c of surface) {
    const k = estKana(c);
    const d = blocs[blocs.length - 1];
    if (d && d.kana === k) d.t += c;
    else blocs.push({ t: c, kana: k });
  }
  // Une expression régulière : chaque bloc de kana s'écrit tel quel, chaque bloc de kanji lit au moins un kana.
  const motif = new RegExp(
    `^${blocs.map((b) => (b.kana ? `(${[...hira(b.t)].map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('')})` : '(.+?)')).join('')}$`,
  );
  const m = hira(lecture).match(motif);
  if (!m) return [{ texte: surface, ruby: hira(lecture) }];
  return blocs.map((b, i) => (b.kana ? { texte: b.t } : { texte: b.t, ruby: m[i + 1] }));
}

/** Les segments d'un texte entier, les kana voisins fusionnés. */
/** Les lectures que le dictionnaire choisit mal pour une conversation (日本 : にほん, pas にっぽん). */
const LECTURES: Record<string, string> = { 日本: 'にほん', 日本人: 'にほんじん', 日本語: 'にほんご' };

export function furigana(mots: Mot[]): Segment[] {
  const out: Segment[] = [];
  for (const m of mots.map((x) => (LECTURES[x.surface] ? { ...x, lecture: LECTURES[x.surface] } : x)))
    for (const s of aligner(m.surface, m.lecture)) {
      const d = out[out.length - 1];
      if (!s.ruby && d && !d.ruby) d.texte += s.texte;
      else out.push({ ...s });
    }
  return out;
}
