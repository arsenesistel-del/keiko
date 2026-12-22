// Le dessin du familier, pixel par pixel : le corps (poses), les queues, les accessoires, le
// liseré, l'aura, les feux follets et les petites émotions (cœur, !, ?, ♪, zZ…).
// Aucune logique de déplacement ici : on dessine ce qu'on nous dit, là où on nous le dit.

import type { Particule, Pelage } from './garde-robe';

export type Pose =
  | 'debout'
  | 'marche'
  | 'marche2'
  | 'marche3'
  | 'marche4'
  | 'saut'
  | 'couche'
  | 'assis'
  | 'renifle'
  | 'accroupi'
  | 'galop1'
  | 'galop2'
  | 'courbette'
  | 'patte'
  | 'leve'
  | 'porte';
export type Yeux = 'ouverts' | 'fermes' | 'heureux';
export type Oreilles = 'normales' | 'dressees' | 'basses';
export type Emote = 'coeur' | 'exclam' | 'question' | 'note' | 'zz' | 'goutte' | 'etoile' | 'colere';

// Les sprites, tournés vers la droite. 22 × 16 ; les pattes touchent la dernière ligne.
// La tête, de trois quarts : oreilles à pointe sombre, arête droite, truffe au bout du museau,
// joue blanche qui remonte vers l'oreille. L'œil fait deux pixels de haut.
const TETE = [
  '..............D....D..',
  '..............BR..RB..',
  '..............BBBBBB..',
  '.............BBBBEBBB.',
  '.............BBBBEBBBN',
  '.............WBBBWWWW.',
  '..............WWWWW...',
  '....BBBBBBBBBBDWWW....',
  '...BBBBMMBBBBBBWWW....',
  '...BBBBBMMBBBBBBW.....',
  '...BBBBBBBBBBBBBB.....',
  '....BBBBBBBBBBBBB.....',
];
const VIDE = '......................';
const SPRITES: Record<Pose, string[]> = {
  // Les pattes du côté opposé (b, d) sont dans l'ombre : on voit laquelle passe devant.
  debout: [...TETE, '....BB.bb....bb.BB....', '....BB.bb....bb.BB....', '....DD.dd....dd.DD....', '....DD.dd....dd.DD....'],
  // Le pas, en quatre temps : appui, passage, appui de l'autre côté, passage.
  marche: [...TETE, '....BB.bb....bb.BB....', '...BB...bb..bb...BB...', '..DD.....dddd.....DD..', '..DD.....dddd.....DD..'],
  marche2: [...TETE, '....BB.bb....bb.BB....', '....BB.bb....bb.BB....', '....DD.dd....dd.DD....', '....DD..........DD....'],
  marche3: [...TETE, '....bb.BB....BB.bb....', '...bb...BB..BB...bb...', '..dd.....DDDD.....dd..', '..dd.....DDDD.....dd..'],
  marche4: [...TETE, '....BB.bb....bb.BB....', '....BB.bb....bb.BB....', '....DD.dd....dd.DD....', '.......dd....dd.......'],
  saut: [...TETE, '...BBB.......BBBB.....', '..BB..........BB......', '.DD..........DD.......', VIDE],
  // Couché : le dos rond, la même tête que debout, posée sur les pattes de devant.
  couche: [
    ...Array.from({ length: 8 }, () => VIDE),
    '..............D....D..',
    '......BBBBB...BR..RB..',
    '....BBBBBBBB..BBBBBB..',
    '...BBBBBBBBBB.BBBEBBB.',
    '...BBBMMBBBBBBBBBEBBBN',
    '...BBBBMMBBBBBBBBWWWW.',
    '...BBBBBBBBBBBWWWWW...',
    '....DDDBBBBBBDDDDDD...',
  ],
  assis: [
    ...TETE.slice(0, 7),
    '...........BBBDWWW....',
    '..........BBBBBWWW....',
    '.........BBMMBBBWW....',
    '........BBBBMMBBB.....',
    '.......BBBBBBBBBB.....',
    '.......BBBBBBB.BB.....',
    '.......BBBBBBB.BB.....',
    '......BBBBBBBB.BB.....',
    '......DDDDDDD..DD.....',
  ],
  renifle: [],
  // L'atterrissage : tout le corps s'écrase d'une ligne, pattes pliées.
  accroupi: [VIDE, ...TETE, '...BBB.BB.....BB.BBB..', '...BB..BB.....BB..BB..', '...DD..DD.....DD..DD..'],
  // Le galop, en deux temps : allongé, puis ramassé.
  galop1: [...TETE, '...BB..........BBB....', '..BB.............BB...', '.BB...............BB..', '.DD................DD.'],
  galop2: [...TETE, '.....BBBB...BBBB......', '......BB....BB........', '......BB....BB........', '......DD....DD........'],
  courbette: [],
  patte: [],
  leve: [],
  porte: [],
};
// La courbette (on joue ?) : l'avant du corps se baisse de trois lignes, l'arrière reste haut.
SPRITES.courbette = SPRITES.debout.map((ligne, y) => {
  const avant = y >= 3 ? SPRITES.debout[y - 3].slice(11) : '...........';
  return ligne.slice(0, 11) + (y === 15 ? '..DD.DD....' : avant);
});
// お手 : assis, une patte avant levée et tendue.
SPRITES.patte = SPRITES.assis.map((ligne, y) => {
  if (y === 10) return ligne.slice(0, 17) + 'BB' + ligne.slice(19);
  if (y === 11) return ligne.slice(0, 17) + 'BD' + ligne.slice(19);
  if (y >= 12) return ligne.slice(0, 15) + '..' + ligne.slice(17);
  return ligne;
});
// Debout sur les pattes arrière (il fait le beau) : tout le corps remonte et se redresse.
SPRITES.leve = [
  VIDE,
  VIDE,
  ...TETE.slice(0, 7),
  '...........BBBDWWW....',
  '..........BBBBBWWWBB..',
  '..........BBMMBBWW.D..',
  '..........BBBMMBBB....',
  '...........BBBBBB.....',
  '...........BB..BB.....',
  '...........DD..DD.....',
];
// Tenu par la peau du cou : comme debout, mais les pattes pendent.
SPRITES.porte = SPRITES.leve.map((ligne, y) => (y === 14 ? '..........BB....BB....' : y === 15 ? '..........DD....DD....' : ligne));
// Renifler : la tête descend de deux lignes.
SPRITES.renifle = SPRITES.debout.map((ligne, y) => ligne.slice(0, 13) + (y < 2 ? '.........' : y < 9 ? TETE[y - 2].slice(13) : ligne.slice(13)));

export const POSES = Object.keys(SPRITES) as Pose[];
export const LARGEUR = 22;
export const HAUTEUR = 16;
/** Où les queues s'attachent, selon la pose. */
const ATTACHE: Record<Pose, { x: number; y: number; bas?: boolean }> = {
  debout: { x: 4, y: 8 },
  marche: { x: 4, y: 8 },
  marche2: { x: 4, y: 8 },
  marche3: { x: 4, y: 8 },
  marche4: { x: 4, y: 8 },
  saut: { x: 4, y: 8 },
  renifle: { x: 4, y: 8 },
  couche: { x: 4, y: 12, bas: true },
  assis: { x: 7, y: 13, bas: true },
  accroupi: { x: 4, y: 9 },
  galop1: { x: 4, y: 8 },
  galop2: { x: 4, y: 8 },
  courbette: { x: 4, y: 8 },
  patte: { x: 7, y: 13, bas: true },
  leve: { x: 10, y: 13, bas: true },
  porte: { x: 10, y: 13, bas: true },
};
/** Décalage de la tête (pour les accessoires), selon la pose. */
export const TETE_DY: Record<Pose, number> = {
  debout: 0,
  marche: 0,
  marche2: 0,
  marche3: 0,
  marche4: 0,
  saut: 0,
  assis: 0,
  renifle: 2,
  couche: 8,
  accroupi: 1,
  galop1: 0,
  galop2: 0,
  courbette: 3,
  patte: 0,
  leve: 2,
  porte: 2,
};

