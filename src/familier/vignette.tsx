// Une vignette de garde-robe : une image, dessinée une seule fois quand elle arrive à l'écran.
// Il y en a plus de deux cents : aucune ne tourne en boucle, et elles se dessinent quelques-unes à la fois.

import { useEffect, useRef } from 'preact/hooks';
import type { Genre } from './lots/type';
import { Corps } from './corps';
import { chargerDecor, peindreDecor } from './decor';
import { dessinerRenard, toileFine } from './dessin';
import { dessinerGrain, dessinerOmbre, grainDe } from './effets';
import { jouerTechnique } from './jouer-technique';
import { TECHNIQUES } from './techniques';
import { accessoireDe, particuleDe, pelageDe, tenueDe, traineeDe, type Choix } from './garde-robe';

export const VIGNETTE = { l: 70, h: 58 };
const corps = new Corps();
/** Un hasard fixe : la même vignette à chaque passage. */
function semer<T>(f: () => T): T {
  const vrai = Math.random;
  let n = 11;
  Math.random = () => ((n = (n * 9301 + 49297) % 233280), n / 233280);
  try {
    return f();
  } finally {
    Math.random = vrai;
  }
}

/** Dessine l'objet `id` porté par le renard de `c`. Les petits objets de la tête se voient de près. */
export function dessinerVignette(toile: HTMLCanvasElement, genre: Genre, id: string | null, c: Choix, etape: number, soir: boolean, ombre: boolean) {
  const { l, h } = VIGNETTE;
  const x: Choix = { ...c };
  if (genre === 'p') x.pelage = id ?? c.pelage;
  const seul: Choix = { ...x, tenue: {}, aura: null, silhouette: c.silhouette };
  let tenue = genre === 'd' ? tenueDe(c) : tenueDe(seul);
  const place = genre === 'a' && id ? accessoireDe(id)?.place : undefined;
  if (genre === 'a' && id) tenue = [...tenue, id];
  if (genre === 's') tenue = id ? [`s:${id}`] : [];
  if (genre === 'o' && id) tenue = [...tenue, `o:${id}`];
  corps.figer('assis', 700, Math.max(1, Math.min(2, etape)), 1);
  const pelage = pelageDe(x.pelage);
  const o = { pelage, tenue, soir, ombre: ombre ? (soir ? '#5a4e58' : '#b9aa94') : undefined, fin: true };
  if (genre === 'd') {
    const ctx = toileFine(toile, 148, 120);
    // La réduction arrive un peu après : la vignette se redessine alors.
    if (id && !peindreDecor(ctx, id, 74, 88, 0.232, true)) {
      chargerDecor(id, true).then((ok) => ok && dessinerVignette(toile, genre, id, c, etape, soir, ombre));
      ctx.fillStyle = '#1d1512';
      ctx.fillRect(0, 0, 148, 80);
      ctx.fillStyle = '#2a1d16';
      ctx.fillRect(0, 80, 148, 40);
    }
    if (!ombre) dessinerRenard(ctx, corps, 74, 90, o);
    else {
      ctx.fillStyle = 'rgba(16, 11, 9, 0.72)';
      ctx.fillRect(0, 0, 148, 120);
    }
    return;
  }
  if (genre === 'w' && id && TECHNIQUES[id]) {
    // La technique en plein milieu : quelques images avant, pour que ses doubles et son élan y soient.
    const [L, H] = [128, 106];
    const vif = TECHNIQUES[id].vue;
    const c2 = new Corps();
    const sceneA = (ctx: CanvasRenderingContext2D, t: number) =>
      jouerTechnique(ctx, c2, id, t, { x: L / 2, y: H - 10, dir: 1, etape: Math.max(1, Math.min(2, etape)), dt: 40 }, o);
    const brouillon = toileFine(document.createElement('canvas'), L, H);
    for (let t = vif - 280; t < vif; t += 40) sceneA(brouillon, t);
    const ctx = toileFine(toile, L, H);
    sceneA(ctx, vif);
    if (ombre) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = 0.86;
      ctx.fillStyle = o.ombre!;
      ctx.fillRect(0, 0, L, H);
    }
    return;
  }
  const pres = place === 'tete' || place === 'visage' || place === 'cou';
  if (pres) {
    // De près : on dessine en entier à côté, puis on recadre sur sa tête.
    const e = document.createElement('canvas');
    const b = dessinerRenard(toileFine(e, 132, 124), corps, 66, 98, o);
    const [L, H] = [46, 38];
    const ctx = toileFine(toile, L, H);
    ctx.drawImage(e, -Math.round(b.tete.x - L / 2 - 1), -Math.round(b.tete.y - (place === 'tete' ? 24 : place === 'cou' ? 15 : 20)), 132, 124);
    return;
  }
  const ctx = toileFine(toile, l, h);
  const X = l / 2 + 1;
  const Y = h - 5;
  if (!ombre) dessinerOmbre(ctx, X, Y, 0, soir);
  dessinerRenard(ctx, corps, X, Y, o);
  if (ombre && genre !== 't') return;
  const particule =
    genre === 't'
      ? id === null || id === 'auto'
        ? particuleDe({ trainee: 'auto', pelage: c.pelage })
        : traineeDe(id).particule
      : genre === 'p'
        ? pelage.particule
        : null;
  if (particule && particule !== 'auto')
    semer(() => {
      for (let i = 0; i < (genre === 't' ? 13 : 5); i++) {
        const g = grainDe(particule, X, Y - 18);
        const vie = g.max * (0.15 + Math.random() * 0.45);
        g.vie = vie;
        g.x += g.vx * vie;
        g.y += g.vy * vie;
        if (ombre) ctx.globalAlpha = 0.4;
        dessinerGrain(ctx, g);
      }
      ctx.globalAlpha = 1;
    });
}

