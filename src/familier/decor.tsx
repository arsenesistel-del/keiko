// 景 : les décors du renard. Chacun est une vraie scène en trois dimensions, modelée et éclairée dans
// Blender (scripts/decors), puis rendue une fois en trois couches : le lointain, la scène, et ce qui passe
// tout près. Ici on les fait glisser l'une sur l'autre (parallaxe : le temps qui passe, le doigt, le
// téléphone qu'on incline) et on y pose ce qui vit (decor-vie.ts). Le renard, lui, reste en pixels.
//
// Une scène fait 960 × 480 ; le renard pose les pattes en (480, 378), devant ses yeux et non dessus.

import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { animer, animerDevant, VIE_H, VIE_L, vit, vitDevant } from './decor-vie';
import SCENES from './decors.json';
import { charger, image } from './images';

export const DECOR_L = 960;
export const DECOR_H = 480;
/** La ligne du sol sous ses pattes. */
export const DECOR_SOL = 378;

interface Scene {
  /** A-t-elle un premier plan ? */
  avant?: boolean;
  /** Les points lumineux et autres repères, relevés au rendu : [x, y, échelle]. */
  points: Record<string, number[][]>;
}
const SCENE = SCENES as unknown as Record<string, Scene>;
export const aDecor = (id: string) => id in SCENE;
type Couche = 'fond' | 'scene' | 'avant' | 'mini';
export const adresseDecor = (id: string, couche: Couche) => `${import.meta.env.BASE_URL}decors/${id}-${couche}.webp`;

