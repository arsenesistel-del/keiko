import { describe, expect, it } from 'vitest';
import { aligner } from '../kana';
import { noter, type EtatCarte } from '../srs';
import { CATALOGUE, kataParId } from './catalogue';
import { jugerDit, jugerKata, lireReponses } from './juge';
import {
  aidesBequilles,
  bequilles,
  cleExercice,
  enVrac,
  clePlacer,
  cleSaut,
  composer,
  etatKata,
  EXERCICES,
  exercicesDuKata,
  indices,
  bequillesMax,
  katasActifs,
  releve,
  RYTHME,
} from './moteur';

const le = (j: number, h = 20) => new Date(2026, 11, j, h);

describe('catalogue', () => {
  it('identifiants uniques, au moins 5 exercices par palier', () => {
    expect(new Set(CATALOGUE.map((k) => k.id)).size).toBe(CATALOGUE.length);
    for (const k of CATALOGUE) {
      expect(k.p1.length, k.id).toBeGreaterThanOrEqual(5);
      expect(k.p2.length, k.id).toBeGreaterThanOrEqual(5);
      expect(exercicesDuKata(k).filter((e) => e.palier === 3).length, k.id).toBeGreaterThanOrEqual(5);
      expect(exercicesDuKata(k).filter((e) => e.palier === 4).length, k.id).toBeGreaterThanOrEqual(5);
    }
  });

  it('chaque réponse s’aligne sur sa lecture et se juge juste, en kanji comme en kana', () => {
    for (const e of EXERCICES.values())
      for (const r of e.reponses) {
        if (r.kana) expect(aligner(r.ja, r.kana), `${e.id} ${r.ja}`).not.toBeNull();
        expect(jugerKata(r.ja, e.reponses, e.palier === 2), `${e.id} ${r.ja}`).toBe(true);
        if (r.kana) expect(jugerKata(r.kana, e.reponses, e.palier === 2), `${e.id} ${r.kana}`).toBe(true);
      }
  });

  it('la réponse du palier 1 n’est pas déjà écrite dans la phrase', () => {
    for (const k of CATALOGUE) for (const [avant, , apres, , r] of k.p1) expect(avant + apres, k.id).not.toContain(lireReponses(r)[0].ja);
  });
});

describe('jugement', () => {
  const rep = lireReponses('チケットを予約すればよかった|ちけっとをよやくすればよかった');

  it('accepte une fin de phrase qui garde un mot en kanji', () => {
    expect(jugerKata('予約すればよかった', rep, true)).toBe(true);
    expect(jugerKata('よやくすればよかった', rep, true)).toBe(true);
    expect(jugerKata('予約すればよかった。', rep, true)).toBe(true);
  });

  it('refuse une fin sans le mot, une jointure fausse, et les fins au palier 1', () => {
    expect(jugerKata('すればよかった', rep, true)).toBe(false);
    expect(jugerKata('予約したらよかった', rep, true)).toBe(false);
    expect(jugerKata('予約すればよかった', rep, false)).toBe(false);
  });

  it('だ final facultatif, ～てる vaut ～ている', () => {
    const r = lireReponses('部長は会議に出ているはずだ|ぶちょうはかいぎにでているはずだ');
    expect(jugerKata('会議に出ているはず', r, true)).toBe(true);
    expect(jugerKata('会議に出てるはずだ', r, true)).toBe(true);
    expect(jugerKata('会議に出たはずだ', r, true)).toBe(false);
  });

  it('un homophone écrit autrement passe s’il est tapé en kana', () => {
    const r = lireReponses('着いたはずだ|ついたはずだ');
    expect(jugerKata('ついたはずだ', r)).toBe(true);
    expect(jugerKata('ついたはず', r)).toBe(true);
    expect(jugerKata('ついたはずがない', r)).toBe(false);
  });
});

