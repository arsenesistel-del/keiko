// Une technique, mise en scène sur une toile : l'air derrière lui, lui, l'air devant.
// La vitrine, la promenade et la capsule passent toutes par ici.

import type { Corps } from './corps';
import { copie, dessinerRenard, type Boite, type Tableau } from './dessin';
import { dessinerOmbre } from './effets';
import { FOULEE } from './squelette';
import { TECHNIQUES, type Lieu } from './techniques';

/** Sa dernière image, pour ses doubles : ils font ce qu'il faisait un instant plus tôt. */
const TRACES = new WeakMap<Corps, { e: HTMLCanvasElement; dx: number; dy: number; w: number; h: number }>();

/** Là où il était, image après image : les techniques où il file si vite qu'il laisse des ombres. */
const SILLAGES = new WeakMap<Corps, { e: HTMLCanvasElement; x: number; y: number; w: number; h: number }[]>();
const FILENT = new Set(['getsuei']);

export interface Place {
  /** Le point du sol sous lui, en pixels du renard. */
  x: number;
  y: number;
  dir: 1 | -1;
  etape: number;
  dt: number;
  /** Sa taille à l'écran (au loin, dans le paysage, il est plus petit, et l'air autour de lui aussi). */
  taille?: number;
}

/** Joue l'instant `t` (ms) de la technique ; null quand elle est finie (ou inconnue). */
export function jouerTechnique(ctx: CanvasRenderingContext2D, corps: Corps, id: string, t: number, lieu: Place, o: Tableau): Boite | null {
  const k = lieu.taille ?? corps.taille;
  if (Math.abs(k - 1) < 0.02) return jouer(ctx, corps, id, t, lieu, o);
  // Il joue à sa taille normale, et c'est la toile qui rapetisse.
  const { x, y } = lieu;
  const garde = corps.taille;
  const queues = (f: number) => corps.queues.forEach((q) => q.p.forEach((v, i) => (q.p[i] = v * f)));
  queues(1 / garde);
  corps.taille = 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-x, -y);
  const b = jouer(ctx, corps, id, t, lieu, o);
  ctx.restore();
  corps.taille = garde;
  queues(garde);
  if (!b) return null;
  const vers = (p: { x: number; y: number }) => ({ x: x + (p.x - x) * k, y: y + (p.y - y) * k });
  return { ...vers(b), w: b.w * k, h: b.h * k, gx: b.gx, gy: b.gy, tete: vers(b.tete), museau: vers(b.museau) };
}
function jouer(ctx: CanvasRenderingContext2D, corps: Corps, id: string, t: number, lieu: Place, o: Tableau): Boite | null {
  const q = TECHNIQUES[id];
  if (!q || t >= q.duree) {
    corps.tourne = 0;
    return null;
  }
  const { x, y, dir, etape, dt } = lieu;
  const p = q.pose(t);
  const [X, Y] = [x + (p.dx ?? 0) * dir, y - (p.alt ?? 0)];
  corps.tourne = p.tourne ?? 0;
  corps.avancer(
    dt,
    {
      mouvement: p.m,
      allure: { foulee: t / 16 / FOULEE.galop, elan: p.elan ?? 0 },
      dir,
      regard: null,
      dx: 0,
      dy: 0,
      bascule: p.bascule ?? 0,
      roule: 0,
      yeux: p.yeux ?? 'ouverts',
    },
    etape,
  );
  const renard: Lieu['renard'] = (dx, dy, alpha, miroir) => {
    const e = TRACES.get(corps);
    if (!e) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round((x + dx) * 2) / 2, Math.round((y + dy) * 2) / 2);
    if (miroir) ctx.scale(-1, 1);
    ctx.drawImage(e.e, e.dx, e.dy, e.w, e.h);
    ctx.restore();
  };
  const sillage: Lieu['sillage'] = (alpha, col) => {
    const s = SILLAGES.get(corps);
    if (!s || alpha <= 0.02) return;
    s.slice(0, -1).forEach((v, i) => {
      const g = v.e.getContext('2d')!;
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = 0.22;
      g.fillStyle = col;
      g.fillRect(0, 0, v.e.width, v.e.height);
      ctx.globalAlpha = (alpha * (i + 1)) / s.length;
      ctx.drawImage(v.e, v.x, v.y, v.w, v.h);
    });
    ctx.globalAlpha = 1;
  };
  const l: Lieu = { ctx, x, y, t, dir, soir: o.soir, renard, sillage };
  q.peint(l, false);
  if (!p.cache) dessinerOmbre(ctx, X, y, p.alt ?? 0, o.soir, p.gros ?? 1);
  const gros = p.gros ?? 1;
  ctx.save();
  if (gros !== 1) {
    ctx.translate(X, Y);
    ctx.scale(gros, gros);
    ctx.translate(-X, -Y);
  }
  if (p.cache) ctx.globalAlpha = 0;
  const b = dessinerRenard(ctx, corps, X, Y, {
    ...o,
    ombre: p.ombre ?? o.ombre,
    contre: p.contre ? { c: p.contre, force: 0.9 } : o.contre,
  });
  ctx.restore();
  if (id === 'bunshin') TRACES.set(corps, { e: copie(b), dx: b.x - X, dy: b.y - Y, w: b.w, h: b.h });
  if (FILENT.has(id)) {
    const s = SILLAGES.get(corps) ?? [];
    if ((p.bascule ?? 0) > 0) s.push({ e: copie(b), x: b.x, y: b.y, w: b.w, h: b.h });
    else s.length = 0;
    if (s.length > 7) s.shift();
    SILLAGES.set(corps, s);
  }
  q.peint(l, true);
  return b;
}

/** De combien l'écran tremble à cet instant (0 : pas du tout). */
export function secousse(id: string, t: number): number {
  let n = 0;
  for (const c of TECHNIQUES[id]?.coups ?? []) if (t >= c && t < c + 260) n = Math.max(n, 1 - (t - c) / 260);
  return n;
}
/** Les coups qui tombent entre deux images. */
export const coupsEntre = (id: string, avant: number, apres: number) => (TECHNIQUES[id]?.coups ?? []).filter((c) => c > avant && c <= apres).length;
