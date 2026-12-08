// Le compagnon : un esprit renard en pixel art (狐), dessiné à la main pixel par pixel sur un
// canvas. Il naît étincelle (狐火), devient renardeau, puis gagne des queues avec le rang
// jusqu'aux neuf queues (九尾), avec flammes, feux follets et aura : la montée en puissance.
//
// - « balade » : il se promène sur une bande (au-dessus du 稽古 sur l'accueil, au-dessus de la
//   réponse pendant la séance), saute quand c'est juste, s'enflamme avec la série, dort tant que
//   rien n'est fait dans la journée.
// - « vitrine » : en grand sur la page du rang.
// Rien ne bouge avec « réduire les animations » : une seule image.

import { useEffect, useRef } from 'preact/hooks';
import { etapeDe, rangDe, RANGS, ETAPES, type Rang } from '../rang';

const CLE = 'keiko.compagnon';
export const compagnonActif = () => localStorage.getItem(CLE) !== 'non';
export const reglerCompagnon = (oui: boolean) => localStorage.setItem(CLE, oui ? 'oui' : 'non');

/** Ce qui arrive pendant la séance : le compagnon réagit. */
export type Signal = 'juste' | 'faux' | 'palier' | 'rang';
export const signaler = (s: Signal) => dispatchEvent(new CustomEvent<Signal>('keiko-compagnon', { detail: s }));

export const FORMES: { ja: string; nom: string; dit: string }[] = [
  { ja: '狐火', nom: 'Kitsunebi', dit: 'Une étincelle. Elle attend de prendre forme.' },
  { ja: '子狐', nom: 'Kogitsune', dit: 'Le renardeau : une queue, des yeux d’or.' },
  { ja: '二尾', nom: 'Nibi', dit: 'Deux queues, les marques vermillon apparaissent.' },
  { ja: '三尾', nom: 'Sanbi', dit: 'Trois queues, et leurs pointes brûlent.' },
  { ja: '四尾', nom: 'Yonbi', dit: 'Quatre queues : un premier feu follet tourne autour de lui.' },
  { ja: '五尾', nom: 'Gobi', dit: 'Cinq queues, marques d’or.' },
  { ja: '七尾', nom: 'Nanabi', dit: 'Sept queues, l’aura ne s’éteint plus.' },
  { ja: '九尾', nom: 'Kyūbi', dit: 'Neuf queues, pelage blanc et or. La forme ultime.' },
];
const QUEUES = [0, 1, 2, 3, 4, 5, 7, 9];

/** La forme suivante et le rang qui l'apporte. */
export function formeSuivante(r: Rang): { forme: (typeof FORMES)[number]; rang: Rang } | null {
  const e = etapeDe(r);
  if (e + 1 >= ETAPES.length) return null;
  return { forme: FORMES[e + 1], rang: RANGS[ETAPES[e + 1]] };
}

// ——— Les sprites (tournés vers la droite) ———
// B pelage, D ombre, W blanc, R vermillon, E œil, N truffe, M marque (vermillon puis or).
const TETE = [
  '...............B...B..',
  '..............BR..BR..',
  '..............BBBBBB..',
  '.............BBBBBBBB.',
  '.............BBBBEBBBB',
  '.............BBBBBWWWN',
  '..............WWWWWW..',
  '....BBBBBBBBBBWWWWW...',
  '...BBBBMMBBBBBBWWWW...',
  '...BBBBBMMBBBBBBWW....',
  '...BBBBBBBBBBBBBB.....',
  '....BBBBBBBBBBBBB.....',
];
const DEBOUT = [...TETE, '....BB.BB.....BB.BB...', '....BB.BB.....BB.BB...', '....BB.BB.....BB.BB...', '....DD.DD.....DD.DD...'];
const MARCHE = [...TETE, '....BB.BB.....BB.BB...', '...BB...BB...BB...BB..', '..BB.....BB.BB.....BB.', '..DD.....DD.DD.....DD.'];
const SAUT = [...TETE, '...BBB.......BBBB.....', '..BB..........BB......', '.DD..........DD.......', '......................'];
const COUCHE = [
  ...Array.from({ length: 8 }, () => '......................'),
  '...............B...B..',
  '..............BR..BR..',
  '..............BBBBBB..',
  '....BBBBBBBBBBBBDDBBB.',
  '...BBBBMMBBBBBBBBBWWN.',
  '...BBBBBMMBBBBBBBWWW..',
  '...BBBBBBBBBBBBBBBB...',
  '....DDDDBBBBBBDDDD....',
];
const FLAMME = [
  '....R....',
  '...RR....',
  '...RRR.R.',
  '..RROORR.',
  '..ROOOOR.',
  '.RROYYORR',
  '.ROYEYEOR',
  '.ROYYYYOR',
  '.RROYYORR',
  '..RROORR.',
  '...RRRR..',
];
const L = DEBOUT[0].length;
const H = DEBOUT.length;
/** Où la queue s'attache (dans le sprite). */
const ATTACHE = { x: 4, y: 8 };

