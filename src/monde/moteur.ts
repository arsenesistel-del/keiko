// Le moteur du paysage : un petit monde en relief, vu d'un point fixe qui glisse de gauche à droite.
// Chaque chose a une place (X, et `f`, sa taille apparente : 1 tout devant, près de 0 à l'horizon).
// Le sol file en perspective ligne par ligne, les plans glissent les uns devant les autres, et les
// objets, modelés en volume avec le même moteur que le renard, montrent leur flanc quand on passe.
// Tout est peint une fois en petits pixels ; à l'écran, on ne fait qu'assembler.

import { agrandi, brille, enfant, lacet, rampe, REPERE, roulis, Tampon, type Repere } from '../familier/rendu';
import { css, graine, mix, paquet, type Lumiere, type Meteo, type Rvb, type Saison } from './lumiere';

export type Ctx = CanvasRenderingContext2D;

export interface Ambiance3d {
  l: Lumiere;
  s: Saison;
  meteo: Meteo;
  nuit: boolean;
  hiver: boolean;
}

export interface Cadre {
  /** La toile, en pixels du monde. */
  w: number;
  h: number;
  /** Taille du monde sur cette toile. */
  u: number;
  /** La ligne d'horizon, et celle du sol tout devant (f = 1). */
  horizon: number;
  sol: number;
  /** Jusqu'où le regard peut glisser, de part et d'autre. */
  course: number;
}

export const toile = (l: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(l));
  c.height = Math.max(1, Math.ceil(h));
  return c;
};

/** Penché vers le sol : on voit un peu le dessus des choses. */
const PENTE = 0.2;
/** La distance de l'œil, qui règle combien les choses pivotent quand on passe devant. */
const OEIL = 330;

/** Bruit doux, de 0 à 1. */
export function bruit(x: number, y: number, n = 0) {
  const c = (i: number, j: number) => {
    let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(n, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j];
  const [a, b] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)];
  return (c(i, j) * (1 - a) + c(i + 1, j) * a) * (1 - b) + (c(i, j + 1) * (1 - a) + c(i + 1, j + 1) * a) * b;
}
/** Une trame 4 × 4 : les dégradés en pixels se fondent sans se rayer. */
const TRAME = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const trame = (x: number, y: number) => TRAME[(y & 3) * 4 + (x & 3)];

/** Ce que devient une couleur au loin, à cette heure. */
export function voile(c: Rvb, f: number, a: Ambiance3d, brille = false): Rvb {
  const loin = Math.pow(Math.max(0, 1 - f), 1.7) * (0.72 + a.meteo.brume * 0.2);
  const t: Rvb = brille ? c : [c[0] * a.l.ambiant[0], c[1] * a.l.ambiant[1], c[2] * a.l.ambiant[2]];
  return mix(t, a.l.brume, Math.min(0.93, loin * (brille ? 0.45 : 1)));
}

// ——— Les volumes ———

/** Un modèle : dessiné autour de son pied, en unités du renard (il en fait 46 de haut). */
export interface Modele {
  id: string;
  /** Demi-largeur et hauteur, pour la place à réserver. */
  l: number;
  h: number;
  /** Il montre son flanc quand on passe (les arbres, ronds, s'en passent). */
  tourne?: boolean;
  /** Orientation de repos. */
  cap?: number;
  /** Plie au vent. */
  souple?: number;
  peint(t: Tampon, r: Repere, a: Ambiance3d, r2: () => number): void;
}

interface Image {
  c: HTMLCanvasElement;
  ox: number;
  oy: number;
}

let tampon = new Tampon(8, 8, 4, 4);
let sortie = new Uint32Array(64);

