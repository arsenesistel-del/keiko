import kuromoji from 'kuromoji';
import { describe, expect, it } from 'vitest';
import { normaliser } from './kana';
import {
  bilanFormes,
  cleForme,
  etatFormes,
  expliquer,
  FORMES,
  jugerForme,
  noterFormes,
  question,
  serieFormes,
  VERBES,
  type ResultatForme,
} from './katsuyo';
import { lecteurDe } from './lecture';

const tk = await new Promise<kuromoji.Tokenizer<kuromoji.IpadicFeatures>>((ok, ko) =>
  kuromoji.builder({ dicPath: 'node_modules/kuromoji/dict/' }).build((e, t) => (e ? ko(e) : ok(t))),
);
const lire = lecteurDe(tk);
const q = (forme: string, verbe: string) => question({ forme, verbe })!;
const dit = (forme: string, verbe: string) => q(forme, verbe).mots[0].ja;

describe('conjugaison', () => {
  it('conjugue chaque terminaison', () => {
    expect(['kau', 'kaku', 'nugu', 'hanasu', 'matsu', 'yobu', 'nomu', 'noru', 'taberu', 'suru', 'kuru', 'iku'].map((v) => dit('ba', v))).toEqual([
      '買えば',
      '書けば',
      '脱げば',
      '話せば',
      '待てば',
      '呼べば',
      '飲めば',
      '乗れば',
      '食べれば',
      'すれば',
      '来れば',
      '行けば',
    ]);
    expect(['kau', 'kaku', 'nugu', 'hanasu', 'matsu', 'yobu', 'nomu', 'noru', 'taberu', 'suru', 'kuru', 'iku'].map((v) => dit('ta', v))).toEqual([
      '買った',
      '書いた',
      '脱いだ',
      '話した',
      '待った',
      '呼んだ',
      '飲んだ',
      '乗った',
      '食べた',
      'した',
      '来た',
      '行った',
    ]);
    expect(dit('nai', 'kau')).toBe('買わない');
    expect(dit('pot', 'suru')).toBe('できる');
    expect(q('nai', 'kuru').mots[0].kana).toBe('こない');
    expect(q('tara', 'asobu').modele).toEqual({ ja: '友達と遊んだら', kana: 'ともだちとあそんだら' });
  });

  it('chaque forme de chaque verbe est jugée juste telle quelle, à l’écrit comme lue par le micro', () => {
    for (const f of FORMES)
      for (const v of VERBES) {
        const x = q(f.id, v.id);
        expect(jugerForme(x, [x.modele.ja]).juste, x.modele.ja).toBe(true);
        expect(jugerForme(x, [x.modele.kana!]).juste, x.modele.ja).toBe(true);
        expect(jugerForme(x, [x.mots[0].ja], lire).juste, x.modele.ja).toBe(true);
        expect(expliquer(x)).not.toMatch(/undefined/);
      }
  });

  it('une forme ne passe jamais pour une autre du même verbe', () => {
    const permis = new Set(['you<nai', 'te<naide']);
    const confus: string[] = [];
    for (const v of VERBES)
      for (const a of FORMES)
        for (const b of FORMES)
          if (a !== b && !permis.has(`${a.id}<${b.id}`) && jugerForme(q(a.id, v.id), [q(b.id, v.id).modele.ja], lire).juste)
            confus.push(`${a.id}<${b.id} ${v.id}`);
    expect(confus).toEqual([]);
  });
});

