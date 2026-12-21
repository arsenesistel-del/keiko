import { describe, expect, it } from 'vitest';
import { capsuleDue, mesurerParole } from './capsule';
import { CATALOGUE } from './kata/catalogue';
import { EXERCICES } from './kata/moteur';
import { exercicesRandori } from './randori';
import { composerSeance } from './seance';
import type { EtatCarte } from './srs';
import type { Donnees } from './stockage';
import { atteint, cartesAu, etapeDes, ETAPES_VOIE, mesurer, montee, preuves, projection, vitesse, type Mesures } from './voie';

const M = new Date('2026-12-21T19:00:00');
const jour = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
const carte = (...nets: string[]): EtatCarte =>
  ({ nets, dernier: 'juste', fsrs: { due: '2027-03-01T00:00:00Z', last_review: `${nets.at(-1)}T12:00:00Z`, reps: 1 } }) as unknown as EtatCarte;
/** Un kata acquis jusqu'au palier donné, à partir d'un jour. */
const kata = (i: number, palier: number, debut = 7) => {
  const r: Record<string, EtatCarte> = {};
  for (let p = 1; p <= palier; p++) for (let x = 0; x < 5; x++) r[`kata:${CATALOGUE[i].id}.${p}.${x}:oral`] = carte(jour(debut + (x % 2)));
  return r;
};
const donnees = (d: Partial<Donnees> = {}): Donnees => ({ phrases: [], cartes: {}, journal: {}, ecrites: [], fautes: [], riho: [], saga: [], kumite: [], cours: [], ...d });
const m0: Mesures = { commences: 0, p2: 0, p3: 0, p4: 0, dites: 0, spontanes: 0, reaction: null, francais: null };

describe('la voie', () => {
  it('commence au village et avance quand tous les critères sont là', () => {
    expect(etapeDes(m0)).toBe(1);
    expect(etapeDes({ ...m0, commences: 30 })).toBe(1);
    expect(etapeDes({ ...m0, commences: 10, p2: 5 })).toBe(2);
    const large = { ...m0, commences: 99, p2: 99, p3: 99, p4: 99, dites: 999 };
    expect(etapeDes(large)).toBe(3);
    expect(etapeDes({ ...large, reaction: 2.9 })).toBe(4);
    expect(etapeDes({ ...large, reaction: 2.9, spontanes: 25, francais: 11 })).toBe(4);
    expect(etapeDes({ ...large, reaction: 2.9, spontanes: 25, francais: 10 })).toBe(5);
  });

  it('un temps jamais mesuré n’est pas un critère rempli', () => {
    expect(atteint(ETAPES_VOIE[2].criteres[1], m0)).toBe(false);
  });

  it('la meilleure semaine compte : une semaine plus lente ne fait rien perdre', () => {
    const j = (reactions: number[]) => ({ cartes: 20, justes: 20, nouvelles: 0, caracteres: 0, reactions });
    const vite = { [jour(8)]: j(Array(25).fill(2800)) };
    expect(mesurer(donnees({ journal: vite })).reaction).toBe(2.8);
    expect(mesurer(donnees({ journal: { ...vite, [jour(16)]: j(Array(25).fill(5000)) } })).reaction).toBe(2.8);
    expect(mesurer(donnees({ journal: { [jour(8)]: j([900]) } })).reaction).toBeNull();
  });

  it('revoit les cartes telles qu’elles étaient, et la montée ne redescend pas', () => {
    const cartes = { ...kata(0, 3, 7), ...kata(1, 2, 14) };
    expect(Object.keys(cartesAu(cartes, jour(9)))).toHaveLength(15);
    const journal = Object.fromEntries([6, 7, 8, 14, 15].map((n) => [jour(n), { cartes: 10, justes: 9, nouvelles: 5, caracteres: 0 }]));
    const pts = montee(donnees({ cartes, journal }), M);
    expect(pts[0]).toEqual({ jour: jour(6), force: 0 });
    expect(pts.at(-1)!.jour).toBe(jour(21));
    pts.slice(1).forEach((p, i) => expect(p.force).toBeGreaterThanOrEqual(pts[i].force));
  });

  it('projette la suite au rythme récent, et se tait sans recul', () => {
    let cartes = {};
    for (let i = 0; i < 12; i++) cartes = { ...cartes, ...kata(i, 3, 8 + (i % 10)) };
    const jd = { cartes: 10, justes: 9, nouvelles: 5, caracteres: 0 };
    const p = projection(donnees({ cartes, journal: { [jour(6)]: jd } }), M)!;
    expect(p.jours).toBeGreaterThan(5);
    expect(p.jours).toBeLessThan(20);
    expect(projection(donnees({ cartes, journal: { [jour(18)]: jd } }), M)).toBeNull();
  });

  it('une preuve, c’est une faute suivie d’une réussite un autre jour', () => {
    const id = `${CATALOGUE[0].id}.3.0`;
    const f = { ex: id, le: '2026-12-08T12:00:00Z', donne: 'x', correction: '' };
    const avec = (nets: string[]) => preuves({ fautes: [f], cartes: { [`kata:${id}:oral`]: carte(...nets) } });
    expect(avec([jour(8)])).toHaveLength(0);
    expect(avec([jour(7), jour(12)])).toMatchObject([{ rate: jour(8), reussi: jour(12), ja: EXERCICES.get(id)!.reponses[0].ja }]);
  });

  it('la vitesse ne se compare qu’avec assez de réponses', () => {
    const j = (n: number, v: number) => ({ cartes: n, justes: n, nouvelles: 0, caracteres: 0, reactions: Array(n).fill(v) });
    expect(vitesse({ journal: { [jour(8)]: j(30, 5000) } })).toBeNull();
    expect(vitesse({ journal: { [jour(9)]: j(40, 3000), [jour(8)]: j(40, 5000) } })).toEqual({ avant: 5, maintenant: 3 });
  });
});