/** Rend un volume en image, à cette échelle, sous cet angle. */
export function modeler(m: Pick<Modele, 'l' | 'h' | 'peint'>, e: number, angle: number, f: number, a: Ambiance3d, n = 1): Image {
  const l = Math.ceil(m.l * e) * 2 + 8;
  const h = Math.ceil(m.h * e + m.l * e * 0.35) + 10;
  const bas = Math.ceil(m.l * e * 0.35) + 5;
  if (tampon.l < l || tampon.h < h) tampon = new Tampon(Math.max(l, tampon.l), Math.max(h, tampon.h), 0, 0);
  const t = tampon;
  Object.assign(t, { cx: Math.floor(l / 2), cy: h - bas });
  t.vider();
  t.seuil = Math.max(1, 2.2 * Math.min(1, e * 1.6));
  m.peint(t, agrandi(enfant(REPERE, [0, 0, 0], roulis(PENTE), lacet(angle)), e), a, graine(n));
  if (sortie.length < t.l * t.h) sortie = new Uint32Array(t.l * t.h);
  const teintes = new Map<number, Uint32Array>();
  t.resoudre(sortie, undefined, (k) => {
    let r = teintes.get(k);
    if (!r) {
      const b = brille(k);
      r = Uint32Array.from(rampe(k), (v) => paquet(voile([v & 255, (v >> 8) & 255, (v >> 16) & 255], f, a, b)));
      teintes.set(k, r);
    }
    return r;
  });
  const x0 = Math.max(0, t.x0 - 1);
  const y0 = Math.max(0, t.y0 - 1);
  const lg = Math.max(1, Math.min(t.l - 1, t.x1 + 1) - x0 + 1);
  const ht = Math.max(1, Math.min(t.h - 1, t.y1 + 1) - y0 + 1);
  const c = toile(lg, ht);
  const k = c.getContext('2d')!;
  const img = k.createImageData(lg, ht);
  const px = new Uint32Array(img.data.buffer);
  for (let y = 0; y < ht; y++) px.set(sortie.subarray((y0 + y) * t.l + x0, (y0 + y) * t.l + x0 + lg), y * lg);
  k.putImageData(img, 0, 0);
  return { c, ox: t.cx - x0, oy: t.cy - y0 };
}

/** Un modèle posé quelque part, avec ses images déjà rendues sous les angles déjà vus. */
export class Pose {
  private vues = new Map<number, Image>();
  constructor(
    readonly m: Modele,
    readonly X: number,
    readonly f: number,
    readonly n: number,
    readonly alt = 0,
    readonly cap = m.cap ?? 0,
    readonly t = 1,
  ) {}
  /** Le pas des angles : cinq degrés environ, imperceptible à cette taille. */
  private rang(cam: number) {
    return this.m.tourne ? Math.round(Math.atan(((this.X - cam) * this.f) / OEIL) / 0.075) : 0;
  }
  pret(cam: number) {
    return this.vues.has(this.rang(cam));
  }
  preparer(cam: number, u: number, a: Ambiance3d) {
    const k = this.rang(cam);
    if (!this.vues.has(k)) this.vues.set(k, modeler(this.m, this.f * u * this.t, this.cap - k * 0.075, this.f, a, this.n));
  }
  vue(cam: number): Image | null {
    const k = this.rang(cam);
    const v = this.vues.get(k);
    if (v) return v;
    // Pas encore rendu sous cet angle : le plus proche, le temps qu'il arrive.
    let mieux: Image | null = null;
    let d = 1e9;
    for (const [j, i] of this.vues)
      if (Math.abs(j - k) < d) {
        d = Math.abs(j - k);
        mieux = i;
      }
    return mieux;
  }
}

/** Pose une image, pliée par le vent : des tranches décalées, d'autant plus qu'elles sont hautes. */
export function poserImage(c: Ctx, i: Image, x: number, y: number, plie = 0) {
  const X = Math.round(x) - i.ox;
  const Y = Math.round(y) - i.oy;
  if (Math.abs(plie) < 0.5) {
    c.drawImage(i.c, X, Y);
    return;
  }
  const n = 7;
  const h = i.c.height;
  for (let k = 0; k < n; k++) {
    const y0 = Math.round((k * h) / n);
    const y1 = Math.round(((k + 1) * h) / n);
    const haut = 1 - (k + 0.5) / n;
    if (y1 > y0) c.drawImage(i.c, 0, y0, i.c.width, y1 - y0, X + Math.round(plie * haut * haut), Y + y0, i.c.width, y1 - y0);
  }
}

// ——— Le ciel, les lointains, le sol ———

export function peindreCiel(k: Cadre, a: Ambiance3d, r: () => number): HTMLCanvasElement {
  const c = toile(k.w, k.horizon + 12);
  const x = c.getContext('2d')!;
  const img = x.createImageData(c.width, c.height);
  const px = new Uint32Array(img.data.buffer);
  const n = 18;
  const tons = Array.from({ length: n + 1 }, (_, i) => {
    const p = (i / n) * (a.l.ciel.length - 1);
    const j = Math.min(a.l.ciel.length - 2, Math.floor(p));
    return paquet(mix(a.l.ciel[j], a.l.ciel[j + 1], p - j));
  });
  for (let y = 0; y < c.height; y++)
    for (let i = 0; i < c.width; i++) px[y * c.width + i] = tons[Math.min(n, Math.floor((y / c.height) * n + trame(i, y)))];
  x.putImageData(img, 0, 0);
  if (a.l.nuit)
    for (let i = 0; i < (k.w * k.horizon) / 260; i++) {
      x.fillStyle = css([255, 246, 226], 0.18 + r() * r() * 0.75);
      const y = r() * r() * k.horizon * 0.95;
      x.fillRect(Math.floor(r() * k.w), Math.floor(y), 1, 1);
    }
  return c;
}

