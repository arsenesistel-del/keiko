// Du corps à l'écran : une seule grille de travail, partagée par le renard qui se promène, les
// vitrines et la photo. Autour de lui : l'aura, le halo du 天狐, ses feux follets, sa lanterne.

import { AURAS_DESSINS } from './auras';
import { GRILLE, rendreRenard, type Corps, type Rendu } from './corps';
import { dessinerFeu } from './effets';
import type { Pelage } from './garde-robe';
import { Tampon } from './rendu';

export { GRILLE };

let tampon: Tampon | null = null;
let pixels: Uint32Array;
let image: ImageData;
let toile: HTMLCanvasElement;
let pinceau: CanvasRenderingContext2D;

function atelier() {
  if (!tampon) {
    tampon = new Tampon(GRILLE.l, GRILLE.h, GRILLE.cx, GRILLE.cy);
    toile = document.createElement('canvas');
    toile.width = GRILLE.l;
    toile.height = GRILLE.h;
    pinceau = toile.getContext('2d')!;
    image = pinceau.createImageData(GRILLE.l, GRILLE.h);
    pixels = new Uint32Array(image.data.buffer);
  }
  return tampon;
}

export interface Tableau {
  pelage: Pelage;
  tenue: string[];
  soir: boolean;
  /** 0 à 1 : des flammèches courent le long de son dos. */
  aura?: number;
  /** Une silhouette d'une seule couleur (pas encore débloqué). */
  ombre?: string;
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
  const g = atelier();
  g.vider();
  const X = Math.round(x);
  const Y = Math.round(y);
  const r: Rendu = rendreRenard(g, c, o);
  g.resoudre(pixels, o.pelage.id === 'kage' ? 0xffb8309a : undefined);
  if (o.ombre) {
    const n = parseInt(o.ombre.slice(1), 16);
    const v = ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
    for (let i = 0; i < pixels.length; i++) if (pixels[i]) pixels[i] = v;
  }
  pinceau.putImageData(image, 0, 0);
  const [gx, gy] = [X - GRILLE.cx, Y - GRILLE.cy];
  const k = Math.min(1.05, Math.max(0.6, (g.y1 - g.y0) / 46));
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
  ctx.drawImage(toile, gx, gy);
  if (n) feu(true);
  cercle?.(place, true);
  return {
    gx,
    gy,
    x: gx + g.x0,
    y: gy + g.y0,
    w: Math.max(1, g.x1 - g.x0 + 1),
    h: Math.max(1, g.y1 - g.y0 + 1),
    tete: { x: X + r.tete[0], y: Y - r.tete[1] },
    museau: { x: X + r.museau[0], y: Y - r.museau[1] },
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
  for (let x = g.x0; x <= g.x1; x++) {
    let haut = -1;
    for (let y = g.y0; y <= g.y1; y++)
      if (g.mat[y * g.l + x] >= 0) {
        haut = y;
        break;
      }
    if (haut < 0) continue;
    const v = Math.sin(x * 0.62 + t / 120) + Math.sin(x * 1.17 - t / 83) * 0.7 + Math.sin(x * 0.23 - t / 210);
    const h = Math.max(0, (v + 1.1) * 3.4 * force);
    if (h < 0.7) continue;
    ctx.fillStyle = p.aura[0];
    ctx.fillRect(gx + x, Math.round(gy + haut - h), 1, Math.ceil(h) + 1);
    ctx.fillStyle = p.aura[1];
    ctx.fillRect(gx + x, Math.round(gy + haut - h * 0.45), 1, Math.ceil(h * 0.45) + 1);
  }
}

/** Une copie du dernier renard dessiné, seul, sans ce qui l'entoure (images rémanentes). */
export function copie(b: Boite): HTMLCanvasElement {
  const e = document.createElement('canvas');
  e.width = b.w;
  e.height = b.h;
  e.getContext('2d')!.drawImage(toile, b.x - b.gx, b.y - b.gy, b.w, b.h, 0, 0, b.w, b.h);
  return e;
}
