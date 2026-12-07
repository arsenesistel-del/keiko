import { describe, expect, it } from 'vitest';
import { idVideo, lireTranscription, regrouper, tranches } from './video';

describe('vidéos', () => {
  it('retrouve l’identifiant', () => {
    expect(idVideo('https://youtu.be/A8GE2aUMzco?si=jPdEE_Ct-uBw_LW3')).toBe('A8GE2aUMzco');
    expect(idVideo('https://www.youtube.com/watch?feature=youtu.be&v=A8GE2aUMzco')).toBe('A8GE2aUMzco');
    expect(idVideo('https://www.youtube.com/shorts/A8GE2aUMzco')).toBe('A8GE2aUMzco');
    expect(idVideo('bonjour')).toBeNull();
  });

  it('lit une transcription collée', () => {
    const t = lireTranscription('0:00\nみなさん、こんにちは。\n0:04\n今日は\nカフェの話です。\n1:02 また来週。');
    expect(t).toEqual([
      { debut: 0, fin: 4, texte: 'みなさん、こんにちは。' },
      { debut: 4, fin: 62, texte: '今日はカフェの話です。' },
      { debut: 62, fin: 67, texte: 'また来週。' },
    ]);
  });

  it('regroupe en passages qui finissent une phrase', () => {
    const l = [
      { debut: 0, fin: 2, texte: 'みなさん' },
      { debut: 2, fin: 4.5, texte: 'こんにちは。' },
      { debut: 4.5, fin: 6, texte: '今日は' },
      { debut: 6, fin: 9, texte: '雨です。' },
    ];
    expect(regrouper(l).map((p) => p.texte)).toEqual(['みなさんこんにちは。', '今日は雨です。']);
    expect(tranches(25)).toHaveLength(3);
  });
});