/** Une ligne de crête par milieux déplacés, de 0 à 1. */
export function crete(r: () => number, n: number, rudesse: number): Float32Array {
  const p = new Float32Array(n + 1);
  p[0] = r() * 0.6;
  p[n] = r() * 0.6;
  for (let pas = n, amp = 1; pas > 1; pas /= 2, amp *= rudesse)
    for (let i = pas / 2; i < n; i += pas) p[i] = (p[i - pas / 2] + p[i + pas / 2]) / 2 + (r() - 0.5) * amp;
  let [a, b] = [1e9, -1e9];
  for (const v of p) [a, b] = [Math.min(a, v), Math.max(b, v)];
  return p.map((v) => (v - a) / (b - a || 1));
}

export interface Lointain {
  c: HTMLCanvasElement;
  /** Combien il glisse quand le regard se déplace. */
  f: number;
  y: number;
}

/** Une chaîne de montagnes : éclairée d'un côté, dans l'ombre de l'autre, la neige sur les hauteurs. */
export function montagnes(
  k: Cadre,
  a: Ambiance3d,
  r: () => number,
  o: { f: number; haut: number; rudesse: number; couleur: Rvb; neige: number; profil?: (x: number) => number },
): Lointain {
  const l = Math.ceil(k.w + 2 * k.course * o.f * k.u + 4);
  const h = Math.ceil(o.haut * k.u) + 6;
  const c = toile(l, h);
  const x = c.getContext('2d')!;
  const img = x.createImageData(l, h);
  const px = new Uint32Array(img.data.buffer);
  const pts = crete(r, 256, o.rudesse);
  const lisse = (i: number) => {
    const p = Math.max(0, Math.min(255.99, (i / l) * 256));
    const j = Math.floor(p);
    return pts[j] + (pts[j + 1] - pts[j]) * (p - j);
  };
  const fz = 0.06 + o.f * 0.9;
  const haut = (i: number) => (o.profil ? o.profil((i - l / 2) / k.u) * o.haut * k.u : (0.25 + lisse(i) * 0.75) * o.haut * k.u);
  const tons = [0.74, 0.88, 1, 1.12].map((m) => voile([o.couleur[0] * m, o.couleur[1] * m, o.couleur[2] * m], fz, a));
  const blancs = [0.8, 0.92, 1, 1.05].map((m) => voile([232 * m, 240 * m, 252 * m], fz + 0.12, a));
  for (let i = 0; i < l; i++) {
    const y0 = h - haut(i);
    const pente = haut(i + 3) - haut(i - 3);
    for (let y = Math.max(0, Math.floor(y0)); y < h; y++) {
      const d = y - y0;
      const rel = 1 - (h - y) / (o.haut * k.u);
      // Les arêtes descendent de travers sous chaque sommet.
      const arete = bruit((i + d * 0.55 * Math.sign(pente || 1)) / (7 * k.u), d / (26 * k.u), 3) - 0.5;
      const j = Math.max(0, Math.min(3, Math.floor(1.7 - pente * 0.22 + arete * 3.2 + (trame(i, y) - 0.5) * 0.7)));
      const nv = o.neige > 0 && rel < o.neige * (0.65 + bruit(i / (6 * k.u), y / (9 * k.u), 9) * 0.7);
      // Le pied se perd dans la brume.
      const bas = Math.max(0, (rel - 0.45) / 0.55);
      px[y * l + i] = paquet(mix(nv ? blancs[j] : tons[j], a.l.brume, bas * bas * (0.75 + a.meteo.brume * 0.2)));
    }
  }
  x.putImageData(img, 0, 0);
  return { c, f: o.f, y: k.horizon - h + 3 };
}

export interface Sol {
  c: HTMLCanvasElement;
  marge: number;
}
/** La couleur du sol en un point, avant la brume ; `l` au-dessus de 0 : éclairé de lui-même. */
export type Terrain = (X: number, f: number, prof: number) => { c: Rvb; l?: number };