type Palette = Record<string, string>;
function palette(etape: number, soir: boolean): Palette {
  const blanc = etape >= 7;
  const p: Palette = soir
    ? { B: '#efe2c8', D: '#b9a88f', W: '#ffffff', R: '#e0583c', E: '#c8452a', N: '#2b2420', M: '#e0583c', O: '#f08a3c', Y: '#ffd36a' }
    : { B: '#2b2420', D: '#120e0b', W: '#fffaf0', R: '#d0452b', E: '#f3c34a', N: '#120e0b', M: '#d0452b', O: '#f08a3c', Y: '#ffd36a' };
  if (etape < 2) p.M = p.B;
  if (etape >= 5) p.M = '#e5b24a';
  if (blanc) Object.assign(p, { B: '#fbf3e2', D: '#d9c49b', W: '#ffffff', E: '#d0452b', M: '#e5b24a', N: '#2b2420' });
  return p;
}

interface Etincelle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  vie: number;
  max: number;
  c: string;
}

interface Etat {
  x: number;
  dir: 1 | -1;
  cible: number;
  pause: number;
  saut: number; // temps restant du saut (ms)
  sautMax: number;
  hoche: number;
  joie: number; // élan après une réussite : il court
  particules: Etincelle[];
  t: number;
}

interface Props {
  force: number;
  mode: 'vitrine' | 'balade';
  /** Réponses justes d'affilée : l'aura monte avec la série. */
  serie?: number;
  /** Rien de fait aujourd'hui : il dort (sur l'accueil). */
  dort?: boolean;
  /** Taille d'un pixel en px CSS. */
  echelle?: number;
}

