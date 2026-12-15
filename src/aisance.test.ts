import { describe, expect, it } from 'vitest';
import { EXERCICES_IIKAE, EXERCICES_SECOURS, exercicesAisance, morceauFrancais, partFrancais, passeAuFrancais } from './aisance';
import { mesurer } from './kumite';
import { EXERCICES } from './kata/moteur';
import './seance';

describe('rester en japonais', () => {
  it('repère une phrase qui repasse au français', () => {
    expect(passeAuFrancais('今日は会社に行きました')).toBe(false);
    expect(passeAuFrancais('今日はValorantをしました')).toBe(false);
    expect(passeAuFrancais('今日は、euh, je sais pas comment dire, 会社で')).toBe(true);
    expect(partFrancais('je suis fatigué')).toBe(1);
    expect(morceauFrancais('先週は、mon chef m’a donné plus de travail、大変でした')).toContain('mon chef');
  });

  it('les exercices sont connus du moteur et alternent secours et dire autrement', () => {
    for (const e of [...EXERCICES_SECOURS, ...EXERCICES_IIKAE]) {
      expect(EXERCICES.get(e.id)).toBeDefined();
      expect(e.reponses[0].ja).toBeTruthy();
    }
    const a = exercicesAisance();
    expect(a[0].kata.id).toBe('secours');
    expect(a[1].kata.id).toBe('iikae');
  });

  it('le round mesure la part de français et les rattrapages', () => {
    const m = mesurer([
      { qui: 'ami', ja: '週末はどうでしたか' },
      { qui: 'moi', ja: '週末は友達と映画を見ました', rattrape: true },
      { qui: 'ami', ja: 'いいですね' },
      { qui: 'moi', ja: 'c’était super bien' },
    ]);
    expect(m.rattrapages).toBe(1);
    expect(m.francais).toBeGreaterThan(0.2);
    expect(m.francais).toBeLessThan(0.8);
  });
});
