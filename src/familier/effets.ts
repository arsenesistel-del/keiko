// Tout ce qui vit autour du renard, sur la même grille que lui : émotions, grains (neige, pétales,
// braises…), fumée ドロン, feux follets, empreintes, la temari, l'étoile filante, son ombre.

import type { Particule } from './garde-robe';

type Ctx = CanvasRenderingContext2D;
export type Emote = 'coeur' | 'exclam' | 'question' | 'note' | 'zz' | 'goutte' | 'etoile' | 'colere' | 'points' | 'coeurs' | 'eclat' | 'ampoule';

/** Dessine un motif : une lettre par couleur, un point pour le vide. */
function motif(ctx: Ctx, x: number, y: number, m: string[], c: Record<string, string>) {
  m.forEach((l, j) => {
    for (let i = 0; i < l.length; i++) {
      const k = c[l[i]];
      if (!k) continue;
      ctx.fillStyle = k;
      ctx.fillRect(x + i, y + j, 1, 1);
    }
  });
}

// Les émotions : un trait sombre (o), une couleur (X), son ombre (x), un reflet (w).
const EMOTES: Record<Exclude<Emote, 'zz' | 'points' | 'coeurs'>, { m: string[]; c: Record<string, string> }> = {
  coeur: {
    m: ['.ooo.ooo.', 'oXXXoXXXo', 'oXwXXXXxo', 'oXXXXXXxo', '.oXXXXxo.', '..oXXxo..', '...oxo...', '....o....'],
    c: { o: '#5a1220', X: '#f0506a', x: '#c42e4c', w: '#ffd8de' },
  },
  exclam: {
    m: ['.oooo.', 'oXXXXo', 'oXwXxo', 'oXwXxo', 'oXwXxo', '.oXxo.', '.oXxo.', '.oooo.', '.oXxo.', '.oXxo.', '..oo..'],
    c: { o: '#5a1810', X: '#ff7a4a', x: '#d8482a', w: '#ffe0c8' },
  },
  question: {
    m: ['..oooo..', '.oXXXXo.', 'oXwooXXo', 'oXXo.oXo', '.oo.oXXo', '...oXXo.', '..oXXo..', '..oXo...', '..ooo...', '..oXo...', '..ooo...'],
    c: { o: '#1c2a4a', X: '#8fc4ff', w: '#ffffff' },
  },
  note: {
    m: ['....oooooo', '....oXXXXo', '....oXooXo', '....oXo.oX', '....oXo.oX', '..oooXoooX', '.oXXXXXXXo', 'oXwXXXwXXo', 'oXXXoXXXo.', '.ooo..oo..'],
    c: { o: '#3a2a10', X: '#ffd36a', w: '#fffbe0' },
  },
  goutte: {
    m: ['...o...', '..oXo..', '..oXo..', '.oXXXo.', 'oXwXXxo', 'oXwXXxo', 'oXXXxxo', '.ooooo.'],
    c: { o: '#1d3a5c', X: '#8fd0ff', x: '#5ba4e0', w: '#ffffff' },
  },
  etoile: {
    m: [
      '.....o.....',
      '....oXo....',
      '....oXo....',
      'ooooXwXoooo',
      'oXXXwwXXXxo',
      '.oXXXXXXxo.',
      '..oXXXXxo..',
      '.oXXXXXXxo.',
      '.oXXooXXxo.',
      '.oxo..ooxo.',
      '.oo.....oo.',
    ],
    c: { o: '#6a4208', X: '#ffd23e', x: '#e59a1f', w: '#fffbe0' },
  },
  colere: {
    m: ['..o...o..', '..Xo.oX..', 'oXXo.oXXo', '.oo...oo.', '.........', '.oo...oo.', 'oXXo.oXXo', '..Xo.oX..', '..o...o..'],
    c: { o: '#7a1420', X: '#ff4a4a' },
  },
  eclat: {
    m: ['....X....', '....X....', '....w....', '...www...', 'XXwwwwwXX', '...www...', '....w....', '....X....', '....X....'],
    c: { X: '#ffd36a', w: '#fffbe8' },
  },
  ampoule: {
    m: ['..oooo..', '.oXXXXo.', 'oXwXXXxo', 'oXwXXXxo', 'oXXXXxxo', '.oXXXxo.', '..oXxo..', '..osso..', '..osso..', '...oo...'],
    c: { o: '#5a3a08', X: '#ffe36a', x: '#f0b830', w: '#ffffff', s: '#b9b2c8' },
  },
};

/**
 * Une émotion au-dessus de sa tête : elle jaillit, dépasse un peu sa place, puis flotte.
 * `age` : depuis quand (ms) ; `reste` : encore combien.
 */