describe('paliers', () => {
  const k = CATALOGUE[0];
  const p1 = exercicesDuKata(k).filter((e) => e.palier === 1);

  it('le palier 2 s’ouvre après 3 réussites nettes, le palier 1 s’acquiert sur deux jours', () => {
    const cartes: Record<string, EtatCarte> = {};
    for (const e of p1.slice(0, 3)) cartes[cleExercice(e.id)] = noter(undefined, 'juste', le(6));
    let e = etatKata(k, cartes);
    expect(e.ouverts).toEqual([1, 2]);
    expect(e.acquis).toBe(0);
    cartes[cleExercice(p1[3].id)] = noter(undefined, 'juste', le(6));
    expect(etatKata(k, cartes).acquis).toBe(0);
    cartes[cleExercice(p1[0].id)] = noter(cartes[cleExercice(p1[0].id)], 'juste', le(9));
    e = etatKata(k, cartes);
    expect(e.acquis).toBe(1);
    expect(e.nets[1]).toBe(4);
  });

  it('le palier 3 s’ouvre après 3 réussites nettes au palier 2', () => {
    const cartes: Record<string, EtatCarte> = {};
    const p2 = exercicesDuKata(k).filter((e) => e.palier === 2);
    for (const e of p1.slice(0, 3)) cartes[cleExercice(e.id)] = noter(undefined, 'juste', le(6));
    for (const e of p2.slice(0, 2)) cartes[cleExercice(e.id)] = noter(undefined, 'juste', le(6));
    expect(etatKata(k, cartes).ouverts).toEqual([1, 2]);
    cartes[cleExercice(p2[2].id, 'oral')] = noter(undefined, 'juste', le(7));
    expect(etatKata(k, cartes).ouverts).toEqual([1, 2, 3]);
  });

  it('au palier 4, une réponse entourée d’autre chose passe', () => {
    const e = EXERCICES.get('hazu.4.0')!;
    expect(jugerDit(['うん、もうすぐ来るはずだよ'], e.reponses, 4)).toBe(true);
    expect(jugerDit(['もうすぐ来る'], e.reponses, 4)).toBe(false);
  });

  it('le placement saute des paliers : acquis, et plus d’exercices neufs en dessous', () => {
    const cartes: Record<string, EtatCarte> = { [cleSaut(k.id)]: { fsrs: {} as any, saut: 2 } };
    const e = etatKata(k, cartes);
    expect(e.acquis).toBe(2);
    expect(e.ouverts).toEqual([1, 2, 3]);
    const items = composer(cartes, { maintenant: le(6), nouveaux: 20, focus: k.id });
    expect(items.every((x) => x.type !== 'ex' || x.ex.palier === 3)).toBe(true);
    expect(items.some((x) => x.type === 'intro')).toBe(false);
  });

  it('palier 5 : placé deux jours en conversation après le palier 4', () => {
    const cartes: Record<string, EtatCarte> = { [cleSaut(k.id)]: { fsrs: {} as any, saut: 4 } };
    let e = etatKata(k, cartes);
    expect(e.acquis).toBe(4);
    expect(e.placer).toEqual({ ouvert: true, jours: 0 });
    cartes[clePlacer(k.id)] = { fsrs: {} as any, nets: ['2026-12-01'] };
    expect(etatKata(k, cartes).acquis).toBe(4);
    cartes[clePlacer(k.id)] = { fsrs: {} as any, nets: ['2026-12-01', '2026-12-03'] };
    e = etatKata(k, cartes);
    expect(e.acquis).toBe(5);
    expect(e.placer.jours).toBe(2);
  });

  it('une réussite avec indice ne compte pas', () => {
    const cartes: Record<string, EtatCarte> = {};
    for (const e of p1) cartes[cleExercice(e.id)] = noter(undefined, 'aide', le(6));
    expect(etatKata(k, cartes).nets[1]).toBe(0);
  });
});

