// Ce qui sort d'une capsule n'arrive pas tout seul sur lui : chaque genre a son entrée. Le pelage le
// repeint de la queue au nez, l'accessoire lui tombe dessus, la silhouette passe par la fumée,
// l'aura s'allume dans une onde. (Le décor se déroule en CSS, la technique se fait : jouer-technique.)

import type { Corps, Yeux } from './corps';
import { dessinerRenard, toileFine, type Boite, type Tableau } from './dessin';
import { dessinerFumee } from './effets';
import type { Genre } from './lots/type';
import type { Mouvement } from './squelette';

const { sin, cos, PI, max, min, pow } = Math;

export interface Entree {
  genre: Genre;
  /** Lui, juste avant. */
  sans: { pelage: string; tenue: string[] };
}
export const DUREE_ENTREE: Partial<Record<Genre, number>> = { p: 1500, a: 1150, s: 1500, o: 1700, t: 1900 };

/** Ce qu'il fait pendant ce temps. */
export function poseEntree(genre: Genre, e: number): { m: Mouvement; yeux?: Yeux; haut?: number; va?: number } {
  switch (genre) {
    case 'p':
      return e < 1050 ? { m: 'debout', yeux: 'ronds' } : { m: 'fier', yeux: 'heureux' };
    case 'a':
      return e < 640 ? { m: 'assis', yeux: 'ronds' } : e < 820 ? { m: 'atterrit', yeux: 'fermes' } : { m: 'fier', yeux: 'heureux' };
    case 's':
      return e < 420 ? { m: 'guette', yeux: 'malins' } : { m: 'fier', yeux: 'malins' };
    case 'o':
      return e < 860 ? { m: 'guette', yeux: 'fermes' } : { m: 'fier', yeux: 'malins' };
    default: {
      const k = min(1, e / 1700);
      return { m: 'galop', yeux: 'heureux', va: sin(k * PI * 2) * 30 };
    }
  }
}

/** L'accessoire seul : lui avec, moins lui sans. */
export function extraire(corps: Corps, avec: Tableau, sans: Tableau): { e: HTMLCanvasElement; w: number; h: number; x: number; y: number } | null {
  const [W, H, X, Y] = [140, 128, 70, 102];
  const rendre = (o: Tableau) => {
    const e = document.createElement('canvas');
    e.getContext('2d', { willReadFrequently: true });
    const x = toileFine(e, W, H);
    dessinerRenard(x, corps, X, Y, o);
    return { e, x, d: x.getImageData(0, 0, W * 2, H * 2) };
  };
  const [a, b] = [rendre(avec), rendre(sans)];
  const [p, q] = [new Uint32Array(a.d.data.buffer), new Uint32Array(b.d.data.buffer)];
  let n = 0;
  for (let i = 0; i < p.length; i++)
    if (p[i] === q[i]) p[i] = 0;
    else if (p[i]) n++;
  if (n < 12) return null;
  a.x.putImageData(a.d, 0, 0);
  return { e: a.e, w: W, h: H, x: X, y: Y };
}

