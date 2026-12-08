// Le renard en vitrine : sur la page du rang, dans la garde-robe, en vignette. Il respire,
// s'assoit, sautille ; on peut le toucher. Verrouillé, il n'est qu'une ombre.

import { useEffect, useRef } from 'preact/hooks';
import { dessinerEmote, dessinerGrain, dessinerRenard, grainDe, HAUTEUR, LARGEUR, type Emote, type Grain, type Pose } from './dessin';
import { pelageDe } from './garde-robe';

/** Les couleurs du renard suivent l'ambiance de l'appli, même sur les pages sombres. */
export const estSoir = () => document.documentElement.dataset.ambiance === 'soir';

interface Props {
  pelage: string;
  accessoire: string;
  etape: number;
  /** Taille d'un pixel, en px CSS. */
  echelle?: number;
  /** Largeur et hauteur de la scène, en pixels logiques. */
  largeur?: number;
  hauteur?: number;
  /** Une ombre seulement (pas encore débloqué). */
  ombre?: boolean;
  /** Vignette : il bouge à peine, pour ne pas tout agiter dans une grille. */
  calme?: boolean;
  /** Fond sombre (couleurs du soir). */
  soir?: boolean;
  /** Change à chaque essai : il saute de joie. */
  essai?: number;
  class?: string;
}

export function Vitrine({ pelage, accessoire, etape, echelle = 4, largeur = 46, hauteur = 30, ombre, calme, soir, essai, class: classe }: Props) {
  const toile = useRef<HTMLCanvasElement>(null);
  const etat = useRef({ saut: 0, emote: null as null | { e: Emote; fin: number }, grains: [] as Grain[], t: 0, pose: 'debout' as Pose, poseFin: 0 });
  const props = useRef({ pelage, accessoire, etape, ombre, calme, soir });
  props.current = { pelage, accessoire, etape, ombre, calme, soir };

  useEffect(() => {
    if (essai == null || essai === 0) return;
    const s = etat.current;
    s.saut = 600;
    s.emote = { e: 'etoile', fin: s.t + 1100 };
    const p = pelageDe(props.current.pelage);
    for (let k = 0; k < 18; k++) {
      const a = Math.random() * Math.PI * 2;
      s.grains.push({
        x: largeur / 2,
        y: hauteur - 10,
        vx: Math.cos(a) * 0.02,
        vy: Math.sin(a) * 0.02 - 0.01,
        vie: 0,
        max: 700,
        c: [p.c.Y, p.c.O, '#ffffff'][k % 3],
        forme: k % 3 ? 'point' : 'plus',
      });
    }
  }, [essai]);

  useEffect(() => {
    const c = toile.current!;
    const ctx = c.getContext('2d')!;
    const immobile = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let id = 0;
    let avant = performance.now();
    const s = etat.current;
    // Il ne s'anime que visible à l'écran.
    let visible = true;
    const obs = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    obs.observe(c);
    const pas = (maintenant: number) => {
      const dt = Math.min(64, maintenant - avant);
      avant = maintenant;
      if (!immobile) id = requestAnimationFrame(pas);
      if (!visible && !immobile) return;
      const { pelage, accessoire, etape, ombre, calme, soir } = props.current;
      const p = pelageDe(pelage);
      s.t += dt;
      if (s.saut > 0) s.saut = Math.max(0, s.saut - dt);
      if (!calme && !ombre && s.t > s.poseFin) {
        const r = Math.random();
        s.pose = r < 0.35 ? 'assis' : r < 0.45 ? 'renifle' : 'debout';
        s.poseFin = s.t + 2000 + Math.random() * 3000;
        if (r > 0.9) s.saut = 450;
      }
      ctx.clearRect(0, 0, c.width, c.height);
      const ox = Math.round(largeur / 2 - LARGEUR / 2) + (etape === 0 ? 1 : 3);
      const saut = s.saut > 0 ? Math.sin((1 - s.saut / 600) * Math.PI) * 6 : 0;
      const oy = hauteur - HAUTEUR - 2 - Math.round(saut);
      // L'ombre au sol.
      ctx.fillStyle = soir ? 'rgba(0,0,0,0.35)' : 'rgba(43,36,32,0.14)';
      ctx.fillRect(ox + 4, hauteur - 2, LARGEUR - 6, 1);
      dessinerRenard({
        ctx,
        ox,
        oy,
        dir: 1,
        t: immobile ? 0 : s.t,
        pose: ombre ? 'debout' : s.saut > 0 ? 'saut' : s.pose,
        etape,
        pelage: p,
        accessoire,
        soir: !!soir,
        aura: ombre ? 0 : etape >= 6 ? 0.5 : 0.08,
        yeux: s.saut > 0 ? 'heureux' : 'ouverts',
      });
      if (ombre) {
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = soir ? '#4a4150' : '#cdbfa8';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.globalCompositeOperation = 'source-over';
        return;
      }
      if (!immobile && p.particule && Math.random() < (calme ? 0.02 : 0.06) * (dt / 16)) s.grains.push(grainDe(p.particule, ox + 2, oy + 4));
      for (const g of s.grains) {
        g.vie += dt;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
      }
      s.grains = s.grains.filter((g) => g.vie < g.max);
      for (const g of s.grains) dessinerGrain(ctx, g);
      if (s.emote && s.t < s.emote.fin) dessinerEmote(ctx, ox + 16, oy - 9, s.emote.e, s.t, !!soir);
    };
    if (immobile) {
      pas(performance.now());
      cancelAnimationFrame(id);
      const f = () => pas(performance.now());
      addEventListener('keiko-familier-choix', f);
      const fixe = setInterval(f, 500);
      return () => {
        obs.disconnect();
        clearInterval(fixe);
        removeEventListener('keiko-familier-choix', f);
      };
    }
    id = requestAnimationFrame(pas);
    return () => {
      cancelAnimationFrame(id);
      obs.disconnect();
    };
  }, [largeur, hauteur]);

  const toucher = () => {
    if (ombre) return;
    const s = etat.current;
    s.saut = 600;
    s.emote = { e: Math.random() < 0.5 ? 'coeur' : 'note', fin: s.t + 1000 };
  };

  return (
    <canvas
      ref={toile}
      class={`vitrine${classe ? ` ${classe}` : ''}`}
      width={largeur}
      height={hauteur}
      style={{ width: `${largeur * echelle}px`, height: `${hauteur * echelle}px` }}
      onPointerDown={toucher}
      aria-hidden="true"
    />
  );
}
