import { describe, expect, it } from 'vitest';
import { mesurer, sujetRecitDuJour, SUJETS_RECIT } from './recit';

describe('4・3・2', () => {
  it('mesure vitesse, français et hésitations', () => {
    const v = mesurer('えっと週末は友達とゲームをしました', 30);
    expect(v.kana).toBeGreaterThan(10);
    expect(v.debit).toBe(Math.round((v.kana / 30) * 60));
    expect(v.francais).toBe(0);
    expect(v.hesitations).toBe(1);
    const fr = mesurer('週末は je sais pas comment dire', 10);
    expect(fr.francais).toBeGreaterThan(0.5);
  });

  it('lit en kana quand le lecteur est là', () => {
    const v = mesurer('友達', 60, () => 'ともだち');
    expect(v.kana).toBe(4);
  });

  it('un sujet par jour, la semaine écoulée avant le cours', () => {
    expect(SUJETS_RECIT).toContain(sujetRecitDuJour(new Date('2026-12-22T19:00:00'), []));
    const riho = [{ cle: 'a', ajoute: '2026-12-21T10:00:00Z', article: { titre: 't', phrases_cles: [], paragraphes: [] } }] as never;
    expect(sujetRecitDuJour(new Date('2026-12-25T19:00:00'), riho).id).toBe('semaine');
  });
});
