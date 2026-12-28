// Le renard en vitrine : sur la page du rang, dans la garde-robe, en vignette. Il respire,
// s'assoit, sautille ; on peut le toucher. Verrouillé, il n'est qu'une ombre.
// Celui du 狐の間 obéit aux tours (芸) qu'on lui dit : il écoute l'événement « keiko-tour ».

import { useEffect, useRef } from 'preact/hooks';
import { sonRenard } from '../sons';
import { preparerBruits, sonner } from './bruits';
import { preparer } from './planches';
import { Corps, type Yeux } from './corps';
import { dessinerRenard, repos, toileFine, type Boite, type Tableau } from './dessin';
import { dessinerEmote, dessinerFeu, dessinerFumee, dessinerGrain, dessinerOmbre, grainDe, vivreGrain, type Emote, type Grain } from './effets';
import { pelageDe, PELAGES, type Particule } from './garde-robe';
import { dessinerEntree, DUREE_ENTREE, extraire, poseEntree, type Entree } from './entrees';
import { jouerTechnique, secousse } from './jouer-technique';
import { DUREES, FOULEE, type Mouvement } from './squelette';
import { fondreBords } from './pinceaux';
import { TECHNIQUES } from './techniques';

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
  /** Taille d'un pixel du décor, en px CSS ; ceux du renard sont deux fois plus fins. */
  echelle?: number;
  /** Largeur et hauteur de la scène, en pixels du décor. */
  largeur?: number;
  hauteur?: number;
  /** Une ombre seulement (pas encore débloqué). */
  ombre?: boolean;
  /** Vignette : une pose, qui ne s'anime que lorsqu'on la touche (il y en a des dizaines dans la grille). */
  calme?: boolean;
  /** Fond sombre (couleurs du soir). */
  soir?: boolean;
  /** Change à chaque essai : il saute de joie. */
  essai?: number;
  /** Il obéit aux tours. */
  tours?: boolean;
  /** À chaque essai, l'objet arrive à sa façon, sur celui qu'il était avant. */
  entree?: Entree;
  /** Les deux couleurs de cette arrivée. */
  couleurs?: [string, string];
  /** La technique qu'il fait à chaque essai, et quand on le touche. */
  technique?: string | null;
  /** On le fait tourner du doigt, comme sur un plateau. */
  tournable?: boolean;
  class?: string;
}

interface Scene {
  m: Mouvement;
  ms: number;
  yeux?: Yeux;
  emote?: Emote;
  /** Un saut de cette hauteur ; `salto` : avec un tour complet. */
  haut?: number;
  salto?: boolean;
  dir?: 1 | -1;
  /** Il avance de tant de pixels, puis revient. */
  va?: number;
  f?: () => void;
}

interface Etat {
  corps: Corps;
  t: number;
  scene: null | (Scene & { debut: number });
  file: Scene[];
  /** La prochaine chose qu'il fera de lui-même. */
  prochaine: number;
  tour: null | { id: string; debut: number; fin: number };
  emote: null | { e: Emote; debut: number; fin: number };
  grains: Grain[];
  x: number;
  y: number;
  foulee: number;
  fumees: { x: number; y: number; debut: number; graine: number }[];
  henge: null | { pelage: string; fin: number };
  regard: null | { x: number; y: number; jusqua: number };
  tete: { x: number; y: number };
  technique: null | { id: string; debut: number };
  entree: null | (Entree & { debut: number; objet: ReturnType<typeof extraire> | undefined });
  /** Le plateau : l'angle, son élan, et depuis quand on l'a lâché. */
  tour3d: { a: number; v: number; tenu: boolean; lache: number };
  /** Tant qu'il y a quelque chose à voir dans une vignette. */
  eveil: number;
}

