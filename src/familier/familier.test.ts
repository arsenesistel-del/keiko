import { describe, expect, it } from 'vitest';
import { comprendre } from './tours';
import { ACCESSOIRES, dansSaison, PELAGES, SAISONNIERS } from './garde-robe';
import { dessinerRenard, HAUTEUR, LARGEUR, POSES, TETE_DY, type Pose } from './dessin';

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

/** Une toile qui retient les pixels posés, sans navigateur. */
function peindre(pose: Pose, tenue: string[], tete = false) {
  const px = new Set<string>();
  const ctx = {
    canvas: { width: 120, height: 90 },
    fillStyle: '',
    createRadialGradient: () => ({ addColorStop: () => {} }),
    fillRect: (x: number, y: number, w: number, h: number) => w === 1 && h === 1 && px.add(`${x - 50},${y - 50}`),
  } as unknown as CanvasRenderingContext2D;
  dessinerRenard({ ctx, ox: 50, oy: 50, dir: 1, t: 400, pose, etape: 1, pelage: PELAGES[1], tenue, soir: true, aura: 0, tete });
  return [...px].map((p) => p.split(',').map(Number));
}

describe('Le renard garde sa tête', () => {
  const tout = ['makimono', 'livre', ...ACCESSOIRES.map((a) => a.id), ...SAISONNIERS.map((a) => a.id)];
  // Les masques de tengu et de lion couvrent toute la tête, c'est leur forme ; la lanterne et le livre sont devant lui, pas dans sa gueule.
  const devant = new Set(['tengu', 'shishi', 'chochin', 'livre']);
  it('rien de ce qu’il porte ne rallonge son museau, dans aucune pose', () => {
    for (const pose of POSES)
      for (const a of tout.filter((x) => !devant.has(x))) {
        const dy = TETE_DY[pose];
        const loin = peindre(pose, [a]).filter(([x, y]) => x > LARGEUR && y >= dy + 3 && y <= dy + 8);
        expect(loin, `${a}, ${pose}`).toEqual([]);
      }
  });
  it('posé, rien ne passe sous ses pattes', () => {
    for (const pose of POSES.filter((p) => p !== 'saut' && p !== 'porte'))
      for (const a of tout)
        for (const tete of [false, true])
          expect(Math.max(...peindre(pose, [a], tete).map(([, y]) => y)), `${a}, ${pose}`).toBeLessThanOrEqual(HAUTEUR);
  });
});
