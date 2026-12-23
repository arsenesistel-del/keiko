import { describe, expect, it } from 'vitest';
import type { Article } from './ia';
import type { Item } from './kata/moteur';
import { nouveauSuivi } from './riho';
import { CHAPITRES, serieJardin } from './hakoniwa/defis';
import { avecEcoute, avecJardin, avecVideo, besoins, composerSeance, exercicesRiho, jardinDu, rattraperJardin, suggestionDuJour } from './seance';
import type { Donnees } from './stockage';
import { passageDuJour, type VideoSuivie } from './video';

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

  it('un passage de la dernière vidéo entre vers la fin, là où il en est', () => {
    const v: VideoSuivie = {
      id: 'abc',
      titre: 't',
      passages: [
        { debut: 0, fin: 5, texte: 'こんにちは、みなさん。' },
        { debut: 5, fin: 9, texte: '' },
        { debut: 9, fin: 14, texte: '今日は京都に来ました。' },
        { debut: 14, fin: 18, texte: 'お寺を見ます。' },
      ],
      compris: [2],
      position: 1,
      ajoute: '2026-12-07T09:00:00Z',
    };
    expect(passageDuJour([v])).toEqual({ video: v, n: 3 });
    expect(passageDuJour([{ ...v, compris: [2, 3] }])?.n).toBe(0);
    expect(passageDuJour([{ ...v, compris: [0, 2, 3] }])).toBeNull();
    const items = Array.from({ length: 6 }, (_, i) => ({ type: 'intro', kata: { id: `k${i}` } }) as unknown as Item);
    const res = avecVideo(items, { video: v, n: 3 });
    expect(res.findIndex((i) => i.type === 'video')).toBe(4);
    expect(avecVideo(items, null)).toHaveLength(6);
  });

  it('les phrases à répéter se glissent au tiers et aux deux tiers', () => {
    const items = Array.from({ length: 9 }, (_, i) => ({ type: 'intro', kata: { id: `k${i}` } }) as unknown as Item);
    const res = avecEcoute(items, [
      { ja: 'あ', source: '型' },
      { ja: 'い', source: '型' },
    ]);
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
    expect(suggestionDuJour(new Date('2026-12-12T19:00:00'), { riho: [] }, undefined, true)?.route.nom).toBe('kumite');
    expect(suggestionDuJour(new Date('2026-12-12T19:00:00'), { riho: [] }, { kumite: 1 } as never, true)?.route.nom).toBe('journal');
  });

  it('les occasions manquées en 組手 passent devant les structures de l’article', () => {
    const riho = [
      { ...nouveauSuivi({ ...article(), structures: [{ forme: '～はずだ', sens: '', exemple: '' }] } as never), ajoute: '2026-12-21T09:00:00Z' },
    ];
    const round = (le: string, occasions: string[]) => ({ le, occasions }) as never;
    const d = { cartes: {}, riho, kumite: [round('2026-12-01T09:00:00Z', ['rashii']), round('2026-12-20T09:00:00Z', ['tara', 'inconnu'])] };
    expect(besoins(d, new Date('2026-12-22T09:00:00Z')).map((b) => b.kata)).toEqual(['tara', 'hazu']);
  });

  it('箱庭 : un jour sur deux, aux deux tiers, à la place de la rafale', () => {
    const d: Donnees = { phrases: [], cartes: {}, journal: {}, ecrites: [], fautes: [], riho: [], saga: [], kumite: [], cours: [] };
    const defis = serieJardin(d, new Date('2026-12-23T18:00:00'), 0);
    expect(defis.length).toBeGreaterThan(0);
    const file = Array.from({ length: 9 }, () => ({ type: 'retour' }) as unknown as Item);
    expect(avecJardin(file, defis).findIndex((i) => i.type === 'jardin')).toBe(6);
    expect(avecJardin(file.slice(0, 5), defis)).toHaveLength(5);

    const types = (le: string, jardin: boolean) => composerSeance(d, { maintenant: new Date(le), canal: 'oral', jardin }).map((i) => i.type);
    expect(types('2026-12-23T18:00:00', true)).toContain('jardin');
    expect(types('2026-12-23T18:00:00', true)).not.toContain('rafale');
    // Sans 3D, ou l'autre jour, la leçon reste celle d'avant.
    expect(types('2026-12-23T18:00:00', false)).not.toContain('jardin');
    // Fait hier : pas aujourd'hui. Manqué hier : il revient dès aujourd'hui.
    const fait = { ...d, journal: { '2026-12-23': { scenes: 3 } } } as unknown as Donnees;
    const du = (le: string) => jardinDu(fait.journal, new Date(le));
    expect([du('2026-12-23T20:00:00'), du('2026-12-24T18:00:00'), du('2026-12-25T18:00:00')]).toEqual([false, false, true]);
    expect(jardinDu({ '2026-12-23': { lecon: true } } as never, new Date('2026-12-24T18:00:00'))).toBe(true);
    expect(composerSeance(fait, { maintenant: new Date('2026-12-24T18:00:00'), canal: 'oral', jardin: true }).map((i) => i.type)).not.toContain(
      'jardin',
    );
  });

  it('箱庭 : une leçon commencée avant la mise à jour le reçoit quand même', () => {
    const d: Donnees = { phrases: [], cartes: {}, journal: {}, ecrites: [], fautes: [], riho: [], saga: [], kumite: [], cours: [] };
    const le = new Date('2026-12-23T18:00:00');
    const ancienne = ['formes', 'ex', 'ex', 'ex', 'rafale', 'ex', 'ex'].map((type) => ({ type }) as unknown as Item);
    const types = (i: number, x = d) => rattraperJardin(ancienne, i, x, le).map((it) => it.type);
    expect(types(1)).toEqual(['formes', 'ex', 'ex', 'ex', 'jardin', 'ex', 'ex']);
    // La rafale est à l'écran ou derrière lui : le jardin vient après, rien ne bouge avant.
    expect(types(4)).toEqual(['formes', 'ex', 'ex', 'ex', 'rafale', 'jardin', 'ex', 'ex']);
    expect(types(6)).not.toContain('jardin');
    expect(types(1, { ...d, journal: { '2026-12-22': { scenes: 3 } } } as unknown as Donnees)).not.toContain('jardin');
  });

  it('箱庭 : proposé d’abord jusqu’à la fin du premier chapitre, puis les jours sans jardin', () => {
    const lundi = new Date('2026-12-21T19:00:00');
    expect(suggestionDuJour(lundi, { riho: [], cartes: {} }, undefined, true, true)?.route.nom).toBe('jardin');
    expect(suggestionDuJour(lundi, { riho: [], cartes: {} }, { scenes: 3 } as never, true, true)?.route.nom).toBe('video');
    const cartes = Object.fromEntries(CHAPITRES[0].defis.map((x) => [`jardin:${x.id}`, { nets: ['2026-12-20'], fsrs: { reps: 1 } }])) as never;
    expect(suggestionDuJour(lundi, { riho: [], cartes }, undefined, true, true)?.route.nom).toBe('video');
  });
});
