import { describe, expect, it } from 'vitest';
import { kataParId } from './kata/catalogue';
import { etatKata, clePlacer } from './kata/moteur';
import { ciblesKumite, cleSpontane, fusionnerKumite, marquerSpontanes, mesurer, parPhrase, reperer, sujetDuJour, tendance, etapesRiho, preparations, SUJET_PREPA, speechsPasses, avecSpeech, type RoundKumite } from './kumite';
import { anneau } from './journal';
import { bilanForce, BONUS_SPONTANE } from './rang';

describe('組手', () => {
  it('mesure le temps avant de parler et la longueur, sans compter les coups de main', () => {
    const m = mesurer([
      { qui: 'ami', ja: 'やあ' },
      { qui: 'moi', ja: '元気だよ。', latence: 2000, oral: true },
      { qui: 'ami', ja: 'へえ' },
      { qui: 'moi', ja: '昨日は早く寝ればよかった', latence: 4000, oral: true },
      { qui: 'ami', ja: 'なんで？' },
      { qui: 'moi', ja: '疲れていたから', aide: true },
    ]);
    expect(m.tours).toBe(3);
    expect(m.aides).toBe(1);
    expect(m.latence).toBe(3);
    expect(m.caracteres).toBe(4 + 12);
    expect(m.plusLongue).toBe(12);
    expect(m.oraux).toBe(2);
  });

  it('marque les kata sortis tout seuls, un jour à la fois, et ils comptent pour le palier 5 et le 力', () => {
    const quand = new Date('2026-12-09T10:00:00');
    const a = marquerSpontanes({}, ['bayokatta', 'bayokatta'], quand);
    expect(Object.keys(a)).toEqual([cleSpontane('bayokatta')]);
    const b = marquerSpontanes(a, ['bayokatta'], new Date('2026-12-10T10:00:00'));
    expect(b[cleSpontane('bayokatta')].nets).toHaveLength(2);
    // Avec un jour placé et un jour spontané, le palier 5 a ses deux jours.
    const k = kataParId.get('bayokatta')!;
    const cartes = { [clePlacer(k.id)]: { fsrs: {} as never, nets: ['2026-12-01'] }, ...a };
    expect(etatKata(k, cartes).placer.jours).toBe(2);
    expect(bilanForce(a).spontanes).toBe(1);
    expect(bilanForce(a).force).toBe(BONUS_SPONTANE);
  });

  it('remplit la part Keiko de l’anneau', () => {
    expect(anneau({ cartes: 0, justes: 0, nouvelles: 0, caracteres: 0, kumite: 1 }).keiko).toBe(1);
  });

  it('fusionne les historiques par date, le bilan gagne', () => {
    const r = (le: string, employes?: string[]): RoundKumite => ({ le, sujet: 'j', cibles: [], tours: 6, caracteres: 60, latence: 2, plusLongue: 15, aides: 0, oraux: 6, employes });
    const f = fusionnerKumite([r('a'), r('b')], [r('b', ['x']), r('c')]);
    expect(f.map((x) => x.le)).toEqual(['a', 'b', 'c']);
    expect(f[1].employes).toEqual(['x']);
    expect(parPhrase(r('z'))).toBe(10);
  });

  it('calcule la tendance des trois derniers rounds', () => {
    const rs = [4, 4, 4, 2, 2, 2].map((latence, i) => ({ le: String(i), latence }) as RoundKumite);
    expect(tendance(rs, (r) => r.latence)).toEqual({ avant: 4, apres: 2 });
    expect(tendance(rs.slice(0, 3), (r) => r.latence)).toBeNull();
  });

  it('choisit des cibles même sans kata commencé, et repère les structures dites', () => {
    expect(ciblesKumite({})).toHaveLength(4);
    expect(reperer(['もっと早く出ればよかった']).map((k) => k.id)).toContain('bayokatta');
    expect(reperer(['もっと早く出ればよかった'], ['bayokatta']).map((k) => k.id)).not.toContain('bayokatta');
  });

  it('propose la journée le soir', () => {
    expect(sujetDuJour(new Date('2026-12-09T21:00:00')).id).toBe('journee');
    expect(sujetDuJour(new Date('2026-12-09T10:00:00')).id).not.toBe('journee');
  });
});

describe('Riho virtuelle', () => {
  it('rejoue le déroulé du cours : rituel, nouvelles, article, question, fin', () => {
    const e = etapesRiho(true).map((x) => x.id);
    expect(e.slice(0, 2)).toEqual(['semaine', 'maison']);
    expect(e).toContain('grammaire');
    expect(e[e.length - 1]).toBe('fin');
    expect(etapesRiho(false).map((x) => x.id)).not.toContain('article');
  });
  it('retrouve les préparations, la plus récente d’abord', () => {
    const r = (le: string, sujet: string) => ({ le, sujet, cibles: [], tours: 1, caracteres: 1, latence: null, plusLongue: 1, aides: 0, oraux: 0 });
    const p = preparations([r('2026-12-05', SUJET_PREPA), r('2026-12-12', SUJET_PREPA), r('2026-12-11', 'tour')]);
    expect(p.map((x) => x.le)).toEqual(['2026-12-12', '2026-12-05']);
  });
});

describe('speech de départ', () => {
  it('garde les speechs passés, sans doublon, et les donne à Riho', () => {
    const sp = { fr: 'Je pars en Bretagne', phrases: [{ ja: 'ブルターニュに行きます。', kana: 'ぶるたーにゅにいきます。', fr: '' }] };
    const r = (le: string, speech?: typeof sp) => ({ le, sujet: SUJET_PREPA, cibles: [], tours: 1, caracteres: 1, latence: null, plusLongue: 1, aides: 0, oraux: 0, speech });
    expect(speechsPasses([r('2026-12-12T10', sp), r('2026-12-12T11', sp), r('2026-12-05')])).toHaveLength(1);
    expect(avecSpeech('Ouvre le cours.', sp)).toContain('Bretagne');
    expect(avecSpeech('Ouvre le cours.', null)).toBe('Ouvre le cours.');
  });
});
