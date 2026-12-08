import kuromoji from 'kuromoji';
import { describe, expect, it } from 'vitest';
import { grouper } from './lecture';

const tk = await new Promise<kuromoji.Tokenizer<kuromoji.IpadicFeatures>>((ok, ko) =>
  kuromoji.builder({ dicPath: 'node_modules/kuromoji/dict/' }).build((e, t) => (e ? ko(e) : ok(t))),
);
const couper = (s: string) => grouper(tk.tokenize(s).map((m) => ({ surface: m.surface_form, pos: m.pos, detail: m.pos_detail_1 })));

describe('morceaux en vrac', () => {
  it('colle particules et auxiliaires au mot plein', () => {
    expect(couper('雨が降りそうだ。')).toEqual(['雨が', '降りそうだ']);
    expect(couper('日本語を勉強し続けている')).toEqual(['日本語を', '勉強し続けている']);
    expect(couper('今度こそ合格する')).toEqual(['今度こそ', '合格する']);
  });
  it('garde la phrase entière une fois recollée', () => {
    const s = '駅まで十分くらいかかる';
    expect(couper(s).join('')).toBe(s);
  });
});
