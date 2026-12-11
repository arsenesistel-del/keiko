// Le renard en vitrine : sur la page du rang, dans la garde-robe, en vignette. Il respire,
// s'assoit, sautille ; on peut le toucher. Verrouillé, il n'est qu'une ombre.
// Celui du 狐の間 obéit aux tours (芸) qu'on lui dit : il écoute l'événement « keiko-tour ».

import { useEffect, useRef } from 'preact/hooks';
import {
  dessinerEmote,
  dessinerFumee,
  dessinerGrain,
  dessinerRenard,
  grainDe,
  HAUTEUR,
  LARGEUR,
  type Emote,
  type Grain,
  type Pose,
  type Yeux,
} from './dessin';
import { pelageDe, PELAGES, type Particule } from './garde-robe';

/** Les couleurs du renard suivent l'ambiance de l'appli, même sur les pages sombres. */
export const estSoir = () => document.documentElement.dataset.ambiance === 'soir';

/** Demande un tour au renard de la vitrine (id d'un tour de tours.ts, ou « joie », « perdu », « nom »). */
export const demanderTour = (tour: string) => dispatchEvent(new CustomEvent('keiko-tour', { detail: tour }));

interface Props {
  pelage: string;
  /** Les accessoires portés, dans l'ordre de dessin. */
  tenue: string[];
  /** La traînée (sinon celle du pelage) ; null : aucune. */
  particule?: Particule;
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
  /** Il obéit aux tours. */
  tours?: boolean;
  class?: string;
}

interface Etat {
  saut: number;
  sautMax: number;
  sautHaut: number;
  emote: null | { e: Emote; fin: number };
  grains: Grain[];
  t: number;
  pose: Pose;
  poseFin: number;
  /** Le tour en cours. */
  tour: null | { id: string; debut: number; fin: number };
  dir: 1 | -1;
  dx: number;
  tourne: number;
  fumees: { x: number; y: number; debut: number; graine: number }[];
  henge: null | { pelage: string; fin: number };
  feux: number;
}

