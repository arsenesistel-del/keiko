import { describe, expect, it } from 'vitest';
import { normaliser } from './kana';
import { deplier } from './kihon';
import { COURS_REGLES } from './regles-cours';
import {
  cleRegleCours,
  enChiffres,
  exerciceToi,
  JOURS_REGLE,
  jugerReponses,
  noterRegles,
  questionRegle,
  questionsNeuves,
  regleDuJour,
  reponsesDe,
  type ResultatRegle,
} from './regles';
import type { EtatCarte } from './srs';

const jour = (n: number) => new Date(Date.UTC(2026, 11, 27 + n, 19));

describe('le contenu des règles', () => {
  it('chaque règle a ses pages, son tri, douze questions et deux phrases à soi', () => {
    expect(new Set(COURS_REGLES.map((r) => r.id)).size).toBe(COURS_REGLES.length);
    for (const r of COURS_REGLES) {
      expect(r.pages.length, r.id).toBeGreaterThanOrEqual(2);
      expect(r.tri.length, r.id).toBeGreaterThanOrEqual(6);
      expect(r.dire, r.id).toHaveLength(12);
      expect(r.toi, r.id).toHaveLength(2);
    }
  });
  it('le tri a toujours un bon choix, jamais deux fois le même, et pas toujours à la même place', () => {
    for (const r of COURS_REGLES) {
      for (const [vu, choix, bon, pourquoi] of r.tri) {
        expect(choix[bon], `${r.id} ${vu}`).toBeTruthy();
        expect(new Set(choix).size, vu).toBe(choix.length);
        expect(pourquoi, vu).toBeTruthy();
      }
      expect(new Set(r.tri.map((t) => t[2])).size, r.id).toBeGreaterThan(1);
    }
  });
  it('chaque réponse a une lecture complète, sans kanji ni crochet oublié', () => {
    for (const r of COURS_REGLES)
      for (const q of r.dire)
        for (const x of deplier(q.rep)) {
          expect(x.ja, q.rep).not.toMatch(/[[\]{}|/]/);
          expect(x.kana, q.rep).toMatch(/^[ぁ-ゖァ-ヺー、。・]+$/);
        }
  });
  it('chaque réponse est jugée juste, en kanji, en chiffres et en kana ; un début n’est pas une réponse', () => {
    for (const r of COURS_REGLES)
      for (let n = 0; n < r.dire.length; n++) {
        const q = questionRegle(`${r.id}.${n}`)!;
        for (const x of q.reponses) {
          expect(jugerReponses(q.reponses, [x.ja]).juste, x.ja).toBe(true);
          expect(jugerReponses(q.reponses, [x.kana!]).juste, x.kana).toBe(true);
          expect(jugerReponses(q.reponses, [`えっと、${x.ja}。`]).juste, x.ja).toBe(true);
        }
        expect(jugerReponses(q.reponses, [normaliser(q.reponses[0].ja).slice(0, 1)]).juste, q.rep).toBe(false);
      }
  });
  it('dire le verbe de départ n’est pas dire la réponse', () => {
    for (const r of COURS_REGLES)
      r.dire.forEach((_, n) => {
        const q = questionRegle(`${r.id}.${n}`)!;
        if (q.enJaponais) expect(jugerReponses(q.reponses, [q.grand]).juste, `${r.id} ${q.grand}`).toBe(false);
      });
  });
  it('sa phrase entre dans les limites du serveur', () => {
    for (const r of COURS_REGLES)
      for (const n of [0, 1]) {
        const e = exerciceToi(r, n);
        expect(e.fr.length).toBeLessThanOrEqual(400);
        expect(e.kata.ja.length).toBeLessThanOrEqual(40);
        expect(e.kata.sens.length).toBeLessThanOrEqual(300);
        expect(e.kata.jointures.length).toBeLessThanOrEqual(6);
        expect(Math.max(...e.kata.jointures.map((j) => j.length))).toBeLessThanOrEqual(120);
      }
  });
});

