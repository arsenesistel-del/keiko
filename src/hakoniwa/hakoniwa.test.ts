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
  consigne,
  juger,
  MONDE_LIBRE,
  motsUtiles,
  noterJardin,
  quiParle,
  rate,
  regleDuSouci,
  rever,
  serieJardin,
} from './defis';
import { DECOUVERTES } from './decouvertes';
import { HISTOIRE, HISTOIRES, situationDe } from './histoires';
import { acquis, planDe, tropLong } from './plan';
import { normaliser } from '../kana';
import { sansLecture } from '../katsuyo';
import { VERBES_MONDE } from './lexique';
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
  it('neuf chapitres de six, sans doublon', () => {
    expect(CHAPITRES.map((c) => c.defis.length)).toEqual(Array(9).fill(6));
    expect(DEFIS.size).toBe(54);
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
    expect(jouer(ferme, oui('猫、家に入って')).souci?.ja).toBe('ドアが閉まってて、入れない！');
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

describe('le potentiel', () => {
  it.each([
    ['鳥は飛べる', true, '飛べる！'],
    ['鳥が空を飛べます', true, '飛べる！'],
    ['犬は泳ぐことができる', true, '泳げる！'],
    ['猫は泳げない', false, '泳げない！'],
    ['亀は速く走れません', false, '速く走れない！'],
    ['ウサギは木に登れない', false, '登れない！'],
    ['タヌキは化けられない', undefined, undefined],
  ])('%s', (s, ok, dit) => {
    const r = jouer(MONDE_LIBRE, s.startsWith('タヌキ') ? { ...oui('タヌキは猫に化けられない') } : oui(s));
    if (ok === undefined) return expect(r.souci?.ja).toBe('え？化けられるよ！');
    expect(r.souci).toBeUndefined();
    expect(r.evs.at(-1)).toMatchObject({ t: 'essai', ok, dit });
  });
  it('le monde vérifie ce qu’on affirme', () => {
    expect(jouer(MONDE_LIBRE, oui('猫は泳げる')).souci?.ja).toBe('泳げない！');
    expect(jouer(MONDE_LIBRE, oui('犬は泳げない')).souci?.ja).toBe('え？泳げるよ！');
    expect(jouer(MONDE_LIBRE, oui('犬、木に登って')).souci?.ja).toBe('登れない！');
  });
  it('入れる se lit selon ce qui l’entoure', () => {
    expect(oui('家に入れない').actes[0]).toMatchObject({ v: 'hairu', pot: true, neg: true, ou: 'ie' });
    expect(oui('猫が家に入れる').actes[0]).toMatchObject({ v: 'hairu', pot: true, qui: 'neko' });
    expect(oui('箱に魚を入れる').actes[0]).toMatchObject({ v: 'ireru', quoi: 'sakana' });
    expect(oui('猫が木から降ります').actes[0]).toMatchObject({ v: 'oriru', qui: 'neko' });
    expect(oui('雪が降ります').actes[0]).toMatchObject({ v: 'furu', qui: 'yuki' });
  });
  it('が ou を devant le potentiel, ら抜き accepté avec un mot', () => {
    expect(oui('猫は魚が食べられる').actes[0]).toMatchObject({ v: 'taberu', qui: 'neko', quoi: 'sakana', pot: true });
    expect(oui('猫が魚を食べられる').actes[0]).toMatchObject({ qui: 'neko', quoi: 'sakana' });
    expect(oui('月が見える').actes[0]).toMatchObject({ v: 'miru', quoi: 'tsuki', pot: true });
    expect(oui('橋が渡れない').actes[0]).toMatchObject({ v: 'wataru', ou: 'hashi', neg: true });
    expect(oui('魚が食べれる').note).toContain('ら');
  });
  it('～ない au lieu du potentiel : presque ; une forme inventée montre la juste', () => {
    expect(juger(x('pot.2'), '猫は泳がない', lire).issue).toBe('presque');
    expect(juger(x('pot.1'), '鳥が飛ぶ', lire).issue).toBe('presque');
    expect(non('猫は泳がれない')).toMatchObject({ type: 'forme', juste: '泳げない', pot: true });
    expect(regleDuSouci(non('鳥は飛びれる'))).toBe('pot');
  });
});

describe('les mots neufs', () => {
  const nuit = { ...MONDE_LIBRE, nuit: true };
  it.each([
    ['お茶を入れて', { t: 'cree', qui: 'kitsune', quoi: 'ocha' }],
    ['花火を上げて', { t: 'feux', qui: 'kitsune' }],
    ['花火が上がる', { t: 'feux' }],
    ['雷が鳴る', { t: 'foudre' }],
    ['虹が出る', { t: 'ciel', quoi: 'niji', oui: true }],
    ['月が出てほしい', { t: 'ciel', quoi: 'tsuki', oui: true }],
    ['犬に太鼓を叩いてほしい', { t: 'geste', qui: 'inu', g: 'tape', sur: 'taiko' }],
    ['タヌキが猫に化ける', { t: 'forme', qui: 'tanuki', en: 'neko' }],
    ['ウサギ、来て', { t: 'arrive', qui: 'usagi' }],
    ['空を見て', undefined],
    ['猫、温泉に入って', { t: 'va', qui: 'neko', vers: 'onsen', allure: 'marche' }],
    ['本を読んで', { t: 'geste', qui: 'kitsune', g: 'lit', sur: 'hon' }],
    ['鳥が鳴く', { t: 'geste', qui: 'tori', g: 'pleure' }],
  ])('%s', (s, ev) => {
    for (const dit of [s, lire(s)]) {
      const c = comprendre(dit, lire);
      if (!ev) return expect(c.ok).toBe(false);
      expect(c.ok && jouer(MONDE_LIBRE, c.phrase).evs).toContainEqual(ev);
    }
  });
  it('le tambour empêche de dormir jusqu’à ce qu’on l’arrête', () => {
    const a = jouer(nuit, oui('犬、太鼓を叩いて')).monde;
    expect(jouer(a, oui('猫、寝て')).souci?.ja).toBe('太鼓がうるさくて、寝られない！');
    const b = jouer(a, oui('犬、太鼓を叩かないで'));
    expect(b.evs).toContainEqual({ t: 'cesse', qui: 'inu' });
    expect(jouer(b.monde, oui('猫、寝て')).souci).toBeUndefined();
  });
  it('chaque verbe a son infinitif', () => {
    for (const v of VERBES_MONDE)
      if (!v.seul && v.id !== 'aru' && v.id !== 'iru')
        expect(decrire({ v: v.id, qui: 'neko', quoi: 'ringo', a: 'inu', ou: 'ie', pot: true })).toMatch(/ peut (se |s’)?\S+(er|ir|re|oir)( |$)/);
  });
});

describe('les histoires', () => {
  const nu = (s: string) => s.replace(/\[[^\]]*\]/g, '');
  it.each(HISTOIRES.map((h) => [h.id, h] as const))('%s se termine avec ses phrases', (_, h) => {
    let m = h.monde;
    expect(h.fini(m)).toBe(false);
    for (let i = 0; i < 8 && !h.fini(m); i++) {
      const s = situationDe(h, m);
      const r = jouer(m, oui(nu(s.modele)));
      expect([s.modele, r.souci]).toEqual([s.modele, undefined]);
      m = r.monde;
    }
    expect(h.fini(m)).toBe(true);
  });
  it('d’autres chemins mènent à la fin', () => {
    const finir = (id: string, ...ds: string[]) => {
      const h = HISTOIRE.get(id)!;
      return h.fini(ds.reduce((m, s) => jouer(m, oui(s)).monde, h.monde));
    };
    expect(finir('perche', '犬を呼んで', '猫、降りて')).toBe(true);
    expect(finir('pluie', '雨が止む', '猫、橋を渡って')).toBe(true);
    expect(finir('hanabi', '犬、起きて', '犬、来て', '花火を上げて')).toBe(true);
    expect(finir('perche', '猫、降りて')).toBe(false);
    expect(finir('pluie', '猫、橋を渡って')).toBe(false);
  });
});

describe('les découvertes', () => {
  it('chacune peut arriver', () => {
    const phrases = [
      '花火を上げて',
      '虹が出る',
      '月が出る',
      '星が出る',
      '雷が鳴る',
      '雪が降る',
      'ウサギ、雪だるまを作って',
      '風が吹く',
      '花が咲く',
      '亀、来て',
      '猫、踊って',
      '鳥、歌って',
      '犬、太鼓を叩いて',
      '猫は寝られない',
      '犬、太鼓を叩かないで',
      '朝になる',
      'お茶を入れて',
      'お茶を飲んで',
      '本を読んで',
      '夜になる',
      '明かりをつけて',
      '月を見て',
      '猫、泣いて',
      '猫、箱に隠れて',
      'タヌキ、屋根の上で寝て',
      'タヌキ、起きて',
      'おにぎりを食べて',
      'おにぎりを作って',
      'タヌキ、猫に化けて',
      'タヌキ、戻って',
      'タヌキ、りんごに化けて',
      '猫、温泉に入って',
      '犬、温泉に入って',
      '亀、温泉に入って',
      '猫、家に入って',
      '犬、家に入って',
      '亀、家に入って',
      'ウサギ、家に入って',
      '猫、木に登って',
      'タヌキ、木に登って',
      'りんご、踊って',
      '雨が降る',
      '傘を差して',
      '鳥は飛べる',
      '猫は泳げない',
      '雨が降れば、猫が踊る',
      '猫が踊れば、犬が歌う',
      '雨が降る',
      'りんごを取って、猫にあげて、踊って',
      '魚が猫を食べる',
    ];
    const vus = new Set<string>();
    let m = MONDE_LIBRE;
    for (const s of phrases) {
      const p = oui(s);
      if (s === '雨が降る') m = { ...m, pluie: false };
      const r = jouer(m, p);
      expect([s, r.souci]).toEqual([s, undefined]);
      for (const y of DECOUVERTES) if (y.quand({ avant: m, apres: r.monde, evs: r.evs, p })) vus.add(y.id);
      m = r.monde;
    }
    expect(DECOUVERTES.filter((y) => !vus.has(y.id)).map((y) => y.id)).toEqual([]);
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

describe('ce qu’il ne peut pas faire se voit', () => {
  it('l’ordre est essayé, et celui qui échoue garde la parole', () => {
    const h = HISTOIRES[0];
    const c = comprendre('猫、降りて');
    if (!c.ok) throw new Error(c.souci.fr);
    const r = jouer(h.monde, c.phrase);
    expect(r.souci?.ja).toBe('犬がいるから、降りられない！');
    expect(r.evs.at(-1)).toMatchObject({ t: 'essai', qui: 'neko', v: 'oriru', ok: false });
    expect(quiParle(rate(r), r.souci!.ja)).toBe('neko');
  });
  it('la pluie chasse la neige', () => {
    const c = comprendre('雨が降る');
    if (!c.ok) throw new Error(c.souci.fr);
    expect(jouer({ ...MONDE_LIBRE, neige: true }, c.phrase).monde).toMatchObject({ pluie: true, neige: false });
  });
});

describe('ne jamais rester bloqué', () => {
  const x = (id: string) => DEFIS.get(id)!;
  it('le plan de chaque scène se recolle en la phrase, et se dit acquis', () => {
    for (const d of DEFIS.values()) {
      const plan = planDe(d);
      expect(normaliser(plan.map((b) => b.dit).join(''))).toBe(normaliser(d.modele));
      expect([d.modele, acquis(plan, d.modele)]).toEqual([d.modele, plan.map(() => 2)]);
      for (const b of plan) if (b.genre === 'verbe') expect(sansLecture(b.etapes[b.etapes.length - 1])).toBe(b.dit);
    }
  });
  it('un verbe jumeau montre la règle sans donner la réponse', () => {
    const v = planDe(x('pot.5')).find((b) => b.genre === 'verbe')!;
    expect(v.etapes.map(sansLecture)).toEqual(['読む', '読める', '読めない']);
    expect(v.jumeau!.map(sansLecture)).toHaveLength(3);
    expect(v.jumeau).not.toContain(v.etapes[2]);
  });
  it('ce qui est déjà juste s’allume', () => {
    expect(acquis(planDe(x('pot.5')), '本が読まない', lire)).toEqual([2, 1]);
    expect(acquis(planDe(x('pot.5')), 'うに', lire)).toEqual([0, 0]);
    expect(acquis(planDe(x('pot.4')), '家に入れません', lire)).toEqual([2, 2]);
  });
  it.each(['暗くて本が読めない', '僕は本が読めない', 'コンは本が読めない', '夜は本が読めない', '夜だから本が読めない', '鍵がないから、本が読めない'])(
    '%s est accepté',
    (s) => {
      expect(juger(x('pot.5'), s, lire).issue).toBe('gagne');
    },
  );
  it('une moitié juste est dite juste', () => {
    expect(juger(x('pot.5'), '読めない', lire)).toMatchObject({ issue: 'presque', ja: '何を？' });
    expect(juger(x('pot.5'), '本が読まない', lire)).toMatchObject({ issue: 'presque' });
  });
  it('une phrase trop longue se joue, et on dit ce qui est attendu', () => {
    const s = 'キツネは本が読めるように本を取って電気をつけて家に入る';
    expect(juger(x('pot.5'), s, lire).issue).toBe('autre');
    expect(tropLong(x('pot.5'), s, lire)).toBe(true);
    expect(consigne(x('pot.5')).fais).toMatch(/Décris/);
    expect(consigne(x('te.1')).fais).toMatch(/Demande/);
  });
  it.each([
    ['pot.6', 'キツネは電気をつけて本を読める'],
    ['ba.2', '夜は鳴って明かりがつきます'],
  ])('%s raconté avec て : on lui dit que c’est « si »', (id, s) => {
    expect(juger(x(id), s, lire)).toMatchObject({ issue: 'presque', ja: 'もし……？' });
  });
  it('les petits noms marchent', () => {
    for (const s of ['トラ、来て', 'ポチちゃん、踊って', 'ミミ、来て']) expect(comprendre(s, lire).ok).toBe(true);
  });
});