describe('composition', () => {
  it('premier jour : deux kata présentés, puis leurs exercices en alternance', () => {
    const items = composer({}, { maintenant: le(6), nouveaux: 12 });
    expect(items.filter((i) => i.type === 'intro')).toHaveLength(2);
    const exs = items.flatMap((i) => (i.type === 'ex' ? [i.ex] : []));
    expect(exs).toHaveLength(10);
    expect(exs.every((e) => e.palier === 1)).toBe(true);
    expect(exs[0].kata).not.toBe(exs[1].kata);
    expect(items[0].type).toBe('intro');
  });

  it('les dues passent d’abord, la limite du jour est respectée', () => {
    const e = [...EXERCICES.values()][0];
    const cartes = { [cleExercice(e.id)]: noter(undefined, 'faux', le(1)) };
    const items = composer(cartes, { maintenant: le(6), nouveaux: 2 });
    const exs = items.flatMap((i) => (i.type === 'ex' ? [i.ex] : []));
    expect(exs[0]).toBe(e);
    expect(exs).toHaveLength(3);
  });

  it('un kata épuisé laisse sa place au suivant', () => {
    const cartes: Record<string, EtatCarte> = {};
    for (const e of exercicesDuKata(CATALOGUE[0]).filter((x) => x.palier === 1)) cartes[cleExercice(e.id)] = noter(undefined, 'faux', le(6));
    expect(katasActifs(cartes).map((k) => k.id)).toEqual([CATALOGUE[1].id, CATALOGUE[2].id]);
  });

  it('depuis la page d’un kata, rien que lui, et on revoit même sans rien de dû', () => {
    const id = 'hazu';
    const k = kataParId.get(id)!;
    const items = composer({}, { maintenant: le(6), nouveaux: 0, focus: id });
    expect(items.every((i) => (i.type === 'ex' ? i.ex.kata === k : i.type === 'intro' && i.kata === k))).toBe(true);
    expect(items.length).toBeGreaterThan(0);
  });

  it('les béquilles tombent avec les réussites nettes', () => {
    const k = kataParId.get('bayokatta')!;
    const p1 = exercicesDuKata(k).filter((e) => e.palier === 1);
    const cartes: Record<string, EtatCarte> = {};
    expect(bequilles(p1[0], cartes)).toBe(2);
    expect(aidesBequilles(p1[0])[0]).toContain('ば');
    cartes[cleExercice(p1[0].id)] = noter(undefined, 'juste', new Date('2026-12-01T10:00:00Z'));
    expect(bequilles(p1[1], cartes)).toBe(1);
    for (const e of p1.slice(1, 3)) cartes[cleExercice(e.id)] = noter(undefined, 'juste', new Date('2026-12-01T10:00:00Z'));
    expect(bequilles(p1[3], cartes)).toBe(0);
  });

  it('Construire et Répondre ont trois béquilles, dont la phrase modèle', () => {
    const k = kataParId.get('bayokatta')!;
    const p3 = exercicesDuKata(k).filter((e) => e.palier === 3);
    const cartes: Record<string, EtatCarte> = {};
    expect(bequilles(p3[0], cartes)).toBe(3);
    expect(aidesBequilles(p3[0])[1]).toBe(k.exemple[0]);
    cartes[cleExercice(p3[0].id)] = noter(undefined, 'juste', new Date('2026-12-01T10:00:00Z'));
    expect(bequilles(p3[1], cartes)).toBe(2);
  });

  it('jamais d’indice ni de béquille vide, ni d’indice qui répète une béquille', () => {
    const plein = (t: string) => !!t.replace(/[…○　·\s]/g, '');
    for (const e of EXERCICES.values())
      for (let b = 0; b <= bequillesMax(e); b++) {
        const aides = aidesBequilles(e).slice(0, b);
        const l = indices(e, b);
        expect(l.length, `${e.id} b${b}`).toBeGreaterThan(0);
        for (const t of l) {
          expect(plein(t), `${e.id} b${b} « ${t} »`).toBe(true);
          expect(aides, `${e.id} b${b}`).not.toContain(t);
        }
        if (bequilles(e, {}) >= b) for (const t of aides) expect(plein(t), `${e.id} béquille b${b}`).toBe(true);
      }
  });

  it('une phrase sans jointure (Riho) a quand même des indices, et chacun en dit plus', () => {
    const k = { ...kataParId.get('bayokatta')!, id: 'riho', jointures: [], exemple: ['', ''] as [string, string], etiquette: '読' };
    const e = { id: 'riho.x.3.0', kata: k, palier: 3 as const, fr: 'x', reponses: [{ ja: '日本語を勉強しています' }] };
    const l = indices(e);
    expect(l[0]).toBe('日本語…');
    expect(l.length).toBe(3);
    for (let i = 1; i < l.length; i++) expect(l[i].length).toBeGreaterThan(l[i - 1].length);
    expect(bequilles(e, {})).toBe(0);
  });

  it('le vrac ne garde jamais l’ordre de la réponse', () => {
    expect(enVrac(['a', 'b'], 'x')).toEqual(['b', 'a']);
    expect(enVrac(['a', 'b', 'c'], 'y').sort()).toEqual(['a', 'b', 'c']);
  });
});

