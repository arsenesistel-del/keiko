import { describe, expect, it } from 'vitest';
import {
  cleRedite,
  deballer,
  demandeDe,
  emballer,
  fusionnerRedites,
  NEUVES_PAR_LECON,
  noterRedites,
  reditesDe,
  serieRedites,
  TAILLE_REDITES,
  toutesRedites,
  vientSeule,
  type Paquet,
  type Redite,
} from './redites';
import type { EtatCarte } from './srs';

const jour = (n: number) => new Date(Date.UTC(2026, 11, 27 + n, 19));
const p = (n: number) => ({
  ja: `例文${n}です`,
  kana: `れいぶん${n}です`,
  fr: `Phrase ${n}`,
  variantes: [1, 2].map((v) => ({ ja: `例文${n}の${v}です`, kana: `れいぶん${n}の${v}です`, fr: `Phrase ${n}, idée ${v}` })),
});
const paquet = (n: number, le = '2026-01-10'): Paquet => ({ le, phrases: Array.from({ length: n }, (_, i) => p(i)) });

describe('le lien', () => {
  it('fait l’aller-retour, sans caractère à échapper', () => {
    const s = emballer({ le: '2026-01-10', phrases: [{ ...p(1), question: { ja: '元気ですか', fr: 'Ça va ?' }, aussi: ['例文一です'] }] });
    expect(s).toMatch(/^[\w-]+$/);
    const [r] = deballer(s);
    expect(r).toMatchObject({ le: '2026-01-10', ja: '例文1です', question: { ja: '元気ですか' }, aussi: ['例文一です'] });
    expect(r.variantes).toHaveLength(2);
  });
  it('un lien abîmé ne casse rien', () => {
    expect(deballer('n’importe quoi')).toEqual([]);
    expect(deballer(emballer(paquet(3)).slice(0, 40))).toEqual([]);
    expect(reditesDe({ le: 'hier', phrases: [p(1)] })).toEqual([]);
    expect(reditesDe({ le: '2026-01-10', phrases: [{ ja: 'あ' }, p(1)] })).toHaveLength(1);
  });
});

describe('la liste', () => {
  it('ajouter deux fois ne double rien, et ce qui est retiré le reste', () => {
    const a = reditesDe(paquet(3));
    const sans = fusionnerRedites(a, [{ ...a[1], retiree: true }]);
    expect(toutesRedites({ redites: fusionnerRedites(sans, a), cours: [] })).toHaveLength(2);
  });
  it('le bilan d’un cours enregistré en donne aussi', () => {
    const cours = [
      { le: '2027-01-09T12:00:00Z', duree: 1, eleve: '1', tours: [], bilan: { riho: [{ ...p(1), aussi: [], question: { ja: '', fr: '' } }] } },
    ] as any;
    const [r] = toutesRedites({ cours });
    expect(r).toMatchObject({ le: '2027-01-09', ja: '例文1です' });
    expect(r.question).toBeUndefined();
    expect(toutesRedites({ redites: [{ ...r, retiree: true }], cours })).toEqual([]);
  });
});

describe('la série du jour', () => {
  /** Une leçon par jour ; `ok` dit si la phrase est réussie. Rend la charge et l'état. */
  function vivre(redites: Redite[], n: number, ok: (r: Redite, j: number) => boolean) {
    let cartes: Record<string, EtatCarte> = {};
    const charge: number[] = [];
    for (let j = 0; j < n; j++) {
      const s = serieRedites({ redites, cours: [], cartes }, jour(j));
      charge.push(s.length);
      expect(s.length).toBeLessThanOrEqual(TAILLE_REDITES);
      expect(s.filter((r) => !cartes[cleRedite(r.id)]).length).toBeLessThanOrEqual(NEUVES_PAR_LECON);
      cartes = {
        ...cartes,
        ...noterRedites(
          cartes,
          s.map((r) => ({ id: r.id, juste: ok(r, j), temps: 1500, neuve: !cartes[cleRedite(r.id)] })),
          jour(j),
        ),
      };
    }
    return { cartes, charge };
  }
  it('trois neuves le premier jour, et la réussir le jour même ne compte pas', () => {
    const { cartes, charge } = vivre(reditesDe(paquet(20)), 1, () => true);
    expect(charge).toEqual([3]);
    expect(Object.values(cartes).every((c) => !c.nets)).toBe(true);
  });
  it('vingt phrases toutes réussies : elles viennent seules en deux semaines, puis la charge tombe', () => {
    const { cartes, charge } = vivre(reditesDe(paquet(20)), 40, () => true);
    expect(Object.values(cartes).filter(vientSeule)).toHaveLength(20);
    // Dix-huit jours suffisent.
    expect(Object.values(vivre(reditesDe(paquet(20)), 18, () => true).cartes).filter(vientSeule)).toHaveLength(20);
    expect(Math.max(...charge.slice(20))).toBeLessThanOrEqual(TAILLE_REDITES);
  });
  it('avec une phrase sur trois ratée, toutes finissent quand même par passer', () => {
    let g = 7;
    const hasard = () => (g = (g * 16807) % 2147483647) / 2147483647;
    const { cartes } = vivre(reditesDe(paquet(20)), 28, () => hasard() > 0.33);
    expect(Object.keys(cartes)).toHaveLength(20);
    expect(Object.values(cartes).filter(vientSeule).length).toBeGreaterThanOrEqual(12);
  });
  it('après un jour réussi, on demande la même tournure avec une autre idée', () => {
    const [r] = reditesDe(paquet(1));
    const c = (nets: string[]) => ({ nets }) as unknown as EtatCarte;
    expect(demandeDe(r, undefined)).toMatchObject({ ja: r.ja, variante: false });
    expect(demandeDe(r, c(['a']))).toMatchObject({ ja: r.variantes[0].ja, variante: true });
    expect(demandeDe(r, c(['a', 'b']))).toMatchObject({ ja: r.variantes[1].ja });
    expect(demandeDe({ ...r, variantes: [] }, c(['a']))).toMatchObject({ ja: r.ja, variante: false });
  });
});
