// La machine, un soir de fête au temple : le torii, les lanternes, la bulle pleine de capsules qui
// se bousculent, et le renard qui tourne la manivelle. On peut aussi la tourner du doigt.

import { useEffect, useRef } from 'preact/hooks';
import { Corps, type Yeux } from '../familier/corps';
import { dessinerRenard, toileFine } from '../familier/dessin';
import { dessinerEmote, dessinerGrain, dessinerOmbre, glyphe, grainDe, vivreGrain, type Emote, type Grain } from '../familier/effets';
import { particuleDe, pelageDe, tenueDe, type Choix } from '../familier/garde-robe';
import { melange } from '../familier/rendu';
import { FOULEE, type Mouvement } from '../familier/squelette';
import { sonRenard } from '../sons';
import { bruitGacha } from '../familier/bruits';
import { capsule } from './capsule';
import { RARETES, type Rarete } from './tirage';

export const SCENE_L = 190;
export const SCENE_H = 186;
const SOL = 164;
/** Le centre de la manivelle, sur la scène. */
export const MANIVELLE = { x: 128, y: 120, r: 13 };
const BULLE = { x0: 94, x1: 162, y0: 40, y1: 98 };
const R = 6;
const { sin, cos, PI, floor, round, abs, max, min, hypot, random } = Math;

type Px = [x: number, y: number, w: number, h: number, c: string, o?: number];
const peindre = (x: CanvasRenderingContext2D, rs: Px[]) => {
  for (const [a, b, w, h, c, o] of rs) {
    x.globalAlpha = o ?? 1;
    x.fillStyle = c;
    x.fillRect(round(a), round(b), max(1, round(w)), max(1, round(h)));
  }
  x.globalAlpha = 1;
};
function graine(n: number) {
  return () => ((n = (n * 9301 + 49297) % 233280), n / 233280);
}
const ecrire = (x: CanvasRenderingContext2D, texte: string, x0: number, y0: number, taille: number, c: string, pas = taille) => {
  x.fillStyle = c;
  [...texte].forEach((ch, k) =>
    glyphe(ch, taille).forEach((l, j) => {
      for (let i = 0; i < l.length; i++) if (l[i] === 'X') x.fillRect(x0 + k * pas + i, y0 + j, 1, 1);
    }),
  );
};

/** Ce qui ne bouge pas : le ciel, les arbres, le torii, les pierres. */
function fondDe(soir: boolean): HTMLCanvasElement {
  const e = document.createElement('canvas');
  e.width = SCENE_L;
  e.height = SCENE_H;
  const x = e.getContext('2d')!;
  const g = graine(soir ? 7 : 12);
  const ciel = soir ? ['#080b22', '#141642', '#2c2058', '#4a2a5c'] : ['#4a3f8e', '#9a5a9c', '#e88a7c', '#ffd09a'];
  for (let y = 0; y < SOL; y += 3) {
    const u = (y / SOL) * (ciel.length - 1);
    const k = min(ciel.length - 2, floor(u));
    peindre(x, [[0, y, SCENE_L, 3, melange(ciel[k], ciel[k + 1], u - k)]]);
  }
  for (let i = 0; i < (soir ? 60 : 16); i++) peindre(x, [[g() * SCENE_L, g() * (soir ? 90 : 40), 1, 1, '#ffffff', 0.25 + g() * 0.6]]);
  // Les arbres du temple, en deux plans.
  for (const [c, haut, n, y0] of [
    [soir ? '#1a1c40' : '#8a5a86', 30, 15, 112],
    [soir ? '#10122c' : '#5c3f6c', 24, 12, 130],
  ] as const) {
    for (let i = 0; i < n; i++) {
      const cx = (i / (n - 1)) * SCENE_L + g() * 10 - 5;
      const r = haut * (0.55 + g() * 0.5);
      for (let j = -r; j < SOL - y0; j++) {
        const l = j < 0 ? Math.sqrt(max(0, r * r - j * j)) * 0.8 : r * 0.8;
        peindre(x, [[cx - l, y0 + j, l * 2, 1, c]]);
      }
    }
  }
  // Le grand torii.
  const [ro, rf, rc] = soir ? ['#c43a24', '#7f1f1c', '#e8603c'] : ['#e04a2a', '#9a2a1e', '#ff8258'];
  for (const px of [16, 160])
    peindre(x, [
      [px, 34, 11, SOL - 32, ro],
      [px, 34, 2, SOL - 32, rc],
      [px + 8, 34, 3, SOL - 32, rf],
      [px - 2, SOL - 8, 15, 9, '#1d1418'],
    ]);
  peindre(x, [
    [6, 46, SCENE_L - 12, 7, ro],
    [6, 46, SCENE_L - 12, 1, rc],
    [6, 52, SCENE_L - 12, 1, rf],
    [2, 22, SCENE_L - 4, 8, ro],
    [2, 29, SCENE_L - 4, 2, rf],
    [0, 17, SCENE_L, 5, '#231619'],
    [0, 17, SCENE_L, 1, '#4a3238'],
    [0, 14, 12, 3, '#231619'],
    [SCENE_L - 12, 14, 12, 3, '#231619'],
  ]);
  // Le sol : dalles, herbe au pied des arbres.
  peindre(x, [[0, SOL - 6, SCENE_L, 6, soir ? '#1a2434' : '#5a5270']]);
  for (let y = SOL; y < SCENE_H; y++)
    peindre(x, [[0, y, SCENE_L, 1, soir ? melange('#4a4258', '#2c2538', (y - SOL) / 22) : melange('#a8889a', '#7a5f7c', (y - SOL) / 22)]]);
  peindre(x, [[0, SOL, SCENE_L, 1, soir ? '#6e6480' : '#d8b4b8']]);
  for (let r = 0; r < 3; r++)
    for (let i = -1; i < 9; i++)
      peindre(x, [
        [i * 26 + (r % 2) * 13, SOL + 2 + r * 7, 1, 6, soir ? '#241d30' : '#6a5068'],
        [0, SOL + 8 + r * 7, SCENE_L, 1, soir ? '#241d30' : '#6a5068', 0.7],
      ]);
  return e;
}

