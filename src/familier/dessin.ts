// Du corps à l'écran : une seule grille de travail, partagée par le renard qui se promène, les
// vitrines et la photo. Autour de lui : l'aura, le halo du 天狐, ses feux follets, sa lanterne.

import { AURAS_DESSINS } from './auras';
import { GRILLE, GRILLE_FINE, rendreRenard, type Corps, type Rendu } from './corps';
import { dessinerFeu } from './effets';
import type { Pelage } from './garde-robe';
import { paquet, Tampon } from './rendu';

export { GRILLE };

/** De quoi le peindre : la grille, ses pixels, la toile où ils se posent. */
interface Atelier {
  g: Tampon;
  pixels: Uint32Array;
  image: ImageData;
  toile: HTMLCanvasElement;
  pinceau: CanvasRenderingContext2D;
}
const ATELIERS: (Atelier | undefined)[] = [];
/** Le dernier atelier qui a servi (pour `copie`). */
let dernier: Atelier;
function atelier(fin: boolean): Atelier {
  let a = ATELIERS[fin ? 1 : 0];
  if (!a) {
    const { l, h, cx, cy } = fin ? GRILLE_FINE : GRILLE;
    const toile = document.createElement('canvas');
    toile.width = l;
    toile.height = h;
    const pinceau = toile.getContext('2d')!;
    const image = pinceau.createImageData(l, h);
    a = ATELIERS[fin ? 1 : 0] = { g: new Tampon(l, h, cx, cy, fin), pixels: new Uint32Array(image.data.buffer), image, toile, pinceau };
  }
  return (dernier = a);
}

/** Ce que coûte un dessin fin sur cet appareil, en millisecondes (moyenne qui glisse). */
let cout = 0;
let mesures = 0;
/** Trop cher pour le refaire soixante fois par seconde : le renard qui se promène repasse au dessin simple. */
let lourd = false;
export const estLourd = () => lourd;
/** Combien de millisecondes laisser entre deux dessins fins pour que l'écran reste fluide. */
export const repos = () => (cout < 5 ? 0 : cout < 11 ? 30 : 45);
const mesurer = (ms: number) => {
  cout = cout ? cout * 0.94 + ms * 0.06 : ms;
  // Les premiers dessins sont toujours lents : le code n'est pas encore optimisé.
  if (++mesures === 60 || (mesures > 60 && mesures % 120 === 0)) lourd = cout > (lourd ? 5.5 : 7);
};

/** Une toile de `l` × `h` pixels du décor, où le renard peut être deux fois plus fin que lui (`Tableau.fin`). */
export function toileFine(e: HTMLCanvasElement, l: number, h: number): CanvasRenderingContext2D {
  e.width = l * 2;
  e.height = h * 2;
  const x = e.getContext('2d')!;
  x.scale(2, 2);
  x.imageSmoothingEnabled = false;
  return x;
}

export interface Tableau {
  pelage: Pelage;
  tenue: string[];
  soir: boolean;
  /** 0 à 1 : des flammèches courent le long de son dos. */
  aura?: number;
  /** Une silhouette d'une seule couleur (pas encore débloqué). */
  ombre?: string;
  /** Le dessin fin : la toile doit avoir deux pixels pour un (voir `toileFine`). */
  fin?: boolean;
  /** Une lumière derrière lui, en dessin fin : sa couleur et sa force (0 à 1). */
  contre?: { c: string; force: number; cote?: 1 | -1 };
}

export interface Boite {
  /** Les bords du dessin, sur la grille d'arrivée. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Où sa grille est posée. */
  gx: number;
  gy: number;
  tete: { x: number; y: number };
  museau: { x: number; y: number };
}

