import { describe, expect, it } from 'vitest';
import {
  cleFiche,
  FICHES_FORMES,
  FICHES_REGLES,
  ficheParId,
  joursSus,
  noterFiche,
  pileDuJour,
  TABLEAUX,
  TAILLE_PILE,
} from './fiches';
import { CATALOGUE } from './kata/catalogue';
import { REGLES } from './kihon';
import type { EtatCarte } from './srs';
import type { Faute } from './stockage';

const le = (jour: number, h = 18) => new Date(2026, 11, jour, h);
const faute = (ex: string, donne: string, correction: string, jour = 23, plus: Partial<Faute> = {}): Faute => ({
  ex,
  donne,
  correction,
  le: le(jour).toISOString(),
  ...plus,
});
const BA = faute('bayokatta.1.0', '出てばよかった', '出ればよかった');

describe('les fiches', () => {
  it('chaque règle a son tableau, sans tableau orphelin', () => {
    expect(Object.keys(TABLEAUX).sort()).toEqual(REGLES.map((r) => r.id).sort());
    for (const f of [...FICHES_REGLES, ...FICHES_FORMES]) {
      expect(f.cle, f.id).toBeTruthy();
      expect(f.lignes.length, f.id).toBeGreaterThan(2);
    }
  });
  it('les formes viennent de la même conjugaison que l’échauffement', () => {
    const tai = ficheParId('forme:tai')!;
    expect(tai.lignes.map((x) => x.a)).toEqual(['買いたい', '飲みたい', '書きたい', '話したい', '食べたい', 'したい', '来[き]たい']);
    expect(ficheParId('forme:ba')).toBeNull();
  });
  it('chaque structure du catalogue a une fiche lisible', () => {
    for (const k of CATALOGUE.filter((x) => !x.kit)) {
      const f = ficheParId(`kata:${k.id}`)!;
      expect(f.lignes.length, k.id).toBeGreaterThan(0);
      for (const x of f.lignes) expect(x.a.trim(), k.id).toBeTruthy();
    }
  });
  it('la précision en français d’une jointure passe à gauche', () => {
    expect(ficheParId('kata:bayokatta')!.lignes[1]).toEqual({ quand: 'regretter de l’avoir fait', a: 'V-なければ + よかった' });
  });
});

describe('la pile du jour', () => {
  it('une faute de forme ramène la règle, avec sa phrase et ce qu’il avait dit', () => {
    const [t] = pileDuJour({ cartes: {}, fautes: [BA] }, le(23, 20));
    expect(t.fiche.id).toBe('regle:ba');
    expect(t.demande.fr).toContain('partir plus tôt');
    expect(t.reponse).toBe('もっと早く出ればよかった。');
    expect(t.faute!.donne).toBe('出てばよかった');
  });
  it('une structure séchée compte aussi, sauf si elle est passée depuis', () => {
    const rate = { fsrs: { last_review: le(22).toISOString() }, dernier: 'faux', rateLe: '2026-12-22' } as unknown as EtatCarte;
    const pile = (c: EtatCarte) => pileDuJour({ cartes: { 'kata:hazu.1.0:oral': c }, fautes: [] }, le(23)).map((t) => t.fiche.id);
    expect(pile(rate)).toEqual(['kata:hazu']);
    expect(pile({ ...rate, dernier: 'juste', nets: ['2026-12-23'] })).toEqual([]);
  });
  it('une forme ratée à l’échauffement ramène sa fiche', () => {
    const c = { fsrs: { last_review: le(23).toISOString() }, dernier: 'faux' } as unknown as EtatCarte;
    const ids = pileDuJour({ cartes: { 'forme:tai': c, 'forme:te': c }, fautes: [] }, le(23, 20)).map((t) => t.fiche.id);
    expect(ids.sort()).toEqual(['forme:tai', 'regle:te']);
  });
  it('ni vocabulaire, ni vieille faute, ni phrase libre sans règle', () => {
    const fautes = [
      faute('hazu.3.0', '猫', '犬', 23, { categorie: 'vocabulaire' }),
      faute('hazu.1.0', 'あ', 'い', 1),
      faute('journal', '今日は楽しい', '昨日は雨だった'),
    ];
    expect(pileDuJour({ cartes: {}, fautes }, le(23, 20))).toEqual([]);
  });
  it('cinq fiches par jour, pas une de plus après les avoir relues', () => {
    const cartes: Record<string, EtatCarte> = {};
    for (const k of CATALOGUE.filter((x) => !x.kit).slice(0, 9))
      cartes[`kata:${k.id}.1.0:oral`] = { fsrs: { last_review: le(23).toISOString() }, dernier: 'faux', rateLe: '2026-12-23' } as unknown as EtatCarte;
    const pile = pileDuJour({ cartes, fautes: [] }, le(23, 19));
    expect(pile).toHaveLength(TAILLE_PILE);
    for (const t of pile) cartes[cleFiche(t.fiche.id)] = noterFiche(undefined, true, le(23, 20));
    expect(pileDuJour({ cartes, fautes: [] }, le(23, 21))).toEqual([]);
    expect(pileDuJour({ cartes, fautes: [] }, le(24))).toHaveLength(TAILLE_PILE);
  });
  it('sue deux jours, elle sort ; une nouvelle faute la ramène', () => {
    const k = cleFiche('regle:ba');
    let c = noterFiche(undefined, true, le(23, 20));
    expect(pileDuJour({ cartes: { [k]: c }, fautes: [BA] }, le(23, 21))).toEqual([]);
    expect(pileDuJour({ cartes: { [k]: c }, fautes: [BA] }, le(24))).toHaveLength(1);
    c = noterFiche(c, true, le(24));
    expect(pileDuJour({ cartes: { [k]: c }, fautes: [BA] }, le(25))).toEqual([]);
    expect(pileDuJour({ cartes: { [k]: c }, fautes: [BA, { ...BA, le: le(25).toISOString() }] }, le(25, 20))).toHaveLength(1);
  });
  it('sue après « À revoir » le même jour : finie pour aujourd’hui, mais pas comptée', () => {
    const k = cleFiche('regle:ba');
    const c = noterFiche(noterFiche(undefined, false, le(23, 20)), true, le(23, 21));
    expect(joursSus(c, BA.le)).toBe(0);
    expect(pileDuJour({ cartes: { [k]: c }, fautes: [BA] }, le(23, 22))).toEqual([]);
    expect(pileDuJour({ cartes: { [k]: c }, fautes: [BA] }, le(24))).toHaveLength(1);
  });
});
