import { describe, expect, it } from 'vitest';
import { composer } from './kata/moteur';
import { exercicesEpisode, exercicesRecents, fusionnerSaga, kataDeForme, kataDuTexte, lignesAnki, lireEpisode, nomEpisode, titreEpisode, type EpisodeSaga } from './saga';

const BRUT = `Saga 2 · Épisode 4 · 雪の夜 · 3 décembre 2026

夜の十時に、私は店に入った。外は雪が降っていた。
「明日は休みのはずだ」と彼は言った。私は、早く帰ることにした。

Mots nouveaux
除雪車（じょせつしゃ） : chasse-neige
Tournures nouvelles
～ことにする : décider de`;

const episode = (): EpisodeSaga => ({
  ...lireEpisode(BRUT)!,
  ajoute: '2026-12-03T22:00:00Z',
  analyse: {
    tournures: [{ forme: '～はずだ', sens: 'devrait', exemple: '明日は休みのはずだ' }],
    phrases: [
      { fr: 'Le magasin devrait être ouvert.', ja: '店は開いているはずだ。', kana: 'みせはあいているはずだ。', forme: '～はずだ' },
      { fr: 'Le chasse-neige est passé.', ja: '除雪車が来た。', kana: 'まちがい', forme: '' },
    ],
    questions: [{ ja: '彼は何と言いましたか。', fr: 'Il a dit quoi ?', consigne: 'Que demain, c’est congé.', reponse: '明日は休みだと言った。', kana: 'あしたはやすみだといった。' }],
    mots: [{ mot: '除雪車', lecture: 'じょせつしゃ', sens: 'chasse-neige', phrase: '除雪車が来た。' }],
  },
});

describe('la Saga', () => {
  it('lit l’en-tête, le texte et les listes de fin', () => {
    const e = lireEpisode(BRUT)!;
    expect(e).toMatchObject({ cle: 's2e4', saga: 2, numero: 4, titre: '雪の夜', date: '3 décembre 2026' });
    expect(e.texte.startsWith('夜の十時に')).toBe(true);
    expect(e.texte).not.toContain('Mots');
    expect(e.nouveautes).toContain('～ことにする : décider de');
    expect(nomEpisode(e)).toBe('Saga 2 · Épisode 4 · 雪の夜');
  });

  it('accepte un texte sans en-tête, refuse un texte sans japonais', () => {
    const e = lireEpisode('夜の十時に、私は店に入った。外は雪が降っていた。私は、早く帰ることにした。');
    expect(e?.cle.startsWith('texte:')).toBe(true);
    expect(lireEpisode('Bonjour, ceci est un texte en français sans japonais du tout.')).toBeNull();
  });

  it('retrouve les kata du catalogue dans le texte', () => {
    const ids = kataDuTexte(lireEpisode(BRUT)!.texte).map((x) => x.kata.id);
    expect(ids).toContain('hazu');
    expect(ids).toContain('kotonisuru');
    expect(kataDeForme('～はずだ')?.id).toBe('hazu');
    expect(kataDeForme('～てあげる')).toBeUndefined();
  });

  it('fait des exercices des paliers 3 et 4, la lecture gardée seulement si elle colle', () => {
    const exs = exercicesEpisode(episode());
    expect(exs.map((e) => e.id)).toEqual(['saga.s2e4.3.0', 'saga.s2e4.3.1', 'saga.s2e4.4.0']);
    expect(exs[0].reponses[0].kana).toBe('みせはあいているはずだ');
    expect(exs[1].reponses[0].kana).toBeUndefined();
    expect(exs[0].kata).toMatchObject({ id: 'saga', ja: '～はずだ', saga: '雪の夜' });
    expect(exs[0].kata.jointures.length).toBeGreaterThan(0);
  });

  it('entre dans le 稽古 du jour, sans présentation, au plus 5 par séance', () => {
    const extra = exercicesRecents([episode()]);
    const items = composer({}, { maintenant: new Date('2026-12-04T10:00:00Z'), nouveaux: 12, extra, extraMax: 2 });
    const saga = items.filter((i) => i.type === 'ex' && i.ex.kata.saga);
    expect(saga.length).toBe(2);
    expect(items.some((i) => i.type === 'intro' && i.kata.saga)).toBe(false);
    const seul = composer({}, { maintenant: new Date('2026-12-04T10:00:00Z'), nouveaux: 12, extra, focus: 'saga' });
    expect(seul.length).toBe(3);
  });

  it('fusionne les épisodes des deux appareils en gardant l’analyse', () => {
    const avec = episode();
    const sans = { ...avec, analyse: undefined, ajoute: '2026-12-05T00:00:00Z' };
    expect(fusionnerSaga([sans], [avec])[0].analyse).toBeDefined();
    expect(fusionnerSaga([avec], [sans])[0].analyse).toBeDefined();
  });

  it('prépare les lignes pour Anki', () => {
    const e = episode();
    expect(lignesAnki(e.analyse!, e)).toBe('除雪車\tじょせつしゃ\tchasse-neige\t除雪車が来た。\tSaga 2 · Épisode 4 · 雪の夜');
  });

  it('sans en-tête, le titre saute la date', () => {
    const texte = '十二月二十一日、月曜日。\n朝から雪が降っていた。カイトは窓の外を見た。';
    expect(lireEpisode(texte)?.titre).toBe('朝から雪が降っていた');
    expect(titreEpisode({ titre: '十二月二十一日、月曜日。', texte })).toBe('朝から雪が降っていた');
    expect(titreEpisode({ titre: '冬至', texte })).toBe('冬至');
  });
});
