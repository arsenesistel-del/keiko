// Le paysage de la voie, en pixels et en volume (src/monde) : posé dans un cadre, il se peint du
// fond vers l'avant et se met à vivre. Sur l'accueil (`vif`), on le fait glisser du doigt et on
// touche ce qu'il y a dedans ; ailleurs, il est là en fond, ou fixe (les vignettes de la voie).

import type { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { Ancien } from '../monde/ancien';
import { Monde, type Lampions } from '../monde/monde';
import { direTouche, DUREE_ENTREE, garderSeuil, poserVif, prendreSeuil, type PaysageVif } from '../monde/vif';
import { Vie } from '../monde/vie';
import { ambianceA, cleJour, type Ambiance } from '../temps';

export interface PropsPaysage {
  /** 1 à 5, une étape de la voie. */
  etape: number;
  maintenant?: Date;
  ambiance?: Ambiance;
  /** Fixe : peint une fois, sans rien qui bouge (les vignettes). */
  fixe?: boolean;
  /** Au loin, derrière une leçon : moins d'images et moins de choses, pour ménager la batterie. */
  lent?: boolean;
  /** On peut le faire glisser et jouer avec ; le renard y descend. */
  vif?: boolean;
  /** La leçon est faite : le soir, quelques feux d'artifice. */
  fete?: boolean;
  /** La vraie forme du renard : une plus ancienne peut vivre au loin. */
  forme?: number;
  /** Vu de l'autre côté du portail : là où se passe la leçon. */
  dedans?: boolean;
  /** Anki et la Saga, deux lanternes de rue : allumées ou non, et le bouton posé sur chacune. */
  lampions?: Lampions;
  boutons?: Record<keyof Lampions, RefObject<HTMLElement | null>>;
  class?: string;
}

/** ?heure=17.5 et ?saison=printemps, pour les captures. */
function momentForce(m: Date): Date {
  const p = new URLSearchParams(location.search);
  const h = p.get('heure');
  const mois = { hiver: 0, printemps: 3, ete: 6, automne: 10 }[p.get('saison') ?? ''];
  if (h == null && mois == null) return m;
  const d = new Date(m);
  if (mois != null) d.setMonth(mois, 14);
  if (h != null) d.setHours(Math.floor(Number(h)), (Number(h) % 1) * 60);
  return d;
}

/** Un pixel du décor, le même que celui du renard. */
const grain = () => {
  const d = devicePixelRatio || 1;
  return Math.max(1, Math.round(1.5 * d)) / d;
};

export function Paysage({
  etape,
  maintenant = new Date(),
  ambiance,
  fixe,
  lent,
  vif,
  fete,
  forme,
  dedans,
  lampions,
  boutons,
  class: classe = '',
}: PropsPaysage) {
  const ici = useRef<{ monde: Monde; vie: Vie | null; montrer(): void } | null>(null);
  const allumes = useRef(lampions);
  allumes.current = lampions;
  const boite = useRef<HTMLDivElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const m = momentForce(maintenant);
  const amb = ambiance ?? (document.documentElement.dataset.ambiance as Ambiance | undefined) ?? ambianceA(m);
  const heure = `${cleJour(m)}|${m.getHours()}`;

  useEffect(() => {
    const cadre = boite.current;
    const cv = toile.current;
    const c = cv?.getContext('2d');
    if (!cadre || !cv || !c) return;
    const calme = fixe || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const meteo = new URLSearchParams(location.search).get('meteo');
    let monde: Monde | null = null;
    let vie: Vie | null = null;
    let ancien: Ancien | null = null;
    let vivant: PaysageVif | null = null;
    // Pendant l'entrée : le temps déjà passé, et d'où on est parti.
    let marche: { fait: number; cam: number; fini: () => void } | null = null;
    const seuil = dedans ? prendreSeuil() : null;
    let fondu = 1;
    let pied: number | undefined;
    let E = 1;
    let finesse = 1;
    let id = 0;
    let vu = true;
    let avant = 0;
    let depart: ReturnType<typeof setTimeout> | undefined;

    const mesurer = () => {
      const w = cadre.clientWidth;
      const h = cadre.clientHeight;
      if (!w || !h) return;
      E = grain();
      const [W, H] = [Math.ceil(w / E), Math.ceil(h / E)];
      // La barre d'adresse du téléphone qui se replie ne vaut pas de tout repeindre.
      if (monde && monde.k.w === W && Math.abs(monde.k.h - H) < 3) return;
      monde?.oublier();
      // Là où le renard se promène, la toile est deux fois plus fine : lui aussi (voir dessin.ts).
      finesse = vif ? 2 : 1;
      cv.width = W * finesse;
      cv.height = H * finesse;
      c.scale(finesse, finesse);
      cv.style.width = `${W * E}px`;
      cv.style.height = `${H * E}px`;
      c.imageSmoothingEnabled = false;
      const b = boutons && document.querySelector('.scene-accueil .lancer')?.getBoundingClientRect();
      pied = b ? (b.top + scrollY - cadre.getBoundingClientRect().top - 2) / E : undefined;
      monde = new Monde(etape, m, amb, W, H, { fixe: calme, meteo, dedans, lampions: allumes.current, pied });
      ici.current = { monde, vie: null, montrer: () => (monde!.peindre(c), placer()) };
      if (calme) {
        monde.peindre(c);
        placer();
        return;
      }
      if (!vif) monde.k.course = 40;
      vie = new Vie(monde, lent || !vif);
      ici.current.vie = vie;
      if (vif) {
        vie.fete = !!fete;
        ancien = new Ancien(vie, forme ?? 0);
        vivant = {
          vie,
          cadre,
          E,
          suivre: null,
          entrer: () => new Promise((fini) => (marche = { fait: 0, cam: monde!.cam, fini })),
        };
        poserVif(vivant);
      }
    };

    /** Les boutons d'Anki et de la Saga suivent leur lanterne ; sur un petit écran, l'enseigne reste au-dessus de « Commencer ». */
    const placer = () => {
      if (!boutons || !monde) return;
      for (const id of ['anki', 'saga'] as const) {
        const [o, b] = [monde.objet(id), boutons[id].current];
        if (!o || !b) continue;
        const p = monde.projette(o.X, o.f);
        const place = `translate(${Math.round(p.x * E)}px, ${Math.round(Math.min(p.y, pied ?? p.y) * E)}px)`;
        if (b.dataset.place !== place) b.style.transform = b.dataset.place = place;
      }
    };

    // ——— Le regard : glissé du doigt, avec de l'élan ; sinon il se balance à peine ———
    let elan = 0;
    let balance = 0;
    let penche = 0;
    let doigt: { x: number; y: number; x0: number; y0: number; t: number; id: number; glisse: boolean } | null = null;
    let laisse = -1e9;
    const regarder = (dt: number, t: number) => {
      if (!monde) return;
      const k = monde.k;
      if (!doigt?.glisse) {
        monde.cam += elan * dt;
        elan *= Math.pow(0.9955, dt);
        if (Math.abs(elan) < 0.002) elan = 0;
        if (vif && t - laisse > 3500) {
          // Il suit le renard du regard ; avec Anki et la Saga, jamais au point de les perdre de vue.
          const vers = lampionsLa ? Math.max(-34, Math.min(34, vivant?.suivre ?? 0)) : vivant?.suivre;
          if (vers != null) monde.cam += (vers - monde.cam) * (1 - Math.exp(-dt / 1500));
        }
      }
      const b = Math.sin(t / 5200) * (vif ? 5 : 16) + penche;
      monde.cam += b - balance;
      balance = b;
      const max = k.course;
      if (monde.cam > max || monde.cam < -max) {
        monde.cam = Math.max(-max, Math.min(max, monde.cam));
        elan = 0;
      }
    };
    const down = (e: PointerEvent) => {
      doigt = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), id: e.pointerId, glisse: false };
      elan = 0;
    };
    const move = (e: PointerEvent) => {
      if (!doigt || e.pointerId !== doigt.id || !monde) return;
      if (!doigt.glisse && Math.abs(e.clientX - doigt.x0) > 8 && Math.abs(e.clientX - doigt.x0) > Math.abs(e.clientY - doigt.y0)) {
        doigt.glisse = true;
        cadre.setPointerCapture(e.pointerId);
      }
      if (doigt.glisse) {
        // Ce qu'on tient sous le doigt (à mi-profondeur) suit le doigt.
        const d = -(e.clientX - doigt.x) / E / monde.k.u / 0.62;
        const n = performance.now();
        monde.cam += d;
        elan = elan * 0.6 + (d / Math.max(8, n - doigt.t)) * 0.4;
        doigt.t = n;
        laisse = n;
      }
      doigt.x = e.clientX;
      doigt.y = e.clientY;
    };
    const up = (e: PointerEvent) => {
      const d = doigt;
      doigt = null;
      if (!d || d.glisse || !vie || Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 10) return;
      const r = cv.getBoundingClientRect();
      const k = (r.width / cv.width) * finesse;
      direTouche(vie.toucher((e.clientX - r.left) / k, (e.clientY - r.top) / k));
    };
    const annule = () => (doigt = null);
    // Incliner le téléphone décale un peu le regard : on sent la profondeur.
    let repos: number | null = null;
    const incline = (e: DeviceOrientationEvent) => {
      if (e.gamma == null) return;
      repos = repos === null ? e.gamma : repos + (e.gamma - repos) * 0.02;
      penche += (Math.max(-26, Math.min(26, (e.gamma - repos) * 1.7)) - penche) * 0.15;
    };
    if (vif && !calme) {
      cadre.addEventListener('pointerdown', down);
      cadre.addEventListener('pointermove', move);
      cadre.addEventListener('pointerup', up);
      cadre.addEventListener('pointercancel', annule);
      addEventListener('deviceorientation', incline);
    }

    const lampionsLa = !!boutons;
    const rythme = lent ? 90 : vif ? 30 : 48;
    const boucle = (t: number) => {
      id = vu && !document.hidden ? requestAnimationFrame(boucle) : 0;
      if (t - avant < (marche ? 12 : rythme) || !monde || !vie) return;
      const dt = Math.min(80, t - avant);
      avant = t;
      if (marche) {
        // Une image en retard ne fait pas sauter le portail : on avance d'un pas mesuré.
        marche.fait += Math.min(60, dt);
        const q = Math.min(1, marche.fait / DUREE_ENTREE);
        const { X, d } = monde.lieu.entree;
        monde.avance = d * (q < 0.5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q));
        monde.cam = marche.cam + (X - marche.cam) * Math.min(1, q * 1.7) ** 0.8;
        if (q >= 1) {
          monde.peindre(c);
          garderSeuil(cv);
          marche.fini();
          // On garde cette image jusqu'à ce que la leçon soit là.
          cancelAnimationFrame(id);
          id = 0;
          monde.avance = 0;
          marche = null;
          return;
        }
      } else regarder(dt, t);
      vie.vivre(dt);
      ancien?.vivre(dt);
      monde.acteurs = [...vie.acteurs(), ...vie.hotes];
      monde.peindre(c);
      placer();
      if (seuil && fondu > 0) {
        // Le paysage de la leçon se peint sous la dernière image de l'entrée, puis elle s'efface.
        if (monde.pret === 1) fondu -= dt / 500;
        c.globalAlpha = Math.max(0, fondu);
        c.drawImage(seuil, 0, 0, monde.k.w, monde.k.h);
        c.globalAlpha = 1;
      }
    };
    const relancer = () => {
      if (!calme && !id && vu && !document.hidden) id = requestAnimationFrame(boucle);
    };

    // Les vignettes se peignent l'une après l'autre, sans bloquer l'arrivée de l'écran.
    if (fixe) depart = setTimeout(mesurer, 60 + etape * 45);
    else mesurer();
    const ro = new ResizeObserver(() => monde && mesurer());
    ro.observe(cadre);
    const io = new IntersectionObserver(([e]) => {
      vu = e.isIntersecting;
      relancer();
    });
    io.observe(cadre);
    document.addEventListener('visibilitychange', relancer);
    relancer();
    return () => {
      clearTimeout(depart);
      cancelAnimationFrame(id);
      monde?.oublier();
      if (vivant) poserVif(null, vivant);
      marche?.fini();
      ici.current = null;
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', relancer);
      cadre.removeEventListener('pointerdown', down);
      cadre.removeEventListener('pointermove', move);
      cadre.removeEventListener('pointerup', up);
      cadre.removeEventListener('pointercancel', annule);
      removeEventListener('deviceorientation', incline);
    };
  }, [etape, amb, heure, fixe, vif, fete, forme, dedans]);

  // Une lanterne s'allume ou s'éteint : elle seule est repeinte.
  useEffect(() => {
    const p = ici.current;
    if (!p || !lampions) return;
    for (const id of ['anki', 'saga'] as const) {
      const o = p.monde.allumer(id, lampions[id]);
      if (o && lampions[id]) p.vie?.etincelles(o.X, o.f, 66, ['#ffe2a0', '#ffb347', '#ff8a3c'], 22);
      if (o && !p.vie) p.montrer();
    }
  }, [lampions?.anki, lampions?.saga]);

  return (
    <div ref={boite} class={`paysage ${classe}`} aria-hidden="true">
      <canvas ref={toile} />
    </div>
  );
}