describe('rythme : on avance même quand les révisions s’accumulent', () => {
  const exs = (items: ReturnType<typeof composer>) => items.flatMap((i) => (i.type === 'ex' ? [i.ex] : []));
  /** Toutes les phrases des paliers 1 à p, réussies deux jours de suite. */
  const sus = (n: number, p: number) => {
    const cartes: Record<string, EtatCarte> = {};
    for (const k of CATALOGUE.slice(0, n))
      for (const e of exercicesDuKata(k).filter((x) => x.palier <= p)) cartes[cleExercice(e.id)] = noter(noter(undefined, 'juste', le(1)), 'juste', le(2));
    return cartes;
  };

  it('la relève : un palier acquis fait taire ceux d’en dessous, Répondre continue de se réviser', () => {
    const cartes = sus(1, 4);
    const e = etatKata(CATALOGUE[0], cartes);
    expect(e.acquis).toBe(4);
    const paliers = exercicesDuKata(CATALOGUE[0]).filter((x) => !releve(x, e)).map((x) => x.palier);
    expect(new Set(paliers)).toEqual(new Set([4]));
  });

  it('garde des places au neuf quand tout est à revoir', () => {
    const cartes = sus(20, 1);
    const maintenant = new Date(2027, 5, 1, 20);
    const sans = exs(composer(cartes, { maintenant, nouveaux: 12, taille: 16 })).filter((e) => !cartes[cleExercice(e.id)]);
    const avec = exs(composer(cartes, { maintenant, nouveaux: 12, taille: 16, neufsMin: 4 }));
    expect(sans).toHaveLength(0);
    expect(avec).toHaveLength(16);
    // Vingt structures à trois phrases : plus de trois leçons de retard, on ralentit le neuf de moitié.
    expect(avec.filter((e) => !cartes[cleExercice(e.id)])).toHaveLength(2);
    const peu = sus(10, 1);
    expect(exs(composer(peu, { maintenant, nouveaux: 12, taille: 16, neufsMin: 4 })).filter((e) => !peu[cleExercice(e.id)])).toHaveLength(4);
  });

  it('étale les révisions : trois phrases par structure, une seule si elle est mûre', () => {
    const cartes = { ...sus(3, 4) };
    const maintenant = new Date(2027, 11, 1, 20);
    const parKata = new Map<string, number>();
    for (const e of exs(composer(cartes, { maintenant, nouveaux: 0, taille: 16 }))) parKata.set(e.kata.id, (parKata.get(e.kata.id) ?? 0) + 1);
    expect([...parKata.values()].every((n) => n <= RYTHME.duesParKataMur)).toBe(true);
  });

  it('une structure dont il a besoin passe devant le catalogue, et dit pourquoi', () => {
    const k = CATALOGUE[30];
    const items = composer({}, { maintenant: le(6), nouveaux: 12, taille: 16, besoins: [{ kata: k.id, raison: 'test' }] });
    expect(items[0]).toMatchObject({ type: 'intro', kata: { id: k.id }, raison: 'test' });
  });
});