describe('les nombres', () => {
  it('le micro peut les écrire en chiffres', () => {
    expect(enChiffres('五月二十六日')).toBe('5月26日');
    expect(enChiffres('二十分')).toBe('20分');
    expect(enChiffres('十日')).toBe('10日');
    expect(reponsesDe('二[に]か月[げつ]').map((r) => r.ja)).toEqual(expect.arrayContaining(['二か月', '2か月', '2ヶ月', '2ヵ月']));
  });
  it('deux mois n’est pas février', () => {
    expect(jugerReponses(reponsesDe('二[に]か月[げつ]'), ['2月']).juste).toBe(false);
    expect(jugerReponses(reponsesDe('一時間[いちじかん]'), ['1時']).juste).toBe(false);
  });
});

describe('la progression', () => {
  const tout = (cles: string[], ok = true): ResultatRegle[] => cles.map((cle) => ({ cle, juste: ok, dit: 'x', temps: 1200 }));
  /** n jours de leçons, tous réussis (ou selon `ok`). */
  function vivre(n: number, ok: (id: string, j: number) => boolean = () => true) {
    let cartes: Record<string, EtatCarte> = {};
    const jours = [];
    for (let j = 0; j < n; j++) {
      const it = regleDuJour({ cartes }, jour(j));
      jours.push(it);
      if (!it) continue;
      const cles = [...it.rappel, ...(it.id ? questionsNeuves(COURS_REGLES.find((r) => r.id === it.id)!) : [])];
      const rs = cles.flatMap((c) => tout([c], ok(c.split('.')[0], j)));
      cartes = { ...cartes, ...noterRegles(cartes, it, rs, jour(j)) };
      expect(regleDuJour({ cartes }, jour(j)), 'une seule fois par jour').toBeNull();
    }
    return { cartes, jours };
  }
  it('une règle neuve par jour, dans l’ordre, sans réponses comptées le premier jour', () => {
    const { cartes, jours } = vivre(3);
    expect(jours.map((x) => x!.id)).toEqual(COURS_REGLES.slice(0, 3).map((r) => r.id));
    expect(jours[0]!.rappel).toEqual([]);
    expect(jours[1]!.rappel).toHaveLength(2);
    expect(jours[2]!.rappel).toHaveLength(4);
    expect(cartes[cleRegleCours('groupes')].nets).toHaveLength(2);
  });
  it('des jours sautés ne font sauter aucune règle', () => {
    let cartes: Record<string, EtatCarte> = {};
    const it0 = regleDuJour({ cartes }, jour(0))!;
    cartes = noterRegles(cartes, it0, [], jour(0));
    expect(regleDuJour({ cartes }, jour(9))!.id).toBe(COURS_REGLES[1].id);
  });
  it('tout réussi : les douze tiennent en moins de trois semaines, puis plus rien', () => {
    const { cartes, jours } = vivre(30);
    for (const r of COURS_REGLES) expect(cartes[cleRegleCours(r.id)].nets!.length, r.id).toBe(JOURS_REGLE);
    const fin = jours.findIndex((x) => !x);
    expect(fin).toBeGreaterThan(12);
    expect(fin).toBeLessThan(22);
  });
  it('la charge reste bornée, et une règle ratée revient sans bloquer les autres', () => {
    const { cartes, jours } = vivre(40, (id) => id !== 'dates');
    for (const it of jours) expect(it?.rappel.length ?? 0).toBeLessThanOrEqual(6);
    expect(cartes[cleRegleCours('pot')].nets).toHaveLength(JOURS_REGLE);
    expect(jours[39]!.rappel.every((c) => c.startsWith('dates.'))).toBe(true);
  });
  it('juste mais lent, ou une seule faute : le jour ne compte pas', () => {
    const c = { [cleRegleCours('nai')]: { fsrs: { last_review: jour(0).toISOString(), reps: 1 } } as unknown as EtatCarte };
    const it0 = { rappel: ['nai.8', 'nai.9'] };
    const lent = noterRegles(
      c,
      it0,
      [
        { cle: 'nai.8', juste: true, dit: 'x', temps: 6000 },
        { cle: 'nai.9', juste: true, dit: 'x', temps: null },
      ],
      jour(1),
    );
    expect(lent[cleRegleCours('nai')].nets).toBeUndefined();
    const faute = noterRegles(c, it0, [...tout(['nai.8']), ...tout(['nai.9'], false)], jour(1));
    expect(faute[cleRegleCours('nai')].nets).toBeUndefined();
  });
});