// ——— La file : huit millisecondes de dessin par image, pas plus ———
const file = new Map<Element, () => void>();
let prevu = 0;
const vider = () => {
  prevu = 0;
  const debut = performance.now();
  for (const [el, f] of file) {
    file.delete(el);
    f();
    if (performance.now() - debut > 8) break;
  }
  if (file.size) prevu = requestAnimationFrame(vider);
};
const demander = (el: Element, f: () => void) => {
  file.set(el, f);
  prevu ||= requestAnimationFrame(vider);
};
const VUES = new WeakMap<Element, () => void>();
let obs: IntersectionObserver | null = null;
const observateur = () =>
  (obs ??= new IntersectionObserver(
    (es) => {
      for (const e of es) if (e.isIntersecting) VUES.get(e.target)?.();
    },
    { rootMargin: '160px' },
  ));

interface Props {
  genre: Genre;
  /** null : « rien » (sans aura, sans silhouette…). */
  id: string | null;
  c: Choix;
  etape: number;
  soir: boolean;
  ombre?: boolean;
  class?: string;
}
export function Vignette({ genre, id, c, etape, soir, ombre = false, class: classe }: Props) {
  const toile = useRef<HTMLCanvasElement>(null);
  const cle = [genre, id, c.pelage, c.silhouette, genre === 'd' ? tenueDe(c).join() : '', etape, soir, ombre].join('|');
  useEffect(() => {
    const t = toile.current!;
    VUES.set(t, () => {
      observateur().unobserve(t);
      demander(t, () => dessinerVignette(t, genre, id, c, etape, soir, ombre));
    });
    observateur().observe(t);
    return () => {
      observateur().unobserve(t);
      file.delete(t);
    };
  }, [cle]);
  return <canvas ref={toile} class={`vignette-objet${classe ? ` ${classe}` : ''}`} width={VIGNETTE.l} height={VIGNETTE.h} aria-hidden="true" />;
}