describe('乱取り', () => {
  it('ne reprend que des phrases réussies un autre jour, une par kata, et pas deux fois', () => {
    const cartes = { ...kata(0, 3), ...kata(1, 3), ...kata(2, 2) };
    const r = exercicesRandori(cartes, 4, 'oral', M);
    expect(r).toHaveLength(2);
    expect(r.every((e) => e.id.startsWith('randori.') && e.kata.id === 'randori' && EXERCICES.has(e.id))).toBe(true);
    expect(exercicesRandori(kata(0, 3, 21), 4, 'oral', new Date('2026-12-21T12:00:00'))).toHaveLength(0);
    const faite = { ...cartes, [`kata:${r[0].id}:oral`]: carte(jour(20)) };
    expect(exercicesRandori(faite, 4, 'oral', M).map((e) => e.id)).not.toContain(r[0].id);
  });

  it('entre dans la leçon sans l’allonger', () => {
    let cartes = {};
    for (let i = 0; i < 12; i++) cartes = { ...cartes, ...kata(i, 2) };
    const n = (c: Record<string, EtatCarte>) => composerSeance(donnees({ cartes: c }), { maintenant: M, canal: 'oral', duree: 'normale' }).filter((i) => i.type === 'ex');
    const avec = n({ ...cartes, ...kata(0, 3) });
    expect(avec.filter((i) => i.type === 'ex' && i.ex.kata.id === 'randori')).toHaveLength(1);
    expect(avec.length).toBe(n(cartes).length);
  });
});

describe('capsule de voix', () => {
  it('une par mois', () => {
    expect(capsuleDue(M, null)).toBe(true);
    expect(capsuleDue(M, '2026-12-02T12:00:00Z')).toBe(false);
    expect(capsuleDue(M, '2026-11-30T12:00:00Z')).toBe(true);
  });
  it('compte la parole, les vrais blancs et le plus long élan', () => {
    const v = (s: number) => Array(s * 20).fill(0.1);
    const _ = (s: number) => Array(s * 20).fill(0.001);
    expect(mesurerParole([..._(1), ...v(5), ..._(1), ...v(3), ..._(3), ...v(4), ..._(2)], 50)).toEqual({ parole: 13, blancs: 1, elan: 9 });
    expect(mesurerParole([], 50)).toEqual({ parole: 0, blancs: 0, elan: 0 });
  });
});