export function dessinerEmote(ctx: Ctx, x: number, y: number, e: Emote, t: number, soir: boolean, age = 1000, reste = 1000) {
  const k = Math.min(1, age / 170);
  const pousse = k < 1 ? 1 - Math.pow(1 - k, 2) * 1.25 + Math.sin(k * Math.PI) * 0.25 : 1;
  ctx.globalAlpha = Math.min(1, reste / 180, k * 2);
  const X = Math.round(x);
  const Y = Math.round(y + (1 - pousse) * 8 - Math.min(3, age / 500) + Math.sin(t / 260));
  if (e === 'zz') {
    const encre = soir ? '#e6ecff' : '#4a5a86';
    const bord = soir ? '#2a3050' : '#fffaf0';
    const z = [
      ['XXXX', '..X.', '.X..', 'XXXX'],
      ['XXXXXX', '...XX.', '..XX..', '.XX...', 'XXXXXX'],
      ['XXXXXXXX', '.....XX.', '....XX..', '...XX...', '..XX....', '.XX.....', 'XXXXXXXX'],
    ];
    for (let i = 0; i < 3; i++) {
      const p = (((t / 2600 + i / 3) % 1) + 1) % 1;
      const m = z[p < 0.3 ? 0 : p < 0.62 ? 1 : 2];
      ctx.globalAlpha = p < 0.12 ? p / 0.12 : p > 0.72 ? (1 - p) / 0.28 : 1;
      const zx = Math.round(x + p * 15 + Math.sin(p * 8 + i) * 2.5);
      const zy = Math.round(y + 8 - p * 34);
      for (const [i2, j2] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        motif(ctx, zx + i2, zy + j2, m, { X: bord });
      motif(ctx, zx, zy, m, { X: encre });
    }
  } else if (e === 'points') {
    // Il réfléchit : trois points qui montent l'un après l'autre.
    for (let i = 0; i < 3; i++) {
      const h = Math.max(0, Math.sin(t / 220 - i * 0.9)) * 3;
      if (age < i * 220) continue;
      motif(
        ctx,
        X - 4 + i * 6,
        Math.round(Y + 4 - h),
        ['.oo.', 'oXXo', 'oXXo', '.oo.'],
        soir ? { X: '#f3e6cf', o: '#3a302a' } : { X: '#4a3f38', o: '#fffaf0' },
      );
    }
  } else if (e === 'coeurs') {
    const petit = ['.X.X.', 'XwXXX', 'XXXXX', '.XXX.', '..X..'];
    for (let i = 0; i < 3; i++) {
      const p = (((t / 1300 + i / 3) % 1) + 1) % 1;
      ctx.globalAlpha = Math.sin(p * Math.PI) * Math.min(1, reste / 180);
      motif(ctx, Math.round(x - 6 + i * 7 + Math.sin(p * 6 + i * 2) * 2), Math.round(y + 10 - p * 20), petit, {
        X: i === 1 ? '#ff8fa8' : '#f0506a',
        w: '#ffe3e8',
      });
    }
  } else motif(ctx, X, Y, EMOTES[e].m, EMOTES[e].c);
  ctx.globalAlpha = 1;
}

/** Un motif et ses couleurs. */
export interface Image {
  m: string[];
  c: Record<string, string>;
}

/** Un caractère japonais en pixels nets, lu une fois sur une petite toile. */
const GLYPHES = new Map<string, string[]>();
export function glyphe(ch: string, taille = 11): string[] {
  const cle = ch + taille;
  let m = GLYPHES.get(cle);
  if (!m) {
    const e = document.createElement('canvas');
    e.width = e.height = taille + 2;
    const x = e.getContext('2d', { willReadFrequently: true })!;
    x.font = `${taille}px "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif`;
    x.textBaseline = 'middle';
    x.textAlign = 'center';
    x.fillText(ch, (taille + 2) / 2, (taille + 2) / 2 + 0.5);
    const d = x.getImageData(0, 0, taille + 2, taille + 2).data;
    m = Array.from({ length: taille + 2 }, (_, j) => Array.from({ length: taille + 2 }, (_, i) => (d[(j * (taille + 2) + i) * 4 + 3] > 105 ? 'X' : '.')).join(''));
    GLYPHES.set(cle, m);
  }
  return m;
}

const SUSHIS: Image[] = [
  { m: ['.rrrrrr.', 'rrwrrwrr', 'rwrrwrrr', 'bbbbbbbb', 'bbgbbbgb', '.bbbbbb.'], c: { r: '#ff7a5a', w: '#ffd0b8', b: '#fffdf4', g: '#d8d2c4' } },
  { m: ['.jjjjjj.', 'jjjnnjjj', 'jjjnnjjj', 'bbbnnbbb', 'bbgnnbgb', '.bbnnbb.'], c: { j: '#ffd24a', n: '#23302a', b: '#fffdf4', g: '#d8d2c4' } },
  { m: ['..ooo...', '.oOOoO..', 'nnnnnnn.', 'nbbbbbn.', 'nnnnnnn.', '.nnnnn..'], c: { o: '#ff7a1a', O: '#ffb35a', n: '#23302a', b: '#fffdf4' } },
];
const POISSONS: Image[] = [
  { m: ['.....rrr...', 'r...rrrrrr.', 'rrrrrRrrrkr', 'rrrrrRRrrrr', 'r...rrrrrr.', '.....rr....'], c: { r: '#ff5a3a', R: '#ffb08a', k: '#2b1010' } },
  { m: ['.....rrr...', '.r..rrrrrr.', '..rrrRrrrkr', '..rrrRRrrrr', '.r..rrrrrr.', '......rr...'], c: { r: '#ff5a3a', R: '#ffb08a', k: '#2b1010' } },
];
const papillon = (c: string, d: string): Image[] => [
  { m: ['cc...cc', 'cdc.cdc', '.cckcc.', '..ckc..', '.dc.cd.'], c: { c, d, k: '#2b2040' } },
  { m: ['.c...c.', '.dc.cd.', '..ckc..', '..ckc..', '..d.d..'], c: { c, d, k: '#2b2040' } },
  { m: ['..c.c..', '..d.d..', '..ckc..', '...k...', '..d.d..'], c: { c, d, k: '#2b2040' } },
];
const PAPILLONS = [papillon('#6ab8ff', '#e0f4ff'), papillon('#ffb03a', '#fff0b0'), papillon('#d88aff', '#f6e0ff')];
const PIECE: Image[] = [
  { m: ['.ooo.', 'ojjjo', 'ojbjo', 'ojbjo', 'ojjjo', '.ooo.'], c: { o: '#b8801a', j: '#ffd34a', b: '#fff6c0' } },
  { m: ['.oo..', 'ojjo.', 'ojbo.', 'ojbo.', 'ojjo.', '.oo..'], c: { o: '#b8801a', j: '#ffd34a', b: '#fff6c0' } },
  { m: ['..o..', '..j..', '..j..', '..j..', '..j..', '..o..'], c: { o: '#b8801a', j: '#ffd34a' } },
];
const plume = (c: string, d: string): Image[] => [
  { m: ['.....cc', '...cccc', '..cdcc.', '.cdcc..', 'dccc...', 'd......'], c: { c, d } },
  { m: ['.......', 'ccccc..', 'cddddcc', '.ccccc.', '......d', '.......'], c: { c, d } },
];
const PLUME = plume('#ffffff', '#b8c4dc');
const PLUME_FEU = [plume('#ff8a2a', '#ffe27a'), plume('#ffd23e', '#ff6a3a'), plume('#f0502a', '#ffd23e')];
const LANTERNE: Image[] = [
  { m: ['..kk..', '.roor.', 'roYYor', 'roYYor', 'roYYor', '.roor.', '..kk..'], c: { k: '#3a1c10', r: '#e8602a', o: '#ff9a3a', Y: '#fff0b0' } },
  { m: ['..kk..', '.roor.', 'rooYor', 'roYYor', 'rooYor', '.roor.', '..kk..'], c: { k: '#3a1c10', r: '#e8602a', o: '#ffa84a', Y: '#fff6c8' } },
];
const LYCORIS: Image[] = [
  { m: ['.......', '...r...', '..rRr..', '...g...', '...g...'], c: { r: '#e0243a', R: '#ff7a7a', g: '#4a8a4a' } },
  { m: ['.r.r.r.', 'r.rRr.r', '.rRRRr.', 'r..g..r', '...g...'], c: { r: '#e0243a', R: '#ff7a7a', g: '#4a8a4a' } },
  { m: ['r..r..r', '.r.r.r.', 'r.rRr.r', '.r.g.r.', 'r..g..r'], c: { r: '#f02a42', R: '#ffb0a0', g: '#4a8a4a' } },
];
const FOLLET: Image[] = [
  { m: ['...b...', '..bb...', '..bBb..', '.bBBbb.', '.bBwBb.', '..bBb..'], c: { b: '#3a8af0', B: '#8fd8ff', w: '#ffffff' } },
  { m: ['....b..', '...bb..', '..bBb..', '.bbBBb.', '.bBwBb.', '..bBb..'], c: { b: '#3a8af0', B: '#8fd8ff', w: '#ffffff' } },
];
const KANA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん';
const KANJI = '夢道心光花風月空海山狐語声笑力星愛楽旅友';

/** Combien naissent par image, posé et en marche. */
const FREQUENCES: Record<NonNullable<Particule>, [number, number]> = {
  neige: [0.05, 0.25],
  petales: [0.03, 0.2],
  feuilles: [0.02, 0.15],
  etoiles: [0.06, 0.06],
  eclairs: [0.05, 0.05],
  fumee: [0.16, 0.16],
  braises: [0.16, 0.16],
  paillettes: [0.08, 0.08],
  lucioles: [0.02, 0.02],
  nuages: [0.012, 0.05],
  bulles: [0.04, 0.18],
  lune: [0.05, 0.05],
  arcenciel: [0.05, 0.7],
  encre: [0.03, 0.14],
  rayons: [0.1, 0.1],
  notes: [0.02, 0.05],
  coeurs: [0.02, 0.05],
  confettis: [0.06, 0.24],
  pixels: [0.06, 0.24],
  kana: [0.014, 0.05],
  sushi: [0.01, 0.035],
  plumes: [0.012, 0.05],
  papillons: [0.01, 0.022],
  poissons: [0.01, 0.022],
  senko: [0.09, 0.2],
  koban: [0.014, 0.07],
  lanternes: [0.009, 0.02],
  kanji: [0.012, 0.03],
  higanbana: [0.014, 0.045],
  onibi: [0.014, 0.03],
  filantes: [0.014, 0.03],
  plumesfeu: [0.03, 0.09],
  poussieres: [0.12, 0.45],
};
export const frequenceDe = (p: NonNullable<Particule>, marche: boolean) => FREQUENCES[p][marche ? 1 : 0];

export interface Grain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  vie: number;
  max: number;
  c: string;
  forme:
    | 'point'
    | 'gros'
    | 'flocon'
    | 'petale'
    | 'feuille'
    | 'plus'
    | 'eclair'
    | 'bulle'
    | 'petitnuage'
    | 'goutte'
    | 'rayon'
    | 'note'
    | 'coeur'
    | 'volute'
    | 'image'
    | 'filante';
  /** Un petit dessin, ou plusieurs qui se suivent (forme « image »). */
  img?: Image[];
  /** Ce qui le distingue des autres (rotation, balancement). */
  g?: number;
  /** Il retombe (éclats, poussière). */
  poids?: number;
}

