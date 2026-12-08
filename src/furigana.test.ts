import { describe, expect, it } from 'vitest';
import { aligner, furigana } from './furigana';

describe('furigana', () => {
  it('met la lecture sur les kanji seulement', () => {
    expect(aligner('食べ', 'たべ')).toEqual([{ texte: '食', ruby: 'た' }, { texte: 'べ' }]);
    expect(aligner('お茶', 'おちゃ')).toEqual([{ texte: 'お' }, { texte: '茶', ruby: 'ちゃ' }]);
    expect(aligner('取り扱い', 'とりあつかい')).toEqual([
      { texte: '取', ruby: 'と' },
      { texte: 'り' },
      { texte: '扱', ruby: 'あつか' },
      { texte: 'い' },
    ]);
    expect(aligner('日本', 'にほん')).toEqual([{ texte: '日本', ruby: 'にほん' }]);
    expect(aligner('ある', 'ある')).toEqual([{ texte: 'ある' }]);
  });
  it('lit les lectures en katakana', () => {
    expect(aligner('音楽', 'オンガク')).toEqual([{ texte: '音楽', ruby: 'おんがく' }]);
  });
  it('fusionne les kana voisins', () => {
    expect(
      furigana([
        { surface: '私', lecture: 'わたし' },
        { surface: 'は', lecture: 'は' },
        { surface: 'です', lecture: 'です' },
      ]),
    ).toEqual([{ texte: '私', ruby: 'わたし' }, { texte: 'はです' }]);
  });
});
