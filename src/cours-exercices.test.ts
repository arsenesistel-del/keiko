import { describe, expect, it } from 'vitest';
import { exercicesCours, type CoursEnregistre } from './cours';
import { exporter } from './retour';
import { cleExercice } from './kata/moteur';
import { reditesDe } from './redites';
import { cleRegleCours } from './regles';
import { COURS_REGLES } from './regles-cours';
import { composerSeance } from './seance';
import { noter } from './srs';
import type { Donnees } from './stockage';

const le = (j: number) => new Date(2026, 11, j, 20);
const cours = {
  le: le(26).toISOString(),
  duree: 1,
  eleve: '1',
  tours: [],
  bilan: { francais: [1, 2, 3].map((n) => ({ dit: `idée ${n}`, ja: `案${n}です`, kana: `あん${n}です` })) },
} as unknown as CoursEnregistre;
const donnees = (d: Partial<Donnees> = {}) =>
  ({ cartes: {}, journal: {}, phrases: [], fautes: [], riho: [], saga: [], kumite: [], cours: [cours], ...d }) as unknown as Donnees;
const duCours = (d: Donnees, j: number) =>
  composerSeance(d, { maintenant: le(j), canal: 'oral', duree: 'normale', videos: [] }).flatMap((it) =>
    it.type === 'ex' && it.ex.kata.id === 'cours' ? [it.ex] : [],
  );

describe('ce qu’il a dit en français au cours', () => {
  it('entre dans la leçon, deux phrases à la fois, pendant trois semaines', () => {
    const [a, b, ...reste] = duCours(donnees(), 27);
    expect([a.fr, b.fr]).toEqual(['idée 1', 'idée 2']);
    expect(reste).toEqual([]);
    const cartes = Object.fromEntries([a, b].map((e) => [cleExercice(e.id, 'oral'), noter(undefined, 'juste', le(27))]));
    expect(duCours(donnees({ cartes }), 27).map((e) => e.fr)).toEqual(['idée 3']);
    expect(exercicesCours([cours], new Date(2027, 0, 20))).toEqual([]);
  });
  it('reste chez lui : rien du cours dans le fichier de résultats', () => {
    const [a] = duCours(donnees(), 27);
    const cartes = { [cleExercice(a.id, 'oral')]: noter(undefined, 'faux', le(27)) };
    const fautes = [{ ex: a.id, le: le(27).toISOString(), donne: 'secret', correction: 'secret' }];
    const x = JSON.stringify(exporter(donnees({ cartes, fautes }), le(28)));
    expect(x).not.toMatch(/secret|cours\./);
  });
});

describe('l’échauffement', () => {
  it('ouvre la leçon et le bonus, pas l’entraînement d’une seule structure', () => {
    const o = { maintenant: le(27), canal: 'oral' as const, duree: 'normale' as const, videos: [] };
    // Les douze règles apprises et tenues : la leçon s'ouvre sur les formes.
    const tenues = Object.fromEntries(COURS_REGLES.map((r) => [cleRegleCours(r.id), { fsrs: { last_review: le(20).toISOString() }, nets: ['a', 'b', 'c'] }])) as any;
    expect(composerSeance(donnees({ cartes: tenues }), o)[0].type).toBe('formes');
    expect(composerSeance(donnees(), { ...o, encore: true })[0].type).toBe('formes');
    expect(composerSeance(donnees(), { ...o, focus: 'hazu' }).some((i) => i.type === 'formes')).toBe(false);
  });
});

describe('la règle du jour et les phrases de Riho', () => {
  const o = { maintenant: le(27), canal: 'oral' as const, duree: 'normale' as const, videos: [] };
  const redites = reditesDe({ le: '2026-12-20', phrases: [{ ja: '元気です', kana: 'げんきです', fr: 'secret', variantes: [] }] });
  it('la règle ouvre la leçon à la place de l’échauffement, les phrases viennent plus loin', () => {
    const items = composerSeance(donnees({ redites }), o);
    expect(items[0]).toMatchObject({ type: 'regle', regle: { id: COURS_REGLES[0].id } });
    expect(items.some((i) => i.type === 'formes')).toBe(false);
    const n = items.findIndex((i) => i.type === 'redites');
    expect(n).toBeGreaterThan(1);
    expect(items[n - 1].type).not.toBe('intro');
  });
  it('jamais en bonus, ni dans l’entraînement d’une structure', () => {
    for (const x of [{ encore: true }, { focus: 'hazu' }])
      expect(composerSeance(donnees({ redites }), { ...o, ...x }).some((i) => i.type === 'regle' || i.type === 'redites')).toBe(false);
  });
  it('les résultats exportés disent où il en est, sans aucune phrase', () => {
    const etat = { fsrs: { last_review: le(27).toISOString(), reps: 1 } } as any;
    const x = exporter(donnees({ redites, cartes: { [`redite:${redites[0].id}`]: etat, 'regle:nai': etat } }), le(28));
    expect(Object.keys(x.cartes)).toEqual([`redite:${redites[0].id}`, 'regle:nai']);
    expect(JSON.stringify(x)).not.toMatch(/secret|元気/);
  });
});
