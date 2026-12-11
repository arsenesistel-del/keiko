import { beforeEach, describe, expect, it } from 'vitest';
import { CATALOGUE } from './kata/catalogue';
import { EXERCICES, exercicesDuKata, type Item } from './kata/moteur';
import { avancee, garderSeance, lireSeance } from './seance-sauvee';
import { cleJour } from './temps';

const memoire = new Map<string, string>();
beforeEach(() => {
  memoire.clear();
  (globalThis as any).localStorage = {
    getItem: (k: string) => memoire.get(k) ?? null,
    setItem: (k: string, v: string) => memoire.set(k, v),
    removeItem: (k: string) => memoire.delete(k),
  };
});

const k = CATALOGUE[0];
const [e1, e2, e3] = exercicesDuKata(k);
const file: Item[] = [
  { type: 'intro', kata: k },
  { type: 'ex', ex: e1, essai: 1 },
  { type: 'ex', ex: e2, essai: 1 },
  { type: 'ex', ex: e1, essai: 2 },
  { type: 'ex', ex: e3, essai: 1 },
];

describe('séance en cours', () => {
  it('le total ne compte ni la présentation ni le retour d’une faute', () => {
    expect(avancee(file, 0)).toEqual({ faites: 0, total: 3 });
    expect(avancee(file, 3)).toEqual({ faites: 2, total: 3 });
    expect(avancee(file, 4)).toEqual({ faites: 2, total: 3 });
  });

  it('reprend au même exercice, le même jour, avec les objets du catalogue', () => {
    const now = new Date('2026-12-11T20:00:00');
    garderSeance({
      jour: cleJour(now),
      focus: '',
      file,
      i: 2,
      bilan: { exercices: 1, justes: 1, reflexes: 0 },
      gagnes: [],
      serie: 1,
      meilleure: 1,
      forceAvant: 4,
    });
    const s = lireSeance('', now)!;
    expect(s.i).toBe(2);
    expect(s.file).toHaveLength(5);
    const it2 = s.file[2];
    expect(it2.type === 'ex' && it2.ex).toBe(EXERCICES.get(e2.id));
    expect(s.file[0].type === 'intro' && s.file[0].kata).toBe(k);
    // Le lendemain (après 4 h), ou depuis la page d'un kata : séance neuve.
    expect(lireSeance('', new Date('2026-12-12T05:00:00'))).toBeNull();
    expect(lireSeance(k.id, now)).toBeNull();
  });

  it('une séance finie est oubliée', () => {
    const now = new Date();
    garderSeance({
      jour: cleJour(now),
      focus: '',
      file,
      i: 5,
      bilan: { exercices: 3, justes: 3, reflexes: 0 },
      gagnes: [],
      serie: 0,
      meilleure: 0,
      forceAvant: 0,
    });
    expect(lireSeance('', now)).toBeNull();
  });
});
