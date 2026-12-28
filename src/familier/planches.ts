// 絵 Les planches : des volumes sculptés et éclairés dans Blender (scripts/decors), rendus image par image puis
// ramenés à la grille fine du renard, deux points par pixel du décor. Le dragon, l'oiseau de feu, les démons…
// Chaque planche est un damier d'images de même taille ; (ox, oy) y est le point qu'on pose sur la scène.

import { adressePublique } from '../versions';
import { charger, image } from './images';

interface Planche {
  /** Une image, en points. */
  l: number;
  h: number;
  /** Images par rangée, et en tout. */
  cols: number;
  n: number;
  ox: number;
  oy: number;
}
export const PLANCHES = {
  /** Le dragon d'or : 24 images derrière lui, puis les 24 mêmes devant. */
  ryuujin: { l: 190, h: 180, cols: 8, n: 48, ox: 95, oy: 96 },
  /** Le dragon de jade qui monte : 30 derrière, 30 devant. */
  shouryuu: { l: 340, h: 250, cols: 10, n: 60, ox: 170, oy: 136 },
  /** Un battement d'ailes. */
  hinotori: { l: 372, h: 240, cols: 4, n: 12, ox: 186, oy: 120 },
  /** Huit démons, quatre pas chacun. */
  hyakki: { l: 110, h: 140, cols: 8, n: 32, ox: 51, oy: 131 },
  gasha: { l: 380, h: 290, cols: 2, n: 4, ox: 190, oy: 257 },
  /** Bouche close, un tambour sur trois (trois fois), tous à la fois. */
  raijin: { l: 360, h: 280, cols: 3, n: 5, ox: 180, oy: 164 },
  /** Deux bancs de nuages : l'orage, le jade. */
  kumo: { l: 420, h: 120, cols: 1, n: 2, ox: 210, oy: 60 },
  tsuki: { l: 190, h: 190, cols: 1, n: 1, ox: 95, oy: 95 },
  /** L'arbre : six images où il pousse, six où il fleurit. */
  mankai: { l: 360, h: 280, cols: 4, n: 12, ox: 168, oy: 252 },
  /** Un pan de vague : neuf images où il se dresse, cinq où il tient. */
  oonami: { l: 260, h: 240, cols: 5, n: 14, ox: 78, oy: 222 },
  fuji: { l: 230, h: 96, cols: 1, n: 1, ox: 115, oy: 95 },
  /** L'anneau de feu, en boucle. */
  karin: { l: 152, h: 152, cols: 4, n: 16, ox: 76, oy: 76 },
  colonne: { l: 150, h: 250, cols: 8, n: 16, ox: 75, oy: 246 },
  /** L'air et le feu, calculés : une bouffée, une explosion, une tornade (12 derrière, 12 devant), un souffle, une comète. */
  fumee: { l: 130, h: 130, cols: 6, n: 12, ox: 65, oy: 74 },
  explo: { l: 130, h: 130, cols: 6, n: 12, ox: 65, oy: 112 },
  tornade: { l: 180, h: 210, cols: 8, n: 24, ox: 90, oy: 204 },
  jet: { l: 170, h: 120, cols: 4, n: 12, ox: 2, oy: 70 },
  comete: { l: 130, h: 52, cols: 3, n: 6, ox: 20, oy: 26 },
  /** L'horloge gravée, et ses deux rouages. */
  cadran: { l: 200, h: 200, cols: 1, n: 1, ox: 100, oy: 100 },
  rouage: { l: 110, h: 110, cols: 2, n: 2, ox: 55, oy: 55 },
} satisfies Record<string, Planche>;
export type NomPlanche = keyof typeof PLANCHES;
export const adressePlanche = (n: NomPlanche) => adressePublique(`planches/${n}.webp`);

/** Ce qu'il faut avoir sous la main avant de jouer une technique ou de porter une aura. */
export const PLANCHES_DE: Record<string, NomPlanche[]> = {
  'w:shouryuu': ['shouryuu', 'kumo'],
  'w:hinotori': ['hinotori', 'colonne'],
  'w:hyakki': ['hyakki', 'gasha', 'tsuki'],
  'w:raijin': ['raijin', 'kumo'],
  'w:getsuei': ['tsuki', 'kumo'],
  'w:mankai': ['mankai', 'tsuki'],
  'w:oonami': ['oonami', 'fuji'],
  'w:katon': ['jet'],
  'w:kemuri': ['fumee'],
  'w:bunshin': ['fumee'],
  'w:kyodaika': ['fumee', 'explo'],
  'w:naminori': ['oonami'],
  'w:rakurai': ['kumo', 'explo'],
  'w:iai': ['tsuki'],
  'w:tatsumaki': ['tornade', 'fumee'],
  'w:ryuusei': ['comete', 'explo'],
  'w:jikan': ['cadran', 'rouage'],
  'o:ryuujin': ['ryuujin'],
  'o:karin': ['karin'],
};
export const preparer = (lot: string) => Promise.all((PLANCHES_DE[lot] ?? []).map((n) => charger(adressePlanche(n))));

const TEINTES = new Map<string, HTMLCanvasElement>();
/** La même planche, baignée d'une couleur. */
function teinter(nom: NomPlanche, im: HTMLImageElement, col: string, force: number) {
  const cle = `${nom}${col}${force}`;
  let e = TEINTES.get(cle);
  if (!e) {
    e = document.createElement('canvas');
    e.width = im.naturalWidth;
    e.height = im.naturalHeight;
    const g = e.getContext('2d')!;
    g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = force;
    g.fillStyle = col;
    g.fillRect(0, 0, e.width, e.height);
    TEINTES.set(cle, e);
  }
  return e;
}

/** Pose l'image `i` de la planche en (x, y), en pixels du décor. Rend faux si la planche n'est pas encore là. */
export function poser(
  c: CanvasRenderingContext2D,
  nom: NomPlanche,
  i: number,
  x: number,
  y: number,
  {
    a = 1,
    miroir = false,
    gros = 1,
    tourne = 0,
    teinte,
  }: { a?: number; miroir?: boolean; gros?: number; tourne?: number; teinte?: [string, number] } = {},
): boolean {
  const im = image(adressePlanche(nom));
  if (!im) return false;
  if (a <= 0.01) return true;
  const { l, h, cols, n, ox, oy } = PLANCHES[nom];
  // Une planche d'une autre version se découperait de travers : mieux vaut ne rien poser.
  if (im.naturalWidth !== l * cols) return false;
  const k = Math.max(0, Math.min(n - 1, Math.floor(i)));
  c.save();
  c.globalAlpha *= Math.min(1, a);
  c.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2);
  if (tourne) c.rotate(tourne);
  c.scale(((miroir ? -1 : 1) * gros) / 2, gros / 2);
  // À sa taille, point pour point ; sinon on lisse un peu, pour ne pas perdre de lignes en route.
  const m = c.getTransform();
  c.imageSmoothingEnabled = Math.abs(Math.hypot(m.a, m.b) - 1) > 0.03;
  c.imageSmoothingQuality = 'high';
  c.drawImage(teinte ? teinter(nom, im, ...teinte) : im, (k % cols) * l, Math.floor(k / cols) * h, l, h, -ox, -oy, l, h);
  c.restore();
  return true;
}
