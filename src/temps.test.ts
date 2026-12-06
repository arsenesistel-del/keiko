import { describe, expect, it } from 'vitest';
import { ambianceA, cleJour, dateAffichee } from './temps';

const le = (h: number, min = 0) => new Date(2026, 11, 6, h, min);

describe('ambiance', () => {
  it('jour de 7 h à 19 h', () => {
    expect(ambianceA(le(7))).toBe('jour');
    expect(ambianceA(le(12))).toBe('jour');
    expect(ambianceA(le(18, 59))).toBe('jour');
  });
  it('soir de 19 h à 7 h', () => {
    expect(ambianceA(le(19))).toBe('soir');
    expect(ambianceA(le(23, 30))).toBe('soir');
    expect(ambianceA(le(2))).toBe('soir');
    expect(ambianceA(le(6, 59))).toBe('soir');
  });
});

describe('journée de pratique', () => {
  it('commence à 4 h', () => {
    expect(cleJour(le(3, 59))).toBe('2026-12-05');
    expect(cleJour(le(4))).toBe('2026-12-06');
    expect(cleJour(le(23))).toBe('2026-12-06');
  });
  it('passe le mois et l’année', () => {
    expect(cleJour(new Date(2027, 0, 1, 1))).toBe('2026-12-31');
  });
  it('date affichée en japonais', () => {
    expect(dateAffichee(le(10))).toEqual({ ja: '12月6日（日）', fr: 'dimanche' });
    expect(dateAffichee(le(2))).toEqual({ ja: '12月5日（土）', fr: 'samedi' });
  });
});