type Ctx = CanvasRenderingContext2D;
const px = (c: Ctx, x: number, y: number, w: number, h: number, col: string, a = 1) => {
  if (a <= 0.01) return;
  c.globalAlpha = min(1, a);
  c.fillStyle = col;
  c.fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, w, h);
  c.globalAlpha = 1;
};
const etoile = (c: Ctx, x: number, y: number, r: number, col: string, a: number) => {
  px(c, x - r, y - 0.5, r * 2, 1, col, a);
  px(c, x - 0.5, y - r, 1, r * 2, col, a);
};
const onde = (c: Ctx, x: number, y: number, r: number, ry: number, e: number, col: string, a: number) => {
  for (let i = 0; i < 180; i++) {
    const b = (i / 180) * PI * 2;
    px(c, x + cos(b) * r, y + sin(b) * ry, e, e, col, a);
  }
};
const h = (i: number, k = 0) => {
  const s = sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Le dessine à l'instant `e` (ms) de son entrée. `objet` : ce qu'a rendu `extraire`. */
export function dessinerEntree(
  ctx: Ctx,
  corps: Corps,
  genre: Genre,
  e: number,
  x: number,
  y: number,
  o: Tableau,
  sans: Tableau,
  objet: ReturnType<typeof extraire>,
  couleurs: [string, string],
): Boite {
  const [c1, c2] = couleurs;
  if (genre === 'p') {
    // La vague de couleur : une ligne qui ondule, de la queue au nez, et des étincelles à sa crête.
    const u = max(0, min(1, (e - 260) / 780));
    if (u <= 0) return dessinerRenard(ctx, corps, x, y, sans);
    const b = dessinerRenard(ctx, corps, x, y, sans);
    const front = b.x - 6 + (b.w + 12) * u;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(b.x - 30, b.y - 30);
    for (let j = -30; j <= b.h + 12; j += 2) ctx.lineTo(front + sin(j / 6 + e / 70) * 3.4 + sin(j / 13) * 3, b.y + j);
    ctx.lineTo(b.x - 30, b.y + b.h + 12);
    ctx.clip();
    ctx.clearRect(b.x - 30, b.y - 30, b.w + 60, b.h + 42);
    const r = dessinerRenard(ctx, corps, x, y, o);
    ctx.restore();
    if (u < 1)
      for (let j = 0; j < b.h; j += 2.5) {
        const X = front + sin(j / 6 + e / 70) * 3.4 + sin(j / 13) * 3;
        px(ctx, X - 1, b.y + j, 2, 2.5, '#ffffff', 0.85);
        if (h(j, Math.floor(e / 60)) > 0.72) etoile(ctx, X + (h(j, 3) - 0.3) * 12, b.y + j, 1 + h(j, 5) * 2.5, j % 5 ? c2 : '#ffffff', 0.95);
      }
    return r;
  }
  if (genre === 'a') {
    const T = 640;
    if (e >= T || !objet) {
      const b = dessinerRenard(ctx, corps, x, y, e < T - 40 && !objet ? sans : o);
      const u = (e - T) / 420;
      if (u > 0 && u < 1) {
        onde(ctx, x, y - 22, 12 + u * 34, 12 + u * 30, 1.5, c2, 1 - u);
        for (let i = 0; i < 12; i++)
          etoile(ctx, x + cos(i * 0.52) * (14 + u * 30), y - 26 + sin(i * 0.52) * (14 + u * 26), 2.6 * (1 - u), i % 2 ? c1 : '#ffffff', 1 - u);
      }
      return b;
    }
    const b = dessinerRenard(ctx, corps, x, y, sans);
    // Il descend du ciel en se balançant, et sa lumière avec lui.
    const u = e / T;
    const chute = (1 - pow(u, 2.2)) * 96;
    const dx = sin(u * 7) * 7 * (1 - u);
    ctx.save();
    ctx.translate(Math.round(x + dx) - objet.x, Math.round(y - chute) - objet.y);
    ctx.drawImage(objet.e, 0, 0, objet.w, objet.h);
    ctx.restore();
    for (let i = 0; i < 9; i++)
      px(ctx, x + dx + (h(i) - 0.5) * 34, y - chute - 46 - h(i, 2) * 26, 1, 3 + h(i, 4) * 9, i % 2 ? c2 : '#ffffff', 0.55 * u);
    return b;
  }
  if (genre === 's') {
    const T = 420;
    const u = (e - T) / 700;
    let b: Boite;
    if (e < T + 60) b = dessinerRenard(ctx, corps, x, y, sans);
    // Dans la fumée, d'abord une ombre blanche, puis lui.
    else b = dessinerRenard(ctx, corps, x, y, e < T + 420 ? { ...o, ombre: Math.floor(e / 60) % 2 ? '#ffffff' : c2 } : o);
    if (u > 0 && u < 1)
      for (const [dx, dy, g] of [
        [0, 0, 3],
        [-15, 5, 41],
        [15, 3, 77],
        [0, -15, 12],
      ] as const)
        dessinerFumee(ctx, x + dx, y - 18 + dy, u, g, o.soir);
    const v = (e - T - 420) / 500;
    if (v > 0 && v < 1)
      for (let i = 0; i < 14; i++)
        etoile(ctx, x + cos(i * 0.45) * v * 46, y - 22 + sin(i * 0.45) * v * 40, 3 * (1 - v), i % 2 ? c2 : '#ffffff', 1 - v);
    return b;
  }
  if (genre === 'o') {
    const T = 860;
    if (e < T) {
      for (let i = 0; i < 40; i++) {
        const v = (e / 620 + h(i)) % 1;
        const a = h(i, 2) * PI * 2 + v * 1.4;
        const r = (1 - v) * 58;
        px(ctx, x + cos(a) * r, y - 20 + sin(a) * r * 0.86, 1 + v * 1.5, 1 + v * 1.5, i % 3 ? c2 : '#ffffff', min(1, e / 300) * v);
      }
      return dessinerRenard(ctx, corps, x, y, { ...sans, contre: { c: c2, force: e / T } });
    }
    const u = (e - T) / 760;
    const b = dessinerRenard(ctx, corps, x, y, { ...o, contre: { c: c2, force: max(0, 1 - u) } });
    if (u < 1) {
      onde(ctx, x, y - 20, 8 + u * 66, 8 + u * 58, 3 * (1 - u) + 0.5, '#ffffff', 1 - u);
      onde(ctx, x, y + 1, 8 + u * 70, 2 + u * 13, 2 * (1 - u) + 0.5, c2, 1 - u);
      if (u < 0.12) px(ctx, x - 90, y - 110, 180, 130, '#ffffff', 0.7 * (1 - u * 8));
    }
    return b;
  }
  return dessinerRenard(ctx, corps, x, y, o);
}
