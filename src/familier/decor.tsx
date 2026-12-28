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
import { adressePublique } from '../versions';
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
export const adresseDecor = (id: string, couche: Couche) => adressePublique(`decors/${id}-${couche}.webp`);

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

// ——— Tout arriver d'un coup : le téléphone télécharge et décode les couches avant qu'on en montre une seule ———
const prets = new Set<string>();
const enRoute = new Map<string, Promise<boolean>>();
const toutesLes = (id: string): Couche[] => ['fond', 'scene', ...(SCENE[id].avant ? (['avant'] as const) : [])];
/** Charge et décode tout le décor : ensuite, il s'affiche entier, sans à-coup. */
export function preparerDecor(id: string): Promise<boolean> {
  if (!aDecor(id)) return Promise.resolve(false);
  let p = enRoute.get(id);
  if (!p) {
    p = Promise.all(
      toutesLes(id).map(async (c) => {
        const i = await charger(adresseDecor(id, c));
        await i?.decode().catch(() => {});
        return !!i;
      }),
    ).then((r) => {
      const ok = r.every(Boolean);
      if (ok) prets.add(id);
      else enRoute.delete(id);
      return ok;
    });
    enRoute.set(id, p);
  }
  return p;
}
/** Ses autres décors, un par un, sans les décoder : le premier choix sera déjà là. */
export async function rapprocherDecors(ids: string[]) {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  for (const id of ids)
    if (aDecor(id) && !prets.has(id))
      for (const c of toutesLes(id))
        await fetch(adresseDecor(id, c))
          .then((r) => r.blob())
          .catch(() => null);
}

/** Toutes les images de tous les décors, pour la réserve hors ligne. */
export const adressesDecors = () => Object.keys(SCENE).flatMap((id) => (['mini', ...toutesLes(id)] as Couche[]).map((c) => adresseDecor(id, c)));

interface Vue {
  id: string;
  /** Faux : seulement la réduction, en attendant. */
  entier: boolean;
  /** Ce qui était là juste avant, dessous, le temps du fondu. */
  avant: string | null;
  /** La réduction a servi : elle reste dessous, le temps du fondu. */
  mini: boolean;
}
const FONDU = 420;
/** Ce qu'il faut montrer : l'ancien décor tant que le nouveau n'est pas entier, la réduction si ça tarde. */
function useVue(id: string): Vue {
  const [vue, setVue] = useState<Vue>(() => ({ id, entier: prets.has(id), avant: null, mini: !prets.has(id) }));
  useEffect(() => {
    if (!aDecor(id)) return setVue({ id, entier: false, avant: null, mini: false });
    let la = true;
    const montrer = (entier: boolean) =>
      la &&
      setVue((v) => {
        if (v.id === id) return v.entier || v.entier === entier ? v : { ...v, entier };
        return { id, entier, avant: entier && v.entier && aDecor(v.id) ? v.id : null, mini: !entier };
      });
    if (prets.has(id)) montrer(true);
    const attente = setTimeout(() => montrer(false), 450);
    void preparerDecor(id).then((ok) => ok && montrer(true));
    return () => {
      la = false;
      clearTimeout(attente);
    };
  }, [id]);
  // Le fondu fini, l'ancien s'en va.
  useEffect(() => {
    if (!vue.avant || !vue.entier) return;
    const d = setTimeout(() => setVue((v) => ({ ...v, avant: null })), FONDU + 80);
    return () => clearTimeout(d);
  }, [vue.id, vue.entier, vue.avant]);
  return vue;
}

/** Une scène entière : le lointain, la scène, ce qui y vit. */
function Couches({ id, fige }: { id: string; fige?: boolean }): JSX.Element {
  const boite = useRef<HTMLDivElement>(null);
  const fond = useRef<HTMLImageElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (fige) return;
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
    let debut = 0;
    const fin = suivre((t) => {
      if (!visible) return;
      debut ||= t;
      glisser(fond.current, t, 13, 1.04);
      glisser(scene.current, t, 5, 1.015);
      // Ce qui vit attend que le fondu soit fini : le téléphone ne fait qu'une chose à la fois.
      if (t - debut > FONDU) peindre(t);
    });
    return () => {
      fin();
      obs.disconnect();
    };
  }, [fige]);
  return (
    <div ref={boite} class={`decor-couches${fige ? '' : ' entre'}`} style={PLEIN}>
      <img ref={fond} src={adresseDecor(id, 'fond')} alt="" decoding="sync" class="decor-couche" style={{ ...PLEIN, transform: 'scale(1.04)' }} />
      <div ref={scene} class="decor-couche" style={{ ...PLEIN, transformOrigin: '50% 79%', transform: 'scale(1.015)' }}>
        <img src={adresseDecor(id, 'scene')} alt="" decoding="sync" style={PLEIN} />
        <canvas ref={toile} width={VIE_L} height={VIE_H} style={{ ...PLEIN, imageRendering: 'pixelated' }} />
      </div>
    </div>
  );
}

/** Derrière le renard : le lointain, la scène, et ce qui y vit. À poser avant lui dans une boîte positionnée. */
export function Decor({ id, zoom = 0.75, pied, class: classe }: Props): JSX.Element | null {
  const vue = useVue(id);
  if (!aDecor(id) || !aDecor(vue.id)) return null;
  return (
    <div class={`decor decor-${vue.id}${vue.entier ? ' pret' : ''}${classe ? ` ${classe}` : ''}`} style={cadre(zoom, pied)} aria-hidden="true">
      {vue.avant && <Couches key={`c-${vue.avant}`} id={vue.avant} fige />}
      {/* En attendant la grande image, la petite. */}
      {vue.mini && <img key={`m-${vue.id}`} class="decor-mini" src={adresseDecor(vue.id, 'mini')} alt="" style={PLEIN} />}
      {vue.entier && <Couches key={`c-${vue.id}`} id={vue.id} />}
      <i class="decor-ombre" style={{ left: '50%', top: `${(DECOR_SOL / DECOR_H) * 100}%` }} />
    </div>
  );
}

/** Devant le renard : une branche, un nuage, quelques flocons tout près. À poser après lui, dans la même boîte. */
export function DecorDevant({ id, zoom = 0.75, pied, class: classe }: Props): JSX.Element | null {
  const vue = useVue(id);
  if (!aDecor(id) || !vue.entier || !aDecor(vue.id) || !(SCENE[vue.id].avant || vitDevant(vue.id))) return null;
  return <Devant key={vue.id} id={vue.id} zoom={zoom} pied={pied} class={classe} />;
}
function Devant({ id, zoom = 0.75, pied, class: classe }: Props): JSX.Element {
  const branche = useRef<HTMLImageElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const s = SCENE[id];
  useEffect(() => {
    if (immobile()) return;
    const g = toile.current?.getContext('2d');
    return suivre((t) => {
      glisser(branche.current, t, -26, 1.06);
      if (!g) return;
      g.clearRect(0, 0, VIE_L, VIE_H);
      animerDevant(g, id, t, s.points);
    });
  }, []);
  return (
    <div class={`decor-devant entre${classe ? ` ${classe}` : ''}`} style={cadre(zoom, pied)} aria-hidden="true">
      {s.avant && <img ref={branche} src={adresseDecor(id, 'avant')} alt="" decoding="sync" class="decor-couche" style={PLEIN} />}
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