/** Le sol, peint une fois : chaque ligne à sa taille, pour glisser à sa vitesse. */
export function peindreSol(
  k: Cadre,
  a: Ambiance3d,
  terrain: Terrain,
  ombres: { X: number; f: number; l: number; h: number }[],
  lampes: { X: number; f: number; r: number; c: Rvb }[],
): Sol {
  const marge = Math.ceil(k.course * k.u * 1.2) + 2;
  const l = k.w + marge * 2;
  const h = k.h - Math.floor(k.horizon);
  const c = toile(l, h);
  const x = c.getContext('2d')!;
  const img = x.createImageData(l, h);
  const px = new Uint32Array(img.data.buffer);
  const y0 = Math.floor(k.horizon);
  for (let y = 0; y < h; y++) {
    const f = Math.max(0.012, (y0 + y + 0.5 - k.horizon) / (k.sol - k.horizon));
    const prof = 1 / f;
    const proches = ombres.filter((o) => Math.abs(1 / o.f - prof) * 0.62 < (o.l * 1.2) / 130 + 0.05);
    const feux = lampes.filter((o) => Math.abs(1 / o.f - prof) < o.r / 170);
    for (let i = 0; i < l; i++) {
      const X = (i - l / 2) / (f * k.u);
      const t = terrain(X, f, prof);
      let col = t.c;
      for (const o of proches) {
        // Une ombre portée, allongée quand la lumière est basse.
        const dx = X - o.X - o.h * 0.22 * a.l.ombre;
        const dz = (1 / o.f - prof) * 130;
        const d = (dx / (o.l * (1 + a.l.ombre * 0.35))) ** 2 + (dz / (o.l * 0.8)) ** 2;
        if (d < 1 && d < 0.55 + trame(i, y) * 0.5) col = [col[0] * 0.66, col[1] * 0.68, col[2] * 0.8];
      }
      let v = voile(col, f, a);
      if (t.l) v = mix(v, col, t.l);
      for (const o of feux) {
        const d = Math.hypot(X - o.X, (1 / o.f - prof) * 170) / o.r;
        // La lumière tombe en ronds nets, comme dans un vieux jeu.
        const m = Math.max(0, 1 - d);
        const s = Math.floor(m * 4 + trame(i, y) * 0.9) / 4;
        if (s > 0) v = [v[0] + o.c[0] * s * 0.55, v[1] + o.c[1] * s * 0.5, v[2] + o.c[2] * s * 0.3];
      }
      px[y * l + i] = paquet(v);
    }
  }
  x.putImageData(img, 0, 0);
  return { c, marge };
}

/** D'où l'on regarde pendant qu'on avance : de combien on est entré (en profondeur), la ligne d'horizon, la hauteur des yeux (unités). */
export interface Regard {
  avance: number;
  horizon: number;
  oeil: number;
}

export function poserSol(x: Ctx, k: Cadre, s: Sol, cam: number, onde?: (f: number) => number, regard?: Regard | null) {
  const y0 = Math.floor(regard?.horizon ?? k.horizon);
  const l = s.c.width;
  if (!regard) {
    for (let y = 0; y < s.c.height; y++) {
      const f = (y0 + y + 0.5 - k.horizon) / (k.sol - k.horizon);
      const d = Math.round(cam * f * k.u + (onde ? onde(f) : 0));
      x.drawImage(s.c, Math.max(0, Math.min(l - k.w, s.marge + d)), y, k.w, 1, 0, y0 + y, k.w, 1);
    }
    return;
  }
  // En marchant, chaque ligne de l'écran va chercher la ligne peinte à la même distance.
  const h = s.c.height;
  const pres = (k.sol - k.horizon) / (k.h - k.horizon);
  for (let y = 0; y < k.h - y0; y++) {
    const f = Math.max(0.004, (y + 0.5) / (regard.oeil * k.u));
    const prof = 1 / f + regard.avance;
    // Plus près que ce qui est peint : rien (l'autre côté du portail le montre).
    const la = (prof - pres) / 0.3;
    if (regard.avance < 0 && la <= 0) continue;
    const g = 1 / Math.max(pres, prof);
    const L = (k.w * g) / f;
    const X = l / 2 + cam * g * k.u + (onde ? onde(g) : 0) - L / 2;
    const Y = Math.min(h - 1, Math.max(0, Math.floor((k.sol - k.horizon) * g)));
    x.globalAlpha = regard.avance < 0 ? Math.min(1, la) : 1;
    if (L <= l) x.drawImage(s.c, Math.max(0, Math.min(l - L, X)), Y, L, 1, 0, y0 + y, k.w, 1);
    else x.drawImage(s.c, 0, Y, l, 1, (-X * k.w) / L, y0 + y, (l * k.w) / L, 1);
  }
  x.globalAlpha = 1;
}

/** Un halo en trois ronds, additionné : la lumière d'une lampe dans l'air. */
export function halo(c: Ctx, x: number, y: number, r: number, coul: Rvb, force: number) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const [k, a] of [
    [1, 0.1],
    [0.66, 0.13],
    [0.34, 0.2],
  ]) {
    c.fillStyle = css(coul, a * force);
    const R = r * k;
    const X = Math.round(x);
    const Y = Math.round(y);
    for (let j = -Math.floor(R); j <= R; j += 2) {
      const l = Math.floor(Math.sqrt(Math.max(0, R * R - j * j)));
      c.fillRect(X - l, Y + j, l * 2 + 1, 2);
    }
  }
  c.restore();
}
