import { describe, expect, it } from 'vitest';
import { avancementDefi, defiDeLaSemaine, defiReleve, defisReleves, ecart, joursEcoules, lundiDe, memePeriode, semaines } from './bilan';
import type { Journee } from './journal';

const j = (o: Partial<Journee> = {}): Journee => ({ cartes: 10, justes: 8, nouvelles: 2, caracteres: 50, ...o });

describe('bilan de la semaine', () => {
  it('trouve le lundi (la journée commence à 4 h)', () => {
    expect(lundiDe(new Date(2026, 11, 9, 10))).toBe('2026-12-07');
    expect(lundiDe(new Date(2026, 11, 7, 2))).toBe('2026-11-30');
  });

  it('additionne les semaines, de la plus ancienne à la courante', () => {
    const journal = { '2026-12-01': j({ dites: 4 }), '2026-12-07': j(), '2026-12-08': j({ reactions: [2000, 4000, 3000] }) };
    const s = semaines(journal, new Date(2026, 11, 9, 10), 3);
    expect(s.map((x) => x.debut)).toEqual(['2026-11-23', '2026-11-30', '2026-12-07']);
    expect(s[1]).toMatchObject({ jours: 1, exercices: 10, dites: 4 });
    expect(s[2]).toMatchObject({ jours: 2, exercices: 20, reaction: 3000 });
  });

  it('défi : la constance d’abord, puis l’oral', () => {
    const m = new Date(2026, 11, 9, 10);
    expect(defiDeLaSemaine({}, m).id).toBe('constance');
    const pleine: Record<string, Journee> = {};
    for (let d = 30; d <= 31; d++) pleine[`2026-11-${d}`] = j();
    for (let d = 1; d <= 6; d++) pleine[`2026-12-0${d}`] = j();
    const oral = defiDeLaSemaine(pleine, m);
    expect(oral.id).toBe('oral');
    expect(oral.but).toBe(30);
    const d = defiDeLaSemaine({ ...pleine, '2026-12-08': j({ dites: 30 }) }, m);
    expect(d.fait).toBe(30);
    expect(defiReleve(d)).toBe(true);
    expect(avancementDefi(d)).toBe(1);
  });

  it('compare à la même période de la semaine d’avant', () => {
    const journal = { '2026-11-30': j(), '2026-12-01': j(), '2026-12-04': j({ cartes: 99 }) };
    const m = new Date(2026, 11, 8, 10); // mardi
    expect(joursEcoules(m)).toBe(2);
    expect(memePeriode(journal, m)).toMatchObject({ jours: 2, exercices: 20 });
  });

  it('compte les défis relevés, semaine après semaine', () => {
    const journal: Record<string, Journee> = {};
    // Semaine du 23/11 : 5 jours (constance relevée).
    for (let d = 23; d <= 27; d++) journal[`2026-11-${d}`] = j();
    expect(defisReleves(journal, new Date(2026, 11, 9, 10))).toBe(1);
    expect(defisReleves({}, new Date(2026, 11, 9, 10))).toBe(0);
  });

  it('écrit l’écart court', () => {
    expect(ecart(12, 3)).toBe('+9');
    expect(ecart(3, 3)).toBe('=');
    expect(ecart(1, 4)).toBe('−3');
  });

  it('défi : l’oral libre plutôt que l’oreille quand la leçon n’a plus de phrases à répéter', () => {
    const m = new Date(2026, 11, 9, 10);
    const avec = (o: Partial<Journee>) => {
      const s: Record<string, Journee> = { '2026-11-30': j({ dites: 10, ...o }) };
      for (let d = 1; d <= 6; d++) s[`2026-12-0${d}`] = j({ dites: 10 });
      return s;
    };
    expect(defiDeLaSemaine({ ...avec({}), '2026-12-08': j({ kumite: 1, recits: 1 }) }, m)).toMatchObject({ id: 'libre', but: 3, fait: 2 });
    expect(defiDeLaSemaine(avec({ dictees: 4 }), m).id).toBe('oreille');
  });
});
