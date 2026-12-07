import { describe, expect, it } from 'vitest';
import { noter, type EtatCarte } from './srs';
import { fusionner } from './synchro';

const le = (h: number) => new Date(2026, 11, 7, h);

describe('synchro', () => {
  it('garde la révision la plus récente et réunit les jours nets', () => {
    const a: EtatCarte = noter(undefined, 'juste', le(8));
    const b: EtatCarte = noter(noter(undefined, 'faux', le(7)), 'juste', new Date(2026, 11, 8, 9));
    const f = fusionner(
      { cartes: { x: a, y: a }, journal: {}, fautes: [], riho: [], saga: [] },
      { cartes: { x: b, z: b }, journal: {}, fautes: [] },
    );
    expect(Object.keys(f.cartes).sort()).toEqual(['x', 'y', 'z']);
    expect(f.cartes.x.fsrs.last_review).toBe(b.fsrs.last_review);
    expect(f.cartes.x.nets?.length).toBe(2);
  });

  it('prend le plus grand compte du jour et réunit les fautes', () => {
    const j = { cartes: 4, justes: 2, nouvelles: 1, caracteres: 30 };
    const f = fusionner(
      { cartes: {}, journal: { '2026-12-07': { ...j, anki: true } }, fautes: [{ ex: 'a', le: '1', donne: 'x', correction: 'y' }], riho: [], saga: [] },
      {
        cartes: {},
        journal: { '2026-12-07': { ...j, cartes: 9 }, '2026-12-06': j },
        fautes: [
          { ex: 'a', le: '1', donne: 'x', correction: 'y' },
          { ex: 'b', le: '0', donne: 'x', correction: 'y' },
        ],
      },
    );
    expect(f.journal['2026-12-07']).toMatchObject({ cartes: 9, anki: true });
    expect(Object.keys(f.journal)).toHaveLength(2);
    expect(f.fautes.map((x) => x.ex)).toEqual(['b', 'a']);
  });
});
