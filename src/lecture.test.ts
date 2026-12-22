import kuromoji from 'kuromoji';
import { describe, expect, it } from 'vitest';
import { grouper, lecteurDe } from './lecture';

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

describe('lectures courantes', () => {
  const lire = lecteurDe(tk);
  it.each([
    ['一人で京都に行った', 'ひとりできょうとにいった'],
    ['二人は日本人だ', 'ふたりはにほんじんだ'],
    ['お腹が空いてきた', 'おなかがすいてきた'],
    ['店はまだ開いているはずだ', 'みせはまだあいているはずだ'],
    ['雪が降りそうだ', 'ゆきがふりそうだ'],
    ['九時に、三十分だけ', 'くじに、さんじゅっぷんだけ'],
    ['一日中立ちっぱなし', 'いちにちじゅうたちっぱなし'],
    ['もう一回、何て言うんだっけ', 'もういっかい、なんていうんだっけ'],
    ['三日で', 'みっかで'],
  ])('%s', (ja, kana) => expect(lire(ja)).toBe(kana));
  it('laisse les autres sens tranquilles', () => {
    expect(lire('試験を行った')).toBe('しけんをおこなった');
    expect(lire('本を開いた')).toBe('ほんをひらいた');
    expect(lire('次の駅で降ります')).toBe('つぎのえきでおります');
    expect(lire('救急車を呼ぶ')).toBe('きゅうきゅうしゃをよぶ');
    expect(lire('十人います')).toBe('じゅうにんいます');
    expect(lire('準備は十分だ')).toBe('じゅんびはじゅうぶんだ');
  });
});