export function Vitrine({
  pelage,
  tenue,
  particule,
  etape,
  echelle = 4,
  largeur = 46,
  hauteur = 30,
  ombre,
  calme,
  soir,
  essai,
  tours,
  class: classe,
}: Props) {
  const toile = useRef<HTMLCanvasElement>(null);
  const etat = useRef<Etat>({
    saut: 0,
    sautMax: 600,
    sautHaut: 6,
    emote: null,
    grains: [],
    t: 0,
    pose: 'debout',
    poseFin: 0,
    tour: null,
    dir: 1,
    dx: 0,
    tourne: 0,
    fumees: [],
    henge: null,
    feux: 0,
  });
  const props = useRef({ pelage, tenue, particule, etape, ombre, calme, soir });
  props.current = { pelage, tenue, particule, etape, ombre, calme, soir };

  const eclat = (n: number, couleurs: string[], y = hauteur - 10) => {
    const s = etat.current;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2;
      s.grains.push({
        x: largeur / 2 + s.dx,
        y,
        vx: Math.cos(a) * 0.02,
        vy: Math.sin(a) * 0.02 - 0.01,
        vie: 0,
        max: 700,
        c: couleurs[k % couleurs.length],
        forme: k % 3 ? 'point' : 'plus',
      });
    }
  };
  const sauter = (ms = 600, haut = 6) => {
    const s = etat.current;
    s.saut = s.sautMax = ms;
    s.sautHaut = haut;
  };

  useEffect(() => {
    if (essai == null || essai === 0) return;
    const s = etat.current;
    sauter();
    s.emote = { e: 'etoile', fin: s.t + 1100 };
    const p = pelageDe(props.current.pelage);
    eclat(18, [p.c.Y, p.c.O, '#ffffff']);
  }, [essai]);

  // Les tours.
  useEffect(() => {
    if (!tours) return;
    const f = (ev: Event) => {
      const id = (ev as CustomEvent<string>).detail;
      const s = etat.current;
      const p = pelageDe(props.current.pelage);
      const duree: Record<string, number> = {
        assis: 2600,
        saut: 700,
        viens: 1400,
        dodo: 3600,
        tourne: 1300,
        patte: 2200,
        couche: 2600,
        kon: 1800,
        beau: 2400,
        salto: 800,
        danse: 3400,
        feu: 2600,
        henge: 3400,
        joie: 1200,
        perdu: 1400,
        nom: 1200,
        verrou: 1400,
        ecoute: 9000,
      };
      s.tour = { id, debut: s.t, fin: s.t + (duree[id] ?? 1200) };
      s.pose = 'debout';
      s.poseFin = s.tour.fin;
      if (id === 'saut') sauter(700, 12);
      if (id === 'viens') sauter(500, 5);
      if (id === 'salto') sauter(800, 16);
      if (id === 'patte' || id === 'joie') s.emote = { e: 'coeur', fin: s.t + 1400 };
      if (id === 'assis') s.emote = { e: 'note', fin: s.t + 1000 };
      if (id === 'kon') sauter(300, 3);
      if (id === 'perdu' || id === 'verrou') s.emote = { e: 'question', fin: s.t + 1300 };
      if (id === 'nom') {
        s.emote = { e: 'exclam', fin: s.t + 1000 };
        sauter(400, 5);
      }
      if (id === 'feu') {
        s.feux = 0;
        eclat(14, ['#8fd8ff', '#ffffff', p.c.O]);
      }
      if (id === 'henge') {
        s.fumees.push({ x: largeur / 2, y: hauteur - 10, debut: s.t, graine: Math.random() * 100 });
        const autres = PELAGES.filter((x) => x.id !== props.current.pelage);
        s.henge = { pelage: autres[Math.floor(Math.random() * autres.length)].id, fin: s.t + 3000 };
      }
      if (id === 'joie') {
        sauter(600, 8);
        eclat(12, ['#ff8fa8', '#ffd36a', '#ffffff']);
      }
    };
    addEventListener('keiko-tour', f);
    return () => removeEventListener('keiko-tour', f);
  }, [tours]);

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
      const { tenue, etape, ombre, calme, soir } = props.current;
      s.t += dt;
      if (s.henge && s.t > s.henge.fin) {
        s.fumees.push({ x: largeur / 2 + s.dx, y: hauteur - 10, debut: s.t, graine: Math.random() * 100 });
        s.henge = null;
      }
      const pelage = s.henge && s.t - (s.henge.fin - 3000) > 260 ? s.henge.pelage : props.current.pelage;
      const particule = s.henge
        ? pelageDe(pelage).particule
        : props.current.particule === undefined
          ? pelageDe(pelage).particule
          : props.current.particule;
      const p = pelageDe(pelage);
      if (s.saut > 0) s.saut = Math.max(0, s.saut - dt);

      // Le tour en cours décide de la pose.
      let yeux: Yeux = s.saut > 0 ? 'heureux' : 'ouverts';
      s.tourne = 0;
      const tr = s.tour;
      if (tr && s.t > tr.fin) {
        s.tour = null;
        s.dir = 1;
        s.dx = 0;
      } else if (tr) {
        const k = (s.t - tr.debut) / (tr.fin - tr.debut);
        switch (tr.id) {
          case 'assis':
            s.pose = 'assis';
            break;
          case 'patte':
            s.pose = k > 0.15 ? 'patte' : 'assis';
            yeux = 'heureux';
            break;
          case 'couche':
            s.pose = 'couche';
            break;
          case 'dodo':
            s.pose = 'couche';
            yeux = 'fermes';
            break;
          case 'beau':
            s.pose = 'leve';
            yeux = 'heureux';
            break;
          case 'kon':
            s.pose = 'assis';
            if (Math.floor(s.t / 400) % 2 && !s.emote) s.emote = { e: 'note', fin: s.t + 380 };
            break;
          case 'tourne':
            s.dir = Math.floor(s.t / 110) % 2 ? 1 : -1;
            s.pose = 'marche';
            break;
          case 'salto':
            s.tourne = Math.min(3, Math.floor(k * 4.4));
            s.pose = 'saut';
            break;
          case 'saut':
            s.pose = s.saut > 0 ? 'saut' : 'accroupi';
            yeux = 'heureux';
            break;
          case 'viens':
            s.dx = Math.round(Math.sin(k * Math.PI) * 6);
            s.pose = s.saut > 0 ? 'saut' : k < 0.5 ? 'galop1' : 'debout';
            yeux = 'heureux';
            break;
          case 'danse': {
            // Un pas à gauche, un pas à droite, un saut, un tour.
            const temps = Math.floor(s.t / 260) % 6;
            s.pose = (['marche', 'debout', 'leve', 'marche', 'debout', 'patte'] as Pose[])[temps];
            s.dir = temps < 3 ? 1 : -1;
            s.dx = temps < 3 ? -2 : 2;
            if (temps === 2 && s.saut <= 0) sauter(250, 4);
            if (Math.random() < dt / 260) s.grains.push(grainDe('notes', Math.round(largeur / 2 - 8), hauteur - 22));
            yeux = 'heureux';
            break;
          }
          case 'feu':
            s.pose = 'assis';
            s.feux = Math.min(5, Math.floor(k * 8));
            break;
          case 'henge':
            s.pose = 'assis';
            yeux = 'heureux';
            break;
          case 'ecoute':
            s.pose = 'assis';
            break;
          case 'perdu':
          case 'verrou':
            s.pose = 'assis';
            s.dir = Math.floor(s.t / 500) % 2 ? 1 : -1;
            break;
        }
      } else if (!calme && !ombre && s.t > s.poseFin) {
        const r = Math.random();
        s.pose = r < 0.35 ? 'assis' : r < 0.45 ? 'renifle' : 'debout';
        s.poseFin = s.t + 2000 + Math.random() * 3000;
        if (r > 0.9) sauter(450, 6);
      }
      ctx.clearRect(0, 0, c.width, c.height);
      const ox = Math.round(largeur / 2 - LARGEUR / 2) + (etape === 0 ? 1 : 3) + s.dx;
      const saut = s.saut > 0 ? Math.sin((1 - s.saut / s.sautMax) * Math.PI) * s.sautHaut : 0;
      const oy = hauteur - HAUTEUR - 2 - Math.round(saut);
      // L'ombre au sol.
      ctx.fillStyle = soir ? 'rgba(0,0,0,0.35)' : 'rgba(43,36,32,0.14)';
      ctx.fillRect(ox + 4, hauteur - 2, LARGEUR - 6, 1);
      // Les feux follets du tour 狐火 : ils tournent autour de lui.
      const feux = s.tour?.id === 'feu' ? s.feux : 0;
      const posFeux = Array.from({ length: feux }, (_, i) => {
        const a = s.t / 500 + (i * Math.PI * 2) / Math.max(1, feux);
        return { x: ox + LARGEUR / 2 + Math.cos(a) * 15, y: oy + 6 + Math.sin(a) * 4, devant: Math.sin(a) > 0 };
      });
      const feu = (f: { x: number; y: number }) => {
        ctx.fillStyle = '#8fd8ff';
        ctx.fillRect(Math.round(f.x) - 1, Math.round(f.y), 3, 1);
        ctx.fillRect(Math.round(f.x), Math.round(f.y) - 1, 1, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
      };
      posFeux.filter((f) => !f.devant).forEach(feu);
      dessinerRenard({
        ctx,
        ox,
        oy,
        dir: s.dir,
        t: immobile ? 0 : s.t,
        pose: ombre ? 'debout' : s.saut > 0 && !s.tour ? 'saut' : s.pose,
        etape,
        pelage: p,
        tenue,
        soir: !!soir,
        aura: ombre ? 0 : etape >= 6 ? 0.5 : s.tour?.id === 'feu' ? 0.6 : 0.08,
        yeux,
        oreilles: s.tour?.id === 'ecoute' ? 'dressees' : s.tour?.id === 'perdu' ? 'basses' : 'normales',
        tourne: s.tourne,
      });
      posFeux.filter((f) => f.devant).forEach(feu);
      if (ombre) {
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = soir ? '#4a4150' : '#cdbfa8';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.globalCompositeOperation = 'source-over';
        return;
      }
      if (!immobile && particule && Math.random() < (calme ? 0.02 : 0.06) * (dt / 16)) s.grains.push(grainDe(particule, ox + 2, oy + 4));
      for (const g of s.grains) {
        g.vie += dt;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
      }
      s.grains = s.grains.filter((g) => g.vie < g.max);
      for (const g of s.grains) dessinerGrain(ctx, g);
      s.fumees = s.fumees.filter((f) => s.t - f.debut < 560);
      for (const f of s.fumees) dessinerFumee(ctx, Math.round(f.x), Math.round(f.y), (s.t - f.debut) / 560, f.graine, !!soir);
      if (s.tour?.id === 'dodo') dessinerEmote(ctx, ox + 19, oy + 6, 'zz', s.t, !!soir);
      else if (s.emote && s.t < s.emote.fin) dessinerEmote(ctx, ox + (s.dir === 1 ? 16 : 3), oy - 9, s.emote.e, s.t, !!soir);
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
    sauter();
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