/** Où se trouve le dos (pour ce qu'il y porte), par rapport à la pose debout. */
const DOS: Partial<Record<Pose, { x: number; y: number }>> = {
  couche: { x: 0, y: 2 },
  accroupi: { x: 0, y: 1 },
  assis: { x: 1, y: 3 },
  patte: { x: 1, y: 3 },
  leve: { x: 2, y: 3 },
  porte: { x: 2, y: 3 },
};
/** En l'air, rien n'est posé par terre ; partout ailleurs, rien ne passe sous ses pattes. */
const EN_LAIR: Pose[] = ['saut', 'porte'];

export const QUEUES = [0, 1, 2, 3, 4, 5, 7, 9];

const FLAMME = [
  '....R....',
  '...RR....',
  '...RRR.R.',
  '..RROORR.',
  '..ROOOOR.',
  '.RROYYORR',
  '.ROYEYEOR',
  '.ROYYYYOR',
  '.RROYYORR',
  '..RROORR.',
  '...RRRR..',
];

export interface Renard {
  ctx: CanvasRenderingContext2D;
  /** Coin haut gauche du sprite (pixels logiques). */
  ox: number;
  oy: number;
  dir: 1 | -1;
  t: number;
  pose: Pose;
  etape: number;
  pelage: Pelage;
  /** Les accessoires portés (un par place), dans l'ordre de dessin. */
  tenue: string[];
  soir: boolean;
  /** 0 à 1. */
  aura: number;
  yeux?: Yeux;
  oreilles?: Oreilles;
  /** Vitesse (pour les rubans et l'écharpe). */
  vitesse?: number;
  /** La tête descend d'un pixel : il respire, ou elle suit le pas. */
  tete?: boolean;
  /** Salto : quarts de tour (0 à 3), autour du centre du corps. */
  tourne?: number;
}

