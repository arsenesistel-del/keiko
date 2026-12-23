import { describe, expect, it } from 'vitest';
import { normaliser } from './kana';
import { jugerDit } from './kata/juge';
import { cleRegle, deplier, etatRegles, EXERCICES_KIHON, noterKihon, REGLES, regleDeLaFaute, serieKihon } from './kihon';
import type { EtatCarte } from './srs';
import type { Faute } from './stockage';

const faute = (donne: string, correction: string, plus: Partial<Faute> = {}): Faute => ({
  ex: 'hazu.3.0',
  le: '2026-12-20T18:00:00Z',
  donne,
  correction,
  ...plus,
});
const jour = (j: string) => new Date(`${j}T18:00:00`);

describe('基本', () => {
  it('au jardin, la règle est déjà nommée par le monde', () => {
    expect(regleDeLaFaute(faute('猫が来てほしい', '猫に来てほしい', { ex: 'jardin:hoshii.1', categorie: REGLES[2].id }))).toBe(REGLES[2].id);
  });

  it('déplie les façons de le dire, écrites et lues', () => {
    expect(deplier('食[た]べ{た|ました}')).toEqual([
      { ja: '食べた', kana: 'たべた' },
      { ja: '食べました', kana: 'たべました' },
    ]);
    expect(deplier('{彼[かれ]は|}来[く]る').map((r) => r.ja)).toEqual(['彼は来る', '来る']);
  });

  it('huit phrases par règle, bien formées, et le piège se reconnaît lui-même', () => {
    for (const r of REGLES) expect(r.phrases, r.id).toHaveLength(8);
    for (const e of EXERCICES_KIHON)
      for (const r of e.reponses) {
        expect(`${r.ja}${r.kana}`, e.id).not.toMatch(/[[\]{}|]/);
        expect(r.kana, e.id).not.toMatch(/[一-鿿]/);
        expect(jugerDit([r.kana!], e.reponses, 3), `${e.id} ${r.ja}`).toBe(true);
      }
  });

  it.each([
    ['te', '昨日お酒を飲みた', '昨日お酒を飲んだ'],
    ['te', '家に帰て寝た', '家に帰って寝た'],
    ['nai', '何も買あなかった', '何も買わなかった'],
    ['neutre', '彼は来ますと思います', '彼は来ると思います'],
    ['na', '静かはずだ', '静かなはずだ'],
    ['na', '大切の人です', '大切な人です'],
    ['no', '日本会社で働く', '日本の会社で働く'],
    ['da', '便利と思う', '便利だと思う'],
    ['da', '高いだと思う', '高いと思う'],
    ['iadj', '高いでした', '高かったです'],
    ['nomadj', '簡単くない', '簡単じゃない'],
    ['ga', '猫を好きです', '猫が好きです'],
    ['nide', '家に食べる', '家で食べる'],
    ['ni', '電車を乗る', '電車に乗る'],
    ['relative', '昨日買ったの本', '昨日買った本'],
    ['ba', '急ぐば間に合う', '急げば間に合う'],
    ['naru', '寒いになった', '寒くなった'],
    ['temps', '明日に行く', '明日行く'],
  ])('%s : %s → %s', (id, donne, juste) => {
    expect(regleDeLaFaute(faute(donne, juste))).toBe(id);
  });

  it('ne nomme aucune règle quand la faute est ailleurs', () => {
    expect(regleDeLaFaute(faute('犬を見た', '猫を見た'))).toBeNull();
    expect(regleDeLaFaute(faute('', '猫を見た'))).toBeNull();
    expect(regleDeLaFaute(faute('全然違うことを言った', '明日は雨が降るかもしれない'))).toBeNull();
    // Une forme en ている avalée par le micro n'est pas une faute de forme en て.
    expect(regleDeLaFaute(faute('食べてる', '食べている'))).toBeNull();
  });

  it('l’explication de l’IA aide quand l’écart ne suffit pas', () => {
    const f = faute('私は日本語話すことできます', '日本語が話せます', {
      explication: 'Utilise la forme potentielle 話せる (potentiel).',
      categorie: 'conjugaison',
    });
    expect(regleDeLaFaute(f)).toBe('pot');
    expect(regleDeLaFaute({ ...f, categorie: 'sens' })).toBeNull();
  });

  it('fait le tour des bases, puis vise la règle qui revient', () => {
    const vide = { cartes: {}, fautes: [] };
    const tour = serieKihon(vide, jour('2026-12-22'))!;
    expect(tour.cible).toBeUndefined();
    expect(new Set(tour.exercices.map((e) => e.id.split('.')[1])).size).toBe(6);
    // Une seule faute peut venir du micro ; deux, c'est une habitude.
    const une = [faute('大切の人です', '大切な人です')];
    expect(serieKihon({ cartes: {}, fautes: une }, jour('2026-12-22'))!.cible).toBeUndefined();
    const deux = [...une, faute('静か町', '静かな町', { le: '2026-12-21T18:00:00Z' })];
    const vise = serieKihon({ cartes: {}, fautes: deux }, jour('2026-12-22'))!;
    expect(vise.cible).toBe('na');
    expect(vise.exercices).toHaveLength(6);
    expect(vise.exercices.filter((e) => e.id.startsWith('kihon.na.'))).toHaveLength(4);
  });

  it('tient après trois bonnes journées, et revient si elle lâche', () => {
    let cartes: Record<string, EtatCarte> = {};
    const fautes = [faute('大切の人です', '大切な人です'), faute('静か町', '静かな町')];
    const na = (m: string) => etatRegles({ cartes, fautes }, jour(m)).find((e) => e.regle.id === 'na')!;
    for (const [i, j] of ['2026-12-21', '2026-12-22', '2026-12-23'].entries()) {
      expect(na(j)).toMatchObject({ etat: 'travail', jours: i });
      const rs = serieKihon({ cartes, fautes }, jour(j))?.exercices ?? EXERCICES_KIHON.filter((e) => e.id.startsWith('kihon.na.')).slice(0, 4);
      cartes = {
        ...cartes,
        ...noterKihon(
          cartes,
          rs.map((e) => ({ ex: e.id, dit: 'x', juste: true, vite: true })),
          jour(j),
        ).cartes,
      };
    }
    expect(na('2026-12-23').etat).toBe('tenue');
    fautes.push(faute('便利アプリ', '便利なアプリ', { le: '2026-12-25T10:00:00Z' }), faute('変の人', '変な人', { le: '2026-12-26T10:00:00Z' }));
    expect(na('2026-12-26').etat).toBe('travail');
  });

  it('lent ou jamais jugé : la journée ne compte pas', () => {
    const rs = EXERCICES_KIHON.filter((e) => e.id.startsWith('kihon.te.')).slice(0, 4);
    const lent = noterKihon(
      {},
      rs.map((e) => ({ ex: e.id, dit: 'x', juste: true, vite: false })),
      jour('2026-12-22'),
    );
    expect(lent.cartes[cleRegle('te')].nets).toBeUndefined();
    const flou = noterKihon(
      {},
      rs.map((e) => ({ ex: e.id, dit: 'x', juste: false, incertain: true, vite: true })),
      jour('2026-12-22'),
    );
    expect(flou).toEqual({ cartes: {}, fautes: [] });
    const rate = noterKihon({}, [{ ex: rs[0].id, dit: '', juste: false, vite: false }], jour('2026-12-22'));
    expect(rate.fautes[0].correction).toBe(rs[0].reponses[0].ja);
    expect(normaliser(rate.fautes[0].correction)).not.toBe('');
  });
});

describe('les fautes de base les plus courantes à l’oral', () => {
  const regle = (donne: string, correction: string) => regleDeLaFaute({ ex: 'hazu.1.0', donne, correction });
  it('les ば qui n’existent pas', () => {
    expect(regle('窓を出てばよかった', '窓を出ればよかった')).toBe('ba');
    expect(regle('ご飯を食べばよかった', 'ご飯を食べればよかった')).toBe('ba');
    expect(regle('友達を呼ばよかった', '友達を呼べばよかった')).toBe('ba');
    expect(regle('鍵屋を呼ばないで済んだ', '鍵屋を呼ばずに済んだ')).not.toBe('ba');
  });
  it('に pour celui qui le fera', () => {
    expect(regle('先生が話してほしい', '先生に話してほしい')).toBe('niqui');
    expect(regle('友達が傘を貸してくれた', '友達に傘を貸してもらった')).not.toBe('niqui');
  });
  it('の devant はず, ください sans て', () => {
    expect(regle('今日は休みはずだ', '今日は休みのはずだ')).toBe('no');
    expect(regle('もう一回ください', 'もう一回言ってください')).toBe('te');
  });
});
