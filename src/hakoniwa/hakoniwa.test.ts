import kuromoji from 'kuromoji';
import { describe, expect, it } from 'vitest';
import { lecteurDe } from '../lecture';
import {
  betise,
  CHAPITRES,
  chapitreEnCours,
  DEFIS,
  devoiler,
  fautesJardin,
  inventer,
  juger,
  MONDE_LIBRE,
  motsUtiles,
  noterJardin,
  rever,
  serieJardin,
} from './defis';
import { decrire, jouer, redire } from './monde';
import { comprendre } from './phrase';

const tk = await new Promise<kuromoji.Tokenizer<kuromoji.IpadicFeatures>>((ok, ko) =>
  kuromoji.builder({ dicPath: 'node_modules/kuromoji/dict/' }).build((e, t) => (e ? ko(e) : ok(t))),
);
const lire = lecteurDe(tk);
const oui = (s: string) => {
  const c = comprendre(s, lire);
  if (!c.ok) throw new Error(`${s} : ${c.souci.fr}`);
  return c.phrase;
};
const non = (s: string) => {
  const c = comprendre(s, lire);
  if (c.ok) throw new Error(`${s} : compris ${redire(c.phrase)}`);
  return c.souci;
};
const x = (id: string) => DEFIS.get(id)!;

describe('les défis', () => {
  it.each([...DEFIS.values()].map((d) => [d.id, d] as const))('%s se rêve et se gagne avec sa phrase', (_, d) => {
    const { suite, phrase } = rever(d);
    expect(suite.souci).toBeUndefined();
    if (phrase.genre !== 'hazu') expect(suite.evs.length).toBeGreaterThan(0);
    for (const s of [d.modele, ...(d.aussi ?? []), lire(d.modele)]) expect([s, juger(d, s, lire).issue]).toEqual([s, 'gagne']);
    expect(motsUtiles(d).length).toBeGreaterThan(0);
    if (d.exige === 'hazu') {
      expect(d.question && d.indice).toBeTruthy();
      expect(devoiler(d).length).toBeGreaterThan(0);
    }
    if (d.exige === 'interdit') expect(betise(d)?.souci).toBeUndefined();
  });
  it('huit chapitres de six, sans doublon', () => {
    expect(CHAPITRES.map((c) => c.defis.length)).toEqual(Array(8).fill(6));
    expect(DEFIS.size).toBe(48);
  });
  it('les défis inventés se gagnent tous avec leur phrase', () => {
    const vus = new Set<string>();
    for (let g = 0; g < 400; g++) {
      const d = inventer(g * 17 + 3);
      vus.add(d.modele);
      expect([d.modele, juger(d, d.modele, lire).issue]).toEqual([d.modele, 'gagne']);
      expect([d.modele, juger(d, lire(d.modele), lire).issue]).toEqual([d.modele, 'gagne']);
    }
    expect(vus.size).toBeGreaterThan(150);
  });
});

describe('la phrase est prise au mot', () => {
  it('une particule de travers joue une autre scène', () => {
    const v = juger(x('particules.1'), '魚が猫を食べる', lire);
    expect(v.issue).toBe('autre');
    if (v.issue === 'autre') {
      expect(v.fr).toBe('le poisson mange le chat');
      expect(v.suite.evs.at(-1)).toEqual({ t: 'mange', qui: 'sakana', quoi: 'neko' });
    }
  });
  it('donner et recevoir ne se confondent pas', () => {
    const v = juger(x('particules.3'), '猫が犬にボールをあげる', lire);
    expect(v.issue === 'autre' && v.fr).toBe('le chat donne la balle au chien');
  });
  it('plusieurs façons de dire la même scène', () => {
    expect(juger(x('particules.3'), '犬が猫にボールを渡す', lire).issue).toBe('gagne');
    expect(juger(x('te.1'), 'こっちに来てください', lire).issue).toBe('gagne');
    expect(juger(x('hoshii.1'), '猫さんに来てもらいたいです', lire).issue).toBe('gagne');
    expect(juger(x('hoshii.1'), 'えっと、猫に、来てほしいな', lire).issue).toBe('gagne');
    expect(juger(x('hoshii.5'), '雨に止んでほしい', lire).issue).toBe('gagne');
    expect(juger(x('nuit.3'), '犬が起きたら、犬にりんごをあげてください', lire).issue).toBe('gagne');
    expect(juger(x('ba.2'), '暗くなれば電気がつく', lire).issue).toBe('gagne');
    expect(juger(x('nuit.2'), 'タヌキに、魚を、あげて', lire).issue).toBe('presque');
  });
  it('le sens sans la forme travaillée : presque', () => {
    expect(juger(x('hoshii.1'), '猫、来て', lire).issue).toBe('presque');
    expect(juger(x('ba.1'), '雨が降ったら、猫が家に入る', lire).issue).toBe('presque');
    expect(juger(x('hazu.1'), '犬がいる', lire).issue).toBe('presque');
    expect(juger(x('particules.1'), '猫が魚食べる', lire).issue).toBe('presque');
  });
});

