import { readFileSync } from 'node:fs';
import kuromoji from 'kuromoji';
import { describe, expect, it } from 'vitest';
import {
  articleDuDossier,
  composerEtape,
  dossierDe,
  dossierDuMoment,
  DOSSIERS,
  enrichir,
  exerciceDe,
  fusionnerAvancee,
  joursAvant,
  lireAppui,
  modele,
  pistesRiho,
  poserDossier,
  prochaineEtape,
  type ADire,
} from './dossier';
import type { Article } from './ia';
import { aligner, normaliser } from './kana';
import { jugerDit, lireReponses } from './kata/juge';
import { contexteArticle, etapesRiho } from './kumite';
import { lecteurDe } from './lecture';
import { fusionnerRiho, nouveauSuivi } from './riho';

const tk = await new Promise<kuromoji.Tokenizer<kuromoji.IpadicFeatures>>((ok, ko) =>
  kuromoji.builder({ dicPath: 'node_modules/kuromoji/dict/' }).build((e, t) => (e ? ko(e) : ok(t))),
);
const lire = lecteurDe(tk);
const D = DOSSIERS[0];
const le = (j: string) => new Date(`${j}T18:00:00`);
const vide = (url?: string): Article => ({ titre: 't', url, paragraphes: ['p'], resume_fr: '', vocabulaire: [], phrases_cles: [], structures: [], questions: [] });

describe('contenu des dossiers', () => {
  for (const d of DOSSIERS) {
    const cartes = d.etapes.flatMap((e) => e.cartes);
    const phrases: [string, ADire][] = cartes.flatMap((c): [string, ADire][] =>
      c.t === 'dire' ? [[c.id, c]] : c.t === 'idee' ? c.morceaux.map((m, i): [string, ADire] => [`${c.id}.${i}`, m]) : [],
    );

    it(`${d.id} : des identifiants uniques`, () => {
      const ids = cartes.map((c) => c.id);
      expect(new Set(ids).size).toBe(ids.length);
    });
    it(`${d.id} : chaque réponse a sa lecture, qui suit l'écriture`, () => {
      for (const [id, p] of phrases)
        for (const r of lireReponses(p.rep)) {
          expect(r.kana, `${id} : ${r.ja}`).toBeTruthy();
          expect(aligner(r.ja, r.kana!), `${id} : ${r.ja} | ${r.kana}`).toBeTruthy();
        }
    });
    it(`${d.id} : le modèle, dit au micro, est jugé juste`, () => {
      for (const [id, p] of phrases) {
        const ex = exerciceDe(d, id, p);
        expect(jugerDit([modele(p)], ex.reponses, 3, lire), id).toBe(true);
        expect(jugerDit([`えっと、${modele(p)}`], ex.reponses, 3, lire), id).toBe(true);
      }
    });
    it(`${d.id} : la lecture écrite à la main et celle du dictionnaire se contredisent rarement`, () => {
      const ecarts = phrases.flatMap(([id, p]) => {
        const r = lireReponses(p.rep)[0];
        return normaliser(lire(r.ja)) === normaliser(r.kana!) ? [] : [`${id} ${normaliser(lire(r.ja))} ≠ ${normaliser(r.kana!)}`];
      });
      expect(ecarts.length, ecarts.join('\n')).toBeLessThanOrEqual(4);
    });
    it(`${d.id} : les morceaux d'une idée restent courts, l'appui se lit`, () => {
      for (const c of cartes) if (c.t === 'idee') for (const m of c.morceaux) expect([...modele(m)].length, modele(m)).toBeLessThanOrEqual(20);
      for (const [, p] of phrases) for (const a of p.appui ?? []) expect(/[ぁ-ヿ一-鿿～]/.test(lireAppui(a).ja), a).toBe(true);
    });
    it(`${d.id} : pas de tiret long`, () => {
      expect(readFileSync(`src/dossiers/${d.id}.ts`, 'utf8')).not.toMatch(/[—–]/);
    });
    it(`${d.id} : la Riho virtuelle reçoit les pistes et une fin assez courte`, () => {
      const ctx = contexteArticle(nouveauSuivi(articleDuDossier(d, ['あ'.repeat(3000)])))!;
      expect(ctx).toContain(pistesRiho(d));
      expect(ctx.length).toBeLessThanOrEqual(2800);
      for (const e of etapesRiho(true, d.fin)) expect(e.consigne.length).toBeLessThanOrEqual(500);
    });
  }
});