/** Un grain de la traînée ou de la saison, né autour du renard ; x, y : le milieu de son dos. */
export function grainDe(type: NonNullable<Particule>, x: number, y: number): Grain {
  const r = Math.random;
  const autour = (l: number, h: number) => ({ x: x + (r() - 0.5) * l, y: y + (r() - 0.5) * h, g: r() * 10 });
  switch (type) {
    case 'neige':
      return {
        ...autour(56, 10),
        y: y - 20 - r() * 14,
        vx: (r() - 0.5) * 0.008,
        vy: 0.014 + r() * 0.012,
        vie: 0,
        max: 2200,
        c: '#ffffff',
        forme: r() < 0.35 ? 'flocon' : r() < 0.5 ? 'gros' : 'point',
      };
    case 'petales':
      return {
        ...autour(48, 8),
        y: y - 14,
        vx: -0.012 - r() * 0.012,
        vy: 0.012 + r() * 0.008,
        vie: 0,
        max: 2000,
        c: r() < 0.5 ? '#ffb7c9' : '#ff8fb1',
        forme: 'petale',
      };
    case 'feuilles':
      return {
        ...autour(48, 8),
        y: y - 14,
        vx: (r() - 0.5) * 0.02,
        vy: 0.012 + r() * 0.008,
        vie: 0,
        max: 2000,
        c: ['#e0672a', '#c4391f', '#e5a83a'][Math.floor(r() * 3)],
        forme: 'feuille',
      };
    case 'etoiles':
      return { ...autour(64, 40), vx: 0, vy: -0.001, vie: 0, max: 1100, c: r() < 0.6 ? '#fff4c0' : '#b9c8ff', forme: 'plus' };
    case 'eclairs':
      return { ...autour(60, 36), vx: 0, vy: 0, vie: 0, max: 190, c: '#fff6a8', forme: 'eclair' };
    case 'fumee':
      return {
        ...autour(34, 14),
        y: y + 6,
        vx: (r() - 0.5) * 0.008,
        vy: -0.012 - r() * 0.008,
        vie: 0,
        max: 1500,
        c: r() < 0.5 ? '#6a4a9a' : '#3a2a5a',
        forme: 'volute',
      };
    case 'braises':
      return {
        ...autour(42, 24),
        vx: (r() - 0.5) * 0.012,
        vy: -0.024 - r() * 0.02,
        vie: 0,
        max: 1100,
        c: r() < 0.5 ? '#ffb347' : '#ffef9a',
        forme: r() < 0.3 ? 'gros' : 'point',
      };
    case 'paillettes':
      return { ...autour(60, 36), vx: 0, vy: -0.004, vie: 0, max: 800, c: '#fff1a8', forme: 'plus' };
    case 'nuages':
      return { ...autour(30, 14), vx: -0.008 - r() * 0.006, vy: -0.003, vie: 0, max: 2800, c: '#ffffff', forme: 'petitnuage' };
    case 'bulles':
      return { ...autour(44, 16), vx: (r() - 0.5) * 0.008, vy: -0.018 - r() * 0.014, vie: 0, max: 1700, c: '#bfefff', forme: 'bulle' };
    case 'lune':
      return {
        ...autour(64, 34),
        vx: (r() - 0.5) * 0.004,
        vy: -0.004,
        vie: 0,
        max: 1700,
        c: r() < 0.5 ? '#e6ecff' : '#9fb7ff',
        forme: r() < 0.35 ? 'plus' : 'point',
      };
    case 'arcenciel':
      return { ...autour(12, 20), vx: 0, vy: 0, vie: 0, max: 750, c: `hsl(${(performance.now() / 6) % 360} 90% 65%)`, forme: 'gros' };
    case 'lucioles':
      return { ...autour(70, 34), vx: (r() - 0.5) * 0.016, vy: (r() - 0.5) * 0.012, vie: 0, max: 2600, c: '#d9ff7a', forme: 'gros' };
    case 'encre':
      return { ...autour(40, 12), y: y + 4, vx: 0, vy: 0.02 + r() * 0.01, vie: 0, max: 750, c: r() < 0.7 ? '#2f4a7a' : '#6f9be0', forme: 'goutte' };
    case 'rayons':
      return {
        ...autour(60, 24),
        vx: 0,
        vy: -0.022 - r() * 0.02,
        vie: 0,
        max: 1200,
        c: r() < 0.5 ? '#fff6c8' : '#ffe27a',
        forme: r() < 0.4 ? 'rayon' : 'point',
      };
    case 'notes':
      return {
        ...autour(36, 10),
        y: y - 10,
        vx: (r() - 0.5) * 0.014,
        vy: -0.022 - r() * 0.012,
        vie: 0,
        max: 1500,
        c: ['#ff6a4a', '#5a9bf5', '#ffd36a', '#5fc09a'][Math.floor(r() * 4)],
        forme: 'note',
      };
    case 'coeurs':
      return {
        ...autour(36, 10),
        y: y - 10,
        vx: (r() - 0.5) * 0.012,
        vy: -0.02 - r() * 0.01,
        vie: 0,
        max: 1400,
        c: r() < 0.6 ? '#ff6f91' : '#ffb7c9',
        forme: 'coeur',
      };
    case 'confettis':
      return {
        ...autour(54, 8),
        y: y - 18 - r() * 10,
        vx: (r() - 0.5) * 0.02,
        vy: 0.014 + r() * 0.014,
        vie: 0,
        max: 1900,
        c: ['#ff5a6a', '#ffd23e', '#4ab8ff', '#5fd08a', '#c07aff'][Math.floor(r() * 5)],
        forme: 'petale',
      };
    case 'pixels':
      return {
        ...autour(34, 26),
        vx: (r() - 0.5) * 0.014,
        vy: -0.012 - r() * 0.018,
        vie: 0,
        max: 1000,
        c: ['#28e0f0', '#ff4fc8', '#8fff7a', '#ffffff'][Math.floor(r() * 4)],
        forme: r() < 0.7 ? 'gros' : 'point',
      };
    case 'kana':
    case 'kanji': {
      const or = type === 'kanji';
      const ch = or ? KANJI : KANA;
      const m = glyphe(ch[Math.floor(r() * ch.length)], or ? 13 : 10);
      return {
        ...autour(58, 14),
        y: y - 12 - r() * 8,
        vx: (r() - 0.5) * 0.006,
        vy: -0.012 - r() * 0.006,
        vie: 0,
        max: or ? 2400 : 1900,
        c: '#ffffff',
        forme: 'image',
        img: [{ m, c: { X: or ? '#ffc83a' : ['#ff6a4a', '#5a9bf5', '#5fc09a', '#c07aff'][Math.floor(r() * 4)] } }],
      };
    }
    case 'sushi':
      return {
        ...autour(50, 8),
        y: y - 10,
        vx: (r() - 0.5) * 0.02,
        vy: -0.02,
        vie: 0,
        max: 1900,
        c: '#ffffff',
        forme: 'image',
        img: [SUSHIS[Math.floor(r() * 3)]],
        poids: 0.000022,
      };
    case 'plumes':
    case 'plumesfeu': {
      const feu = type === 'plumesfeu';
      return {
        ...autour(58, 10),
        y: y - 20,
        vx: (r() - 0.5) * 0.01,
        vy: 0.011 + r() * 0.005,
        vie: 0,
        max: 2600,
        c: '#ffffff',
        forme: 'image',
        img: feu ? PLUME_FEU[Math.floor(r() * 3)] : PLUME,
      };
    }
    case 'papillons':
      return {
        ...autour(70, 30),
        vx: (r() - 0.5) * 0.02,
        vy: -0.006 - r() * 0.006,
        vie: 0,
        max: 3600,
        c: '#ffffff',
        forme: 'image',
        img: PAPILLONS[Math.floor(r() * 3)],
      };
    case 'poissons':
      return { ...autour(20, 26), x: x - 34, vx: 0.014 + r() * 0.01, vy: 0, vie: 0, max: 4200, c: '#ffffff', forme: 'image', img: POISSONS };
    case 'senko':
      return {
        ...autour(4, 4),
        x: x + (r() - 0.5) * 30,
        y: y - 6 + (r() - 0.5) * 12,
        vx: (r() - 0.5) * 0.07,
        vy: (r() - 0.6) * 0.07,
        vie: 0,
        max: 520,
        c: r() < 0.5 ? '#ffd76a' : '#ff9a3a',
        forme: r() < 0.5 ? 'plus' : 'point',
        poids: 0.00006,
      };
    case 'koban':
      return {
        ...autour(30, 8),
        y: y - 8,
        vx: (r() - 0.5) * 0.03,
        vy: -0.045 - r() * 0.02,
        vie: 0,
        max: 1300,
        c: '#ffffff',
        forme: 'image',
        img: PIECE,
        poids: 0.0001,
      };
    case 'lanternes':
      return { ...autour(72, 14), vx: (r() - 0.5) * 0.005, vy: -0.011 - r() * 0.005, vie: 0, max: 4200, c: '#ffffff', forme: 'image', img: LANTERNE };
    case 'higanbana':
      return { ...autour(66, 34), vx: 0, vy: 0.002, vie: 0, max: 1700, c: '#ffffff', forme: 'image', img: LYCORIS };
    case 'onibi':
      return { ...autour(72, 26), vx: (r() - 0.5) * 0.01, vy: -0.007, vie: 0, max: 2800, c: '#ffffff', forme: 'image', img: FOLLET };
    case 'filantes':
      return { ...autour(60, 14), x: x + 30 - r() * 40, y: y - 26 - r() * 14, vx: -0.09 - r() * 0.03, vy: 0.045, vie: 0, max: 620, c: '#fff6c8', forme: 'filante' };
    case 'poussieres':
      return {
        ...autour(46, 30),
        vx: (r() - 0.5) * 0.006,
        vy: -0.008 - r() * 0.006,
        vie: 0,
        max: 1600,
        c: `hsl(${Math.floor(r() * 360)} 95% 78%)`,
        forme: r() < 0.45 ? 'plus' : r() < 0.6 ? 'gros' : 'point',
      };
  }
}