describe('le monde demande ce qui manque', () => {
  it.each([
    ['猫が来てほしい', 'ga-souhait', '誰に？'],
    ['魚をあげて', 'aqui', '誰に？'],
    ['猫が食べる', 'quoi', '何を？'],
    ['箱を置いて', 'absurde', '箱を？？'],
    ['魚を置いて', 'ou', 'どこに？'],
    ['猫が魚を', 'verbe', '猫が魚を……？'],
    ['池に泳いで', 'particule', '池に？'],
    ['橋に渡って', 'particule', '橋に？'],
    ['家に出て', 'particule', '家に？'],
    ['石で座って', 'particule', '石で？'],
    ['家を入って', 'particule', '家を？'],
    ['ドアを閉まって', 'paire', 'ドアを…？'],
    ['ドアが開ける', 'paire', 'ドアが、何を？'],
    ['猫を起きて', 'paire', '猫を…？'],
    ['冷蔵庫を開けて', 'inconnu', undefined],
    ['雨が降れば', 'verbe', undefined],
    ['', 'vide', 'え？'],
  ])('%s', (s, type, ja) => {
    const c = non(s);
    expect(c.type).toBe(type);
    if (ja) expect(c.ja).toBe(ja);
  });
  it.each([
    ['家を出てば、猫が来る', '出れば'],
    ['雨が降るば、猫が家に入る', '降れば'],
    ['猫が食べば', '食べれば'],
    ['家に入て', '入って'],
    ['りんごを食べってください', '食べてください'],
    ['猫に来るほしい', '来てほしい'],
    ['魚を食べらないで', '食べないで'],
    ['魚を取りて', '取って'],
  ])('%s : la forme juste est %s', (s, juste) => {
    expect(non(s)).toMatchObject({ type: 'forme', juste });
  });
  it.each([
    ['犬はず', '犬のはず'],
    ['犬なはず', '犬のはず'],
    ['静かはず', '静かなはず'],
    ['静かのはず', '静かなはず'],
    ['寒いのはず', '寒いはず'],
    ['犬がいますはず', 'いるはず'],
  ])('%s → %s', (s, juste) => expect(non(s)).toMatchObject({ type: 'hazu', juste }));
});

describe('le monde vit', () => {
  it('une règle posée reste vraie ensuite, et une règle en réveille une autre', () => {
    const a = jouer(MONDE_LIBRE, oui('雨が降れば、猫が家に入る'));
    const b = jouer(a.monde, oui('猫が家に入れば、犬が踊る'));
    const c = jouer({ ...b.monde, pluie: false, la: { ...b.monde.la, neko: 'iwa' } }, oui('雨が降る'));
    expect(c.evs).toContainEqual({ t: 'va', qui: 'neko', vers: 'ie', allure: 'marche' });
    expect(c.evs).toContainEqual({ t: 'geste', qui: 'inu', g: 'danse' });
  });
  it('deux règles qui se renvoient la balle s’arrêtent', () => {
    const a = jouer(MONDE_LIBRE, oui('猫が踊れば、犬が歌う'));
    const b = jouer(a.monde, oui('犬が歌えば、猫が踊る'));
    expect(jouer(b.monde, oui('猫が踊る')).evs.length).toBeLessThan(8);
  });
  it('les obstacles arrêtent la scène et disent quoi faire', () => {
    const ferme = { ...MONDE_LIBRE, porte: false };
    expect(jouer(ferme, oui('猫、家に入って')).souci?.ja).toBe('ドアが閉まってる！');
    expect(jouer(ferme, oui('ドアを開けて、家に入って')).souci).toBeUndefined();
    expect(jouer({ ...MONDE_LIBRE, dort: ['neko'] }, oui('猫、踊って')).souci?.ja).toBe('ぐうぐう……');
    expect(jouer({ ...MONDE_LIBRE, dort: ['neko'] }, oui('猫を起こして')).souci).toBeUndefined();
  });
  it('ce qui est mangé n’est plus là', () => {
    const { monde } = jouer(MONDE_LIBRE, oui('猫が魚を食べる'));
    expect(jouer(monde, oui('魚を取って')).souci?.ja).toBe('魚がない！');
    expect(MONDE_LIBRE.la.sakana).toBe('ike-bord');
  });
  it('redit en français', () => {
    expect(decrire({ v: 'kakureru', qui: 'neko', ou: 'hako', neg: true })).toBe('le chat ne se cache pas dans la boîte');
    expect(redire(oui('魚を取って、犬にあげて'))).toBe('le renard prend le poisson, puis il donne le poisson au chien');
  });
});

describe('la série', () => {
  const t0 = new Date('2026-12-24T10:00:00');
  it('suit l’histoire, puis invente', () => {
    expect(serieJardin({ cartes: {}, fautes: [] }, t0).map((d) => d.id)).toEqual(['te.1', 'te.2', 'te.3', 'te.4', 'te.5']);
    const rs = CHAPITRES[0].defis.slice(0, 5).map((d) => ({ id: d.id, juste: true, essais: 1, modele: d.modele }));
    const cartes = noterJardin({}, rs, t0);
    expect(chapitreEnCours(cartes)).toBe(0);
    expect(serieJardin({ cartes, fautes: [] }, t0).map((d) => d.id)).toEqual([
      'te.6',
      'particules.1',
      'particules.2',
      'particules.3',
      'particules.4',
    ]);
    const tout = noterJardin(
      {},
      [...DEFIS.values()].map((d) => ({ id: d.id, juste: true, essais: 1, modele: d.modele })),
      t0,
    );
    const libre = serieJardin({ cartes: tout, fautes: [] }, t0);
    expect(libre).toHaveLength(5);
    expect(libre.every((d) => d.id.startsWith('libre.'))).toBe(true);
    expect(serieJardin({ cartes: tout, fautes: [] }, t0, 1).map((d) => d.modele)).not.toEqual(libre.map((d) => d.modele));
  });
  it('vise ce qui lui échappe', () => {
    const tout = noterJardin(
      {},
      [...DEFIS.values()].map((d) => ({ id: d.id, juste: true, essais: 1, modele: d.modele })),
      t0,
    );
    const fautes = fautesJardin([{ id: 'nuit.1', juste: false, essais: 3, dit: '食べなくて', modele: '猫、魚を食べないで', regle: 'nai' }], t0);
    expect(serieJardin({ cartes: tout, fautes }, t0)[0].id).toBe('libre.nai');
  });
});