/** La machine elle-même, sans ses capsules ni sa manivelle : le socle derrière, la vitre devant. */
function machineDe(): [HTMLCanvasElement, HTMLCanvasElement] {
  const faire = () => {
    const e = document.createElement('canvas');
    e.width = SCENE_L;
    e.height = SCENE_H;
    return e;
  };
  const [arriere, avant] = [faire(), faire()];
  const [a, v] = [arriere.getContext('2d')!, avant.getContext('2d')!];
  const { x0, x1, y0, y1 } = BULLE;
  // Le fond de la bulle.
  peindre(a, [
    [x0 - 2, y0 - 1, x1 - x0 + 4, y1 - y0 + 2, '#1c1230'],
    [x0, y0, x1 - x0, y1 - y0, '#4a4478'],
    [x0, y0, x1 - x0, 14, '#5f5a92'],
    [x0, y1 - 10, x1 - x0, 10, '#38325e'],
  ]);
  // La vitre : un voile, deux reflets, les montants.
  peindre(v, [
    [x0 + 4, y0 + 3, 3, 34, '#ffffff', 0.34],
    [x0 + 9, y0 + 3, 1, 26, '#ffffff', 0.26],
    [x1 - 5, y0 + 20, 2, 30, '#ffffff', 0.16],
    [x0 - 4, y0 - 2, 4, y1 - y0 + 4, '#b8242a'],
    [x0 - 4, y0 - 2, 1, y1 - y0 + 4, '#ff7a62'],
    [x1, y0 - 2, 4, y1 - y0 + 4, '#8a1822'],
    // Le chapeau, et l'enseigne avec ses deux oreilles.
    [x0 - 6, y0 - 6, x1 - x0 + 12, 6, '#d8322e'],
    [x0 - 6, y0 - 6, x1 - x0 + 12, 1, '#ff8a6a'],
    [x0 - 6, y0 - 1, x1 - x0 + 12, 1, '#7a1420'],
    [100, 14, 56, 21, '#7a1420'],
    [101, 14, 54, 20, '#fff4dc'],
    [101, 14, 54, 2, '#ffffff'],
    [101, 32, 54, 2, '#e8cf9c'],
  ]);
  for (const s of [-1, 1])
    for (let j = 0; j < 9; j++) {
      const c = 128 + s * 20;
      peindre(v, [
        [c - (j * 0.62 + 1), 5 + j, j * 1.24 + 2, 1, '#7a1420'],
        [c - j * 0.5, 6 + j, max(1, j), 1, j > 3 ? '#fff4dc' : '#e8742e'],
      ]);
      if (j > 4) peindre(v, [[c - (j - 4) * 0.4, 6 + j, (j - 4) * 0.8, 1, '#f0a48a']]);
    }
  ecrire(v, 'ガチャ', 103, 16, 15, '#c4281f', 17);
  // Le corps rouge, sa plaque crème, le bac.
  peindre(v, [
    [90, 98, 76, 58, '#d8322e'],
    [90, 98, 3, 58, '#ff7a5c'],
    [161, 98, 5, 58, '#9a1c26'],
    [90, 98, 76, 2, '#ff9a78'],
    [89, 98, 1, 58, '#5a0f1a'],
    [166, 98, 1, 58, '#5a0f1a'],
    [98, 103, 60, 50, '#7a1420'],
    [99, 104, 58, 48, '#fff0d2'],
    [99, 104, 58, 1, '#ffffff'],
    [99, 150, 58, 2, '#e0c08c'],
    // La fente à jetons.
    [148, 108, 6, 11, '#c9a45a'],
    [150, 110, 2, 7, '#2a1a14'],
    // Le bac.
    [111, 136, 34, 17, '#7a1420'],
    [113, 138, 30, 15, '#1c0e16'],
    [113, 138, 30, 3, '#0c060a'],
    // Les pieds.
    [92, 156, 72, 5, '#5a0f1a'],
    [92, 156, 72, 1, '#a82a30'],
    [95, 161, 10, 4, '#2a141c'],
    [151, 161, 10, 4, '#2a141c'],
  ]);
  ecrire(v, '一', 101, 105, 9, '#a8783a');
  ecrire(v, '回', 101, 115, 9, '#a8783a');
  return [arriere, avant];
}

