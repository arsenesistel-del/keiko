import { describe, expect, it } from 'vitest';
import type { Article } from './ia';
import type { Item } from './kata/moteur';
import { nouveauSuivi } from './riho';
import { avecEcoute, exercicesRiho, suggestionDuJour } from './seance';

const article = (): Article =>
  ({
    titre: '雪の日',
    url: 'https://exemple.test/a',
    paragraphes: ['今日は雪が降った。'],
    vocabulaire: [],
    phrases_cles: [
      { ja: '雪が降ったので、家にいた。', fr: 'Comme il a neigé, je suis resté chez moi.', note: 'ので' },
      { ja: '', fr: 'vide', note: '' },
    ],
    structures: [],
    questions: [],
  }) as unknown as Article;

describe('séance composée', () => {
  it('les phrases de Riho entrent la semaine du cours, puis sortent', () => {
    const s = { ...nouveauSuivi(article()), ajoute: '2026-12-07T09:00:00Z' };
    const exs = exercicesRiho([s], new Date('2026-12-09T09:00:00Z'));
    expect(exs).toHaveLength(1);
    expect(exs[0].palier).toBe(3);
    expect(exs[0].kata.etiquette).toContain('読');
    expect(exercicesRiho([s], new Date('2026-12-20T09:00:00Z'))).toHaveLength(0);
  });

  it('les phrases à répéter se glissent au tiers et aux deux tiers', () => {
    const items = Array.from({ length: 9 }, (_, i) => ({ type: 'intro', kata: { id: `k${i}` } }) as unknown as Item);
    const res = avecEcoute(items, [{ ja: 'あ', source: '型' }, { ja: 'い', source: '型' }]);
    expect(res).toHaveLength(11);
    expect(res.findIndex((i) => i.type === 'ecoute')).toBe(3);
    expect(res[0].type).toBe('intro');
    expect(res[res.length - 1].type).toBe('intro');
    expect(avecEcoute(items.slice(0, 2), [{ ja: 'あ', source: '型' }])).toHaveLength(2);
  });

  it('une seule proposition pour finir : vidéo le lundi, sinon la journée', () => {
    expect(suggestionDuJour(new Date('2026-12-07T19:00:00'), { riho: [] }, undefined)?.route.nom).toBe('video');
    expect(suggestionDuJour(new Date('2026-12-07T19:00:00'), { riho: [] }, { video: true } as never)?.route.nom).toBe('article');
    expect(suggestionDuJour(new Date('2026-12-12T19:00:00'), { riho: [] }, undefined)?.route.nom).toBe('journal');
  });
});