/** Pose le renard, pattes en (x, y), sur une toile de même grain. */
export function dessinerRenard(ctx: CanvasRenderingContext2D, c: Corps, x: number, y: number, o: Tableau): Boite {
  const fin = !!o.fin;
  const debut = fin ? performance.now() : 0;
  const { g, pixels, image, toile, pinceau } = atelier(fin);
  // En dessin fin, tout est deux fois plus grand sur la grille, puis posé à sa taille.
  const f = fin ? 2 : 1;
  g.vider();
  const X = Math.round(x * f) / f;
  const Y = Math.round(y * f) / f;
  const doubler = (k: number) => {
    c.taille *= k;
    for (const q of c.queues) for (let i = 0; i < q.p.length; i++) q.p[i] *= k;
  };
  if (fin) doubler(2);
  const r: Rendu = rendreRenard(g, c, o);
  if (fin) doubler(0.5);
  const contre =
    fin && o.contre && o.contre.force > 0.01 ? { c: paquet(o.contre.c), force: o.contre.force, cote: o.contre.cote ?? (1 as const) } : undefined;
  g.resoudre(pixels, o.pelage.id === 'kage' ? 0xffb8309a : undefined, undefined, contre);
  if (o.ombre) {
    const n = parseInt(o.ombre.slice(1), 16);
    const v = ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
    for (let i = 0; i < pixels.length; i++) if (pixels[i]) pixels[i] = v;
  }
  pinceau.putImageData(image, 0, 0);
  if (fin) mesurer(performance.now() - debut);
  const [gx, gy] = [X - g.cx / f, Y - g.cy / f];
  const k = Math.min(1.05, Math.max(0.6, (g.y1 - g.y0) / f / 46));
  const t = c.s;

  const autour = !o.ombre && c.etape > 0;
  // 後光 : son aura, le fond d'abord, puis ce qui passe devant lui.
  const cercle = autour ? AURAS_DESSINS[o.tenue.find((x) => x.startsWith('o:'))?.slice(2) ?? ''] : undefined;
  const place = { ctx, x: X, y: Y - 20 * c.taille, sol: Y, k: Math.min(1.05, (0.82 + c.etape * 0.03) * c.taille), t, soir: o.soir };
  cercle?.(place, false);
  if (autour && o.pelage.id === 'tenko') halo(ctx, X, Y - 20 * k, 40 + Math.sin(t / 700) * 3, 'rgba(255,240,180,0.34)');
  if (autour && o.tenue.includes('chochin'))
    halo(ctx, X + (Math.cos(c.cap()) >= 0 ? 24 : -24) * k, Y - 16 * k, 24 + Math.sin(t / 130), 'rgba(255,170,80,0.34)');
  if (autour && (o.aura ?? 0) > 0.02) aura(ctx, g, gx, gy, t, o.aura!, o.pelage);
  // Les feux follets de la quatrième queue et au-delà : derrière, puis devant.
  const n = autour && c.etape >= 4 ? c.etape - 3 : 0;
  const feu = (devant: boolean) => {
    for (let i = 0; i < n; i++) {
      const a = t / 1100 + (i * Math.PI * 2) / n;
      if (Math.sin(a) >= 0 !== devant) continue;
      dessinerFeu(
        ctx,
        X + Math.cos(a) * 32 * k,
        Y - 22 * k + Math.sin(a) * 8 + Math.sin(t / 380 + i) * 2,
        t,
        i * 9,
        0.5,
        o.pelage.id !== 'yuki' && o.pelage.id !== 'yozora' && o.pelage.id !== 'umi',
      );
    }
  };
  if (n) feu(false);
  ctx.drawImage(toile, gx, gy, g.l / f, g.h / f);
  if (n) feu(true);
  cercle?.(place, true);
  return {
    gx,
    gy,
    x: gx + g.x0 / f,
    y: gy + g.y0 / f,
    w: Math.max(1, g.x1 - g.x0 + 1) / f,
    h: Math.max(1, g.y1 - g.y0 + 1) / f,
    tete: { x: X + r.tete[0] / f, y: Y - r.tete[1] / f },
    museau: { x: X + r.museau[0] / f, y: Y - r.museau[1] / f },
  };
}

function halo(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) {
  // En trois disques nets, comme une lampe dans un vieux jeu.
  ctx.fillStyle = c;
  const a = ctx.globalAlpha;
  for (const k of [1, 0.72, 0.46]) {
    ctx.globalAlpha = a * 0.34;
    const R = r * k;
    for (let j = -Math.floor(R); j <= R; j++) {
      const l = Math.floor(Math.sqrt(Math.max(0, R * R - j * j)));
      ctx.fillRect(Math.round(x) - l, Math.round(y) + j, l * 2 + 1, 1);
    }
  }
  ctx.globalAlpha = a;
}

/** Des flammèches qui montent de la silhouette, colonne par colonne. */
function aura(ctx: CanvasRenderingContext2D, g: Tampon, gx: number, gy: number, t: number, force: number, p: Pelage) {
  const f = g.fin ? 2 : 1;
  for (let x = g.x0; x <= g.x1; x += f) {
    let haut = -1;
    for (let y = g.y0; y <= g.y1; y++)
      if (g.mat[y * g.l + x] >= 0) {
        haut = y;
        break;
      }
    if (haut < 0) continue;
    const X = x / f;
    const v = Math.sin(X * 0.62 + t / 120) + Math.sin(X * 1.17 - t / 83) * 0.7 + Math.sin(X * 0.23 - t / 210);
    const h = Math.max(0, (v + 1.1) * 3.4 * force);
    if (h < 0.7) continue;
    ctx.fillStyle = p.aura[0];
    ctx.fillRect(gx + X, Math.round(gy + haut / f - h), 1, Math.ceil(h) + 1);
    ctx.fillStyle = p.aura[1];
    ctx.fillRect(gx + X, Math.round(gy + haut / f - h * 0.45), 1, Math.ceil(h * 0.45) + 1);
  }
}

/** Une copie du dernier renard dessiné, seul, sans ce qui l'entoure (images rémanentes). */
export function copie(b: Boite): HTMLCanvasElement {
  const f = dernier.g.fin ? 2 : 1;
  const e = document.createElement('canvas');
  e.width = b.w * f;
  e.height = b.h * f;
  e.getContext('2d')!.drawImage(dernier.toile, (b.x - b.gx) * f, (b.y - b.gy) * f, b.w * f, b.h * f, 0, 0, b.w * f, b.h * f);
  return e;
}