/** Les tours (芸), en scènes. */
const TOURS: Record<string, Scene[]> = {
  assis: [{ m: 'assis', ms: 2600, emote: 'note' }],
  saut: [
    { m: 'guette', ms: 260 },
    { m: 'saut', ms: 620, haut: 26, yeux: 'heureux' },
    { m: 'fier', ms: 900, yeux: 'heureux' },
  ],
  viens: [
    { m: 'galop', ms: 1300, va: 18, yeux: 'heureux' },
    { m: 'joue', ms: 900, yeux: 'heureux', emote: 'coeur' },
  ],
  dodo: [
    { m: 'baille', ms: 1300 },
    { m: 'dort', ms: 4600, yeux: 'fermes', emote: 'zz' },
    { m: 'etire', ms: 2300 },
  ],
  tourne: [
    { m: 'queue', ms: 1700 },
    { m: 'vertige', ms: 900, yeux: 'spirale' },
  ],
  patte: [{ m: 'patte', ms: 2600, yeux: 'heureux', emote: 'coeur' }],
  couche: [{ m: 'couche', ms: 3000 }],
  kon: [{ m: 'kon', ms: 1500, f: () => sonRenard('kon') }],
  beau: [{ m: 'leve', ms: 2600, yeux: 'heureux', emote: 'etoile' }],
  salto: [
    { m: 'guette', ms: 240 },
    { m: 'saut', ms: 760, haut: 34, salto: true, yeux: 'heureux' },
    { m: 'fier', ms: 1100, yeux: 'etoiles' },
  ],
  danse: [
    { m: 'danse', ms: 3600, yeux: 'heureux' },
    { m: 'salue', ms: 1700 },
  ],
  feu: [{ m: 'assis', ms: 3200, yeux: 'malins' }],
  henge: [{ m: 'fier', ms: 3400, yeux: 'heureux' }],
  joie: [
    { m: 'saut', ms: 520, haut: 16, yeux: 'heureux', emote: 'coeurs' },
    { m: 'danse', ms: 1080, yeux: 'heureux' },
  ],
  perdu: [{ m: 'pense', ms: 1700, emote: 'question' }],
  verrou: [{ m: 'non', ms: 620, emote: 'question' }],
  nom: [
    { m: 'saut', ms: 380, haut: 10, yeux: 'heureux', emote: 'exclam' },
    { m: 'ecoute', ms: 1000, yeux: 'etoiles' },
  ],
  ecoute: [{ m: 'ecoute', ms: 9000 }],
};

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
  entree,
  couleurs = ['#ffd23e', '#fff0b8'],
  technique,
  tournable,
  class: classe,
}: Props) {
  const toile = useRef<HTMLCanvasElement>(null);
  const etat = useRef<Etat | null>(null);
  etat.current ??= {
    corps: new Corps(),
    t: 0,
    scene: null,
    file: [],
    prochaine: 1800,
    tour: null,
    emote: null,
    grains: [],
    x: 0,
    y: 0,
    foulee: 0,
    fumees: [],
    henge: null,
    regard: null,
    tete: { x: largeur, y: hauteur },
    technique: null,
    entree: null,
    tour3d: { a: 0, v: 0, tenu: false, lache: -1e9 },
    eveil: 0,
  };
  const props = useRef({ pelage, tenue, particule, etape, ombre, calme, soir, echelle, couleurs });
  props.current = { pelage, tenue, particule, etape, ombre, calme, soir, echelle, couleurs };
  // Sa scène, sur sa propre grille : deux fois plus fine que celle du décor.
  const [L, H] = [largeur * 2, hauteur * 2];
  const SOL = H - 4;

  const eclat = (n: number, couleurs: string[], f = 1) => {
    const s = etat.current!;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2;
      s.grains.push({
        x: L / 2 + s.x,
        y: SOL - 18,
        vx: Math.cos(a) * 0.045 * f,
        vy: Math.sin(a) * 0.045 * f - 0.02,
        vie: 0,
        max: 800,
        c: couleurs[k % couleurs.length],
        forme: k % 3 ? 'point' : 'plus',
        poids: 0.00004,
      });
    }
  };
  const jouer = (...scenes: Scene[]) => {
    const s = etat.current!;
    s.scene = null;
    s.file = scenes;
    s.eveil = s.t + 1200 + scenes.reduce((n, x) => n + x.ms, 0);
  };

  /** Il fait sa technique. */
  const faire = (id: string) => {
    if (!TECHNIQUES[id]) return;
    const s = etat.current!;
    s.scene = s.emote = s.entree = null;
    s.file = [];
    s.technique = { id, debut: s.t };
    s.eveil = s.t + TECHNIQUES[id].duree + 800;
  };

  // Ce qu'il porte ou va jouer a peut-être ses images et ses sons : on les demande avant.
  useEffect(() => {
    for (const x of tenue) if (x.startsWith('o:')) void preparer(x);
    if (technique) (void preparer(`w:${technique}`), preparerBruits(technique));
  }, [technique, tenue.join()]);
  useEffect(() => {
    if (essai == null || essai === 0) return;
    const s = etat.current!;
    const calmeVoulu = matchMedia('(prefers-reduced-motion: reduce)').matches;
    s.scene = null;
    s.file = [];
    if (technique && !calmeVoulu) return faire(technique);
    if (entree && DUREE_ENTREE[entree.genre] && !calmeVoulu) {
      // Le temps que le cadre s'ouvre.
      s.entree = { ...entree, debut: s.t + 260, objet: undefined };
      return;
    }
    const p = pelageDe(props.current.pelage);
    jouer({ m: 'saut', ms: 600, haut: 16, yeux: 'heureux', emote: 'etoile' }, { m: 'fier', ms: 1500, yeux: 'heureux' });
    eclat(18, [p.c.Y, p.c.O, '#ffffff']);
  }, [essai]);

  // Les tours.
  useEffect(() => {
    if (!tours) return;
    const f = (ev: Event) => {
      const id = (ev as CustomEvent<string>).detail;
      const s = etat.current!;
      const p = pelageDe(props.current.pelage);
      if (id.startsWith('w:')) return faire(id.slice(2));
      const scenes = TOURS[id] ?? TOURS.perdu;
      jouer(...scenes);
      s.tour = { id, debut: s.t, fin: s.t + scenes.reduce((n, x) => n + x.ms, 0) };
      if (id === 'feu') eclat(14, ['#8fd8ff', '#ffffff', p.c.O]);
      if (id === 'henge') {
        s.fumees.push({ x: L / 2, y: SOL - 18, debut: s.t, graine: Math.random() * 100 });
        const autres = PELAGES.filter((x) => x.id !== props.current.pelage);
        s.henge = { pelage: autres[Math.floor(Math.random() * autres.length)].id, fin: s.t + 3000 };
      }
      if (id === 'joie') eclat(12, ['#ff8fa8', '#ffd36a', '#ffffff']);
    };
    addEventListener('keiko-tour', f);
    return () => removeEventListener('keiko-tour', f);
  }, [tours]);

  useEffect(() => {
    const c = toile.current!;
    const ctx = toileFine(c, L, H);
    const immobile = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let id = 0;
    let avant = performance.now();
    const s = etat.current!;
    let vue = '';
    // Il ne s'anime que visible à l'écran.
    let visible = true;
    const obs = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    obs.observe(c);

    /** Dans une petite scène, l'image prend du champ le temps de la technique, pour que tout y tienne. */
    const recul = (t: number, duree: number) => {
      const k = Math.min(1, H / 112, L / 158);
      const u = Math.max(0, Math.min(1, t / 260, (duree - t) / 260));
      return 1 - (1 - k) * u * u * (3 - 2 * u);
    };
    /** Seul, il s'occupe : jamais longtemps la même chose. */
    const sOccuper = () => {
      const r = Math.random();
      s.prochaine = s.t + 1600 + Math.random() * 2600;
      const n = (m: Mouvement, ms = DUREES[m] ?? 1800, yeux?: Yeux): Scene => ({ m, ms, yeux });
      if (r < 0.24) s.file = [n('assis', 3200)];
      else if (r < 0.36) s.file = [n('toilette')];
      else if (r < 0.46) s.file = [n('gratte')];
      else if (r < 0.55) s.file = [n('renifle', 1700)];
      else if (r < 0.63) s.file = [n('etire')];
      else if (r < 0.7) s.file = [n('baille')];
      else if (r < 0.78) s.file = [n('joue', 1000, 'heureux'), { m: 'saut', ms: 460, haut: 12, yeux: 'heureux' }];
      else if (r < 0.84) s.file = [n('queue', 1500), n('vertige', 800, 'spirale')];
      else if (r < 0.9) s.file = [n('dos', undefined, 'heureux')];
      else if (r < 0.95) s.file = [n('ebroue')];
    };

    const pas = (maintenant: number) => {
      if (!immobile) id = requestAnimationFrame(pas);
      const { tenue, etape, ombre, calme, soir, echelle } = props.current;
      // Les petites scènes se contentent de douze images par seconde.
      if (echelle <= 2 && maintenant - avant < 80 && !immobile) return;
      if (!immobile && maintenant - avant < repos()) return;
      const dt = Math.min(90, maintenant - avant);
      avant = maintenant;
      if (!visible && !immobile) return;
      s.t += dt;
      const fige = ombre || (calme && s.t > s.eveil);
      if (fige) {
        // Une pose, redessinée seulement si sa tenue change.
        const cle = [props.current.pelage, tenue.join(), etape, !!ombre, !!soir].join('|');
        if (cle === vue && !immobile) return;
        vue = cle;
      } else vue = '';
      if (s.henge && s.t > s.henge.fin) {
        s.fumees.push({ x: L / 2 + s.x, y: SOL - 18, debut: s.t, graine: Math.random() * 100 });
        s.henge = null;
      }
      const pelage = s.henge && s.t - (s.henge.fin - 3000) > 260 ? s.henge.pelage : props.current.pelage;
      const p = pelageDe(pelage);
      const particule = s.henge || props.current.particule === undefined ? p.particule : props.current.particule;

      if (s.tour && s.t > s.tour.fin) s.tour = null;
      if (s.scene && s.t > s.scene.debut + s.scene.ms) s.scene = null;
      if (!s.scene && s.file.length) {
        s.scene = { ...s.file.shift()!, debut: s.t };
        if (s.scene.emote) s.emote = { e: s.scene.emote, debut: s.t, fin: s.t + (s.scene.emote === 'zz' ? s.scene.ms : 1400) };
        s.scene.f?.();
        s.prochaine = s.t + s.scene.ms + 1200;
      }
      if (!s.scene && !calme && !immobile && s.t > s.prochaine) sOccuper();

      // Le plateau : il garde l'élan du doigt, puis revient de face.
      const p3 = s.tour3d;
      if (!p3.tenu) {
        p3.a += p3.v * dt;
        p3.v *= Math.exp(-dt / 420);
        if (s.t - p3.lache > 1500) {
          p3.a = Math.atan2(Math.sin(p3.a), Math.cos(p3.a)) * Math.exp(-dt / 260);
          p3.v = 0;
        }
      }

      // Une technique : tout l'air autour de lui y passe.
      if (s.technique) {
        const { id: tech, debut } = s.technique;
        const t = s.t - debut;
        ctx.clearRect(0, 0, L, H);
        ctx.save();
        const q = secousse(tech, t);
        if (q) ctx.translate(Math.round(Math.sin(s.t / 11) * q * 5) / 2, Math.round(Math.cos(s.t / 13) * q * 4) / 2);
        const b = jouerTechnique(
          ctx,
          s.corps,
          tech,
          t,
          { x: L / 2 + (etape > 1 ? 3 : 0), y: SOL, dir: 1, etape, dt, taille: recul(t, TECHNIQUES[tech].duree) },
          { pelage: p, tenue, soir: !!soir, fin: true },
        );
        ctx.restore();
        if (b) fondreBords(ctx, L, H, SOL);
        sonner(tech, t - dt, t);
        if (b) {
          s.tete = b.tete;
          return;
        }
        s.technique = null;
        s.prochaine = s.t + 2200;
      }

      const ent = s.entree;
      const te = ent ? Math.max(0, s.t - ent.debut) : 0;
      if (ent && te > DUREE_ENTREE[ent.genre]!) {
        s.entree = null;
        s.prochaine = s.t + 1500;
        s.emote = { e: 'etoile', debut: s.t, fin: s.t + 1200 };
      }
      const pe = s.entree ? poseEntree(s.entree.genre, te) : null;
      const sc: (Scene & { debut: number }) | null = pe ? { m: pe.m, yeux: pe.yeux, ms: 1e9, debut: s.t } : s.scene;
      const k = sc ? Math.min(1, (s.t - sc.debut) / sc.ms) : 0;
      const avantX = s.x;
      const avantY = s.y;
      s.x = pe?.va !== undefined ? pe.va : sc?.va ? Math.sin(k * Math.PI) * sc.va : s.x * Math.exp(-dt / 160);
      s.y = sc?.haut ? 4 * k * (1 - k) * sc.haut : 0;
      s.foulee += sc?.m === 'galop' ? (dt * 0.07) / FOULEE.galop : 0;
      if (s.regard && s.t > s.regard.jusqua) s.regard = null;
      const corps = s.corps;
      if (fige || immobile) corps.figer('assis', 700, etape, 1);
      else
        corps.avancer(
          dt,
          {
            mouvement: sc?.m ?? 'debout',
            allure: { foulee: s.foulee, elan: sc?.haut ? 1 - 2 * k : 0 },
            dir: pe?.va !== undefined ? (s.x >= avantX ? 1 : -1) : sc?.va && k > 0.5 ? -1 : (sc?.dir ?? 1),
            regard: s.regard ? { x: s.regard.x - s.tete.x, y: s.tete.y - s.regard.y } : null,
            dx: s.x - avantX,
            dy: s.y - avantY,
            bascule: sc?.salto ? Math.PI * 2 * (k - Math.sin(k * Math.PI * 2) / (Math.PI * 2)) : 0,
            roule: 0,
            yeux: sc?.yeux ?? 'ouverts',
          },
          etape,
        );

      corps.tourne = p3.a;

      ctx.clearRect(0, 0, L, H);
      const X = L / 2 + s.x + (etape > 1 ? 3 : 0);
      if (!ombre) dessinerOmbre(ctx, X, SOL, s.y, !!soir, sc?.m === 'dort' || sc?.m === 'couche' || sc?.m === 'dos' ? 1.15 : 1);
      // Les feux follets du tour 狐火 : ils tournent autour de lui.
      const kf = s.tour?.id === 'feu' ? (s.t - s.tour.debut) / (s.tour.fin - s.tour.debut) : 0;
      const nf = kf > 0 ? Math.min(6, Math.floor(kf * 10)) : 0;
      const feux = (devant: boolean) => {
        for (let i = 0; i < nf; i++) {
          const a = s.t / 480 + (i * Math.PI * 2) / nf;
          if (Math.sin(a) > 0 === devant)
            dessinerFeu(ctx, X + Math.cos(a) * 33, SOL - 22 + Math.sin(a) * 9, s.t, i * 7, 0.8 * Math.min(1, (1 - kf) * 6), false);
        }
      };
      feux(false);
      const tableau: Tableau = {
        pelage: p,
        tenue,
        soir: !!soir,
        fin: true,
        aura: ombre || calme ? 0 : etape >= 6 ? 0.5 : nf ? 0.6 : 0,
        ombre: ombre ? (soir ? '#4a4150' : '#cdbfa8') : undefined,
      };
      let b: Boite;
      if (s.entree) {
        const sans: Tableau = { ...tableau, pelage: pelageDe(s.entree.sans.pelage), tenue: s.entree.sans.tenue };
        if (s.entree.objet === undefined) s.entree.objet = s.entree.genre === 'a' ? extraire(corps, tableau, sans) : null;
        b = dessinerEntree(ctx, corps, s.entree.genre, te, X, SOL - s.y, tableau, sans, s.entree.objet, props.current.couleurs);
      } else b = dessinerRenard(ctx, corps, X, SOL - s.y, tableau);
      s.tete = b.tete;
      feux(true);
      if (ombre) return;
      if (!immobile && particule && (!s.entree || s.entree.genre === 't') && Math.random() < (s.entree ? 0.55 : 0.09) * (dt / 16))
        s.grains.push(grainDe(particule, X, SOL - 18));
      if (sc?.m === 'danse' && Math.random() < dt / 260) s.grains.push(grainDe('notes', X, SOL - 34));
      s.grains = s.grains.filter((g) => vivreGrain(g, dt));
      for (const g of s.grains) dessinerGrain(ctx, g);
      s.fumees = s.fumees.filter((f) => s.t - f.debut < 620);
      for (const f of s.fumees) dessinerFumee(ctx, f.x, f.y, (s.t - f.debut) / 620, f.graine, !!soir);
      if (s.emote && s.t < s.emote.fin) {
        const y = Math.max(11, Math.min(b.tete.y - 25, b.y + 6) - 8);
        if (s.emote.e === 'zz') dessinerEmote(ctx, b.tete.x + 8, b.tete.y - 20, 'zz', s.t, !!soir);
        else dessinerEmote(ctx, b.tete.x + 6, y, s.emote.e, s.t, !!soir, s.t - s.emote.debut, s.emote.fin - s.t);
      }
    };
    if (immobile) {
      pas(performance.now());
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

  /** Le doigt sur la scène, dans sa grille. */
  const ou = (e: PointerEvent) => {
    const r = toile.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * L, y: ((e.clientY - r.top) / r.height) * H };
  };
  const plateau = useRef<{ x: number; depart: number; tourne: boolean; t: number } | null>(null);
  const suivre = (e: PointerEvent) => {
    const d = plateau.current;
    if (d) {
      const s = etat.current!;
      if (Math.abs(e.clientX - d.depart) > 9) d.tourne = true;
      if (d.tourne) {
        const da = (e.clientX - d.x) * 0.022;
        const m = performance.now();
        s.tour3d.a += da;
        s.tour3d.v = da / Math.max(8, m - d.t);
        d.t = m;
      }
      d.x = e.clientX;
      if (d.tourne) return;
    }
    if (!ombre && !calme) etat.current!.regard = { ...ou(e), jusqua: etat.current!.t + 1000 };
  };
  const poser = (e: PointerEvent) => {
    if (!tournable) return toucher(e);
    toile.current!.setPointerCapture(e.pointerId);
    plateau.current = { x: e.clientX, depart: e.clientX, tourne: false, t: performance.now() };
    etat.current!.tour3d.tenu = true;
    etat.current!.tour3d.v = 0;
  };
  const lacher = (e: PointerEvent) => {
    const d = plateau.current;
    if (!d) return;
    plateau.current = null;
    const s = etat.current!;
    s.tour3d.tenu = false;
    s.tour3d.lache = s.t;
    s.tour3d.v = Math.max(-0.02, Math.min(0.02, s.tour3d.v));
    if (!d.tourne && e.type === 'pointerup') toucher(e);
  };
  const toucher = (e: PointerEvent) => {
    if (ombre) return;
    if (technique && !etat.current!.technique) return faire(technique);
    if (etat.current!.entree || etat.current!.technique) return;
    const s = etat.current!;
    const o = ou(e);
    suivre(e);
    const dx = o.x - s.tete.x;
    const dy = o.y - s.tete.y;
    if (Math.hypot(dx, dy) < 17) jouer({ m: 'calin', ms: 1300, yeux: 'heureux', emote: 'coeur' });
    else if (dx < -26) jouer({ m: 'queue', ms: 1300, emote: 'exclam' }, { m: 'vertige', ms: 800, yeux: 'spirale' });
    else if (dy > 8 && Math.random() < 0.5) jouer({ m: 'dos', ms: 2600, yeux: 'heureux', emote: 'coeurs' });
    else jouer({ m: 'saut', ms: 520, haut: 14, yeux: 'heureux', emote: 'note' });
  };

  return (
    <canvas
      ref={toile}
      class={`vitrine${tournable ? ' tournable' : ''}${classe ? ` ${classe}` : ''}`}
      width={L * 2}
      height={H * 2}
      style={{ width: `${largeur * echelle}px`, height: `${hauteur * echelle}px` }}
      onPointerDown={poser}
      onPointerMove={suivre}
      onPointerUp={lacher}
      onPointerCancel={lacher}
      aria-hidden="true"
    />
  );
}