describe('jugement au micro', () => {
  it('accepte le poli, la hésitation et le verbe seul', () => {
    expect(jugerForme(q('nai', 'nomu'), ['水は飲みません'], lire).juste).toBe(true);
    expect(jugerForme(q('ba', 'nomu'), ['えっと、飲めば'], lire).juste).toBe(true);
    expect(jugerForme(q('must', 'kaeru'), ['家に帰らないといけない'], lire).juste).toBe(true);
    expect(jugerForme(q('ta', 'miru'), ['映画を観た'], lire).juste).toBe(true);
    expect(jugerForme(q('tai', 'taberu'), ['朝ご飯が食べたいです'], lire).juste).toBe(true);
  });
  it('refuse les formes qui n’existent pas', () => {
    expect(jugerForme(q('ba', 'taberu'), ['朝ご飯を食べば'], lire).juste).toBe(false);
    expect(jugerForme(q('ba', 'deru'), ['部屋を出てば'], lire).juste).toBe(false);
    expect(jugerForme(q('nai', 'kau'), ['切符を買あない'], lire).juste).toBe(false);
    expect(jugerForme(q('ba', 'nomu'), ['水を飲んだら'], lire).juste).toBe(false);
  });
  it('un autre verbe ne passe pas', () => {
    expect(jugerForme(q('ta', 'miru'), ['水を飲みました'], lire).juste).toBe(false);
  });
  it('la particule est signalée sans casser la forme', () => {
    expect(jugerForme(q('ba', 'au'), ['友達を会えば'], lire)).toEqual({ juste: true, particule: '友達に' });
    expect(q('pot', 'suru').modele.ja).toBe('宿題ができる');
    expect(jugerForme(q('pot', 'nomu'), ['水を飲める'], lire)).toEqual({ juste: true });
  });
  it('explique la règle sur le verbe même', () => {
    expect(expliquer(q('ba', 'nomu'))).toBe('飲む : む devient め, puis ば.');
    expect(expliquer(q('ba', 'taberu'))).toBe('食べる perd son る, puis on ajoute れば : 食べ + れば.');
    expect(expliquer(q('ta', 'iku'))).toContain('った');
    expect(expliquer(q('nai', 'kaeru'))).toContain('il ressemble à 食べる');
    expect(expliquer(q('nai', 'tsukuru'))).not.toContain('ressemble');
  });
});

describe('la série et le suivi', () => {
  const le = (j: number) => new Date(2026, 11, j, 20);
  const vide = { cartes: {}, fautes: [] };
  it('dix verbes différents, deux formes visées, jamais deux terminaisons pareilles de suite', () => {
    for (let j = 1; j <= 28; j++) {
      const s = serieFormes(vide, le(j));
      expect(s).toHaveLength(10);
      expect(new Set(s.map((t) => t.verbe)).size).toBe(10);
      expect(s.filter((t) => t.forme === 'ba')).toHaveLength(4);
      expect(s.filter((t) => t.forme === 'te')).toHaveLength(3);
    }
    expect(serieFormes(vide, le(3))).toEqual(serieFormes(vide, le(3)));
  });
  it('une forme repérée dans ses fautes passe devant', () => {
    const f = { ex: 'hazu.1.0', le: le(1).toISOString(), donne: '飲ない', correction: '飲まない' };
    const s = serieFormes({ cartes: {}, fautes: [f, { ...f, le: le(2).toISOString() }] }, le(3));
    expect(s.filter((t) => t.forme === 'nai')).toHaveLength(4);
  });
  it('trois bons jours et la forme tient ; elle laisse la place aux suivantes', () => {
    let cartes = {};
    for (const j of [1, 2, 3]) {
      const rs: ResultatForme[] = serieFormes({ cartes, fautes: [] }, le(j)).map((t) => ({ ...t, juste: true, dit: 'x', temps: 1500 }));
      cartes = { ...cartes, ...noterFormes(cartes, rs, le(j)) };
    }
    const e = etatFormes(cartes, le(3));
    expect(e.filter((x) => x.etat === 'tenue').map((x) => x.forme.id)).toEqual(['ba', 'te']);
    const s = serieFormes({ cartes, fautes: [] }, le(4));
    expect(s.filter((t) => t.forme === 'ba').length).toBeLessThanOrEqual(1);
  });
  it('juste mais lent ne suffit pas', () => {
    const rs = serieFormes(vide, le(1)).map((t) => ({ ...t, juste: true, dit: 'x', temps: 6000 }));
    expect(noterFormes({}, rs, le(1))[cleForme('ba')].nets).toBeUndefined();
    expect(bilanFormes(rs)).toMatchObject({ justes: 10, reflexes: 0 });
  });
  it('les lectures du catalogue sont celles du dictionnaire', () => {
    const ecarts = VERBES.map((v) => q('nai', v.id).modele).filter((m) => normaliser(lire(m.ja)) !== normaliser(m.kana!));
    expect(ecarts).toEqual([]);
  });
});
