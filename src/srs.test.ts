import { describe, expect, it } from 'vitest';
import type { Phrase } from './anki/notes';
import { cle, composerSeance, disponibles, estDue, formePour, noter, placeDuRate, type EtatCarte } from './srs';

const le = (j: number, h = 20) => new Date(2026, 11, j, h);
const phrase = (id: string, extra: Partial<Phrase> = {}): Phrase => ({
  id,
  paquet: 'p',
  segments: [{ ja: '雨', kana: 'あめ', cible: true }],
  fr: 'Pluie.',
  stabilite: 40,
  ...extra,
});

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

  it('la journée commence à 4 h', () => {
    const e = noter(undefined, 'faux', le(6, 23));
    expect(estDue(e, new Date(2026, 11, 7, 3))).toBe(false);
  });
});

describe('forme', () => {
  it('Trou d’abord, Inverse après une réussite, Trou après un raté', () => {
    const p = phrase('1');
    expect(formePour(p, undefined)).toBe('trou');
    const ok = noter(undefined, 'juste', le(6));
    expect(formePour(p, ok)).toBe('inverse');
    expect(formePour(p, noter(ok, 'faux', le(12)))).toBe('trou');
    expect(formePour(phrase('2', { fr: undefined }), ok)).toBe('trou');
    expect(formePour(phrase('3', { sensInverse: true }), undefined)).toBe('inverse');
  });
});

describe('séance', () => {
  it('dues d’abord, puis nouvelles dans la limite du jour', () => {
    const ps = ['a', 'b', 'c', 'd', 'e'].map((id) => phrase(id));
    const etats: Record<string, EtatCarte> = {
      [cle('a', 'ecrit')]: noter(undefined, 'faux', le(1)),
      [cle('b', 'ecrit')]: noter(undefined, 'juste', le(6)),
    };
    const d = disponibles(ps, etats, 'ecrit', le(6));
    expect(d.dues.map((p) => p.id)).toEqual(['a']);
    expect(d.nouvelles).toHaveLength(3);
    expect(composerSeance(d, 1).map((p) => p.id)).toEqual(['a', d.nouvelles[0].id]);
    expect(composerSeance(d, 0)).toHaveLength(1);
  });

  it('un raté revient 3 à 5 cartes plus loin', () => {
    expect(placeDuRate(10, 0)).toBe(3);
    expect(placeDuRate(10, 0.99)).toBe(5);
    expect(placeDuRate(2, 0.5)).toBe(2);
  });
});
