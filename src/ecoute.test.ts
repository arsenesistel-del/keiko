import { describe, expect, it } from 'vitest';
import { composerDictee, corrigerDictee, phrasesDesKata, type PhraseDictee } from './ecoute';

const ident = (s: string) => s;

describe('dictée', () => {
  it('compose sans doublon, avec un peu de chaque source', () => {
    const kata = phrasesDesKata({});
    expect(kata.length).toBeGreaterThan(8);
    const anki: PhraseDictee[] = [{ ja: 'あしたはあめがふるでしょう。', source: '暗' }];
    const riho: PhraseDictee[] = [{ ja: 'クリスマスはともだちとすごします。', source: '読' }, { ja: '短い', source: '読' }];
    let graine = 1;
    const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
    const d = composerDictee({ kata, anki, riho }, 8, hasard);
    expect(d).toHaveLength(8);
    expect(new Set(d.map((p) => p.ja)).size).toBe(8);
    expect(d.some((p) => p.source === '暗')).toBe(true);
    expect(d.some((p) => p.ja === '短い')).toBe(false);
  });

  it('corrige en kana : juste, presque, faux', () => {
    const p: PhraseDictee = { ja: '明日は雨が降るでしょう。', kana: 'あしたはあめがふるでしょう', source: '暗' };
    expect(corrigerDictee(p, '明日は雨が降るでしょう', ident).note).toBe('juste');
    expect(corrigerDictee(p, 'あしたはあめがふるでしょう。', ident).note).toBe('juste');
    expect(corrigerDictee(p, 'あしたあめがふるでしょう', ident).note).toBe('presque');
    const f = corrigerDictee(p, 'あめ', ident);
    expect(f.note).toBe('faux');
    expect(f.morceaux.some((m) => m.etat === 'manque')).toBe(true);
  });
});
