import { describe, expect, it } from 'vitest';
import type { Article } from './ia';
import { fusionnerRiho, nouveauSuivi, phrasesDe, procheDe, suivreLecture, sourceCollee } from './riho';

const article = (url: string): Article => ({ titre: 't', url, paragraphes: ['p'], resume_fr: '', vocabulaire: [], phrases_cles: [], structures: [], questions: [] });
// Un « lecteur » de test : le texte est déjà en kana.
const lire = (s: string) => s;

describe('riho', () => {
  it('découpe un paragraphe en phrases', () => {
    expect(phrasesDe('みなさん、知っていますか。とても有名です！「はい」と言った。')).toEqual(['みなさん、知っていますか。', 'とても有名です！', '「はい」と言った。']);
  });

  it('suit la lecture : la phrase sautée est marquée', () => {
    const phrases = ['きょうはあめです。', 'わたしはいえでほんをよみました。', 'たのしかったです。'];
    expect(suivreLecture(phrases, 'きょうはあめです たのしかったです', lire).ratees).toEqual([1]);
    expect(suivreLecture(phrases, 'きょうはあめですわたしはいえでほんをよみましたたのしかったです', lire)).toEqual({ ratees: [], part: 1 });
  });

  it('compare une phrase dite, à peu près', () => {
    expect(procheDe('おもしろいきじでした。', 'おもしろいきじでした', lire)).toBe(true);
    expect(procheDe('おもしろいきじでした。', 'つまらないきじでした', lire)).toBe(false);
  });

  it('fusionne les suivis des deux appareils', () => {
    const a = { ...nouveauSuivi(article('u1')), ajoute: '2026-12-01', lectures: [{ le: '1', paragraphe: 0, cpm: 200, ratees: [] }] };
    const b = { ...a, ajoute: '2026-12-02', lectures: [{ le: '2', paragraphe: 0, cpm: 250, ratees: [] }], phrases: ['0|2026-12-02'] };
    const f = fusionnerRiho([a], [b, nouveauSuivi(article('u2'))]);
    expect(f.map((s) => s.cle).sort()).toEqual(['u1', 'u2']);
    const u1 = f.find((s) => s.cle === 'u1')!;
    expect(u1.lectures.map((l) => l.le)).toEqual(['1', '2']);
    expect(u1.phrases).toEqual(['0|2026-12-02']);
  });
});

describe('sourceCollee', () => {
  it('reconnaît un lien seul, un partage avec titre, ou un texte', () => {
    expect(sourceCollee('  ')).toBeNull();
    expect(sourceCollee('https://meikasensei.com/intermediate/x/')).toEqual({ url: 'https://meikasensei.com/intermediate/x/' });
    expect(sourceCollee('クリスマス | Meika https://meikasensei.com/intermediate/x/')).toEqual({ url: 'https://meikasensei.com/intermediate/x/' });
    const long = 'みなさん、こんにちは。'.repeat(40) + ' https://meikasensei.com/a/';
    expect(sourceCollee(long)).toEqual({ texte: long });
  });
});
