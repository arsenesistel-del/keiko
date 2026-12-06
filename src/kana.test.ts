import { describe, expect, it } from 'vitest';
import { aligner, difference, estJuste, lectureDepuisLemme, mores, normaliser } from './kana';

describe('normaliser', () => {
  it('ramène les katakana en hiragana et retire la ponctuation', () => {
    expect(normaliser('メール、送ります。')).toBe('めーる送ります');
    expect(normaliser(' ＡＢＣ　１２ ')).toBe('ABC12');
  });
  it('garde ヶ', () => expect(normaliser('3ヶ月')).toBe('3ヶ月'));
});

describe('alignement', () => {
  it('donne une lecture à chaque bloc de kanji', () => {
    expect(aligner('毎日、駅まで歩きます。', 'まいにち、えきまであるきます。')).toEqual([
      { ecrit: '毎日', lu: 'まいにち' },
      { ecrit: '駅', lu: 'えき' },
      { ecrit: 'まで', lu: 'まで' },
      { ecrit: '歩', lu: 'ある' },
      { ecrit: 'きます', lu: 'きます' },
    ]);
  });
  it('échoue si la ligne kana ne colle pas', () => {
    expect(aligner('雨が降る', 'あめがふった')).toBeNull();
  });
});

describe('jugement', () => {
  const ja = '毎日、駅まで歩きます。';
  const kana = 'まいにち、えきまであるきます。';
  it('accepte kanji, kana et mélange', () => {
    expect(estJuste('毎日駅まで歩きます', ja, kana)).toBe(true);
    expect(estJuste('まいにちえきまであるきます', ja, kana)).toBe(true);
    expect(estJuste('毎日えきまで歩きます', ja, kana)).toBe(true);
    expect(estJuste('マイニチ、駅まで歩きます！', ja, kana)).toBe(true);
  });
  it('refuse une jointure fausse', () => {
    expect(estJuste('毎日駅に歩きます', ja, kana)).toBe(false);
    expect(estJuste('', ja, kana)).toBe(false);
  });
  it('sans lecture, seule l’écriture exacte passe', () => {
    expect(estJuste('考えています', '考えています')).toBe(true);
    expect(estJuste('かんがえています', '考えています')).toBe(false);
  });
});

describe('lecture depuis le lemme', () => {
  it('retrouve la lecture d’une forme conjuguée', () => {
    expect(lectureDepuisLemme('断り', '断る', 'ことわる')).toBe('ことわり');
    expect(lectureDepuisLemme('嬉しそう', '嬉しい', 'うれしい')).toBe('うれしそう');
    expect(lectureDepuisLemme('頻繁に', '頻繁に', 'ひんぱんに')).toBe('ひんぱんに');
    expect(lectureDepuisLemme('見せ', '断る', 'ことわる')).toBeNull();
  });
});

describe('mores et différence', () => {
  it('compte les mores', () => {
    expect(mores('しゅっぱつ')).toEqual(['しゅ', 'っ', 'ぱ', 'つ']);
    expect(mores('コーヒー').length).toBe(4);
  });
  it('marque ce qui manque et ce qui est en trop', () => {
    expect(difference('えきまで', 'えきにで')).toEqual([
      { texte: 'えき', etat: 'pareil' },
      { texte: 'に', etat: 'enTrop' },
      { texte: 'ま', etat: 'manque' },
      { texte: 'で', etat: 'pareil' },
    ]);
  });
});
