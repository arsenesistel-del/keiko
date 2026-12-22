import kuromoji from 'kuromoji';
import { beforeAll, describe, expect, it } from 'vitest';
import { lecteurDe, type Lecteur } from '../lecture';
import { diagnostic, ecartOral, jugerDit, jugerDitSouple, lireReponses } from './juge';
import { EXERCICES } from './moteur';

let lire: Lecteur;
beforeAll(
  () =>
    new Promise<void>((ok, ko) =>
      kuromoji.builder({ dicPath: 'node_modules/kuromoji/dict' }).build((err, t) => (err ? ko(err) : ((lire = lecteurDe(t)), ok()))),
    ),
  30_000,
);

describe('lecture', () => {
  it('lit en hiragana', () => {
    expect(lire('もっと早く出ればよかった')).toBe('もっとはやくでればよかった');
    expect(lire('チケットを予約すれば良かった')).toBe('ちけっとをよやくすればよかった');
  });
});

describe('micro', () => {
  const ex = EXERCICES.get('bayokatta.1.0')!;
  const p2 = EXERCICES.get('bayokatta.2.3')!;

  it('palier 1 : la partie manquante, seule ou dans la phrase, même avec d’autres kanji', () => {
    expect(jugerDit(['出ればよかった'], ex.reponses, 1, lire)).toBe(true);
    expect(jugerDit(['もっと早く出れば良かった'], ex.reponses, 1, lire)).toBe(true);
    expect(jugerDit(['もっと早く出たらよかった'], ex.reponses, 1, lire)).toBe(false);
  });

  it('palier 2 : la phrase ou sa fin, même après une hésitation', () => {
    expect(jugerDit(['えーとチケットを予約すれば良かった'], p2.reponses, 2, lire)).toBe(true);
    expect(jugerDit(['予約すればよかった'], p2.reponses, 2, lire)).toBe(true);
    expect(jugerDit(['予約したらいい'], p2.reponses, 2, lire)).toBe(false);
  });

  it('ce qui compte est le son : homophone, phrase sans lecture, chiffres', () => {
    // Le micro choisit d'autres kanji pour le même son : juste.
    expect(jugerDit(['友達に合いたい'], [{ ja: '友達に会いたい' }], 3, lire)).toBe(true);
    // Une phrase de Riho n'a pas de lecture dans le catalogue : le dictionnaire la donne.
    expect(jugerDit(['にほんごをべんきょうしています'], [{ ja: '日本語を勉強しています' }], 3, lire)).toBe(true);
    expect(jugerDit(['3時に起きた'], [{ ja: '三時に起きた' }], 3, lire)).toBe(true);
    expect(jugerDit(['友達に書いたい'], [{ ja: '友達に会いたい' }], 3, lire)).toBe(false);
  });

  it('une variante de Chrome peut être la bonne', () => {
    expect(jugerDit(['出れば良か', '出ればよかった'], ex.reponses, 1, lire)).toBe(true);
  });

  it('chaque réponse du catalogue, relue par kuromoji, passe', () => {
    const rates: string[] = [];
    for (const e of EXERCICES.values())
      for (const r of e.reponses) if (!jugerDit([r.ja], e.reponses, e.palier, (s) => lire(s))) rates.push(`${e.id} ${r.ja}`);
    expect(rates).toEqual([]);
  });
});

describe('diagnostic', () => {
  it('nomme un petit morceau qui manque, en trop ou remplacé', () => {
    expect(diagnostic('じょうずなはずだ', 'じょうずはずだ')).toBe('Il manque な avant はずだ.');
    expect(diagnostic('ほんとうかもしれない', 'ほんとうだかもしれない')).toBe('だ en trop avant かもしれ.');
    expect(diagnostic('あけたまま', 'あけてまま')).toBe('て au lieu de た.');
    expect(diagnostic('あけたまま', 'ぜんぜんちがう')).toBeNull();
  });

  it('lit les réponses du catalogue', () => {
    expect(lireReponses('a|b / c')).toEqual([{ ja: 'a', kana: 'b' }, { ja: 'c' }]);
  });
});

describe('écart à l’oral', () => {
  it('un son proche peut venir du micro comme de la prononciation', () => {
    expect(ecartOral('きょうと', 'きょと')?.genre).toBe('son');
    expect(ecartOral('きって', 'きて')?.message).toContain('っ');
    expect(ecartOral('かぎ', 'かき')?.genre).toBe('son');
    expect(ecartOral('とうきょう', 'とうきょう')).toBeNull();
  });
  it('plusieurs sons différents : autre mot ou autre forme', () => {
    expect(ecartOral('いけばよかった', 'いったらよかった')?.genre).toBe('mot');
  });
});

describe('voyelles parasites à l’oral', async () => {
  const { jugerDitSouple, jugerDit } = await import('./juge');
  const lire = (s: string) => s; // les essais sont déjà en kana
  it('un う ou un い en trop ne casse pas le verdict, et le dit', () => {
    const reps = [{ ja: 'はやくでればよかった' }];
    expect(jugerDit(['はやくでるればよかった'], reps, 3, lire)).toBe(false);
    expect(jugerDitSouple(['はやくでうればよかった'], reps, 3, lire)).toMatch(/う en trop après くで/);
    expect(
      jugerDitSouple(
        ['えっと、ふらんすのくりすますとくらべると、ぜんぜんちがいますう'],
        [{ ja: 'ふらんすのくりすますとくらべると、ぜんぜんちがいます' }],
        3,
        lire,
      ),
    ).toMatch(/en trop/);
  });
  it('une voyelle avalée aussi', () => {
    expect(jugerDitSouple(['でればよかった'], [{ ja: 'でいればよかった' }], 1, lire)).toMatch(/い avalé/);
  });
  it('mais une autre phrase reste fausse', () => {
    expect(jugerDitSouple(['はやくねればよかった'], [{ ja: 'はやくでればよかった' }], 3, lire)).toBeNull();
    expect(jugerDitSouple(['いういういう'], [{ ja: 'いえ' }], 1, lire)).toBeNull();
    expect(jugerDitSouple(['はなしてほしかった'], [{ ja: 'はなしてほしい' }], 1, lire)).toBeNull();
    expect(jugerDitSouple(['たかい'], [{ ja: 'たか' }], 1, lire)).toBeNull();
  });
});

describe('le h de ほしい avalé', () => {
  it('compte juste, avec un mot sur la prononciation', () => {
    const r = [{ ja: '友達に来てほしい' }];
    expect(jugerDitSouple(['友達に来てよし'], r, 3, lire)).toContain('souffle');
    expect(jugerDitSouple(['友達に来ておしい'], r, 3, lire)).toContain('souffle');
    expect(jugerDitSouple(['友達は来てよし'], r, 3, lire)).toBeNull();
  });
});