/** Avance un grain de dt ; faux quand il a disparu. */
export function vivreGrain(g: Grain, dt: number): boolean {
  g.vie += dt;
  g.x += g.vx * dt;
  g.y += g.vy * dt;
  if (g.poids) g.vy += g.poids * dt;
  return g.vie < g.max;
}

const FEUILLE = [
  ['.Xx.', 'XXXx', '.Xx.'],
  ['X..x', 'XXXx', 'X..x'],
  ['.X.', 'XXx', '.x.'],
];
export function dessinerGrain(ctx: Ctx, g: Grain) {
  const k = g.vie / g.max;
  const doux = Math.sin(k * Math.PI);
  const n = g.g ?? 0;
  const x = Math.round(g.x + (g.forme === 'petale' || g.forme === 'feuille' || g.forme === 'flocon' ? Math.sin(g.vie / 260 + n) * 3 : 0));
  const y = Math.round(g.y);
  ctx.fillStyle = g.c;
  const p = (i: number, j: number, l = 1, h = 1) => ctx.fillRect(x + i, y + j, l, h);
  switch (g.forme) {
    case 'point':
      ctx.globalAlpha = Math.max(0, 1 - k * k);
      p(0, 0);
      break;
    case 'gros':
      ctx.globalAlpha = Math.max(0, 1 - k * k);
      p(0, 0, 2, 2);
      break;
    case 'flocon':
      ctx.globalAlpha = Math.max(0, 1 - k * k);
      p(-1, 0, 3);
      p(0, -1, 1, 3);
      break;
    case 'petale': {
      // Il tournoie : large, puis de tranche.
      ctx.globalAlpha = Math.max(0, 1 - k * k);
      const f = Math.floor(g.vie / 170 + n) % 4;
      if (f === 0) (p(0, 0, 3), p(1, 1, 2));
      else if (f === 1) (p(0, 0, 2), p(0, 1, 2));
      else if (f === 2) p(0, 1, 3);
      else (p(1, 0, 2), p(0, 1, 2));
      break;
    }
    case 'feuille': {
      ctx.globalAlpha = Math.max(0, 1 - k * k);
      const f = FEUILLE[Math.floor(g.vie / 210 + n) % 3];
      motif(ctx, x, y, f, { X: g.c, x: '#8a2a12' });
      break;
    }
    case 'plus':
      ctx.globalAlpha = doux;
      p(0, 0);
      if (doux > 0.35) (p(-1, 0, 3), p(0, -1, 1, 3));
      if (doux > 0.85) (p(-2, 0, 5), p(0, -2, 1, 5));
      break;
    case 'eclair':
      ctx.globalAlpha = doux;
      p(2, 0, 1, 2);
      p(1, 2, 2);
      p(0, 3, 3);
      p(2, 4, 1);
      p(1, 5, 1, 2);
      break;
    case 'bulle':
      ctx.globalAlpha = Math.max(0, 1 - k * k);
      p(1, 0, 3);
      p(1, 4, 3);
      p(0, 1, 1, 3);
      p(4, 1, 1, 3);
      ctx.fillStyle = '#ffffff';
      p(1, 1);
      break;
    case 'petitnuage':
      ctx.globalAlpha = doux * 0.92;
      p(1, 1, 8, 2);
      p(3, -1, 4, 2);
      p(0, 2, 10);
      ctx.fillStyle = '#c3cede';
      p(1, 3, 8);
      break;
    case 'goutte':
      ctx.globalAlpha = 1;
      if (k < 0.75) (p(0, 0, 1, 2), p(-1, 2, 3, 2));
      else {
        ctx.globalAlpha = (1 - k) * 4;
        p(-3, 3, 7);
      }
      break;
    case 'rayon':
      ctx.globalAlpha = doux * 0.8;
      p(0, 0, 1, 7);
      break;
    case 'note': {
      ctx.globalAlpha = doux;
      const b = Math.round(Math.sin(g.vie / 170) * 1.5);
      p(b, 6, 3, 2);
      p(b + 2, 0, 1, 6);
      p(b + 3, 1, 1, 2);
      p(b + 4, 2);
      break;
    }
    case 'coeur':
      ctx.globalAlpha = doux;
      p(0, 0, 2);
      p(3, 0, 2);
      p(0, 1, 5);
      p(1, 2, 3);
      p(2, 3);
      break;
    case 'image': {
      const is = g.img!;
      // Certains s'ouvrent une fois (les fleurs), les autres battent, tournent, nagent.
      const i = is === LYCORIS ? Math.min(2, Math.floor(k * 7)) : Math.floor(g.vie / 150 + n) % is.length;
      ctx.globalAlpha = Math.min(1, k * 7, (1 - k) * 4);
      const balance = is === POISSONS || is === LANTERNE ? Math.sin(g.vie / 420 + n) * 2.4 : 0;
      const vole = PAPILLONS.includes(is) ? Math.sin(g.vie / 210 + n) * 4 : is === PLUME || PLUME_FEU.includes(is) ? Math.sin(g.vie / 380 + n) * 6 : 0;
      motif(ctx, Math.round(g.x + vole), Math.round(y + balance), is[i].m, is[i].c);
      break;
    }
    case 'filante':
      for (let i = 0; i < 9; i++) {
        ctx.globalAlpha = doux * (1 - i / 9);
        p(i * 2, -i, i < 2 ? 2 : 1, i < 2 ? 2 : 1);
      }
      break;
    case 'volute': {
      const r = 1 + k * 4;
      ctx.globalAlpha = doux * 0.34;
      for (let j = -Math.floor(r); j <= r; j++) {
        const l = Math.floor(Math.sqrt(Math.max(0, r * r - j * j)));
        p(-l, j, l * 2 + 1);
      }
      break;
    }
  }
  ctx.globalAlpha = 1;
}

