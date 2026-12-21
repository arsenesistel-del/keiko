import { describe, expect, it } from 'vitest';
import { bilanRafale, composerRafale, jugerRafale, TAILLE_RAFALE } from './rafale';
import { avecRafale, suggestionDuJour } from './seance';
import { CATALOGUE } from './kata/catalogue';
import { cleExercice, exercicesDuKata, type Item } from './kata/moteur';
import type { EtatCarte } from './srs';

const carte = (dernier: 'juste' | 'faux'): EtatCarte => ({ fsrs: { due: new Date().toISOString() } as never, dernier });

describe('rafale', () => {
  it('sans rien de commencé : le kit Japon, une phrase par situation', () => {
    const r = composerRafale({}, '2026-12-21');
    expect(r).toHaveLength(TAILLE_RAFALE);
    expect(new Set(r.map((p) => p.id.split('.')[0])).size).toBe(TAILLE_RAFALE);
    expect(r.every((p) => p.reponses.length && p.fr)).toBe(true);
  });

  it('prend d’abord les phrases déjà réussies', () => {
    const k = CATALOGUE[0];
    const ex = exercicesDuKata(k).filter((e) => e.palier === 1 || e.palier === 3);
    const cartes: Record<string, EtatCarte> = { [cleExercice(ex[0].id, 'oral')]: carte('juste'), [cleExercice(ex[1].id)]: carte('faux') };
    const r = composerRafale(cartes, 'x');
    expect(r[0].id).toBe(ex[0].id);
    // Au palier 1, la phrase entière est attendue.
    if (ex[0].palier === 1) expect(r[0].reponses[0].ja).toBe(`${ex[0].avant}${ex[0].reponses[0].ja}${ex[0].apres}`);
  });

  it('juge sur place, laisse le reste à l’IA', () => {
    const p = { id: 'a', fr: 'Un sac, s’il vous plaît.', kata: 'コンビニ', reponses: [{ ja: '袋をください', kana: 'ふくろをください' }] };
    expect(jugerRafale(p, ['袋をください']).verdict).toBe('juste');
    expect(jugerRafale(p, ['ふくろをください']).verdict).toBe('juste');
    expect(jugerRafale(p, ['袋が欲しいです']).verdict).toBe('a-voir');
    expect(jugerRafale(p, []).verdict).toBe('faux');
  });

  it('compte les réflexes sous 3 s', () => {
    const b = bilanRafale([
      { id: 'a', dit: 'x', temps: 1200, verdict: 'juste' },
      { id: 'b', dit: 'x', temps: 4200, verdict: 'juste' },
      { id: 'c', dit: '', temps: null, verdict: 'faux' },
    ]);
    expect(b).toEqual({ justes: 2, reflexes: 1, moyenne: 2700 });
  });

  it('se glisse aux deux tiers de la leçon', () => {
    const items = Array.from({ length: 9 }, () => ({ type: 'video', id: 'v', n: 0 }) as Item);
    const phrases = composerRafale({}, 'y');
    const res = avecRafale(items, phrases);
    expect(res).toHaveLength(10);
    expect(res[6].type).toBe('rafale');
    expect(avecRafale(items.slice(0, 4), phrases)).toHaveLength(4);
  });

  it('4・3・2 proposé le mardi avec l’IA, pas sans', () => {
    const mardi = new Date('2026-12-22T19:00:00');
    expect(suggestionDuJour(mardi, { riho: [] }, undefined, true)?.route.nom).toBe('recit');
    expect(suggestionDuJour(mardi, { riho: [] }, { recits: 1 } as never, true)?.route.nom).toBe('kumite');
    expect(suggestionDuJour(mardi, { riho: [] }, undefined)?.route.nom).toBe('journal');
  });
});
