// Exemples inventés, au format des cartes d'Arsène (aucune vraie carte dans le dépôt).
import { describe, expect, it } from 'vitest';
import { lireLemme, lireNote, phraseJa, stabiliteEntree } from './notes';

const F = '\x1f';

describe('lecture des notes', () => {
  it('vocabulaire avec ligne kana', () => {
    const p = lireNote(
      '1',
      'vocab',
      `駅まで <b>歩き</b> ます。[cite: 3]<br>えきまで <b>あるき</b> ます。${F}<b>歩く (あるく)</b><br>Marcher<br><br><i>Traduction :</i> Je marche jusqu'à la gare.<br><i>Note :</i> Verbe N5.`,
      40,
    )!;
    expect(phraseJa(p)).toBe('駅まで歩きます。');
    expect(p.kana).toBe('えきまであるきます。');
    expect(p.segments.find((s) => s.cible)).toEqual({ ja: '歩き', kana: 'あるき', cible: true });
    expect(p).toMatchObject({ fr: "Je marche jusqu'à la gare.", lemme: '歩く (あるく)', sens: 'Marcher', note: 'Verbe N5.' });
  });

  it('vocabulaire sans ligne kana : lecture tirée du verso', () => {
    const p = lireNote('2', 'v', `雨が <b>止みました</b>。${F}<b>やみました (止む)</b><br>S'arrêter<br><br><i>Traduction :</i> La pluie s'est arrêtée.`, 31)!;
    expect(p.kana).toBeUndefined();
    expect(p.segments[1]).toEqual({ ja: '止みました', kana: 'やみました', cible: true });
    const q = lireNote('3', 'v', `友達の誘いを <b>断り</b> ました。${F}<b>断る (ことわる)</b><br><br><i>Traduction :</i> J'ai refusé.`, 31)!;
    expect(q.segments[1].kana).toBe('ことわり');
  });

  it('grammaire : le trou est rempli par la réponse', () => {
    const p = lireNote(
      '4',
      'g',
      `明日は雨が降る <b>{......}</b> 。<br>あしたはあめがふる <b>{......}</b> 。<br><br><i>Indice :</i> <b>[Supposition]</b><br><i>Contexte :</i> La météo.${F}<b>かもしれない</b><br><br><i>Traduction :</i> Il pleuvra peut-être demain.`,
      50,
    )!;
    expect(phraseJa(p)).toBe('明日は雨が降るかもしれない。');
    expect(p.kana).toBe('あしたはあめがふるかもしれない。');
    expect(p.indice).toBe('[Supposition]');
  });

  it('test production : sens inverse', () => {
    const p = lireNote('5', 't', `Je pense que c'est bon.${F}<b>いいと思います。</b><br>いいとおもいます。`, 35)!;
    expect(p).toMatchObject({ sensInverse: true, fr: "Je pense que c'est bon.", kana: 'いいとおもいます。' });
  });

  it('lemme dans les deux sens', () => {
    expect(lireLemme('頻繁に (ひんぱんに)')).toEqual({ ecrit: '頻繁に', lecture: 'ひんぱんに' });
    expect(lireLemme('うれしそう (嬉しそう)')).toEqual({ ecrit: '嬉しそう', lecture: 'うれしそう' });
  });
});

describe('seuil d’entrée', () => {
  it('stabilité ≥ 30 j, ni leech ni suspendue', () => {
    expect(stabiliteEntree(2, '', '{"s":30.2,"d":10}')).toBe(30.2);
    expect(stabiliteEntree(2, '', '{"s":29.9}')).toBeNull();
    expect(stabiliteEntree(2, ' leech ', '{"s":80}')).toBeNull();
    expect(stabiliteEntree(-1, '', '{"s":80}')).toBeNull();
    expect(stabiliteEntree(0, '', '')).toBeNull();
  });
});
