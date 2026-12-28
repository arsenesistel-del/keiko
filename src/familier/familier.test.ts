import { describe, expect, it } from 'vitest';
import { comprendre } from './tours';
import { ACCESSOIRES, dansSaison, PELAGES, SAISONNIERS, SILHOUETTES_LOTS, TECHNIQUES_LOTS } from './garde-robe';
import { Corps, GRILLE, QUEUES, rendreRenard } from './corps';
import { Tampon } from './rendu';
import { SILHOUETTES } from './silhouettes';
import { TECHNIQUES } from './techniques';
import { posture, type Mouvement } from './squelette';

describe('芸 : il comprend', () => {
  it('les ordres en kana ou en kanji', () => {
    expect(comprendre(['座って'], 1)).toMatchObject({ genre: 'tour', tour: { id: 'assis' }, ouvert: true });
    expect(comprendre(['おすわり！'], 1)).toMatchObject({ genre: 'tour', tour: { id: 'assis' } });
    expect(comprendre(['ジャンプして'], 1)).toMatchObject({ genre: 'tour', tour: { id: 'saut' } });
  });
  it('un tour pas encore ouvert', () => {
    expect(comprendre(['宙返り'], 2)).toMatchObject({ genre: 'tour', tour: { id: 'salto' }, ouvert: false });
  });
  it('les mots doux, son nom, ou rien', () => {
    expect(comprendre(['かわいいね'], 1).genre).toBe('parole');
    expect(comprendre(['コン、おいで'], 1, 'コン')).toMatchObject({ genre: 'tour', tour: { id: 'viens' } });
    expect(comprendre(['こん'], 1, 'コン').genre).toBe('nom');
    expect(comprendre(['りよかい'], 9).genre).toBe('rien');
  });
});

describe('Saisons', () => {
  it('une période qui passe le Nouvel An', () => {
    const s = { du: '12-31', au: '01-07', fete: '' };
    expect(dansSaison('2026-01-03', s)).toBe(true);
    expect(dansSaison('2025-12-31', s)).toBe(true);
    expect(dansSaison('2026-01-08', s)).toBe(false);
    expect(dansSaison('2026-06-01', { du: '05-01', au: '06-01', fete: '' })).toBe(true);
  });
});

const MOUVEMENTS: Mouvement[] = [
  ...(['debout', 'marche', 'galop', 'saut', 'atterrit', 'vol', 'porte', 'assis', 'couche', 'dort', 'renifle', 'creuse', 'baille', 'etire'] as const),
  ...([
    'joue',
    'gratte',
    'toilette',
    'kon',
    'patte',
    'leve',
    'danse',
    'salue',
    'lit',
    'pense',
    'ecoute',
    'acquiesce',
    'triste',
    'non',
    'dos',
  ] as const),
  ...(['eternue', 'ebroue', 'guette', 'plonge', 'accroche', 'epie', 'regarde', 'queue', 'calin', 'fier', 'flocon', 'vertige', 'pousse'] as const),
];
const g = new Tampon(GRILLE.l, GRILLE.h, GRILLE.cx, GRILLE.cy);
const image = new Uint32Array(GRILLE.l * GRILLE.h);

/** Les pixels posés (x à droite des pattes, y vers le bas) pour un mouvement figé, sans navigateur. */
function peindre(m: Mouvement, t: number, tenue: string[], etape = 1) {
  g.vider();
  const c = new Corps().figer(m, t, etape, 1, { foulee: t / 700, elan: 0 });
  const r = rendreRenard(g, c, { pelage: PELAGES[1], tenue, soir: true });
  g.resoudre(image);
  const px: [number, number][] = [];
  image.forEach((v, i) => v && px.push([(i % GRILLE.l) - GRILLE.cx, Math.floor(i / GRILLE.l) - GRILLE.cy]));
  return { px, museau: r.museau };
}

describe('Le corps du renard', () => {
  it('aucun mouvement ne part de travers, à aucun moment', () => {
    for (const m of MOUVEMENTS)
      for (let t = 0; t <= 4000; t += 160)
        for (const [cle, v] of Object.entries(posture(m, t, t)))
          expect(Number.isFinite(v) && Math.abs(v) < 60, `${m}, ${cle} à ${t} : ${v}`).toBe(true);
  });
  it('il tient dans sa grille, avec toutes ses queues', () => {
    for (const m of MOUVEMENTS)
      for (let etape = 0; etape < QUEUES.length; etape++) {
        const { px } = peindre(m, 700, [], etape);
        expect(px.length, `${m}, forme ${etape}`).toBeGreaterThan(150);
        const xs = px.map(([x]) => x + GRILLE.cx);
        const ys = px.map(([, y]) => y + GRILLE.cy);
        expect(Math.min(...xs, ...ys), `${m}, forme ${etape}`).toBeGreaterThan(0);
        expect(Math.max(...xs), `${m}, forme ${etape}`).toBeLessThan(GRILLE.l - 1);
        expect(Math.max(...ys), `${m}, forme ${etape}`).toBeLessThan(GRILLE.h - 1);
      }
  });
  it('les queues suivent sans jamais se détacher ni s’affoler', () => {
    const c = new Corps();
    for (let i = 0; i < 400; i++) {
      const m = MOUVEMENTS[Math.floor(i / 9) % MOUVEMENTS.length];
      c.avancer(
        i % 7 ? 16 : 80,
        { mouvement: m, allure: { foulee: i / 20, elan: 0 }, dir: i % 90 < 45 ? 1 : -1, dx: Math.sin(i) * 14, dy: Math.cos(i) * 14 },
        7,
      );
      for (const q of c.queues) for (const v of q.p) expect(Math.abs(v), `image ${i}, ${m}`).toBeLessThan(120);
    }
  });
});