describe('dossier', () => {
  it('se reconnaît par le lien ou par le texte collé', () => {
    expect(dossierDe(vide('http://www.meikasensei.com/intermediate/japanese-new-years-eve-2?x=1'))).toBe(D);
    expect(dossierDe(vide('https://meikasensei.com/intermediate/autre/'))).toBeUndefined();
    expect(dossierDe({ titre: '', paragraphes: [D.signes.join('と')] })).toBe(D);
    expect(dossierDe({ titre: '', paragraphes: [D.signes[0]] })).toBeUndefined();
  });
  it('remplace la préparation automatique, mais garde le texte', () => {
    const a = enrichir({ ...vide(D.url), paragraphes: ['texte du site'] });
    expect(a.paragraphes).toEqual(['texte du site']);
    expect(a.phrases_cles).toBe(D.phrases);
    expect(enrichir(vide('https://meikasensei.com/x/')).titre).toBe('t');
  });
  it('s’affiche de son arrivée au lendemain du cours', () => {
    expect(dossierDuMoment(le('2026-12-20'))).toBeUndefined();
    expect(dossierDuMoment(le('2026-12-23'))).toBe(D);
    expect(dossierDuMoment(le('2026-12-27'))).toBe(D);
    expect(dossierDuMoment(le('2026-12-28'))).toBeUndefined();
    expect(joursAvant(D, le('2026-12-23'))).toBe(3);
    expect(joursAvant(D, le('2026-12-26'))).toBe(0);
  });
  it('ne se pose qu’une fois', () => {
    const un = poserDossier([], le('2026-12-23'));
    expect(un).toHaveLength(1);
    expect(poserDossier(un, le('2026-12-24'))).toBe(un);
    expect(poserDossier([], le('2026-11-01'))).toEqual([]);
  });
  it('reprend les phrases ratées au début de l’étape suivante', () => {
    const a = { faites: { texte: '1' }, cartes: { m1: { le: '1', su: false }, m2: { le: '1', su: true } }, reponses: {} };
    const e = prochaineEtape(D, a)!;
    expect(e.id).toBe('tournures');
    const f = composerEtape(D, e, a);
    expect(f[0]).toBe('m1');
    expect(f).not.toContain('m2');
    expect(f).toHaveLength(e.cartes.length + 1);
  });
  it('fusionne deux appareils : la carte la plus récente, le texte où qu’il soit arrivé', () => {
    const base = poserDossier([], le('2026-12-23'))[0];
    const tel = { ...base, article: { ...base.article, paragraphes: ['texte'] }, dossier: { faites: { texte: '2' }, cartes: { m1: { le: '1', su: false } }, reponses: {} } };
    const pc = { ...base, ajoute: '2026-12-24T10:00:00.000Z', dossier: { faites: { tournures: '3' }, cartes: { m1: { le: '2', su: true } }, reponses: {} } };
    for (const [x, y] of [
      [tel, pc],
      [pc, tel],
    ]) {
      const [s] = fusionnerRiho([x], [y]);
      expect(s.article.paragraphes).toEqual(['texte']);
      expect(Object.keys(s.dossier!.faites).sort()).toEqual(['texte', 'tournures']);
      expect(s.dossier!.cartes.m1.su).toBe(true);
    }
    expect(fusionnerAvancee(undefined, undefined)).toBeUndefined();
  });
});