interface Boule {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  r: Rarete;
  /** Une teinte à elle, pour que la bulle soit gaie. */
  c: [string, string];
}
const TEINTES: [string, string][] = [
  ['#3f8ae0', '#cfe6ff'],
  ['#3fb07a', '#d0f6e0'],
  ['#e86a9a', '#ffdcea'],
  ['#8a5ad0', '#e4d4ff'],
  ['#f0a02a', '#ffecbc'],
  ['#e0402e', '#ffd2c4'],
];

export interface Pilote {
  /** Le renard court à la machine et tourne la manivelle ; la promesse se tient quand la capsule est tombée. */
  jouer: (rs: Rarete[], tourne?: boolean) => Promise<void>;
  /** Tourne la manivelle de `d` radians (au doigt). */
  tourner: (d: number) => void;
  /** Retour au calme : la capsule est ouverte. */
  finir: (joie: boolean) => void;
  /** Pas assez de jetons : il secoue la tête. */
  refuser: () => void;
}

export function Machine({ c, etape, soir, pilote }: { c: Choix; etape: number; soir: boolean; pilote: { current: Pilote | null } }) {
  const toile = useRef<HTMLCanvasElement>(null);
  const props = useRef({ c, etape });
  props.current = { c, etape };

  useEffect(() => {
    const ctx = toileFine(toile.current!, SCENE_L, SCENE_H);
    const immobile = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let fond = fondDe(soir);
    let [arriere, avant] = machineDe();
    // Les polices japonaises arrivent parfois après : on réécrit l'enseigne.
    let vivant = true;
    const corps = new Corps();
    const g = graine(29);
    const boules: Boule[] = Array.from({ length: 27 }, (_, i) => ({
      x: BULLE.x0 + R + 1 + g() * (BULLE.x1 - BULLE.x0 - R * 2 - 2),
      y: BULLE.y0 + R + g() * (BULLE.y1 - BULLE.y0 - R * 2),
      vx: 0,
      vy: 0,
      a: g() * PI * 2,
      va: 0,
      r: 1,
      c: TEINTES[i % TEINTES.length],
    }));
    const s = {
      t: 0,
      /** L'angle de la manivelle, et ce qu'elle a encore à tourner toute seule. */
      angle: 0,
      reste: 0,
      cran: 0,
      agite: 0,
      calme: 0,
      x: 44,
      cible: 44,
      foulee: 0,
      saut: 0,
      m: 'assis' as Mouvement,
      fin: 0,
      yeux: undefined as Yeux | undefined,
      emote: null as null | { e: Emote; debut: number; fin: number },
      grains: [] as Grain[],
      /** Les capsules tombées dans le bac, ou qui roulent. */
      tombees: [] as { x: number; y: number; vx: number; vy: number; a: number; r: Rarete; repos: boolean; ne: number }[],
      feux: [] as { x: number; y: number; ne: number; c: string }[],
      signe: 0,
      suite: [] as { a: number; f: () => void }[],
      dir: 1 as 1 | -1,
    };
    const plusTard = (ms: number, f: () => void) => s.suite.push({ a: s.t + ms, f });
    const emote = (e: Emote, ms = 1100) => (s.emote = { e, debut: s.t, fin: s.t + ms });
    const pose = (m: Mouvement, ms: number, yeux?: Yeux) => ((s.m = m), (s.fin = s.t + ms), (s.yeux = yeux));

    const bouger = (dt: number) => {
      const k = dt / 16;
      const { x0, x1, y0, y1 } = BULLE;
      for (const b of boules) {
        b.vy += 0.16 * k;
        if (s.agite > 0) {
          b.vx += (random() - 0.5) * 1.5 * s.agite * k;
          b.vy -= random() * 0.75 * s.agite * k;
        }
        b.vx *= 0.985;
        b.vy *= 0.985;
        b.x += b.vx * k;
        b.y += b.vy * k;
        b.a += b.va * k;
        b.va = b.va * 0.94 + b.vx * 0.012;
      }
      for (let n = 0; n < 3; n++) {
        for (let i = 0; i < boules.length; i++)
          for (let j = i + 1; j < boules.length; j++) {
            const [p, q] = [boules[i], boules[j]];
            const [dx, dy] = [q.x - p.x, q.y - p.y];
            const d = hypot(dx, dy) || 0.01;
            if (d >= R * 2 + 1) continue;
            const e = (R * 2 + 1 - d) / 2;
            const [nx, ny] = [dx / d, dy / d];
            p.x -= nx * e;
            p.y -= ny * e;
            q.x += nx * e;
            q.y += ny * e;
            const v = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
            if (v < 0) ((p.vx += nx * v * 0.6), (p.vy += ny * v * 0.6), (q.vx -= nx * v * 0.6), (q.vy -= ny * v * 0.6));
          }
        for (const b of boules) {
          if (b.x < x0 + R + 1) ((b.x = x0 + R + 1), (b.vx = abs(b.vx) * 0.4));
          if (b.x > x1 - R - 1) ((b.x = x1 - R - 1), (b.vx = -abs(b.vx) * 0.4));
          if (b.y > y1 - R) ((b.y = y1 - R), (b.vy = -abs(b.vy) * 0.25), (b.vx *= 0.9));
          if (b.y < y0 + R) ((b.y = y0 + R), (b.vy = abs(b.vy) * 0.3));
        }
      }
    };
    // Elles se tassent avant qu'on les voie.
    for (let i = 0; i < 260; i++) bouger(16);

    const cliquer = () => {
      const n = floor(s.angle / (PI / 4));
      if (n === s.cran) return;
      s.cran = n;
      bruitGacha('cran');
    };
    const tomber = (r: Rarete, k: number) => {
      s.tombees.push({
        x: 128 + (random() - 0.5) * 6,
        y: 140,
        vx: (k % 2 ? 1 : -1) * (0.3 + random() * 0.9) + 0.1,
        vy: 0.4,
        a: random() * 6,
        r,
        repos: false,
        ne: s.t,
      });
      bruitGacha('tombe');
    };

    const dessiner = () => {
      const { c } = props.current;
      const t = s.t;
      ctx.clearRect(0, 0, SCENE_L, SCENE_H);
      ctx.drawImage(fond, 0, 0);
      // Les feux d'artifice, derrière les arbres… juste devant le ciel.
      for (const f of s.feux) {
        const u = (t - f.ne) / 1500;
        if (u < 0.2) peindre(ctx, [[f.x, SOL - 40 - (SOL - 40 - f.y) * (u / 0.2), 1, 4, '#ffe8b0', 0.9]]);
        else
          for (let i = 0; i < 26; i++) {
            const a = (i / 13) * PI * 2 + (i > 12 ? 0.24 : 0);
            const v = (u - 0.2) / 0.8;
            const q = Math.sqrt(v) * (i > 12 ? 13 : 24);
            peindre(ctx, [
              [f.x + cos(a) * q, f.y + sin(a) * q + v * v * 9, v < 0.5 ? 2 : 1, v < 0.5 ? 2 : 1, i > 12 ? '#fff6d8' : f.c, max(0, 1 - v * v)],
            ]);
          }
      }
      // Les lanternes, sur leur fil ; elles s'affolent quand une belle capsule arrive.
      for (let i = 0; i < 7; i++) {
        const x = 12 + i * 27.5;
        const y = 57 + sin((i / 6) * PI) * 7 + sin(t / 700 + i * 1.3) * 0.8;
        const vif = s.signe > 0 && floor(t / 90 + i) % 2 === 0;
        const l = vif ? 0.5 : 0.16 + 0.05 * sin(t / 420 + i * 2);
        const [c1, c2] = vif ? ['#ffd23e', '#fff8d0'] : i % 2 ? ['#e8452c', '#ffb45a'] : ['#fff0d0', '#ffd488'];
        if (x > 86 && x < 170) continue;
        peindre(ctx, [
          [x - 5, y - 4, 17, 19, '#ffb45a', l],
          [x - 3, y - 2, 13, 15, '#ffb45a', l],
          [x + 3, 53, 1, y - 53, '#1d1418'],
          [x, y, 7, 10, c1],
          [x + 1, y + 2, 5, 6, c2],
          [x + 1, y - 1, 5, 1, '#1d1418'],
          [x + 1, y + 10, 5, 1, '#1d1418'],
          [x, y + 3, 7, 1, '#00000022'],
          [x, y + 6, 7, 1, '#00000022'],
        ]);
      }
      // La lumière de la machine au sol.
      peindre(ctx, [
        [82, SOL + 1, 92, 6, '#ffd9a0', 0.16],
        [90, SOL + 7, 76, 5, '#ffd9a0', 0.1],
      ]);
      if (s.signe > 0)
        for (let i = 0; i < 4; i++) peindre(ctx, [[84 - i * 5, 4 - i * 4, 88 + i * 10, SOL + i * 4, '#ffd24a', 0.07 * (0.6 + 0.4 * sin(t / 70))]]);
      const tremble = s.agite > 0.4 ? round(sin(t / 22) * 1.1) : 0;
      ctx.save();
      ctx.translate(tremble, 0);
      ctx.drawImage(arriere, 0, 0);
      for (const b of boules) {
        const im = capsule(R, b.a, b.c[0], b.c[1]);
        ctx.drawImage(im, round(b.x - R - 1), round(b.y - R - 1));
      }
      ctx.drawImage(avant, 0, 0);
      // Les ampoules du chapeau courent l'une après l'autre.
      for (let i = 0; i < 12; i++) {
        const on = (floor(t / (s.agite > 0 ? 70 : 260)) + i) % 3 === 0;
        peindre(ctx, [[92 + i * 6.3, 36, 2, 2, on ? '#fff8c0' : '#a8601a']]);
      }
      manivelle();
      ctx.restore();
      // Les capsules tombées.
      for (const b of s.tombees) {
        const { couleur, clair } = RARETES[b.r];
        dessinerOmbre(ctx, b.x, max(b.y + 7, SOL + 6), 0, soir, 0.32);
        if (b.r >= 3)
          peindre(ctx, [
            [b.x - 11, b.y - 11, 22, 22, clair, 0.12 + 0.1 * sin(t / 120)],
            [b.x - 9, b.y - 9, 18, 18, clair, 0.16],
          ]);
        ctx.drawImage(capsule(8, b.a, couleur, clair), round(b.x - 9), round(b.y - 9));
      }
      // Lui.
      const saut = s.saut > 0 ? sin((s.saut / 420) * PI) * 13 : 0;
      dessinerOmbre(ctx, s.x, SOL + 9, saut, soir);
      const b = dessinerRenard(ctx, corps, s.x, SOL + 9 - saut, {
        pelage: pelageDe(c.pelage),
        tenue: tenueDe(c),
        soir,
        fin: true,
        // La machine l'éclaire par-derrière.
        contre: { c: s.signe > 0 ? '#ffe27a' : '#ffb870', force: 0.3 + min(1, s.agite + (s.signe > 0 ? 0.5 : 0)) * 0.6 },
      });
      for (const q of s.grains) dessinerGrain(ctx, q);
      if (s.emote && t < s.emote.fin)
        dessinerEmote(ctx, b.tete.x + 6, max(12, b.tete.y - 26), s.emote.e, t, soir, t - s.emote.debut, s.emote.fin - t);
    };
    const manivelle = () => {
      const { x, y } = MANIVELLE;
      for (let j = -11; j <= 11; j++) {
        const l = floor(Math.sqrt(max(0, 121 - j * j)));
        peindre(ctx, [
          [x - l, y + j, l * 2 + 1, 1, '#7a6a62'],
          [x - l + 1, y + j, max(1, l * 2 - 1), 1, j < -4 ? '#fbf6ee' : j > 5 ? '#b4a498' : '#dcd0c4'],
        ]);
      }
      // La poignée : une barre qui tourne, avec ses deux bouts ronds.
      const [ux, uy] = [cos(s.angle), sin(s.angle)];
      for (let k = -9; k <= 9; k += 0.5)
        for (let w = -2; w <= 2; w += 0.5)
          peindre(ctx, [[x + ux * k - uy * w, y + uy * k + ux * w, 1, 1, w < -1 ? '#ff9a7a' : w > 1.4 ? '#8a1822' : '#d8322e']]);
      for (const k of [-1, 1])
        peindre(ctx, [
          [x + ux * 9 * k - 2, y + uy * 9 * k - 2, 5, 5, '#8a1822'],
          [x + ux * 9 * k - 1, y + uy * 9 * k - 2, 3, 3, '#ff7a5c'],
        ]);
      peindre(ctx, [
        [x - 1, y - 1, 3, 3, '#ffd23e'],
        [x - 1, y - 1, 1, 1, '#ffffff'],
      ]);
    };

    let prochaine = 2600;
    let id = 0;
    let avantT = performance.now();
    const pas = (maintenant: number) => {
      id = requestAnimationFrame(pas);
      const dt = min(50, maintenant - avantT);
      avantT = maintenant;
      if (document.hidden) return;
      s.t += dt;
      for (const x of s.suite.filter((x) => x.a <= s.t)) x.f();
      s.suite = s.suite.filter((x) => x.a > s.t);
      if (s.reste > 0) {
        const d = min(s.reste, dt * 0.0092);
        s.reste -= d;
        s.angle += d;
        s.agite = 1;
        cliquer();
      }
      s.agite = max(0, s.agite - dt / 420);
      s.signe = max(0, s.signe - dt);
      s.calme = s.agite > 0 ? 0 : s.calme + dt;
      if (s.calme < 2200) bouger(dt);
      for (const b of s.tombees) {
        if (b.repos) continue;
        b.vy += 0.17 * (dt / 16);
        b.x += b.vx * (dt / 16);
        b.y += b.vy * (dt / 16);
        b.a += b.vx * 0.12 * (dt / 16);
        const sol = SOL + 9;
        if (b.y > sol) {
          b.y = sol;
          b.vy = -b.vy * 0.42;
          b.vx *= 0.8;
          if (abs(b.vy) < 0.4) ((b.vy = 0), (b.vx *= 0.94));
          if (abs(b.vx) < 0.05 && abs(b.vy) < 0.4) b.repos = true;
        }
        b.x = max(92, min(182, b.x));
      }
      s.feux = s.feux.filter((f) => s.t - f.ne < 1500);
      if (s.signe > 0 && random() < dt / 260)
        s.feux.push({ x: 24 + random() * 140, y: 26 + random() * 26, ne: s.t, c: ['#ffd23e', '#ff7a9a', '#8fe0ff', '#c88aff'][floor(random() * 4)] });

      // Il marche jusqu'où il doit être, puis fait ce qu'il a à faire.
      const dx = s.cible - s.x;
      const va = abs(dx) > 0.8;
      let vitesse = 0;
      if (va) {
        vitesse = Math.sign(dx) * min(abs(dx), dt * 0.075);
        s.x += vitesse;
        s.foulee += abs(vitesse) / FOULEE.galop;
        s.dir = dx > 0 ? 1 : -1;
      } else if (s.t > s.fin) {
        s.yeux = undefined;
        s.m = 'assis';
        s.dir = 1;
        if (s.t > prochaine) {
          prochaine = s.t + 2600 + random() * 2800;
          const x = random();
          if (x < 0.3) (pose('joue', 1100, 'heureux'), emote('note'));
          else if (x < 0.5) (pose('regarde', 1700), emote('etoile'));
          else if (x < 0.7) pose('danse', 1900, 'heureux');
          else if (x < 0.85) pose('patte', 1500, 'heureux');
          else pose('toilette', 2200);
        }
      }
      if (s.saut > 0) s.saut = max(0, s.saut - dt);
      corps.avancer(
        dt,
        {
          mouvement: va ? 'galop' : s.m,
          allure: { foulee: s.foulee, elan: 0 },
          dir: s.dir,
          regard: s.agite > 0 ? { x: 50, y: -30 } : null,
          dx: vitesse,
          dy: 0,
          bascule: 0,
          roule: 0,
          yeux: s.yeux ?? 'ouverts',
        },
        props.current.etape,
      );
      const part = particuleDe(props.current.c);
      if (part && random() < 0.07 * (dt / 16)) s.grains.push(grainDe(part, s.x, SOL - 8));
      s.grains = s.grains.filter((q) => vivreGrain(q, dt));
      dessiner();
    };
    const fixe = () => {
      corps.figer('assis', 700, props.current.etape, 1);
      dessiner();
    };

    pilote.current = {
      jouer: (rs, tourne = true) =>
        new Promise((ok) => {
          s.tombees = [];
          if (immobile) {
            bruitGacha('tombe');
            s.tombees = rs.slice(0, 1).map((r) => ({ x: 104, y: SOL + 9, vx: 0, vy: 0, a: 0, r, repos: true, ne: 0 }));
            fixe();
            return setTimeout(ok, 120);
          }
          const beau = max(...rs);
          s.cible = 76;
          const arrive = tourne ? abs(76 - s.x) / 0.075 + 60 : 120;
          plusTard(arrive, () => {
            pose('patte', 1600, beau === 4 ? 'etoiles' : 'heureux');
            if (tourne) s.reste = PI * 4;
            s.agite = 1;
          });
          const chute = arrive + (tourne ? 1420 : 320);
          if (beau === 4)
            plusTard(arrive + 500, () => {
              s.signe = 2600;
              emote('exclam', 900);
            });
          rs.forEach((r, k) => plusTard(chute + k * 110, () => tomber(r, k)));
          plusTard(chute + 140, () => {
            pose('guette', 900, 'ronds');
            emote(beau >= 3 ? 'etoile' : 'exclam', 900);
          });
          plusTard(chute + 780 + rs.length * 100 + (beau === 4 ? 700 : 0), ok);
        }),
      tourner: (d) => {
        s.angle += d;
        s.agite = max(s.agite, 0.55);
        s.calme = 0;
        cliquer();
      },
      finir: (joie) => {
        s.tombees = [];
        s.cible = 44;
        if (immobile) return fixe();
        if (joie)
          plusTard(500, () => {
            s.saut = 420;
            pose('danse', 1500, 'heureux');
            emote('coeurs');
            sonRenard('kon');
          });
      },
      refuser: () => {
        if (immobile) return;
        pose('non', 800);
        emote('goutte', 1100);
      },
    };
    if (immobile) fixe();
    else id = requestAnimationFrame(pas);
    void document.fonts?.ready.then(() => {
      if (!vivant) return;
      [arriere, avant] = machineDe();
      fond = fondDe(soir);
      if (immobile) fixe();
    });
    const change = () => immobile && setTimeout(fixe, 0);
    addEventListener('keiko-familier-choix', change);
    return () => {
      vivant = false;
      cancelAnimationFrame(id);
      removeEventListener('keiko-familier-choix', change);
      pilote.current = null;
    };
  }, [soir]);

  return <canvas ref={toile} class="gacha-toile" aria-hidden="true" />;
}