/** Ce qui tourne autour de lui passe aussi devant : ce n'est pas son museau. */
const AUTOUR = ['kitsunebi', 'maiken', 'sensu', 'hagoromo'];

/** Un ruban d'eau, un vent de neige : ils font le tour de lui. Pour eux, c'est la mesure du museau qu'on garde. */
const RUBANS = ['kairyuu', 'hyourou'];

describe('Le renard garde sa tête', () => {
  const tout = ['makimono', 'livre', ...ACCESSOIRES.map((a) => a.id), ...SAISONNIERS.map((a) => a.id)];
  // Les masques de tengu et de lion couvrent toute la tête, c'est leur forme ; la lanterne et le livre sont devant lui, pas dans sa gueule.
  const devant = new Set(['tengu', 'shishi', 'chochin', 'livre', ...AUTOUR]);
  const poses: Mouvement[] = ['debout', 'marche', 'galop', 'assis', 'couche', 'joue', 'patte', 'ecoute', 'pense', 'fier'];
  it('rien de ce qu’il porte ne rallonge son museau, dans aucune pose', () => {
    for (const m of poses) {
      const nu = peindre(m, 700, []);
      const bande = (p: ReturnType<typeof peindre>) => Math.max(...p.px.filter(([, y]) => Math.abs(y + nu.museau[1]) <= 2).map(([x]) => x));
      for (const a of tout.filter((x) => !devant.has(x))) expect(bande(peindre(m, 700, [a])), `${a}, ${m}`).toBeLessThanOrEqual(bande(nu) + 1);
    }
  });
  it('aucune silhouette n’allonge le museau du renard', () => {
    for (const m of poses) {
      const nu = peindre(m, 700, []);
      const bande = (p: ReturnType<typeof peindre>) => Math.max(...p.px.filter(([, y]) => Math.abs(y + nu.museau[1]) <= 2).map(([x]) => x));
      for (const x of SILHOUETTES_LOTS.filter((y) => !RUBANS.includes(y.id)))
        expect(bande(peindre(m, 700, [x.lot])), `${x.id}, ${m}`).toBeLessThanOrEqual(bande(nu) + 1);
    }
    for (const id of RUBANS) expect(SILHOUETTES[`s:${id}`].museau[0], id).toBeLessThanOrEqual(1.1);
  });
  it('chaque silhouette tient dans la grille, avec toutes ses queues, et garde les pattes au sol', () => {
    for (const x of SILHOUETTES_LOTS)
      for (const m of poses)
        for (const etape of [1, 4, 7]) {
          const { px } = peindre(m, 700, [x.lot], etape);
          const ys = px.map(([, y]) => y + GRILLE.cy);
          expect(Math.min(...ys, ...px.map(([a]) => a + GRILLE.cx)), `${x.id}, ${m}, forme ${etape}`).toBeGreaterThan(0);
          expect(Math.max(...px.map(([a]) => a + GRILLE.cx)), `${x.id}, ${m}, forme ${etape}`).toBeLessThan(GRILLE.l - 1);
          expect(Math.max(...px.map(([, y]) => y)), `${x.id}, ${m}, forme ${etape}`).toBeLessThanOrEqual(5);
        }
  });
  it('chaque technique de la machine a sa mise en scène, et l’inverse', () => {
    expect(TECHNIQUES_LOTS.map((x) => x.id).sort()).toEqual(Object.keys(TECHNIQUES).sort());
    for (const [id, q] of Object.entries(TECHNIQUES)) {
      // Un 極 peut prendre un peu plus de temps que les autres.
      expect(q.duree, id).toBeLessThanOrEqual(TECHNIQUES_LOTS.find((x) => x.id === id)!.rarete === 4 ? 6000 : 5000);
      expect(q.vue, id).toBeLessThan(q.duree);
      for (const c of q.coups ?? []) expect(c, id).toBeLessThan(q.duree);
      // Il finit au sol, à sa place, visible et à sa taille : la suite repart de là.
      const p = q.pose(q.duree - 1);
      expect([Math.abs(p.alt ?? 0) < 1, Math.abs(p.dx ?? 0) < 1, !p.cache, Math.abs((p.gros ?? 1) - 1) < 0.02, !p.ombre], id).toEqual([
        true,
        true,
        true,
        true,
        true,
      ]);
      expect(Math.abs(Math.sin((p.tourne ?? 0) / 2)), id).toBeLessThan(0.1);
    }
  });
  it('posé, rien ne passe sous ses pattes', () => {
    for (const m of poses) for (const a of tout) expect(Math.max(...peindre(m, 700, [a]).px.map(([, y]) => y)), `${a}, ${m}`).toBeLessThanOrEqual(5);
  });
});