/** Un disque plein, en lignes. */
function disque(ctx: Ctx, cx: number, cy: number, r: number) {
  for (let j = -Math.floor(r); j <= r; j++) {
    const l = Math.floor(Math.sqrt(Math.max(0, r * r - j * j)));
    ctx.fillRect(Math.round(cx) - l, Math.round(cy) + j, l * 2 + 1, 1);
  }
}

/** ドロン : un nuage en boules, trait, ombre et lumière, qui éclate, monte et se troue. */
export function dessinerFumee(ctx: Ctx, cx: number, cy: number, k: number, graine: number, soir: boolean) {
  if (k >= 1) return;
  const trait = soir ? '#6a5f58' : '#3a302a';
  const [ombre, base, clair] = soir ? ['#a59a92', '#d9d0c6', '#fffaf2'] : ['#d3c6b6', '#f6efe4', '#ffffff'];
  const boules = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2 + graine;
    const d = i % 2 ? 1 : 0.62;
    const eclate = 1 - Math.pow(1 - Math.min(1, k / 0.45), 3);
    const n = ((i * 37 + Math.floor(graine * 10)) % 7) / 7;
    const r = (6.5 + n * 3) * (k < 0.22 ? 0.5 + (k / 0.22) * 0.6 : Math.max(0, 1.1 - Math.pow((k - 0.22) / (0.62 + n * 0.16), 2) * 1.1));
    return { x: cx + Math.cos(a) * 19 * d * eclate, y: cy + Math.sin(a) * 11 * d * eclate - k * (6 + n * 9), r };
  });
  const passe = (c: string, f: (b: (typeof boules)[number]) => [number, number, number]) => {
    ctx.fillStyle = c;
    for (const b of boules) {
      const [x, y, r] = f(b);
      if (b.r > 0.6 && r > 0.5) disque(ctx, x, y, r);
    }
  };
  passe(trait, (b) => [b.x, b.y, b.r + 1]);
  passe(ombre, (b) => [b.x, b.y, b.r]);
  passe(base, (b) => [b.x - 0.6, b.y - 1, b.r - 1.2]);
  passe(clair, (b) => [b.x - 1.6, b.y - 2, b.r * 0.55]);
}

