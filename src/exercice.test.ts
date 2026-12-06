import { describe, expect, it } from 'vitest';
import type { Phrase } from './anki/notes';
import { attendus, caracteresJaponais, indices, juger } from './exercice';

const p: Phrase = {
  id: '1',
  paquet: 'p',
  segments: [
    { ja: '駅まで', cible: false },
    { ja: '歩き', kana: 'あるき', cible: true },
    { ja: 'ます。', cible: false },
  ],
  kana: 'えきまであるきます。',
  fr: 'Je marche jusqu’à la gare.',
  stabilite: 40,
};

describe('exercice', () => {
  it('Trou : le mot cible, en kanji ou en kana', () => {
    const a = attendus(p, 'trou');
    expect(juger('歩き', a)).toBe(true);
    expect(juger('あるき', a)).toBe(true);
    expect(juger('歩く', a)).toBe(false);
  });
  it('Inverse : la phrase entière', () => {
    const a = attendus(p, 'inverse');
    expect(juger('駅まで歩きます', a)).toBe(true);
    expect(juger('えきまで歩きます。', a)).toBe(true);
    expect(juger('駅に歩きます', a)).toBe(false);
  });
  it('plusieurs trous', () => {
    const q: Phrase = { ...p, segments: [{ ja: '前の', kana: 'まえの', cible: true }, { ja: '店の', cible: false }, { ja: '前に', kana: 'まえに', cible: true }] };
    const a = attendus(q, 'trou');
    expect(juger('前の 前に', a)).toBe(true);
    expect(juger('まえのまえに', a)).toBe(true);
    expect(juger('前に 前の', a)).toBe(false);
  });
  it('indices progressifs', () => {
    expect(indices(p, 'trou')).toEqual(['あ…', 'あ○○', 'えきまで＿＿＿ます。']);
  });
  it('compte les caractères japonais', () => expect(caracteresJaponais('駅まで、ok')).toBe(3));
});