export function Compagnon({ force, mode, serie = 0, dort = false, echelle }: Props) {
  const toile = useRef<HTMLCanvasElement>(null);
  const boite = useRef<HTMLDivElement>(null);
  const rang = rangDe(force);
  // ?forme=N force la forme (pour les captures).
  const forcee = Number(new URLSearchParams(location.search).get('forme'));
  const etape = forcee >= 0 && forcee < FORMES.length && location.search.includes('forme=') ? forcee : etapeDe(rang);
  const props = useRef({ serie, dort, etape });
  props.current = { serie, dort, etape };

  useEffect(() => {
    const c = toile.current;
    const b = boite.current;
    if (!c || !b) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const immobile = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const e = echelle ?? (mode === 'vitrine' ? 5 : 3);
    const HT = mode === 'vitrine' ? 42 : 34;
    let W = 40;
    const taille = () => {
      W = mode === 'vitrine' ? 60 : Math.max(30, Math.floor(b.clientWidth / e));
      c.width = W;
      c.height = HT;
      c.style.width = `${W * e}px`;
      c.style.height = `${HT * e}px`;
    };
    taille();
    const ro = new ResizeObserver(taille);
    ro.observe(b);

    const s: Etat = {
      x: mode === 'vitrine' ? 0 : Math.random() * 0.6 + 0.1,
      dir: 1,
      cible: 0.5,
      pause: 800,
      saut: 0,
      sautMax: 600,
      hoche: 0,
      joie: 0,
      particules: [],
      t: 0,
    };

    const jaillir = (n: number, couleurs: string[], vitesse = 1) => {
      const cx = Math.round(s.x * (W - L)) + L / 2;
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2;
        const v = (0.04 + Math.random() * 0.05) * vitesse;
        s.particules.push({ x: cx, y: HT - 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.05, vie: 0, max: 500 + Math.random() * 500, c: couleurs[k % couleurs.length] });
      }
    };
    const surSignal = (ev: Event) => {
      const sig = (ev as CustomEvent<Signal>).detail;
      if (sig === 'juste') {
        s.saut = s.sautMax = 520;
        s.joie = 1600;
        jaillir(10, ['#ffd36a', '#d0452b', '#f08a3c']);
      } else if (sig === 'faux') {
        s.hoche = 500;
        s.pause = 1200;
      } else {
        s.saut = s.sautMax = 800;
        jaillir(sig === 'rang' ? 48 : 28, ['#ffd36a', '#e5b24a', '#d0452b', '#ffffff'], 1.6);
      }
    };
    addEventListener('keiko-compagnon', surSignal);

    const soir = () => document.documentElement.dataset.ambiance === 'soir' || !!b.closest('.rang-page');

    function dessiner() {
      const { serie, dort, etape } = props.current;
      const pal = palette(etape, soir());
      ctx!.clearRect(0, 0, W, HT);
      const px = new Map<number, string>();
      const mettre = (x: number, y: number, col: string) => {
        x = Math.round(x);
        y = Math.round(y);
        if (x < 0 || y < 0 || x >= W || y >= HT) return;
        px.set(y * W + x, col);
      };
      const endormi = dort && mode === 'balade';
      const enSaut = s.saut > 0 ? Math.sin((1 - s.saut / s.sautMax) * Math.PI) : 0;
      const dy = -Math.round(enSaut * (mode === 'vitrine' ? 6 : 9)) + (mode === 'vitrine' && !endormi ? Math.round(Math.sin(s.t / 600)) : 0);
      const dx = s.hoche > 0 ? Math.round(Math.sin(s.t / 40)) : 0;
      const ox = mode === 'vitrine' ? Math.round((W - L) / 2) + 4 : Math.round(s.x * (W - L));
      const oy = HT - H - 1 + dy;
      const vers = (x: number) => (s.dir === 1 ? x : L - 1 - x);

      if (etape === 0) {
        // 狐火 : une flamme qui vacille.
        const fw = FLAMME[0].length;
        const fx = mode === 'vitrine' ? Math.round((W - fw) / 2) : ox + 6;
        const fy = HT - FLAMME.length - 2 + dy + Math.round(Math.sin(s.t / 300));
        FLAMME.forEach((ligne, y) =>
          [...ligne].forEach((ch, x) => {
            if (ch === '.') return;
            if (y < 3 && Math.random() < 0.25) return;
            mettre(fx + x + (y < 4 && Math.sin(s.t / 120 + y) > 0.6 ? 1 : 0), fy + y, ch === 'E' ? pal.N : pal[ch] ?? pal.R);
          }),
        );
      } else {
        // Les queues, touffues, en éventail derrière lui, qui ondulent ; la pointe blanche, puis en flamme.
        const n = QUEUES[etape];
        const long = 8 + etape * 1.3;
        const ax = ox + vers(ATTACHE.x);
        const ay = oy + ATTACHE.y + (endormi ? 4 : 0);
        for (let q = 0; q < n; q++) {
          const base = endormi ? 4 + q * 5 : n === 1 ? 45 : 12 + (q * 118) / (n - 1);
          const theta = ((base + Math.sin(s.t / 520 + q * 0.9) * (endormi ? 2 : 6)) * Math.PI) / 180;
          const ux = -s.dir * Math.cos(theta);
          const uy = -Math.sin(theta);
          const bord = q % 2 ? pal.D : pal.B;
          const points: [number, number, number, string][] = [];
          for (let t = 0; t <= 1.001; t += 0.05) {
            const plie = Math.sin(t * Math.PI) * 2.4 + t * t * 2.2;
            const x = ax + ux * long * t - uy * plie * s.dir * 0.6;
            const y = ay + uy * long * t - Math.abs(ux) * plie * 0.6 - t * t * 1.5;
            const r = t > 0.92 ? 1 : 0.9 + 1.7 * Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.95), 0.7);
            const col = t > 0.72 ? (etape >= 3 ? (t > 0.88 ? pal.Y : pal.O) : pal.W) : pal.B;
            points.push([x, y, r, col]);
          }
          // Un liseré plus sombre sépare les queues qui se chevauchent.
          for (const [x, y, r] of points)
            for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j <= (r + 0.9) * (r + 0.9)) mettre(x + i, y + j, bord);
          for (const [x, y, r, col] of points)
            for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j <= r * r) mettre(x + i, y + j, col);
          // Les pointes de flamme vacillent.
          if (etape >= 3) {
            const [x, y] = points[points.length - 1];
            if (Math.sin(s.t / 90 + q * 2) > 0) mettre(x + ux * 1.5, y - 1.5, pal.Y);
          }
        }
        // Le corps.
        const sprite = endormi ? COUCHE : s.saut > 0 ? SAUT : s.pause <= 0 && mode === 'balade' && Math.floor(s.t / 140) % 2 ? MARCHE : DEBOUT;
        sprite.forEach((ligne, y) =>
          [...ligne].forEach((ch, x) => {
            if (ch === '.') return;
            let col = pal[ch] ?? pal.B;
            if (ch === 'E' && Math.floor(s.t / 3000) % 7 === 6 && s.t % 3000 < 160) col = pal.B; // il cligne
            mettre(ox + vers(x) + dx, oy + y, col);
          }),
        );
      }

      // L'aura : la série et le rang l'allument.
      const aura = (etape >= 6 ? 0.5 : 0) + Math.min(0.8, Math.max(0, serie - 1) * 0.18) + (s.joie > 0 ? 0.15 : 0);
      if (aura > 0 && !endormi) {
        const contours: [number, number][] = [];
        for (const k of px.keys()) {
          const x = k % W;
          const y = Math.floor(k / W);
          for (const [i, j] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ])
            if (!px.has((y + j) * W + x + i)) contours.push([x + i, y + j]);
        }
        for (const [x, y] of contours)
          if (Math.random() < aura * 0.55) {
            ctx!.fillStyle = Math.random() < 0.5 ? 'rgba(240,138,60,0.55)' : 'rgba(255,211,106,0.5)';
            ctx!.fillRect(x, y - (Math.random() < 0.3 ? 1 : 0), 1, 1);
          }
      }

      // Les feux follets qui tournent autour (à partir de la quatrième queue).
      const orbes = etape >= 4 ? etape - 3 : 0;
      const derriere: [number, number][] = [];
      const devant: [number, number][] = [];
      for (let o = 0; o < orbes; o++) {
        const a = s.t / 900 + (o * Math.PI * 2) / orbes;
        const x = ox + L / 2 + Math.cos(a) * (L / 2 + 3);
        const y = oy + 6 + Math.sin(a) * 3 - 3;
        (Math.sin(a) < 0 ? derriere : devant).push([x, y]);
      }
      const orbe = ([x, y]: [number, number]) => {
        const X = Math.round(x);
        const Y = Math.round(y);
        ctx!.fillStyle = 'rgba(240,138,60,0.45)';
        for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx!.fillRect(X + i, Y + j, 1, 1);
        ctx!.fillStyle = 'rgba(255,211,106,0.6)';
        ctx!.fillRect(X, Y - 2, 1, 1);
        ctx!.fillStyle = '#fff3c4';
        ctx!.fillRect(X, Y, 1, 1);
      };
      derriere.forEach(orbe);
      for (const [k, col] of px) {
        ctx!.fillStyle = col;
        ctx!.fillRect(k % W, Math.floor(k / W), 1, 1);
      }
      devant.forEach(orbe);

      // Il dort : des « z » qui montent.
      if (endormi) {
        const zx = ox + vers(18);
        const phase = (s.t / 1400) % 1;
        ctx!.fillStyle = soir() ? 'rgba(239,226,200,0.8)' : 'rgba(43,36,32,0.6)';
        const z = (x: number, y: number) => {
          ctx!.fillRect(x, y, 3, 1);
          ctx!.fillRect(x + 1, y + 1, 1, 1);
          ctx!.fillRect(x, y + 2, 3, 1);
        };
        z(zx + Math.round(phase * 3), oy + 3 - Math.round(phase * 5));
      }

      // Les étincelles.
      for (const p of s.particules) {
        ctx!.globalAlpha = Math.max(0, 1 - p.vie / p.max);
        ctx!.fillStyle = p.c;
        ctx!.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      }
      ctx!.globalAlpha = 1;
    }

    let id = 0;
    let avant = performance.now();
    function pas(maintenant: number) {
      const dt = Math.min(64, maintenant - avant);
      avant = maintenant;
      s.t += dt;
      const { dort } = props.current;
      if (s.saut > 0) s.saut = Math.max(0, s.saut - dt);
      if (s.hoche > 0) s.hoche = Math.max(0, s.hoche - dt);
      if (s.joie > 0) s.joie = Math.max(0, s.joie - dt);
      if (mode === 'balade' && !(dort && mode === 'balade')) {
        if (s.pause > 0) s.pause -= dt;
        else {
          const v = (s.joie > 0 ? 0.00022 : 0.00008) * dt * (40 / W) * 3;
          const d = s.cible - s.x;
          if (Math.abs(d) < v * 2) {
            s.pause = s.joie > 0 ? 100 : 900 + Math.random() * 2600;
            s.cible = Math.random();
          } else {
            s.dir = d > 0 ? 1 : -1;
            s.x += Math.sign(d) * v;
          }
        }
      }
      for (const p of s.particules) {
        p.vie += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.00012 * dt;
      }
      s.particules = s.particules.filter((p) => p.vie < p.max);
      dessiner();
      id = requestAnimationFrame(pas);
    }
    if (immobile) dessiner();
    else id = requestAnimationFrame(pas);
    const visibilite = () => {
      cancelAnimationFrame(id);
      if (document.visibilityState === 'visible' && !immobile) {
        avant = performance.now();
        id = requestAnimationFrame(pas);
      }
    };
    document.addEventListener('visibilitychange', visibilite);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
      removeEventListener('keiko-compagnon', surSignal);
      document.removeEventListener('visibilitychange', visibilite);
    };
  }, [mode, echelle]);

  if (!compagnonActif()) return null;
  return (
    <div ref={boite} class={`compagnon ${mode}`} aria-hidden="true">
      <canvas ref={toile} />
    </div>
  );
}