/** Son ombre : une ellipse tramée au sol, qui rétrécit et pâlit quand il s'élève. */
export function dessinerOmbre(ctx: Ctx, cx: number, sy: number, hauteur: number, soir: boolean, large = 1) {
  const k = Math.max(0, 1 - hauteur / 64);
  if (k <= 0.05) return;
  const w = (11 + 11 * k) * large;
  const x = Math.round(cx);
  const y = Math.round(sy);
  for (const [j, l, a] of [
    [-2, 0.72, 0.5],
    [-1, 1, 1],
    [0, 0.8, 0.7],
  ]) {
    ctx.fillStyle = soir ? `rgba(0,0,0,${0.42 * k * a})` : `rgba(60,40,20,${0.2 * k * a})`;
    const m = Math.round(w * l);
    ctx.fillRect(x - m, y + j, m * 2, 1);
  }
}

/** 狐火 : une flamme follette, cœur blanc, qui vacille et laisse monter des langues. */
export function dessinerFeu(ctx: Ctx, x: number, y: number, t: number, graine: number, taille: number, or: boolean) {
  if (taille <= 0) return;
  const [ext, mil, cl] = or ? ['#e07a1f', '#ffc04a', '#fff0b0'] : ['#2f63c8', '#6fc0ff', '#d6f3ff'];
  const X = Math.round(x);
  const Y = Math.round(y);
  ctx.fillStyle = or ? 'rgba(255,190,80,0.13)' : 'rgba(110,190,255,0.14)';
  disque(ctx, X, Y, 9 * taille + Math.sin(t / 120 + graine));
  ctx.fillStyle = or ? 'rgba(255,200,90,0.15)' : 'rgba(130,205,255,0.17)';
  disque(ctx, X, Y, 6 * taille);
  for (const [c, l, h] of [
    [ext, 4, 11],
    [mil, 2.8, 7.5],
    [cl, 1.7, 4],
  ] as [string, number, number][]) {
    ctx.fillStyle = c;
    for (let j = -3; j < h * taille; j++) {
      const u = Math.max(0, j / (h * taille));
      const w = l * taille * (j < 0 ? Math.sqrt(1 - (j / 3.6) ** 2) : Math.pow(1 - u, 0.7));
      const d = Math.sin(u * 4 - t / 95 + graine) * u * 2.6;
      if (w >= 0.4) ctx.fillRect(Math.round(X + d - w), Y - j, Math.max(1, Math.round(w * 2)), 1);
    }
  }
}

