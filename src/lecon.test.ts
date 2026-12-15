import { describe, expect, it } from 'vitest';
import { anneau, journeeVide, type Journee } from './journal';
import { CATALOGUE } from './kata/catalogue';
import { cleExercice, composer, exercicesDuKata } from './kata/moteur';
import { leconFaite, leconJa, leconsFaites, numeroLecon } from './lecon';
import { noter } from './srs';
import { fusionnerJournal } from './synchro';

const j = (x: Partial<Journee>): Journee => ({ ...journeeVide(), ...x });

describe('leçon du jour', () => {
  it('les anciens jours complets comptent comme leçons, puis seul le drapeau compte', () => {
    expect(leconFaite(j({ cartes: 10 }), '2026-12-10')).toBe(true);
    expect(leconFaite(j({ cartes: 4 }), '2026-12-10')).toBe(false);
    expect(leconFaite(j({ cartes: 12 }), '2026-12-16')).toBe(false);
    expect(leconFaite(j({ cartes: 3, lecon: true }), '2026-12-16')).toBe(true);
  });

  it('numérote les leçons et ferme l’anneau', () => {
    const journal = { '2026-12-10': j({ cartes: 10 }), '2026-12-11': j({ cartes: 2 }), '2026-12-16': j({ lecon: true, cartes: 16 }) };
    expect(leconsFaites(journal)).toBe(2);
    expect(numeroLecon(journal, new Date('2026-12-16T12:00:00'))).toBe(2);
    expect(numeroLecon(journal, new Date('2026-12-17T12:00:00'))).toBe(3);
    expect(leconJa(12)).toBe('第12課');
    expect(anneau(j({ lecon: true, cartes: 3 })).keiko).toBe(1);
  });

  it('la synchro garde la leçon et le bonus', () => {
    const f = fusionnerJournal({ a: j({ lecon: true, cartes: 16 }) }, { a: j({ cartes: 20, bonus: 4 }) });
    expect(f.a.lecon).toBe(true);
    expect(f.a.bonus).toBe(4);
  });

  it('la leçon se complète avec des exercices déjà vus quand il n’y a plus assez de neuf', () => {
    const k = CATALOGUE[0];
    const exs = exercicesDuKata(k).filter((e) => e.palier === 1);
    const hier = new Date('2026-12-14T12:00:00');
    const cartes = Object.fromEntries(exs.map((e) => [cleExercice(e.id, 'ecrit'), noter(undefined, 'juste', hier)]));
    const m = new Date('2026-12-15T12:00:00');
    const sans = composer(cartes, { maintenant: m, nouveaux: 0, taille: 16 }).filter((i) => i.type === 'ex');
    const avec = composer(cartes, { maintenant: m, nouveaux: 0, taille: 16, remplir: true }).filter((i) => i.type === 'ex');
    expect(avec.length).toBeGreaterThan(sans.length);
    expect(avec.length).toBeLessThanOrEqual(16);
  });
});
