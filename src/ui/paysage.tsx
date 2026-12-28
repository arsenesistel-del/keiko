// Le paysage de la voie, en pixels et en volume (src/monde) : posé dans un cadre, il se peint du
// fond vers l'avant et se met à vivre. Sur l'accueil (`vif`), on le fait glisser du doigt et on
// touche ce qu'il y a dedans ; ailleurs, il est là en fond, ou fixe (les vignettes de la voie).

import { useEffect, useRef } from 'preact/hooks';
import { Accueil } from '../monde/accueil';
import { Ancien } from '../monde/ancien';
import { Monde, OEIL_DEDANS } from '../monde/monde';
import { toile as nouvelleToile } from '../monde/moteur';
import { direTouche, DUREE_ACCUEIL, DUREE_ENTREE, garderDedans, poserVif, prendreDedans, type Dedans, type PaysageVif } from '../monde/vif';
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

export function Paysage({ etape, maintenant = new Date(), ambiance, fixe, lent, vif, fete, forme, dedans, class: classe = '' }: PropsPaysage) {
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
    /** L'autre côté du portail, peint d'avance, et le renard qui y attend. */
    let rue: (Dedans & { accueil: Accueil; toile: HTMLCanvasElement; feter: boolean; net: number }) | null = null;
    let calmeDepuis = 0;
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
      rue?.monde.oublier();
      rue = null;
      const cle = `${etape}|${amb}|${heure}|${W}x${H}`;
      // On arrive de l'accueil : la rue est déjà peinte, on y est.
      const deja = dedans && !calme ? prendreDedans(cle) : null;
      if (deja) {
        ({ monde, vie } = deja);
        monde.regard = null;
        monde.cam = 0;
        vie.hotes = [];
        monde.acteurs = vie.acteurs();
        monde.peindre(c);
        return;
      }
      monde = new Monde(etape, m, amb, W, H, { fixe: calme, meteo, dedans });
      if (calme) {
        monde.peindre(c);
        return;
      }
      if (!vif) monde.k.course = 40;
      vie = new Vie(monde, lent || !vif);
      if (vif) {
        vie.fete = !!fete;
        ancien = new Ancien(vie, forme ?? 0);
        vivant = {
          vie,
          cadre,
          E,
          suivre: null,
          entrer: () =>
            new Promise((fini) => {
              preparerRue(false);
              addEventListener('pointerdown', abreger);
              marche = { fait: 0, cam: monde!.cam, fini };
            }),
        };
        poserVif(vivant);
      }
    };

    /** Peint d'avance ce qu'il y a derrière le portail. */
    const preparerRue = (doux: boolean) => {
      if (rue || !monde) return;
      const { w, h } = monde.k;
      const m2 = new Monde(etape, m, amb, w, h, { meteo, dedans: true, doux });
      const v2 = new Vie(m2, true);
      rue = {
        cle: `${etape}|${amb}|${heure}|${w}x${h}`,
        monde: m2,
        vie: v2,
        accueil: new Accueil(v2, forme ?? 0),
        toile: nouvelleToile(w, h),
        feter: false,
        net: 0,
      };
    };
    const abreger = () => marche && (marche.fait = Math.max(marche.fait, DUREE_ENTREE + DUREE_ACCUEIL - 60));
    /** Un pas de plus vers la rue. Vrai quand on y est et que le renard a salué. */
    const avancer = (dt: number) => {
      if (!marche || !monde || !vie || !rue) return true;
      // Une image en retard ne fait pas sauter le portail : on avance d'un pas mesuré.
      marche.fait += Math.min(60, dt);
      const q = Math.min(1, marche.fait / DUREE_ENTREE);
      const doux = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
      const { X, d } = monde.lieu.entree;
      const [k, k2] = [monde.k, rue.monde.k];
      const avance = d * doux(q);
      // On baisse la tête en approchant : on passe sous le linteau, pas par-dessus.
      const bas = doux(q * 1.55);
      const horizon = k.horizon + (k2.horizon - k.horizon) * bas;
      const haut = (k.sol - k.horizon) / k.u;
      const oeil = haut + (OEIL_DEDANS - haut) * bas;
      monde.cam = marche.cam + (X - marche.cam) * doux(q * 1.6);
      monde.regard = { avance, horizon, oeil };
      vie.vivre(dt);
      monde.acteurs = vie.acteurs();
      const r = rue.monde;
      // On a appuyé avant que la rue soit prête : elle finit de se peindre en chemin.
      if (r.pret < 1) r.achever(q > 0.6 ? Infinity : 10);
      if (r.pret === 1) rue.net = q >= 0.95 ? 1 : Math.min(1, rue.net + dt / 260);
      r.cam = monde.cam - X;
      r.regard = q < 1 ? { avance: avance - d, horizon, oeil } : null;
      if (q > 0.8 && !rue.feter) {
        rue.feter = true;
        rue.accueil.feter();
      }
      rue.vie.vivre(dt);
      rue.accueil.vivre(dt);
      r.acteurs = [...rue.vie.acteurs(), ...rue.vie.hotes];
      // La rue peinte de près prend la place de la rue vue de loin ; le portail reste devant.
      const net = doux(rue.net);
      if (net < 1) monde.peindre(c);
      if (!net) return false;
      const c2 = rue.toile.getContext('2d')!;
      c2.clearRect(0, 0, k.w, k.h);
      r.peindre(c2);
      if (net < 1 || q < 1) {
        if (net >= 1) monde.peindreSolSeul(c);
        c.globalAlpha = net;
        c.drawImage(rue.toile, 0, 0);
        c.globalAlpha = 1;
        monde.peindreChoses(c, 1 / (d + 0.45));
      } else c.drawImage(rue.toile, 0, 0);
      return marche.fait >= DUREE_ENTREE + DUREE_ACCUEIL;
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
          // Il suit le renard du regard.
          const vers = vivant?.suivre;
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

    const rythme = lent ? 90 : vif ? 30 : 48;
    const boucle = (t: number) => {
      id = vu && !document.hidden ? requestAnimationFrame(boucle) : 0;
      if (t - avant < (marche ? 12 : rythme) || !monde || !vie) return;
      const dt = Math.min(80, t - avant);
      avant = t;
      if (marche) {
        if (avancer(dt)) {
          // La rue passe à la leçon ; cette image reste jusqu'à ce qu'elle soit là.
          if (rue) garderDedans(rue);
          rue = null;
          marche.fini();
          marche = null;
          cancelAnimationFrame(id);
          id = 0;
          vu = false;
        }
        return;
      }
      regarder(dt, t);
      vie.vivre(dt);
      ancien?.vivre(dt);
      monde.acteurs = [...vie.acteurs(), ...vie.hotes];
      monde.peindre(c);
      // L'accueil est posé : on prépare tranquillement ce qu'il y a derrière le portail.
      if (vif && !rue && monde.pret === 1 && (calmeDepuis += dt) > 500) preparerRue(true);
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
      rue?.monde.oublier();
      removeEventListener('pointerdown', abreger);
      if (vivant) poserVif(null, vivant);
      marche?.fini();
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

  return (
    <div ref={boite} class={`paysage ${classe}`} aria-hidden="true">
      <canvas ref={toile} />
    </div>
  );
}
