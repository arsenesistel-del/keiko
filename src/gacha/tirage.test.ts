import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  ACCESSOIRES,
  AURAS,
  avancee,
  choix,
  debloques,
  DECORS,
  estDebloque,
  PELAGES,
  SILHOUETTES_LOTS,
  stats,
  tenueDe,
  TRAINEES,
} from '../familier/garde-robe';
import { AURAS_DESSINS } from '../familier/auras';
import { existsSync } from 'node:fs';
import { aDecor } from '../familier/decor';
import { vit } from '../familier/decor-vie';
import { auHasard, avec, estPorte, portee, RAYONS } from '../familier/habits';
import { PARURES_GACHA } from '../familier/parures-gacha';
import { BRUITS, PARTITIONS } from '../familier/bruits';
import { PLANCHES, PLANCHES_DE } from '../familier/planches';
import { SILHOUETTES } from '../familier/silhouettes';
import { TECHNIQUES } from '../familier/techniques';
import { journeeVide, type Journee } from '../journal';
import { fusionner } from '../synchro';
import {
  bourse,
  CADEAU,
  echanger,
  ECLATS,
  fusionnerGacha,
  gainsDuJour,
  GARANTIE_3,
  GARANTIE_4,
  jetonsGagnes,
  LOTS,
  lotDe,
  PRIX,
  RARETES,
  tirer,
  total,
  vedettes,
  type Tirage,
} from './tirage';

const J = (x: Partial<Journee>): Journee => ({ ...journeeVide(), cartes: 10, justes: 8, ...x });
const LE = new Date(2026, 11, 30, 18);
/** Un hasard à graine : les essais sont les mêmes à chaque fois. */
function des(n: number) {
  return () => {
    n = (n * 1664525 + 1013904223) % 4294967296;
    return n / 4294967296;
  };
}

describe('Le catalogue de la machine', () => {
  it('plus de cent cinquante lots, chacun une fois, avec sa lecture', () => {
    expect(LOTS.length).toBeGreaterThan(150);
    expect(new Set(LOTS.map((l) => l.lot)).size).toBe(LOTS.length);
    for (const l of LOTS) {
      expect(l.lu, l.lot).toMatch(/^[ぁ-んァ-ヶー・]+$/);
      expect(l.nom && l.dit, l.lot).toBeTruthy();
    }
  });
  it('aucun identifiant ne se répète dans une même liste', () => {
    for (const xs of [PELAGES, ACCESSOIRES, TRAINEES, DECORS, SILHOUETTES_LOTS, AURAS]) expect(new Set(xs.map((x) => x.id)).size).toBe(xs.length);
  });
  it('chaque rareté a de quoi tirer, et les chances font un', () => {
    for (const r of [1, 2, 3, 4] as const) expect(LOTS.filter((l) => l.r === r).length).toBeGreaterThan(12);
    expect(Object.values(RARETES).reduce((n, r) => n + r.chance, 0)).toBeCloseTo(1);
  });
  it('chaque silhouette a son dessin', () => {
    for (const s of SILHOUETTES_LOTS) expect(SILHOUETTES[s.lot], s.id).toBeTruthy();
    expect(Object.keys(SILHOUETTES).length).toBe(SILHOUETTES_LOTS.length);
  });
});

describe('Les jetons', () => {
  it('avant l’ouverture, un par jour de pratique ; ensuite, la leçon rapporte le plus', () => {
    expect(total(gainsDuJour('2026-12-20', J({ lecon: true, anki: true })))).toBe(1);
    expect(total(gainsDuJour('2026-12-28', J({ lecon: true })))).toBe(3);
    expect(total(gainsDuJour('2026-12-28', J({ lecon: true, anki: true, bonus: 16, recits: 1, video: true })))).toBe(9);
    expect(total(gainsDuJour('2026-12-28', J({})))).toBe(1);
    expect(gainsDuJour('2026-12-28', undefined)).toEqual([]);
    expect(gainsDuJour('2026-12-28', journeeVide())).toEqual([]);
  });
  it('une semaine de cinq jours en donne cinq de plus', () => {
    const jours = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`2027-01-0${4 + i}`, J({ lecon: true })]));
    const a = jetonsGagnes({ journal: jours(4), cartes: {} }, new Date(2027, 0, 8, 20));
    const b = jetonsGagnes({ journal: jours(5), cartes: {} }, new Date(2027, 0, 8, 20));
    expect(b - a).toBeGreaterThanOrEqual(3 + 5);
  });
  it('un tirage coûte un jeton, la bourse ne passe jamais sous zéro', () => {
    const d = { journal: {}, cartes: {}, gacha: tirer([], 3, LE, des(4)) };
    expect(bourse(d, LE).jetons).toBe(CADEAU - 3);
    expect(bourse({ ...d, gacha: tirer([], 40, LE, des(4)) }, LE).jetons).toBe(0);
  });
});