/** Ses empreintes dans la neige : un coussinet, deux doigts ; elles s'effacent doucement. */
export function dessinerTrace(ctx: Ctx, x: number, y: number, age: number, soir: boolean) {
  const a = Math.max(0, 1 - age / 5000);
  ctx.fillStyle = soir ? `rgba(170,190,220,${0.5 * a})` : `rgba(100,120,150,${0.42 * a})`;
  const [X, Y] = [Math.round(x), Math.round(y)];
  ctx.fillRect(X, Y, 3, 1);
  ctx.fillRect(X, Y - 1, 1, 1);
  ctx.fillRect(X + 2, Y - 1, 1, 1);
}

/** La temari, la balle brodée : une vraie boule qui roule, ses fils croisés tournent avec elle. */
export function dessinerBalle(ctx: Ctx, x: number, y: number, angle: number, soir: boolean) {
  const R = 5.5;
  const cy = y - R;
  ctx.fillStyle = soir ? 'rgba(0,0,0,0.4)' : 'rgba(43,36,32,0.16)';
  ctx.fillRect(Math.round(x) - 5, Math.round(y) - 1, 10, 1);
  for (let j = -6; j <= 6; j++)
    for (let i = -6; i <= 6; i++) {
      const d = Math.hypot(i, j);
      if (d > R + 0.7) continue;
      let c = '#5a1018';
      if (d <= R) {
        const z = Math.sqrt(R * R - d * d) / R;
        // Le point de la sphère, ramené par la rotation.
        const [cs, sn] = [Math.cos(angle), Math.sin(angle)];
        const [u, v] = [(i * cs + j * sn) / R, (-i * sn + j * cs) / R];
        const lum = (-i * 0.35 - j * 0.75) / R + z * 0.5;
        const a = Math.abs(u * 1.6 - v) < 0.2 || Math.abs(u + v * 1.6) < 0.2;
        const b = Math.abs(v) < 0.16;
        c = b
          ? lum > 0.2
            ? '#fffaf0'
            : '#d9c9b0'
          : a
            ? lum > 0.2
              ? '#ffd36a'
              : '#d99a2a'
            : lum > 0.85
              ? '#ff8a6a'
              : lum > 0.05
                ? '#d9402c'
                : '#9c2418';
      }
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x) + i, Math.round(cy) + j, 1, 1);
    }
}

/** Une étoile filante : la tête, sa traîne qui s'éteint, des étincelles. */
export function dessinerFilante(ctx: Ctx, x: number, y: number, k: number) {
  const fx = x + k * 120;
  const fy = y + k * 44;
  for (let i = 0; i < 26; i++) {
    ctx.globalAlpha = Math.pow(1 - i / 26, 1.6) * Math.sin(Math.min(1, k * 1.2) * Math.PI);
    ctx.fillStyle = i < 3 ? '#ffffff' : i < 11 ? '#ffe9a8' : '#ffc070';
    ctx.fillRect(Math.round(fx - i * 2), Math.round(fy - i * 0.73), 2, i < 5 ? 2 : 1);
  }
  ctx.globalAlpha = 1;
}
