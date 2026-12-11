import { describe, expect, it } from 'vitest';
import { comprendre } from './tours';
import { dansSaison } from './garde-robe';

describe('芸 : il comprend', () => {
  it('les ordres en kana ou en kanji', () => {
    expect(comprendre(['座って'], 1)).toMatchObject({ genre: 'tour', tour: { id: 'assis' }, ouvert: true });
    expect(comprendre(['おすわり！'], 1)).toMatchObject({ genre: 'tour', tour: { id: 'assis' } });
    expect(comprendre(['ジャンプして'], 1)).toMatchObject({ genre: 'tour', tour: { id: 'saut' } });
  });
  it('un tour pas encore ouvert', () => {
    expect(comprendre(['宙返り'], 2)).toMatchObject({ genre: 'tour', tour: { id: 'salto' }, ouvert: false });
  });
  it('les mots doux, son nom, ou rien', () => {
    expect(comprendre(['かわいいね'], 1).genre).toBe('parole');
    expect(comprendre(['コン、おいで'], 1, 'コン')).toMatchObject({ genre: 'tour', tour: { id: 'viens' } });
    expect(comprendre(['こん'], 1, 'コン').genre).toBe('nom');
    expect(comprendre(['りよかい'], 9).genre).toBe('rien');
  });
});

describe('Saisons', () => {
  it('une période qui passe le Nouvel An', () => {
    const s = { du: '12-31', au: '01-07', fete: '' };
    expect(dansSaison('2026-01-03', s)).toBe(true);
    expect(dansSaison('2025-12-31', s)).toBe(true);
    expect(dansSaison('2026-01-08', s)).toBe(false);
    expect(dansSaison('2026-06-01', { du: '05-01', au: '06-01', fete: '' })).toBe(true);
  });
});
