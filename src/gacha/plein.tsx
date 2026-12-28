// Une scène plein écran en gros pixels : le renard y est fin, le reste au grain du jeu. Elle dure ce
// qu'elle dure, et un toucher la passe. Sert à la course dans les torii et à l'entrée d'un 極.

import { useEffect, useRef } from 'preact/hooks';
import { toileFine } from '../familier/dessin';

export interface Vue {
  ctx: CanvasRenderingContext2D;
  /** La taille de la scène, en pixels du jeu. */
  l: number;
  h: number;
  /** Le temps depuis le début, et depuis l'image d'avant (ms). */
  t: number;
  dt: number;
}

export function Plein({ duree, dessin, onFin, dit }: { duree: number; dessin: (v: Vue) => void; onFin: () => void; dit: string }) {
  const toile = useRef<HTMLCanvasElement>(null);
  const fini = useRef(false);
  const finir = () => {
    if (fini.current) return;
    fini.current = true;
    onFin();
  };
  useEffect(() => {
    const e = toile.current!;
    // À peu près 190 pixels de large sur un téléphone, 290 de haut sur un ordinateur.
    const grain = Math.max(2, Math.round(Math.min(innerWidth / 190, innerHeight / 290)));
    const [l, h] = [Math.ceil(innerWidth / grain), Math.ceil(innerHeight / grain)];
    const ctx = toileFine(e, l, h);
    e.style.width = `${l * grain}px`;
    e.style.height = `${h * grain}px`;
    let id = 0;
    let avant = performance.now();
    let t = 0;
    const pas = (m: number) => {
      id = requestAnimationFrame(pas);
      const dt = Math.min(50, m - avant);
      avant = m;
      if (document.hidden) return;
      t += dt;
      if (t >= duree) return finir();
      ctx.save();
      dessin({ ctx, l, h, t, dt });
      ctx.restore();
    };
    id = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <button class="gacha-plein" onClick={finir} aria-label={dit} ref={(b) => b?.focus({ preventScroll: true })}>
      <canvas ref={toile} />
      <span>Passer</span>
    </button>
  );
}