describe('Le tirage', () => {
  it('un 特上 au moins tous les dix, un 極 au plus tard au cinquantième', () => {
    for (let s = 1; s <= 12; s++) {
      const ts = tirer([], 400, LE, des(s));
      let [d3, d4] = [0, 0];
      for (const t of ts) {
        d3 = t.r >= 3 ? 0 : d3 + 1;
        d4 = t.r === 4 ? 0 : d4 + 1;
        expect(d3).toBeLessThan(GARANTIE_3);
        expect(d4).toBeLessThan(GARANTIE_4);
        expect(lotDe(t.lot)!.r).toBe(t.r);
      }
    }
  });
  it('la garantie se souvient des tirages d’avant', () => {
    const avant: Tirage[] = Array.from({ length: 9 }, (_, i) => ({ id: `x${i}`, le: `2026-12-29T10:00:0${i}Z`, lot: 'p:goma', r: 1 }));
    expect(tirer(avant, 1, LE, () => 0.99)[0].r).toBe(3);
  });
  it('les chances annoncées sont les vraies, à la garantie près', () => {
    const ts = tirer([], 4000, LE, des(9));
    const part = (r: number) => ts.filter((t) => t.r === r).length / ts.length;
    expect(part(1)).toBeGreaterThan(0.5);
    expect(part(1)).toBeLessThan(0.63);
    expect(part(4)).toBeGreaterThan(0.02);
    expect(part(4)).toBeLessThan(0.05);
  });
  it('les doubles sont rares au début, et laissent des éclats', () => {
    const ts = tirer([], 45, LE, des(21));
    expect(new Set(ts.map((t) => t.lot)).size).toBeGreaterThan(34);
    const deux: Tirage[] = [
      { id: 'a', le: '2026-12-29T10:00:00Z', lot: 'a:ribon', r: 1 },
      { id: 'b', le: '2026-12-29T10:00:01Z', lot: 'a:ribon', r: 1 },
    ];
    expect(bourse({ journal: {}, cartes: {}, gacha: deux }, LE).eclats).toBe(ECLATS[1]);
  });
  it('les vedettes tiennent la semaine et changent le lundi', () => {
    const [a, b, c] = [new Date(2026, 11, 28, 9), new Date(2027, 0, 3, 22), new Date(2027, 0, 4, 9)].map((d) => vedettes(d).map((l) => l.lot));
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(vedettes(LE).map((l) => l.r)).toEqual([4, 3, 3, 2, 2]);
    expect(new Set(a).size).toBe(5);
  });
});

describe('Le comptoir et les deux appareils', () => {
  const doubles = (n: number): Tirage[] =>
    Array.from({ length: n + 1 }, (_, i) => ({ id: `d${i}`, le: `2026-12-29T10:${10 + i}:00Z`, lot: 'a:ribon', r: 1 }));
  it('échange des éclats contre un lot qui manque, pas deux fois', () => {
    const d = { journal: {}, cartes: {}, gacha: doubles(6) };
    expect(bourse(d, LE).eclats).toBe(12);
    const t = echanger(d, 'a:bere', LE)!;
    expect(t.echange).toBe(true);
    const apres = { ...d, gacha: [...d.gacha, t] };
    expect(bourse(apres, LE).eclats).toBe(12 - PRIX[1]);
    expect(bourse(apres, LE).possedes.has('a:bere')).toBe(true);
    expect(bourse(apres, LE).tirages).toBe(7);
    expect(echanger(apres, 'a:bere', LE)).toBeNull();
    expect(echanger(d, 'p:ginga', LE)).toBeNull();
  });
  it('la synchro garde tous les tirages, une fois chacun', () => {
    const [a, b] = [tirer([], 3, LE, des(1)), tirer([], 2, new Date(LE.getTime() + 60_000), des(2))];
    const u = fusionnerGacha([...a, ...b], b);
    expect(u.length).toBe(5);
    expect(fusionnerGacha(b, a)).toEqual(u);
    const vide = { cartes: {}, journal: {}, fautes: [], riho: [], saga: [] };
    // L'autre appareil, pas encore à jour, n'envoie pas de tirages : rien ne se perd.
    expect(fusionner({ ...vide, gacha: a }, vide).gacha).toEqual(a);
    expect(fusionner({ ...vide, gacha: a }, { ...vide, gacha: b }).gacha!.length).toBe(5);
  });
});