const rvb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const memoMelange = new Map<string, string>();
/** Le mélange de deux couleurs #rrggbb (k = part de la seconde). */
function melange(a: string, b: string, k: number): string {
  if (a.length !== 7 || b.length !== 7) return a;
  const cle = a + b + k;
  let c = memoMelange.get(cle);
  if (!c) {
    const [x, y] = [rvb(a), rvb(b)];
    c = `#${x
      .map((v, i) =>
        Math.round(v + (y[i] - v) * k)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
    memoMelange.set(cle, c);
  }
  return c;
}
const clarte = (c: string) => (c.length === 7 ? rvb(c).reduce((n, v) => n + v, 0) / 765 : 0.5);

export function couleurs(p: Pelage, soir: boolean, etape: number) {
  const c = { ...p.c, ...(soir ? p.soir : {}), R: '#d0452b' } as Record<string, string>;
  if (etape < 2) c.M = c.B;
  else if (etape >= 5 && p.id === 'sumi') c.M = '#e5b24a';
  // Au 九尾, le Sumi devient blanc et or.
  if (etape >= 7 && p.id === 'sumi') Object.assign(c, { B: '#fbf3e2', D: '#d9c49b', W: '#ffffff', E: '#d0452b', M: '#e5b24a', N: '#2b2420' });
  return c;
}

/** Dessine le renard ; rend sa boîte (pour le toucher) en pixels logiques. */
export function dessinerRenard(r: Renard): { x: number; y: number; w: number; h: number } {
  const { ctx, ox, oy, dir, t, pose, etape, pelage } = r;
  const pal = couleurs(pelage, r.soir, etape);
  pal.b = melange(pal.B, pal.D, 0.5);
  pal.d = melange(pal.D, '#000000', 0.3);
  const W = ctx.canvas.width;
  const HT = ctx.canvas.height;
  const px = new Map<number, string>();
  const mettre = (x: number, y: number, col: string) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= HT) return;
    px.set(y * W + x, col);
  };
  const vers = (x: number) => (dir === 1 ? x : LARGEUR - 1 - x);
  const s = (x: number, y: number, col: string) => mettre(ox + vers(x), oy + y, col);

  if (etape === 0) {
    // 狐火 : une flamme qui vacille, aux couleurs du pelage.
    const fx = ox + 6;
    const fy = oy + HAUTEUR - FLAMME.length - 1 + Math.round(Math.sin(t / 300));
    const fc: Record<string, string> = { R: pelage.id === 'sumi' ? '#d0452b' : pal.D, O: pal.O, Y: pal.Y, E: '#2b2420' };
    FLAMME.forEach((ligne, y) =>
      [...ligne].forEach((ch, x) => {
        if (ch === '.') return;
        if (y < 3 && Math.sin(t / 70 + x * 3 + y) > 0.7) return;
        const yeux = ch === 'E' && (r.yeux === 'fermes' || r.yeux === 'heureux') ? fc.Y : fc[ch];
        mettre(fx + x + (y < 4 && Math.sin(t / 120 + y) > 0.6 ? 1 : 0), fy + y, yeux);
      }),
    );
    if (r.tenue.includes('chochin')) accessoires(r, s, pal, 2, ['chochin']);
    return finir(r, px, pal, { x: fx, y: fy, w: 9, h: 11 });
  }

  // Les queues : touffues, en éventail, ondulantes ; la pointe blanche puis en flamme.
  const n = QUEUES[etape];
  const long = 8 + etape * 1.3;
  const at = ATTACHE[pose];
  const ax = ox + vers(at.x);
  const ay = oy + at.y;
  for (let q = 0; q < n; q++) {
    // L'éventail s'arrête avant la nuque : la tête se détache toujours.
    const base = at.bas ? 4 + (n > 1 ? q * Math.min(16, 88 / (n - 1)) : 0) : n === 1 ? 45 : 8 + (q * Math.min(104, 44 * (n - 1))) / (n - 1);
    const ampleur = at.bas ? 2 : 6 + Math.min(6, (r.vitesse ?? 0) * 40);
    const theta = ((base + Math.sin(t / 520 + q * 0.9) * ampleur) * Math.PI) / 180;
    const ux = -dir * Math.cos(theta);
    const uy = -Math.sin(theta);
    const niji = pelage.id === 'niji';
    const teinte = (k: number) => Math.round((t / 8 + q * 40 + k * 120) % 360);
    const bord = niji ? `hsl(${teinte(0)} 60% 38%)` : q % 2 ? pal.D : melange(pal.B, pal.D, 0.45);
    const points: [number, number, number, string][] = [];
    for (let k = 0; k <= 1.001; k += 0.05) {
      const plie = Math.sin(k * Math.PI) * 2.4 + k * k * 2.2;
      const x = ax + ux * long * k - uy * plie * dir * 0.6;
      const y = ay + uy * long * k - Math.abs(ux) * plie * 0.6 - k * k * 1.5;
      const rr = k > 0.92 ? 1 : 0.9 + 1.7 * Math.pow(Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.95), 0.7);
      const col = k > 0.72 ? (etape >= 3 ? (k > 0.88 ? pal.Y : pal.O) : pal.W) : niji ? `hsl(${teinte(k)} 85% 64%)` : pal.B;
      points.push([x, y, rr, col]);
    }
    for (const [x, y, rr] of points)
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j <= (rr + 0.9) * (rr + 0.9)) mettre(x + i, y + j, bord);
    for (const [x, y, rr, col] of points)
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j <= rr * rr) mettre(x + i, y + j, col);
    if (etape >= 3) {
      const [x, y] = points[points.length - 1];
      if (Math.sin(t / 90 + q * 2) > 0) mettre(x + ux * 1.5, y - 1.5, pal.Y);
    }
  }

  // Le corps.
  const tete = TETE_DY[pose];
  const dy = tete + (r.tete ? 1 : 0);
  // Il respire, ou il hoche la tête en marchant : la tête seule descend d'un pixel sur le cou.
  const sprite = r.tete
    ? SPRITES[pose].map((ligne, y) => {
        if (y < tete || y > tete + 7) return ligne;
        const haut = y === tete ? VIDE : SPRITES[pose][y - 1];
        return ligne.slice(0, 13) + haut.slice(13);
      })
    : SPRITES[pose];
  const clin = Math.floor(t / 3000) % 7 === 6 && t % 3000 < 160;
  const clos = r.yeux === 'fermes' || r.yeux === 'heureux' || clin;
  // La lumière vient d'en haut : l'échine s'éclaire, le ventre s'assombrit.
  const clair = melange(pal.B, '#ffffff', 0.17);
  const sombre = melange(pal.B, pal.D, 0.42);
  const plein = (x: number, y: number) => (sprite[y]?.[x] ?? '.') !== '.';
  // Un trait d'ombre détache le corps des queues qui passent derrière.
  if (pelage.id !== 'niji')
    sprite.forEach((ligne, y) =>
      [...ligne].forEach((ch, x) => {
        if (ch === '.') return;
        for (const [i, j] of [
          [1, 0],
          [-1, 0],
          [0, -1],
        ]) {
          const X = Math.round(ox + vers(x + i));
          if (!plein(x + i, y + j) && px.has((Math.round(oy) + y + j) * W + X)) s(x + i, y + j, melange(pal.B, pal.D, 0.75));
        }
      }),
    );
  sprite.forEach((ligne, y) =>
    [...ligne].forEach((ch, x) => {
      if (ch === '.') return;
      if (r.oreilles === 'basses' && y === dy && pose !== 'couche') return;
      let col = pal[ch] ?? pal.B;
      if (ch === 'E') {
        if (clos) col = pal.B;
      }
      if (ch === 'B') {
        if (y < 12 && !plein(x, y - 1)) col = clair;
        else if (y >= 9 && y < 14 && !plein(x, y + 1)) col = sombre;
      }
      // Pelages vivants : étoiles qui clignent, flammes qui courent.
      if (ch === 'B' && pelage.particule === 'etoiles' && Math.sin(t / 200 + x * 7.3 + y * 3.1) > 0.97) col = '#ffffff';
      if (ch === 'B' && pelage.id === 'homura' && Math.sin(t / 110 + x * 1.7 - y * 2.3) > 0.75) col = pal.O;
      // Niji : des bandes de couleur qui défilent le long du corps.
      if ((ch === 'B' || ch === 'M') && pelage.id === 'niji')
        col = `hsl(${Math.round((t / 8 + x * 14 + y * 6) % 360)} ${ch === 'M' ? 95 : 80}% ${ch === 'M' ? 70 : 62}%)`;
      if ((ch === 'b' || ch === 'd') && pelage.id === 'niji') col = `hsl(${Math.round((t / 8 + x * 14 + y * 6) % 360)} 65% ${ch === 'b' ? 46 : 26}%)`;
      if (ch === 'D' && pelage.id === 'niji') col = `hsl(${Math.round((t / 8 + x * 14) % 360)} 60% 35%)`;
      // Umi : l'écume court sur le dos.
      if (ch === 'B' && pelage.id === 'umi' && y <= 8 && Math.sin(t / 160 - x * 0.9) > 0.85) col = pal.W;
      // Ukiyo : la grande vague, en estampe, qui déferle le long du dos et des flancs.
      if (ch === 'B' && pelage.id === 'ukiyo' && y >= 7 && y <= 11) {
        const v = Math.sin(x * 0.85 - t / 260 + y * 1.25);
        if (v > 0.72) col = pal.D;
        else if (v > 0.5) col = '#4f86c6';
        else if (v < -0.92) col = pal.W;
      }
      // Kohaku : la lumière traverse l'ambre.
      if (ch === 'B' && pelage.id === 'kohaku' && Math.sin(t / 420 + x * 0.55 + y * 0.8) > 0.78) col = '#ffd27a';
      // Tenko : des reflets d'or passent sur le pelage blanc.
      if (ch === 'B' && pelage.id === 'tenko' && Math.sin(t / 180 - x * 0.6 + y * 0.4) > 0.9) col = '#ffe9a0';
      s(x, y, col);
    }),
  );
  // Endormi, le dos se soulève doucement.
  if (pose === 'couche' && t > 0 && Math.sin(t / 620) > 0.2) for (let x = 7; x <= 9; x++) s(x, 8, clair);
  if (r.oreilles === 'dressees' && pose !== 'couche') {
    s(14, -1 + dy, pal.D);
    s(14, dy, pal.B);
    s(19, dy, pal.B);
    s(19, -1 + dy, pal.D);
  }
  if (clos) {
    // Fermés : un petit arc ; heureux : l'arc à l'envers, et du rose aux joues.
    const cil = clarte(pal.B) < 0.35 ? pal.E : melange(pal.D, '#1a120c', 0.45);
    const joie = r.yeux === 'heureux';
    s(16, (joie ? 4 : 3) + dy, cil);
    s(17, (joie ? 3 : 4) + dy, cil);
    s(18, (joie ? 4 : 3) + dy, cil);
    if (joie) s(16, 5 + dy, '#ff8fa8');
  }

  // Ce qu'il porte ne passe jamais sous ses pattes.
  const pose2 = EN_LAIR.includes(pose) ? s : (x: number, y: number, col: string) => y < HAUTEUR && s(x, y, col);
  accessoires(r, pose2, pal, dy, r.tenue);
  return finir(r, px, pal, { x: ox, y: oy - 4, w: LARGEUR, h: HAUTEUR + 4 });

  function finir(r: Renard, pxBrut: Map<number, string>, _pal: Record<string, string>, boite: { x: number; y: number; w: number; h: number }) {
    const ctx = r.ctx;
    // Le salto : on tourne chaque pixel d'un quart de tour (net, sans flou), autour du ventre.
    let px = pxBrut;
    const q = ((r.tourne ?? 0) % 4) * (r.dir === 1 ? 1 : 3);
    if (q % 4) {
      const cx = r.ox + LARGEUR / 2;
      const cy = r.oy + 9;
      px = new Map();
      for (const [k, col] of pxBrut) {
        let dx = (k % W) - cx;
        let dy = Math.floor(k / W) - cy;
        for (let i = 0; i < q % 4; i++) [dx, dy] = [-dy, dx];
        const x = Math.round(cx + dx);
        const y = Math.round(cy + dy);
        if (x >= 0 && y >= 0 && x < W && y < HT) px.set(y * W + x, col);
      }
    }
    // Le liseré, puis l'aura, autour de la silhouette.
    const bords: [number, number][] = [];
    for (const k of px.keys()) {
      const x = k % W;
      const y = Math.floor(k / W);
      for (const [i, j] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        if (!px.has((y + j) * W + x + i)) bords.push([x + i, y + j]);
    }
    ctx.fillStyle = r.pelage.contour;
    for (const [x, y] of bords) ctx.fillRect(x, y, 1, 1);
    if (r.aura > 0) {
      for (const [x, y] of bords)
        if (Math.random() < r.aura * 0.5) {
          ctx.fillStyle = Math.random() < 0.5 ? r.pelage.aura[0] : r.pelage.aura[1];
          ctx.fillRect(x + (Math.random() < 0.3 ? (Math.random() < 0.5 ? -1 : 1) : 0), y - (Math.random() < 0.35 ? 1 : 0), 1, 1);
        }
    }
    // Les feux follets (à partir de la quatrième queue) : derrière puis devant.
    const orbes = r.etape >= 4 ? r.etape - 3 : 0;
    const pos: [number, number, boolean][] = [];
    for (let o = 0; o < orbes; o++) {
      const a = r.t / 900 + (o * Math.PI * 2) / orbes;
      pos.push([r.ox + LARGEUR / 2 + Math.cos(a) * (LARGEUR / 2 + 3), r.oy + 5 + Math.sin(a) * 3, Math.sin(a) >= 0]);
    }
    const orbe = ([x, y]: [number, number, boolean]) => {
      const X = Math.round(x);
      const Y = Math.round(y);
      ctx.fillStyle = r.pelage.aura[0];
      for (const [i, j] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ])
        ctx.fillRect(X + i, Y + j, 1, 1);
      ctx.fillStyle = r.pelage.aura[1];
      ctx.fillRect(X, Y - 2, 1, 1);
      ctx.fillStyle = '#fffbe8';
      ctx.fillRect(X, Y, 1, 1);
    };
    pos.filter((p) => !p[2]).forEach(orbe);
    if (r.pelage.id === 'tenko' && r.etape > 0) {
      // Le halo du renard céleste.
      const hx = r.ox + LARGEUR / 2;
      const hy = r.oy + 7;
      const rayon = 16 + Math.sin(r.t / 500) * 2;
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, rayon);
      g.addColorStop(0, 'rgba(255,240,180,0.32)');
      g.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = g;
      ctx.fillRect(hx - rayon, hy - rayon, rayon * 2, rayon * 2);
    }
    for (const [k, col] of px) {
      ctx.fillStyle = col;
      ctx.fillRect(k % W, Math.floor(k / W), 1, 1);
    }
    pos.filter((p) => p[2]).forEach(orbe);
    // La lueur de la lanterne.
    if (r.tenue.includes('chochin')) {
      const lx = r.ox + vers(24);
      const ly = r.oy + 8 + (r.pose === 'couche' ? 5 : Math.round(Math.sin(r.t / 400)) + TETE_DY[r.pose]);
      const g = ctx.createRadialGradient(lx + 0.5, ly + 0.5, 0, lx + 0.5, ly + 0.5, 7);
      g.addColorStop(0, 'rgba(255,200,90,0.35)');
      g.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = g;
      ctx.fillRect(lx - 7, ly - 7, 15, 15);
    }
    return boite;
  }
}

/** Les accessoires, en coordonnées du sprite (debout), décalés selon la pose. */
function accessoires(r: Renard, s: (x: number, y: number, c: string) => void, pal: Record<string, string>, dy: number, ids: string[]) {
  for (const a of ids) accessoire(r, s, pal, dy, a);
}
function accessoire(r: Renard, s: (x: number, y: number, c: string) => void, pal: Record<string, string>, dy: number, a: string) {
  const t = r.t;
  const pix0 = (pts: number[][], c: string) => pts.forEach(([x, y]) => s(x, y + dy, c));
  const vent = Math.sin(t / 140) > 0 ? 1 : 0;
  const v = Math.min(1, (r.vitesse ?? 0) * 30);
  const rouge = '#c4391f';
  const or = '#e5b24a';
  const couche = r.pose === 'couche';
  const dos = DOS[r.pose] ?? { x: 0, y: 0 };
  /** Sur le dos : suit l'échine, pas la tête. */
  const surDos = (pts: [number, number][], c: string) => pts.forEach(([x, y]) => s(x + dos.x, y + dos.y, c));
  // Couché, le menton touche les pattes : ce qui pend au cou repose devant l'épaule.
  if (couche && (a === 'omamori' || a === 'furin' || a === 'suzu')) {
    const s0 = s;
    s = (x, y, c) => s0(x - 5, y - 3, c);
  }
  if (a === 'hachimaki') {
    for (let x = 14; x <= 19; x++) s(x, 2 + dy, rouge);
    s(17, 2 + dy, '#fffaf0');
    s(13, 2 + dy, rouge);
    s(12, 3 + dy, rouge);
    s(11, 3 + dy - Math.round(v) + vent, rouge);
    s(10, 4 + dy - Math.round(v * 2) + vent, rouge);
    s(11, 4 + dy - Math.round(v), rouge);
  } else if (a === 'suzu') {
    for (let x = 14; x <= 19; x++) s(x, 6 + dy, rouge);
    const b = r.pose === 'saut' ? (Math.sin(t / 50) > 0 ? 1 : 0) : 0;
    s(17 + b, 7 + dy, or);
    s(18 + b, 7 + dy, or);
    s(17 + b, 8 + dy, or);
    s(18 + b, 8 + dy, '#8a5a0a');
  } else if (a === 'hana') {
    const rose = '#ff8fb1';
    s(14, 0 + dy, rose);
    s(13, 1 + dy, rose);
    s(15, 1 + dy, rose);
    s(14, 2 + dy, rose);
    s(14, 1 + dy, '#ffd36a');
  } else if (a === 'megane') {
    // Des lunettes rondes : la monture fait le tour de l'œil, on voit au travers.
    const m = r.pelage.id === 'kage' || (r.pelage.id === 'sumi' && !r.soir) ? or : '#2b2420';
    for (let x = 16; x <= 18; x++) for (const y of [2, 5]) s(x, y + dy, m);
    for (const y of [3, 4]) {
      s(15, y + dy, m);
      s(19, y + dy, m);
      s(16, y + dy, '#e8f3f2');
      s(18, y + dy, '#e8f3f2');
    }
    s(20, 3 + dy, m);
    s(14, 3 + dy, m);
  } else if (a === 'kitsunemen') {
    const blanc = '#fffaf0';
    for (const [x, y] of [
      [12, 1],
      [13, 1],
      [12, 2],
      [13, 2],
      [11, 3],
      [12, 3],
      [13, 3],
      [12, 4],
      [13, 4],
      [12, 5],
    ])
      s(x, y + dy, blanc);
    s(12, 3 + dy, rouge);
    s(13, 4 + dy, rouge);
    s(11, 2 + dy, rouge);
    s(14, 3 + dy, '#2b2420');
  } else if (a === 'eri') {
    for (let x = 13; x <= 19; x++) s(x, 6 + dy, rouge);
    s(16, 6 + dy, '#fffaf0');
    const l = 3 + Math.round(v * 3);
    for (let k = 1; k <= l; k++) s(13 - k, 7 + dy - Math.round((k * v) / 2) + (k > 1 ? vent : 0), k % 3 === 0 ? '#fffaf0' : rouge);
  } else if (a === 'chochin') {
    // Une lanterne qui flotte devant lui ; quand il se couche, il la pose.
    const b = couche ? 5 - dy : Math.round(Math.sin(t / 400));
    const fonce = '#2b2420';
    s(24, 5 + dy + b, fonce);
    for (let x = 23; x <= 25; x++) s(x, 6 + dy + b, fonce);
    for (let y = 7; y <= 9; y++) for (let x = 23; x <= 25; x++) s(x, y + dy + b, x === 24 && y === 8 ? '#ffe9a8' : rouge);
    s(24, 10 + dy + b, fonce);
  } else if (a === 'fude') {
    // Le pinceau glissé derrière l'oreille, comme un artisan : manche de bambou, pointe d'encre en l'air.
    const bambou = '#c9a25a';
    pix0(
      [
        [15, 3],
        [14, 2],
        [13, 1],
        [12, 0],
        [11, -1],
      ],
      bambou,
    );
    pix0([[13, 1]], '#8a6a2a');
    pix0([[10, -2]], '#f3e6cf');
    pix0(
      [
        [9, -3],
        [9, -4],
      ],
      r.soir ? '#5a5266' : '#2b2420',
    );
  } else if (a === 'kasa') {
    // L'ombrelle, tenue au-dessus de la tête ; elle tourne avec la vitesse.
    const tour = Math.floor(t / (v > 0.2 ? 90 : 600)) % 2;
    const papier = '#c4391f';
    const clair = '#e0583c';
    for (let x = 10; x <= 24; x++) {
      const bord = Math.abs(x - 17);
      const h = bord > 6 ? 0 : bord > 4 ? 1 : 2;
      for (let y = -6 + (2 - h); y <= -5; y++) s(x, y + dy, (x + tour) % 3 === 0 ? clair : papier);
      if (bord <= 7) s(x, -4 + dy, (x + tour) % 2 ? '#8f2d1a' : papier);
    }
    s(17, -7 + dy, '#2b2420');
    for (let y = -3; y <= 1; y++) s(13, y + dy, '#8a6a2a');
  } else if (a === 'zukin') {
    // La capuche noire : couvre la tête, laisse une fente pour les yeux, deux pans qui flottent.
    const tissu = r.soir ? '#2f2a3a' : '#1d1a22';
    const pli = r.soir ? '#574f69' : '#3a3340';
    for (let y = 0; y <= 6; y++)
      for (let x = 13; x <= 21; x++) {
        if (y === 4 && x >= 16 && x <= 19) continue; // la fente
        if (y === 0 && (x < 15 || x > 19 || x === 17)) continue;
        if (y === 6 && x > 19) continue;
        s(x, y + dy, y === 0 || (y === 1 && (x < 15 || x > 19 || x === 17)) || (y === 5 && x > 14) ? pli : tissu);
      }
    const l = 2 + Math.round(v * 3);
    for (let k = 1; k <= l; k++) {
      s(13 - k, 2 + dy - Math.round((k * v) / 2) + (k > 1 ? vent : 0), tissu);
      s(13 - k, 3 + dy - Math.round((k * v) / 2) + (k > 2 ? vent : 0), k % 2 ? pli : tissu);
    }
  } else if (a === 'kabuto') {
    const fer = '#3a3340';
    for (let y = 0; y <= 2; y++) for (let x = 14; x <= 20; x++) s(x, y + dy, fer);
    for (let x = 13; x <= 21; x++) s(x, 3 + dy, '#1d1a22');
    s(15, 1 + dy, '#5a5266');
    for (const [x, y] of [
      [15, -1],
      [16, -2],
      [17, -2],
      [18, -2],
      [19, -1],
      [17, -1],
    ])
      s(x, y + dy, or);
  }
  // ——— Les objets de la vie courante (pas des accessoires à gagner) ———
  if (a === 'makimono') {
    // Le rouleau qu'il apporte au 型, attaché sur le dos par un ruban rouge : papier crème, bouts laqués.
    if (r.pose === 'leve' || r.pose === 'porte') {
      for (let y = 7; y <= 12; y++) {
        s(8, y, y === 9 ? rouge : '#f3e6cf');
        s(9, y, y === 9 ? rouge : '#d9c9a8');
      }
      for (const x of [8, 9]) for (const y of [6, 13]) s(x, y, '#6b3a1c');
      return;
    }
    const y0 = 5 + dos.y;
    const x0 = 4 + dos.x * 3;
    for (let x = x0 + 1; x <= x0 + 7; x++) {
      s(x, y0, x === x0 + 4 ? rouge : '#fbf1dc');
      s(x, y0 + 1, x === x0 + 4 ? rouge : '#d9c9a8');
    }
    for (const x of [x0, x0 + 8]) for (const y of [y0, y0 + 1]) s(x, y, '#6b3a1c');
    // Le ruban passe sous le ventre.
    for (let y = y0 + 2; y <= y0 + (couche ? 5 : 6); y++) s(x0 + 4, y, rouge);
  } else if (a === 'livre') {
    // Un livre ouvert posé par terre, devant lui : il lit.
    for (let x = 19; x <= 25; x++) {
      s(x, 13, x === 22 ? '#8a6a2a' : x === 20 || x === 24 ? '#9a8a70' : '#fbf6ea');
      s(x, 14, x === 22 ? '#8a6a2a' : '#e9dcc0');
      s(x, 15, '#7a2a12');
    }
  }
  // ——— Les nouveaux, et ceux de saison ———
  const blanc = '#fffaf0';
  const noir = '#2b2420';
  const pix = (pts: [number, number][], c: string) => pts.forEach(([x, y]) => s(x, y + dy, c));
  const pixDos = (pts: [number, number][], c: string) => pts.forEach(([x, y]) => s(x, y + dos.y, c));
  if (a === 'omamori') {
    // Le cordon, puis la petite bourse brodée qui pend et se balance.
    for (let x = 15; x <= 18; x++) s(x, 6 + dy, '#8f2d1a');
    const b = Math.round(Math.sin(t / 300) * 0.6 + (r.pose === 'saut' ? 1 : 0));
    pix(
      [
        [17 + b, 7],
        [18 + b, 7],
      ],
      '#e5b24a',
    );
    for (let y = 8; y <= 10; y++)
      pix(
        [
          [16 + b, y],
          [17 + b, y],
          [18 + b, y],
          [19 + b, y],
        ],
        '#c4391f',
      );
    pix(
      [
        [17 + b, 9],
        [18 + b, 9],
      ],
      or,
    );
    pix(
      [
        [16 + b, 10],
        [19 + b, 10],
      ],
      '#8f2d1a',
    );
  } else if (a === 'tengu') {
    const rouge2 = '#c8321e';
    for (let y = 1; y <= 5; y++) for (let x = 16; x <= 21; x++) if (!(y === 1 && x > 19)) s(x, y + dy, rouge2);
    // Le long nez, les sourcils blancs, l'œil.
    for (let x = 22; x <= 26; x++) s(x, 4 + dy, rouge2);
    s(26, 3 + dy, rouge2);
    pix(
      [
        [17, 2],
        [18, 2],
        [19, 2],
      ],
      blanc,
    );
    pix([[18, 3]], noir);
    pix(
      [
        [17, 5],
        [21, 5],
      ],
      '#8f1d0a',
    );
  } else if (a === 'katana') {
    // Le fourreau laqué en travers du dos, la garde d'or, la poignée tressée derrière la nuque.
    const laque = r.soir ? '#3d3848' : '#1d1a22';
    for (let k = 0; k <= 8; k++) surDos([[3 + k, 11 - Math.round(k * 0.6)]], k % 4 === 0 ? '#8f2d1a' : laque);
    surDos(
      [
        [11, 5],
        [12, 6],
      ],
      or,
    );
    surDos(
      [
        [12, 4],
        [13, 2],
      ],
      blanc,
    );
    surDos([[12, 3]], laque);
  } else if (a === 'kanzashi') {
    pix(
      [
        [14, 1],
        [13, 0],
        [15, 2],
      ],
      or,
    );
    pix([[14, 0]], '#ff8fb1');
    const b = Math.round(Math.sin(t / 220));
    pix(
      [
        [12 + b, 2],
        [12 + b, 3],
      ],
      or,
    );
    pix([[12 + b, 4]], '#ff8fb1');
  } else if (a === 'yuzu') {
    const j = '#f2c12e';
    pix(
      [
        [16, -1],
        [17, -1],
        [18, -1],
        [15, 0],
        [16, 0],
        [17, 0],
        [18, 0],
        [19, 0],
        [16, -2],
        [17, -2],
        [18, -2],
      ],
      j,
    );
    pix(
      [
        [16, -2],
        [15, 0],
      ],
      '#d99a12',
    );
    pix([[17, -3]], '#6a4a1a');
    pix(
      [
        [18, -4],
        [19, -4],
        [18, -3],
      ],
      '#4f9a3a',
    );
  } else if (a === 'noel') {
    const rouge2 = '#d0302a';
    for (let x = 14; x <= 20; x++) s(x, 1 + dy, blanc);
    for (let x = 15; x <= 19; x++) s(x, 0 + dy, rouge2);
    for (let x = 15; x <= 18; x++) s(x, -1 + dy, rouge2);
    pix(
      [
        [14, -2],
        [15, -2],
        [16, -2],
        [17, -2],
      ],
      rouge2,
    );
    pix(
      [
        [13, -2],
        [12, -1],
      ],
      rouge2,
    );
    const b = Math.round(Math.sin(t / 260));
    pix(
      [
        [11, b],
        [12, b],
        [11, 1 + b],
      ],
      blanc,
    );
  } else if (a === 'shishi') {
    // La tête du lion : rouge laqué, sourcils d'or, dents blanches ; la mâchoire claque de temps en temps.
    const laque = '#c4241a';
    const ouvre = Math.floor(t / 180) % 9 === 0 ? 1 : 0;
    for (let y = -3; y <= 3; y++) for (let x = 13; x <= 22; x++) if (!((y === -3 && (x < 15 || x > 20)) || (x === 22 && y < 0))) s(x, y + dy, laque);
    pix(
      [
        [15, -2],
        [16, -2],
        [19, -2],
        [20, -2],
      ],
      or,
    );
    pix(
      [
        [17, -1],
        [20, -1],
      ],
      noir,
    );
    pix([[17, -1]], '#ffd36a');
    for (let x = 17; x <= 22; x++) s(x, 2 + dy + ouvre, blanc);
    for (let x = 17; x <= 22; x++) s(x, 4 + dy + ouvre * 2, laque);
    pix([[22, 1]], noir);
    // Le tissu vert à motifs qui couvre le dos.
    for (let y = 1; y <= 6; y++)
      for (let x = 6 + Math.max(0, 3 - y); x <= 12; x++)
        s(x, y + dy + (x < 9 ? Math.round(Math.sin(t / 200 + x)) : 0), (x + y) % 3 === 0 ? blanc : '#2f7a4a');
  } else if (a === 'oni') {
    const rouge2 = '#d8322a';
    for (let y = 1; y <= 5; y++) for (let x = 15; x <= 21; x++) if (!(y === 1 && (x === 15 || x === 21))) s(x, y + dy, rouge2);
    pix(
      [
        [16, 0],
        [16, -1],
        [20, 0],
        [20, -1],
        [16, -2],
      ],
      '#f2c12e',
    );
    pix(
      [
        [17, 3],
        [19, 3],
      ],
      '#ffe14d',
    );
    pix(
      [
        [16, 2],
        [17, 2],
        [19, 2],
        [20, 2],
      ],
      noir,
    );
    pix(
      [
        [17, 5],
        [20, 5],
      ],
      blanc,
    );
    for (let x = 14; x <= 21; x++) s(x, -0 + dy, x % 2 ? '#2b1a12' : '#3a2414');
  } else if (a === 'dango') {
    // La brochette, plantée dans son dos comme une bannière : rien devant le museau.
    for (let y = 3; y <= 8; y++) surDos([[9, y]], '#c9a25a');
    const boule = (y: number, c: string) =>
      surDos(
        [
          [8, y],
          [9, y],
          [8, y + 1],
          [9, y + 1],
        ],
        c,
      );
    boule(1, '#8fcf6a');
    boule(-1, '#fffaf0');
    boule(-3, '#ff9fbf');
  } else if (a === 'koinobori') {
    // La perche derrière lui, la carpe qui ondule au vent.
    for (let y = -12; y <= 8; y++) s(10, y + dy, '#8a6a2a');
    s(10, -13 + dy, or);
    for (let k = 0; k <= 9; k++) {
      const yv = -11 + Math.round(Math.sin(t / 160 - k * 0.7) * (k / 6));
      const c = k === 0 ? '#ffffff' : k > 7 ? '#1d4fa0' : k % 2 ? '#2f6fd0' : '#d0452b';
      s(11 + k, yv + dy, c);
      if (k < 9) s(11 + k, yv + 1 + dy, k === 1 ? noir : k % 3 === 0 ? '#ffffff' : '#2f6fd0');
      if (k > 1 && k < 8) s(11 + k, yv + 2 + dy, '#1d4fa0');
    }
  } else if (a === 'tanzaku') {
    // Une branche de bambou sur l'épaule, des vœux en papier qui flottent.
    for (let k = 0; k <= 11; k++) s(2 + k, 3 + dos.y - Math.round(k * 0.4) + 3, '#4f9a3a');
    pixDos(
      [
        [5, 4],
        [6, 3],
        [9, 2],
        [10, 1],
      ],
      '#7fc35a',
    );
    const couleurs = ['#ff8fb1', '#ffd36a', '#7fb0e0', '#b48cff'];
    [4, 7, 10].forEach((x, i) => {
      const b = Math.round(Math.sin(t / 250 + i));
      const y0 = 6 - Math.round((x - 2) * 0.4) + 3;
      pixDos(
        [
          [x + b, y0],
          [x + b, y0 + 1],
          [x + b, y0 + 2],
        ],
        couleurs[i],
      );
    });
  } else if (a === 'furin') {
    for (let x = 15; x <= 18; x++) s(x, 6 + dy, '#3a5a8a');
    const b = Math.round(Math.sin(t / 240));
    pix(
      [
        [16, 7],
        [17, 7],
        [18, 7],
        [16, 8],
        [18, 8],
      ],
      'rgba(190,230,255,0.95)',
    );
    pix([[17, 8]], '#d0452b');
    pix(
      [
        [17 + b, 9],
        [17 + b, 10],
        [17 + b, 11],
      ],
      '#fffaf0',
    );
  } else if (a === 'usagi') {
    for (let y = -6; y <= 0; y++) {
      const pench = y < -3 ? 1 : 0;
      pix(
        [
          [15 - pench, y],
          [16 - pench, y],
          [18 + pench, y],
          [19 + pench, y],
        ],
        '#ffffff',
      );
      if (y > -6 && y < 0)
        pix(
          [
            [16 - pench, y],
            [18 + pench, y],
          ],
          '#ffb7c9',
        );
    }
    for (let x = 14; x <= 20; x++) s(x, 1 + dy, '#e0e0ea');
  } else if (a === 'kabocha') {
    const o = '#f08a24';
    for (let y = -3; y <= 1; y++)
      for (let x = 14; x <= 20; x++)
        if (!((y === -3 || y === 1) && (x === 14 || x === 20))) s(x, y + dy, (x === 16 || x === 18) && y > -3 ? '#c8641a' : o);
    pix(
      [
        [17, -4],
        [18, -5],
      ],
      '#4f9a3a',
    );
    pix(
      [
        [17, -1],
        [19, -1],
      ],
      '#2b1a12',
    );
  }
  void pal;
}

/** Une petite émotion au-dessus de la tête. */
export function dessinerEmote(ctx: CanvasRenderingContext2D, x: number, y: number, e: Emote, t: number, soir: boolean) {
  const f = (motif: string[], c: string) =>
    motif.forEach((l, j) =>
      [...l].forEach((ch, i) => ch !== '.' && ((ctx.fillStyle = ch === 'w' ? '#ffffff' : c), ctx.fillRect(x + i, y + j, 1, 1))),
    );
  const encre = soir ? '#f3e6cf' : '#2b2420';
  if (e === 'coeur') f(['.X.X.', 'XXwXX', 'XXXXX', '.XXX.', '..X..'], '#e0583c');
  else if (e === 'exclam') f(['X', 'X', 'X', '.', 'X'], '#e0583c');
  else if (e === 'question') f(['XXX', '..X', '.X.', '...', '.X.'], encre);
  else if (e === 'note') f(['..XX', '..X.', '..X.', 'XXX.', 'XX..'], soir ? '#ffd36a' : '#2f4b7c');
  else if (e === 'zz') {
    // Trois « z » qui montent en grandissant et s'effacent, l'un après l'autre.
    const motifs = [
      ['XXXX', '..X.', '.X..', 'XXXX'],
      ['XXXXX', '...X.', '..X..', '.X...', 'XXXXX'],
    ];
    const petit = ['XXX', '..X', '.X.', 'XXX'];
    // L'éventail s'arrête avant la nuque : la tête se détache toujours.
    const base = [x, y];
    for (let i = 0; i < 3; i++) {
      const k = (((t / 1800 + i / 3) % 1) + 1) % 1;
      const m = k < 0.33 ? petit : k < 0.66 ? motifs[0] : motifs[1];
      ctx.globalAlpha = k < 0.15 ? k / 0.15 : k > 0.75 ? (1 - k) / 0.25 : 1;
      const dx = Math.round(k * 9 + Math.sin(k * 7 + i) * 1.5);
      const dy = Math.round(6 - k * 21);
      m.forEach((l, j) => [...l].forEach((ch, c) => ch === 'X' && ((ctx.fillStyle = encre), ctx.fillRect(base[0] + dx + c, base[1] + dy + j, 1, 1))));
    }
    ctx.globalAlpha = 1;
  } else if (e === 'goutte') f(['.X', 'XX', 'XX'], '#7fb0e0');
  else if (e === 'etoile') f(['..X..', '.XXX.', 'XXwXX', '.XXX.', '..X..'], '#ffd36a');
  else if (e === 'colere') f(['X.X', '.X.', 'X.X'], '#e0583c');
}

/** Les particules de chaque pelage : naissance (à placer autour du renard) et dessin. */
export interface Grain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  vie: number;
  max: number;
  c: string;
  forme: 'point' | 'carre' | 'plus' | 'eclair' | 'nuage' | 'bulle' | 'petitnuage' | 'goutte' | 'rayon' | 'note' | 'coeur';
}
export function grainDe(type: NonNullable<Particule>, x: number, y: number): Grain {
  const r = Math.random;
  switch (type) {
    case 'neige':
      return {
        x: x + r() * 24 - 4,
        y: y - 6 - r() * 6,
        vx: (r() - 0.5) * 0.004,
        vy: 0.008 + r() * 0.006,
        vie: 0,
        max: 1800,
        c: '#ffffff',
        forme: 'point',
      };
    case 'petales':
      return {
        x: x + r() * 22,
        y: y - 4,
        vx: -0.006 - r() * 0.006,
        vy: 0.006 + r() * 0.004,
        vie: 0,
        max: 1600,
        c: r() < 0.5 ? '#ffb7c9' : '#ff8fb1',
        forme: 'carre',
      };
    case 'feuilles':
      return {
        x: x + r() * 22,
        y: y - 4,
        vx: (r() - 0.5) * 0.01,
        vy: 0.007 + r() * 0.004,
        vie: 0,
        max: 1500,
        c: r() < 0.5 ? '#e0672a' : '#c4391f',
        forme: 'carre',
      };
    case 'etoiles':
      return { x: x + r() * 28 - 3, y: y + r() * 14 - 6, vx: 0, vy: 0, vie: 0, max: 900, c: '#fff4c0', forme: 'plus' };
    case 'eclairs':
      return { x: x + r() * 26 - 2, y: y + r() * 12 - 2, vx: 0, vy: 0, vie: 0, max: 180, c: '#fff6a8', forme: 'eclair' };
    case 'fumee':
      return {
        x: x + 2 + r() * 14,
        y: y + 6 + r() * 4,
        vx: (r() - 0.5) * 0.004,
        vy: -0.006 - r() * 0.004,
        vie: 0,
        max: 1400,
        c: 'rgba(120,90,160,0.35)',
        forme: 'carre',
      };
    case 'braises':
      return {
        x: x + r() * 20,
        y: y + 4 + r() * 8,
        vx: (r() - 0.5) * 0.006,
        vy: -0.012 - r() * 0.01,
        vie: 0,
        max: 1000,
        c: r() < 0.5 ? '#ffb347' : '#ffef9a',
        forme: 'point',
      };
    case 'paillettes':
      return { x: x + r() * 26 - 2, y: y + r() * 14 - 4, vx: 0, vy: -0.002, vie: 0, max: 700, c: '#fff1a8', forme: 'plus' };
    case 'nuages':
      return { x: x + 4 + r() * 14, y: y - 2 + r() * 6, vx: -0.004 - r() * 0.003, vy: -0.0015, vie: 0, max: 2600, c: '#ffffff', forme: 'petitnuage' };
    case 'bulles':
      return {
        x: x + r() * 22,
        y: y + 8 + r() * 6,
        vx: (r() - 0.5) * 0.004,
        vy: -0.01 - r() * 0.008,
        vie: 0,
        max: 1500,
        c: '#bfefff',
        forme: 'bulle',
      };
    case 'lune':
      return {
        x: x + r() * 30 - 4,
        y: y + r() * 14 - 6,
        vx: (r() - 0.5) * 0.002,
        vy: -0.002,
        vie: 0,
        max: 1600,
        c: r() < 0.5 ? '#e6ecff' : '#9fb7ff',
        forme: r() < 0.3 ? 'plus' : 'point',
      };
    case 'arcenciel':
      // Une traînée : chaque grain prend la couleur du moment, il reste où il est né.
      return {
        x: x + 2 + r() * 6,
        y: y + 6 + r() * 6,
        vx: 0,
        vy: 0,
        vie: 0,
        max: 700,
        c: `hsl(${(performance.now() / 6) % 360} 90% 65%)`,
        forme: 'carre',
      };
    case 'lucioles':
      return {
        x: x + r() * 30 - 4,
        y: y + r() * 12 - 4,
        vx: (r() - 0.5) * 0.008,
        vy: (r() - 0.5) * 0.006,
        vie: 0,
        max: 2400,
        c: '#d9ff7a',
        forme: 'point',
      };
    case 'encre':
      // Une goutte d'indigo qui tombe et s'étale.
      return {
        x: x + 2 + r() * 18,
        y: y + 4 + r() * 6,
        vx: 0,
        vy: 0.012 + r() * 0.006,
        vie: 0,
        max: 700,
        c: r() < 0.7 ? '#2f4a7a' : '#6f9be0',
        forme: 'goutte',
      };
    case 'rayons':
      return {
        x: x + r() * 28 - 4,
        y: y + 6 + r() * 10,
        vx: 0,
        vy: -0.012 - r() * 0.01,
        vie: 0,
        max: 1100,
        c: r() < 0.5 ? '#fff6c8' : '#ffe27a',
        forme: r() < 0.35 ? 'rayon' : 'point',
      };
    case 'notes':
      return {
        x: x + 6 + r() * 14,
        y: y - 2 + r() * 4,
        vx: (r() - 0.5) * 0.008,
        vy: -0.012 - r() * 0.006,
        vie: 0,
        max: 1300,
        c: ['#d0452b', '#3a7bd5', '#e5b24a', '#3f8f6b'][Math.floor(r() * 4)],
        forme: 'note',
      };
    case 'coeurs':
      return {
        x: x + 6 + r() * 12,
        y: y - 2 + r() * 4,
        vx: (r() - 0.5) * 0.006,
        vy: -0.01 - r() * 0.005,
        vie: 0,
        max: 1200,
        c: r() < 0.6 ? '#ff6f91' : '#ffb7c9',
        forme: 'coeur',
      };
  }
  return { x, y, vx: 0, vy: 0, vie: 0, max: 1, c: '#fff', forme: 'point' };
}
export function dessinerGrain(ctx: CanvasRenderingContext2D, g: Grain) {
  const a = g.forme === 'plus' || g.forme === 'eclair' ? Math.sin((g.vie / g.max) * Math.PI) : Math.max(0, 1 - g.vie / g.max);
  ctx.globalAlpha = a;
  ctx.fillStyle = g.c;
  const x = Math.round(g.x);
  const y = Math.round(g.y);
  if (g.forme === 'nuage') {
    // Une bouffée de fumée (ドロン) : un disque qui gonfle et s'efface.
    const k = g.vie / g.max;
    const r = Math.round(1 + k * 4);
    ctx.globalAlpha = Math.max(0, 1 - k * k) * 0.9;
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (i * i + j * j <= r * r + 1) ctx.fillRect(x + i, y + j, 1, 1);
    ctx.globalAlpha = 1;
    return;
  }
  if (g.forme === 'bulle') {
    // Un petit anneau, avec un reflet.
    for (const [i, j] of [
      [0, -1],
      [1, -1],
      [-1, 0],
      [2, 0],
      [-1, 1],
      [2, 1],
      [0, 2],
      [1, 2],
    ])
      ctx.fillRect(x + i, y + j, 1, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, 1, 1);
    ctx.globalAlpha = 1;
    return;
  }
  if (g.forme === 'petitnuage') {
    ctx.globalAlpha = Math.sin((g.vie / g.max) * Math.PI) * 0.9;
    ctx.fillRect(x, y, 4, 1);
    ctx.fillRect(x + 1, y - 1, 2, 1);
    ctx.fillStyle = '#c9d3e0';
    ctx.fillRect(x, y + 1, 4, 1);
    ctx.globalAlpha = 1;
    return;
  }
  if (g.forme === 'goutte') {
    ctx.fillRect(x, y, 1, 2);
    ctx.globalAlpha = 1;
    return;
  }
  if (g.forme === 'rayon') {
    ctx.globalAlpha = Math.sin((g.vie / g.max) * Math.PI) * 0.8;
    ctx.fillRect(x, y, 1, 3);
    ctx.globalAlpha = 1;
    return;
  }
  if (g.forme === 'note') {
    // ♪ : une hampe, une tête, un fanion ; elle se balance en montant.
    ctx.globalAlpha = Math.sin((g.vie / g.max) * Math.PI);
    const b = Math.round(Math.sin(g.vie / 150));
    ctx.fillRect(x + b, y + 3, 2, 1);
    ctx.fillRect(x + 1 + b, y, 1, 3);
    ctx.fillRect(x + 2 + b, y, 1, 1);
    ctx.globalAlpha = 1;
    return;
  }
  if (g.forme === 'coeur') {
    ctx.globalAlpha = Math.sin((g.vie / g.max) * Math.PI);
    ctx.fillRect(x, y, 1, 1);
    ctx.fillRect(x + 2, y, 1, 1);
    ctx.fillRect(x, y + 1, 3, 1);
    ctx.fillRect(x + 1, y + 2, 1, 1);
    ctx.globalAlpha = 1;
    return;
  }
  if (g.forme === 'carre') ctx.fillRect(x, y, 2, 1);
  else if (g.forme === 'plus') {
    ctx.fillRect(x, y, 1, 1);
    if (a > 0.5) {
      ctx.fillRect(x - 1, y, 1, 1);
      ctx.fillRect(x + 1, y, 1, 1);
      ctx.fillRect(x, y - 1, 1, 1);
      ctx.fillRect(x, y + 1, 1, 1);
    }
  } else if (g.forme === 'eclair') {
    ctx.fillRect(x, y, 1, 1);
    ctx.fillRect(x + 1, y + 1, 1, 1);
    ctx.fillRect(x, y + 2, 1, 1);
    ctx.fillRect(x + 1, y + 3, 1, 1);
  } else ctx.fillRect(x, y, 1, 1);
  ctx.globalAlpha = 1;
}

/** ドロン : un nuage de fumée en pixel art (liseré net, ombre en bas), qui gonfle puis se troue. */
export function dessinerFumee(ctx: CanvasRenderingContext2D, cx: number, cy: number, k: number, graine: number, soir: boolean) {
  if (k >= 1) return;
  const W = ctx.canvas.width;
  const croit = k < 0.3 ? 0.35 + (k / 0.3) * 0.75 : 1.1 + (k - 0.3) * 0.35;
  const ecart = k * 3.2;
  const boules: [number, number, number][] = [
    [0, 0, 4.2],
    [-5, 1, 3.2],
    [5, 1, 3.2],
    [-3, -3, 3.2],
    [3, -3, 3],
    [0, -5, 2.6],
    [-8, 2, 2],
    [8, 2, 2],
  ];
  const masque = new Set<number>();
  const trou = Math.max(0, (k - 0.42) * 1.9);
  const bruit = (x: number, y: number) => {
    const s = Math.sin(x * 12.9898 + y * 78.233 + graine * 37.719) * 43758.5453;
    return s - Math.floor(s);
  };
  for (const [bx, by, br] of boules) {
    const r = br * croit;
    const x0 = Math.round(cx + bx * (1 + ecart / 6));
    const y0 = Math.round(cy + by * (1 + ecart / 8) - k * 2);
    for (let i = -Math.ceil(r); i <= Math.ceil(r); i++)
      for (let j = -Math.ceil(r); j <= Math.ceil(r); j++)
        if (i * i + j * j <= r * r + 0.5) {
          const x = x0 + i;
          const y = y0 + j;
          if (x < 0 || y < 0 || x >= W || y >= ctx.canvas.height) continue;
          if (bruit(Math.floor(x / 2), Math.floor(y / 2)) < trou) continue;
          masque.add(y * W + x);
        }
  }
  const liseré = soir ? '#f3e6cf' : '#2b2420';
  const blanc = soir ? '#d9d0c3' : '#ffffff';
  const ombre = soir ? '#9c9284' : '#d9d0c3';
  const bords = new Set<number>();
  for (const p of masque) for (const d of [1, -1, W, -W]) if (!masque.has(p + d)) bords.add(p + d);
  ctx.fillStyle = liseré;
  ctx.globalAlpha = k > 0.6 ? Math.max(0, 1 - (k - 0.6) * 2.5) : 1;
  for (const p of bords) ctx.fillRect(p % W, Math.floor(p / W), 1, 1);
  for (const p of masque) {
    const y = Math.floor(p / W);
    ctx.fillStyle = y > cy + 1 - k * 2 || !masque.has(p - W * 2) ? (y > cy + 1 - k * 2 ? ombre : blanc) : blanc;
    ctx.fillRect(p % W, y, 1, 1);
  }
  ctx.globalAlpha = 1;
}

/** L'ombre sous ses pattes : elle rétrécit et pâlit quand il saute. */
export function dessinerOmbre(ctx: CanvasRenderingContext2D, cx: number, sy: number, hauteur: number, soir: boolean) {
  const k = Math.max(0, 1 - hauteur / 30);
  if (k <= 0.05) return;
  const w = Math.round(6 + 10 * k);
  const x = Math.round(cx - w / 2);
  ctx.fillStyle = soir ? `rgba(0,0,0,${0.32 * k})` : `rgba(60,40,20,${0.16 * k})`;
  ctx.fillRect(x + 2, sy - 1, w - 4, 1);
  ctx.fillStyle = soir ? `rgba(0,0,0,${0.18 * k})` : `rgba(60,40,20,${0.08 * k})`;
  ctx.fillRect(x, sy - 1, 2, 1);
  ctx.fillRect(x + w - 2, sy - 1, 2, 1);
}

/** 狐火 : une flamme follette en pixel art, qui vacille. Plus la série monte, plus il en a autour de lui. */
export function dessinerFeu(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, graine: number, taille: number, or: boolean) {
  if (taille <= 0) return;
  const ext = or ? '#e59a2b' : '#3a7bd5';
  const mil = or ? '#ffd36a' : '#8fd8ff';
  const px = Math.round(x);
  const py = Math.round(y);
  // Le halo.
  ctx.fillStyle = or ? 'rgba(255,200,90,0.16)' : 'rgba(120,200,255,0.16)';
  ctx.beginPath();
  ctx.arc(px + 0.5, py + 1.5, Math.max(0.5, 5 * taille + Math.sin(t / 120 + graine) * 0.6), 0, Math.PI * 2);
  ctx.fill();
  if (taille < 0.6) {
    ctx.fillStyle = mil;
    ctx.fillRect(px, py + 1, 1, 1);
    return;
  }
  const motif = FLAMMES[Math.floor(t / 90 + graine) % FLAMMES.length];
  const couleur: Record<string, string> = { o: ext, m: mil, W: '#ffffff' };
  motif.forEach((ligne, j) => {
    for (let i = 0; i < ligne.length; i++) {
      const k = ligne[i];
      if (k === '.') continue;
      ctx.fillStyle = couleur[k];
      ctx.fillRect(px - 2 + i, py - 3 + j, 1, 1);
    }
  });
}
const FLAMMES = [
  ['..o..', '.oo..', '.omo.', 'omWmo', 'omWmo', '.ooo.'],
  ['..o..', '..oo.', '.omo.', 'omWmo', 'omWmo', '.ooo.'],
  ['...o.', '..o..', '.omo.', 'omWmo', 'omWmo', '.ooo.'],
  ['.o...', '..o..', '.omo.', 'omWmo', 'omWmo', '.ooo.'],
];

/** Ses empreintes dans la neige, qui s'effacent doucement. */
export function dessinerTrace(ctx: CanvasRenderingContext2D, x: number, y: number, age: number, soir: boolean) {
  const a = Math.max(0, 1 - age / 5000);
  ctx.fillStyle = soir ? `rgba(160,180,210,${0.55 * a})` : `rgba(110,130,160,${0.45 * a})`;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  ctx.fillRect(Math.round(x) + 2, Math.round(y), 1, 1);
}

/** La temari, la balle brodée avec laquelle il joue : 5 × 5, elle tourne en roulant. */
export function dessinerBalle(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, soir: boolean) {
  const X = Math.round(x) - 2;
  const Y = Math.round(y) - 5;
  const tour = Math.floor(angle / (Math.PI / 4)) % 2;
  const motif = tour ? ['.RYR.', 'RWRWR', 'YRYRY', 'RWRWR', '.RYR.'] : ['.RWR.', 'RYRYR', 'WRWRW', 'RYRYR', '.RWR.'];
  const c: Record<string, string> = { R: '#d0452b', Y: '#ffd36a', W: '#fffaf0' };
  ctx.fillStyle = soir ? 'rgba(0,0,0,0.35)' : 'rgba(43,36,32,0.15)';
  ctx.fillRect(X, Y + 5, 5, 1);
  motif.forEach((l, j) =>
    [...l].forEach((ch, i) => {
      if (ch === '.') return;
      ctx.fillStyle = c[ch];
      ctx.fillRect(X + i, Y + j, 1, 1);
    }),
  );
}