// ——— La parallaxe : un seul regard pour toutes les scènes à l'écran ———
const regard = { x: 0, y: 0, vx: 0, vy: 0 };
const vues = new Set<(t: number) => void>();
let [tour, dernier] = [0, 0];
const viser = (x: number, y: number) => {
  regard.vx = Math.max(-1, Math.min(1, x));
  regard.vy = Math.max(-1, Math.min(1, y));
};
const doigt = (e: PointerEvent) => viser((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
const lacher = () => viser(0, 0);
let zero: null | [number, number] = null;
const incline = (e: DeviceOrientationEvent) => {
  if (e.gamma === null || e.beta === null) return;
  zero ??= [e.gamma, e.beta];
  // La position de repos suit lentement la main : pas besoin de tenir le téléphone droit.
  zero = [zero[0] + (e.gamma - zero[0]) * 0.01, zero[1] + (e.beta - zero[1]) * 0.01];
  viser((e.gamma - zero[0]) / 18, (e.beta - zero[1]) / 22);
};
function tourner(t: number) {
  tour = requestAnimationFrame(tourner);
  if (t - dernier < 30) return;
  const dt = Math.min(80, t - dernier);
  dernier = t;
  const k = 1 - 0.996 ** dt;
  regard.x += (regard.vx - regard.x) * k;
  regard.y += (regard.vy - regard.y) * k;
  for (const f of vues) f(t);
}
function suivre(f: (t: number) => void) {
  if (!vues.size) {
    addEventListener('pointermove', doigt, { passive: true });
    addEventListener('pointerup', lacher);
    addEventListener('pointercancel', lacher);
    addEventListener('deviceorientation', incline);
    tour = requestAnimationFrame(tourner);
  }
  vues.add(f);
  return () => {
    vues.delete(f);
    if (vues.size) return;
    removeEventListener('pointermove', doigt);
    removeEventListener('pointerup', lacher);
    removeEventListener('pointercancel', lacher);
    removeEventListener('deviceorientation', incline);
    cancelAnimationFrame(tour);
  };
}
/** Où glisse une couche : le lointain accompagne le regard, le premier plan va à l'inverse. */
const glisser = (el: HTMLElement | null, t: number, l: number, marge = 1) => {
  if (!el) return;
  const x = (regard.x + 0.32 * Math.sin(t / 3300)) * l;
  const y = regard.y * l * 0.3;
  el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${marge})`;
};

type Style = Record<string, string | number>;

interface Props {
  id: string;
  /** Taille : 1 pour une scène de 960 px de large. */
  zoom?: number;
  /** Où tombent les pattes du renard dans la boîte qui contient le décor, en px depuis le haut. */
  pied: number;
  class?: string;
}
const cadre = (zoom: number, pied: number): Style => ({
  position: 'absolute',
  left: `calc(50% - ${(DECOR_L * zoom) / 2}px)`,
  top: `${Math.round(pied - DECOR_SOL * zoom)}px`,
  width: `${DECOR_L * zoom}px`,
  height: `${DECOR_H * zoom}px`,
  pointerEvents: 'none',
});
const PLEIN: Style = { position: 'absolute', inset: 0, width: '100%', height: '100%', maxWidth: 'none' };
const immobile = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Derrière le renard : le lointain, la scène, et ce qui y vit. À poser avant lui dans une boîte positionnée. */
export function Decor({ id, zoom = 0.75, pied, class: classe }: Props): JSX.Element | null {
  const boite = useRef<HTMLDivElement>(null);
  const fond = useRef<HTMLImageElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const [pret, setPret] = useState('');
  const connu = aDecor(id);
  useEffect(() => {
    if (!connu) return;
    const points = SCENE[id].points;
    const g = toile.current!.getContext('2d')!;
    const peindre = (t: number) => {
      g.clearRect(0, 0, VIE_L, VIE_H);
      animer(g, id, t, points);
    };
    if (immobile()) return peindre(2600);
    let visible = true;
    const obs = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    obs.observe(boite.current!);
    const fin = suivre((t) => {
      if (!visible) return;
      glisser(fond.current, t, 13, 1.04);
      glisser(scene.current, t, 5, 1.015);
      peindre(t);
    });
    return () => {
      fin();
      obs.disconnect();
    };
  }, [id]);
  if (!connu) return null;
  return (
    <div
      ref={boite}
      class={`decor decor-${id}${pret === id ? ' pret' : ''}${classe ? ` ${classe}` : ''}`}
      style={cadre(zoom, pied)}
      aria-hidden="true"
    >
      {/* En attendant la grande image, la petite, déjà là. */}
      <img key={`m-${id}`} class="decor-mini" src={adresseDecor(id, 'mini')} alt="" style={PLEIN} />
      <img key={`f-${id}`} ref={fond} src={adresseDecor(id, 'fond')} alt="" decoding="async" class="decor-couche" style={PLEIN} />
      <div ref={scene} style={{ ...PLEIN, transformOrigin: '50% 79%' }}>
        <img key={`s-${id}`} src={adresseDecor(id, 'scene')} alt="" decoding="async" class="decor-couche" style={PLEIN} onLoad={() => setPret(id)} />
        <canvas ref={toile} width={VIE_L} height={VIE_H} style={{ ...PLEIN, imageRendering: 'pixelated' }} />
      </div>
      <i class="decor-ombre" style={{ left: '50%', top: `${(DECOR_SOL / DECOR_H) * 100}%` }} />
    </div>
  );
}

/** Devant le renard : une branche, un nuage, quelques flocons tout près. À poser après lui, dans la même boîte. */
export function DecorDevant({ id, zoom = 0.75, pied, class: classe }: Props): JSX.Element | null {
  const branche = useRef<HTMLImageElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const s = SCENE[id];
  const utile = !!s && (s.avant || vitDevant(id));
  useEffect(() => {
    if (!utile || immobile()) return;
    const g = toile.current?.getContext('2d');
    return suivre((t) => {
      glisser(branche.current, t, -26, 1.06);
      if (!g) return;
      g.clearRect(0, 0, VIE_L, VIE_H);
      animerDevant(g, id, t, s.points);
    });
  }, [id]);
  if (!utile) return null;
  return (
    <div class={`decor-devant${classe ? ` ${classe}` : ''}`} style={cadre(zoom, pied)} aria-hidden="true">
      {s.avant && <img ref={branche} src={adresseDecor(id, 'avant')} alt="" decoding="async" style={PLEIN} />}
      {vitDevant(id) && <canvas ref={toile} width={VIE_L} height={VIE_H} style={{ ...PLEIN, imageRendering: 'pixelated' }} />}
    </div>
  );
}

// ——— Sur une toile (vignettes, photo, tirage) ———
const couchesDe = (petit: boolean): Couche[] => (petit ? ['mini'] : ['fond', 'scene']);
/** À attendre avant `peindreDecor` ; `petit` : la réduction, pour les vignettes. Faux si ce n'est pas un décor. */
export async function chargerDecor(id: string, petit = false): Promise<boolean> {
  if (!aDecor(id)) return false;
  return (await Promise.all(couchesDe(petit).map((c) => charger(adresseDecor(id, c))))).every(Boolean);
}
/** Peint le décor pour que ses pattes tombent en (x, y). Rend faux s'il n'est pas (encore) là. */
export function peindreDecor(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, zoom: number, petit = false, t = 2600): boolean {
  if (!aDecor(id)) return false;
  const is = couchesDe(petit).map((c) => image(adresseDecor(id, c)));
  if (!is.every(Boolean)) return false;
  const lisse = ctx.imageSmoothingEnabled;
  const [x0, y0, l, h] = [x - (DECOR_L / 2) * zoom, y - DECOR_SOL * zoom, DECOR_L * zoom, DECOR_H * zoom];
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  for (const i of is) ctx.drawImage(i!, x0, y0, l, h);
  ctx.imageSmoothingEnabled = false;
  if (!petit && vit(id)) {
    const e = document.createElement('canvas');
    e.width = VIE_L;
    e.height = VIE_H;
    animer(e.getContext('2d')!, id, t, SCENE[id].points);
    ctx.drawImage(e, x0, y0, l, h);
  }
  ctx.imageSmoothingEnabled = lisse;
  return true;
}