describe('La machine et la garde-robe', () => {
  const vide = { cartes: {}, journal: {}, riho: [] };
  beforeAll(() => vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined }));
  it('un lot n’est à lui qu’une fois tiré, et ne passe pas par la cérémonie 解放', () => {
    const lot = PELAGES.find((p) => p.id === 'goma')!;
    expect(estDebloque(lot, stats(vide))).toBe(false);
    expect(avancee(lot, stats(vide))).toBe(0);
    const s = stats({ ...vide, gacha: [{ id: 'a', le: LE.toISOString(), lot: 'p:goma', r: 1 }] });
    expect(estDebloque(lot, s)).toBe(true);
    expect(debloques(s)).not.toContain('p:goma');
  });
  it('rien de ce qui se gagne par l’effort n’est dans la machine', () => {
    for (const id of ['sumi', 'yuki', 'kin', 'tenko']) expect(lotDe(`p:${id}`)).toBeUndefined();
    for (const id of ['kabuto', 'katana', 'noel']) expect(lotDe(`a:${id}`)).toBeUndefined();
  });
  it('silhouette et aura voyagent dans la tenue', () => {
    expect(tenueDe({ tenue: { tete: 'ribon', dos: 'manto' }, silhouette: 'neko', aura: 'nichirin' })).toEqual([
      's:neko',
      'o:nichirin',
      'manto',
      'ribon',
    ]);
    expect(tenueDe({ tenue: {}, silhouette: 'inconnue', aura: null })).toEqual([]);
  });
});

describe('Chaque lot a son dessin', () => {
  it('décors, auras, accessoires, silhouettes : rien ne sort vide', () => {
    for (const l of LOTS) {
      if (l.genre === 'd') {
        expect(aDecor(l.id) && vit(l.id), l.id).toBe(true);
      }
      if (l.genre === 'o') expect(AURAS_DESSINS[l.id], l.id).toBeTypeOf('function');
      if (l.genre === 'a') expect(PARURES_GACHA[l.id], l.id).toBeTypeOf('function');
      if (l.genre === 's') expect(SILHOUETTES[l.lot], l.id).toBeTruthy();
      expect(l.lu, l.id).toMatch(/^[ぁ-ゖァ-ヺー・ ]+$/);
    }
  });
});

describe('Les décors', () => {
  it('chacun a ses images rendues et quelque chose qui vit', () => {
    for (const { id } of DECORS) {
      if (id === 'yoru') continue;
      expect(aDecor(id) && vit(id), id).toBe(true);
      for (const c of ['fond', 'scene', 'mini']) expect(existsSync(`public/decors/${id}-${c}.webp`), `${id}-${c}`).toBe(true);
    }
  });
});

describe('Les techniques', () => {
  it('chacune a sa partition, dans son temps, et tous ses sons sont là', () => {
    for (const [id, q] of Object.entries(TECHNIQUES)) {
      expect(PARTITIONS[id]?.length, id).toBeGreaterThan(0);
      for (const [t] of PARTITIONS[id]) expect(t, id).toBeLessThan(q.duree);
    }
    for (const b of BRUITS) expect(existsSync(`public/bruits/${b}.mp3`), b).toBe(true);
  });
  it('chaque planche rendue est là, et sert à quelque chose', () => {
    const servies = new Set(Object.values(PLANCHES_DE).flat());
    for (const p of Object.keys(PLANCHES)) {
      expect(existsSync(`public/planches/${p}.webp`), p).toBe(true);
      expect(servies.has(p as never), p).toBe(true);
    }
    for (const lot of Object.keys(PLANCHES_DE)) expect(lotDe(lot), lot).toBeTruthy();
  });
});

describe('S’habiller', () => {
  it('porter, enlever, remplacer à la même place', () => {
    const [a, b] = ACCESSOIRES.filter((x) => x.place === 'tete');
    let c = avec(choix(), 'a', a.id);
    expect(estPorte(c, 'a', a.id)).toBe(true);
    c = avec(c, 'a', b.id);
    expect(estPorte(c, 'a', a.id)).toBe(false);
    expect(portee(c, 'a', 'tete')).toBe(b.id);
    expect(portee(avec(c, 'a', null, 'tete'), 'a', 'tete')).toBe(null);
  });
  it('au hasard : seulement ce qu’il a', () => {
    const s = stats({ cartes: {}, journal: {}, riho: [], gacha: [{ id: 'x', le: '2026-12-28T10:00:00Z', lot: 's:neko', r: 2 }] });
    for (let i = 0; i < 60; i++) {
      const c = auHasard(choix(), s);
      for (const r of RAYONS) {
        const id = portee(c, r.genre, r.place);
        const o = r.liste.find((x) => x.id === id);
        if (o) expect(estDebloque(o, s), `${r.id} ${id}`).toBe(true);
      }
    }
  });
});
