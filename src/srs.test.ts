import { describe, expect, it } from 'vitest';
import { estDue, noter, placeDuRate } from './srs';

const le = (j: number, h = 20) => new Date(2026, 11, j, h);
describe('notation', () => {
  it('une réussite repousse la carte, un raté la remet au lendemain', () => {
    const juste = noter(undefined, 'juste', le(6));
    expect(estDue(juste, le(6))).toBe(false);
    const faux = noter(juste, 'faux', le(10));
    expect(faux.rateLe).toBe('2026-12-10');
    expect(estDue(faux, le(10, 23))).toBe(false);
    expect(estDue(faux, le(11, 21))).toBe(true);
  });

  it('un raté ne compte qu’une fois par jour', () => {
    const a = noter(noter(undefined, 'juste', le(1)), 'faux', le(10));
    const b = noter(a, 'faux', le(10, 22));
    expect(b.fsrs).toEqual(a.fsrs);
  });

  it('garde les jours de réussite nette', () => {
    const a = noter(undefined, 'juste', le(6));
    const b = noter(noter(a, 'aide', le(8)), 'juste', le(9));
    expect(b.nets).toEqual(['2026-12-06', '2026-12-09']);
  });

  it('la journée commence à 4 h', () => {
    const e = noter(undefined, 'faux', le(6, 23));
    expect(estDue(e, new Date(2026, 11, 7, 3))).toBe(false);
  });
});

describe('séance', () => {
  it('un raté revient 3 à 5 cartes plus loin', () => {
    expect(placeDuRate(10, 0)).toBe(3);
    expect(placeDuRate(10, 0.99)).toBe(5);
    expect(placeDuRate(2, 0.5)).toBe(2);
  });
});
