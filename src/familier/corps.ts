// Le corps du renard : du squelette (squelette.ts) aux volumes (rendu.ts). Un `Corps` garde ce qui
// a de l'inertie : la posture qui glisse vers la suivante, le demi-tour, les queues qui traînent,
// le regard, les paupières. `rendreRenard` le pose sur une grille, prêt à dessiner.

import { AU_COU } from './accroches';
import type { Pelage } from './garde-robe';
import { MOTIFS } from './motifs';
import { habiller } from './parure';
import { clarte, enfant, lacet, lueur, matiere, melange, roulis, Tampon, tangage, teinte, vers, type Peau, type Repere, type V3 } from './rendu';
import { RENARD, SILHOUETTES, type Silhouette } from './silhouettes';
import { CLES, posture, TRANSITION, type Allure, type Mouvement, type Posture } from './squelette';

export type Yeux = 'ouverts' | 'fermes' | 'heureux' | 'ronds' | 'etoiles' | 'coeurs' | 'tristes' | 'spirale' | 'malins';

/** Le nombre de queues de chaque forme (狐火, 子狐, 二尾 … 九尾). */
export const QUEUES = [0, 1, 2, 3, 4, 5, 7, 9];

/** La grille où il se dessine, et le point du sol sous lui. */
export const GRILLE = { l: 132, h: 124, cx: 66, cy: 98 };
/** La grille du dessin fin : deux fois plus de pixels dans chaque sens. */
export const GRILLE_FINE = { l: 280, h: 256, cx: 140, cy: 204 };

const { sin, cos, PI, max, min, abs } = Math;
const N = 8;
const PENTE = 0.16;

interface Queue {
  /** Les nœuds : position et vitesse, par rapport au corps, à l'écran. */
  p: Float32Array;
  v: Float32Array;
}

export interface Consigne {
  mouvement: Mouvement;
  allure?: Allure;
  /** Vers la droite (1) ou la gauche (-1). */
  dir: 1 | -1;
  /** Ce qu'il regarde, par rapport à sa tête, en pixels de la grille (x à droite, y vers le haut). */
  regard?: { x: number; y: number } | null;
  /** De combien il s'est déplacé depuis la dernière fois (pixels) : ses queues traînent derrière. */
  dx?: number;
  dy?: number;
  /** Tourne sur lui-même en l'air (radians). */
  bascule?: number;
  yeux?: Yeux;
  /** Balancement quand on le tient. */
  roule?: number;
}

export class Corps {
  s = 0;
  /** Depuis quand il fait ce mouvement. */
  t = 0;
  mouvement: Mouvement = 'debout';
  p: Posture = posture('debout', 0, 0);
  yeux: Yeux = 'ouverts';
  bascule = 0;
  roule = 0;
  private ecart = new Float32Array(CLES.length);
  private tau = 100;
  /** 0 : vers la droite, 1 : vers la gauche ; entre les deux il se tourne en passant face à nous. */
  cote = 0;
  regX = 0;
  regY = 0;
  private clin = 1800;
  private clinT = -1;
  paupiere = 1;
  queues: Queue[] = [];
  etape = 1;
  /** Plus petit pendant la leçon, pour laisser la place au texte. */
  taille = 1;
  /** La neige qui s'est posée sur lui (0 à 1). */
  neige = 0;
  /** Sa silhouette (姿) : le renard, ou une autre gagnée au ガチャ. */
  silhouette: Silhouette = RENARD;
  /** On le fait tourner sur lui-même, comme sur un plateau (radians). */
  tourne = 0;
  private neuf = true;

  /** Change de silhouette ; ses queues se replacent si elles n'ont plus la même forme. */
  prendre(s: Silhouette) {
    if (s === this.silhouette) return;
    const q = this.silhouette.queue;
    this.silhouette = s;
    if (q.long === s.queue.long && q.enroule === s.queue.enroule) return;
    this.neuf = true;
    this.balancer(0, 0, 0);
  }

  /** Le place net dans une posture, sans transition (vignettes, photo, essais). */
  figer(m: Mouvement, t: number, etape: number, dir: 1 | -1 = 1, allure?: Allure) {
    this.mouvement = m;
    this.t = t;
    this.s = t;
    this.cote = dir === 1 ? 0 : 1;
    this.ecart.fill(0);
    this.p = posture(m, t, this.s, allure);
    this.etape = etape;
    this.neuf = true;
    this.balancer(0, 0, 0);
    return this;
  }

  avancer(dt: number, c: Consigne, etape: number) {
    this.s += dt;
    if (etape !== this.etape) {
      this.etape = etape;
      this.neuf = true;
    }
    if (c.mouvement !== this.mouvement) {
      // Il part de là où il est : on garde l'écart avec la nouvelle posture, et il fond.
      const avant = this.p;
      this.mouvement = c.mouvement;
      this.t = 0;
      const cible = posture(c.mouvement, 0, this.s, c.allure);
      CLES.forEach((k, i) => {
        let e = avant[k] - cible[k];
        if (k === 'lacet') e = Math.atan2(sin(e), cos(e));
        this.ecart[i] = e;
      });
      this.tau = TRANSITION[c.mouvement] ?? 100;
    } else this.t += dt;
    const p = posture(this.mouvement, this.t, this.s, c.allure);
    const f = Math.exp(-dt / this.tau);
    CLES.forEach((k, i) => {
      this.ecart[i] *= f;
      p[k] += this.ecart[i];
    });
    // Le regard : la tête tourne vers ce qui l'intéresse, les pupilles arrivent les premières.
    const vise = c.regard ?? null;
    const gx = vise ? max(-1, min(1, vise.x / 60)) : 0;
    const gy = vise ? max(-1, min(1, vise.y / 60)) : 0;
    const g = 1 - Math.exp(-dt / 110);
    this.regX += (gx - this.regX) * g;
    this.regY += (gy - this.regY) * g;
    const sens = c.dir;
    const devant = this.regX * sens;
    // Vers l'avant : la tête se met de profil ; vers l'arrière : elle vient face à nous et au-delà.
    p.tl += devant > 0 ? -devant * 0.42 : -devant * 0.95;
    p.tt += this.regY * 0.42;
    this.p = p;
    this.yeux = c.yeux ?? 'ouverts';
    this.bascule = c.bascule ?? 0;
    this.roule += ((c.roule ?? 0) - this.roule) * (1 - Math.exp(-dt / 60));
    const but = c.dir === 1 ? 0 : 1;
    const pas = dt / (this.mouvement === 'galop' ? 130 : 210);
    this.cote += max(-pas, min(pas, but - this.cote));
    // Il cligne, parfois deux fois de suite.
    this.clin -= dt;
    if (this.clin <= 0) {
      this.clinT = 0;
      this.clin = Math.random() < 0.2 ? 260 : 1700 + Math.random() * 3600;
    }
    if (this.clinT >= 0) {
      this.clinT += dt;
      this.paupiere = this.clinT < 60 ? 1 - this.clinT / 60 : this.clinT < 90 ? 0 : this.clinT < 160 ? (this.clinT - 90) / 70 : 1;
      if (this.clinT >= 160) this.clinT = -1;
    }
    this.balancer(dt, c.dx ?? 0, c.dy ?? 0);
  }

  /** L'orientation du corps, demi-tour compris. */
  cap() {
    const k = this.cote * this.cote * (3 - 2 * this.cote);
    return this.p.lacet + k * (PI - 2 * this.p.lacet) + this.tourne;
  }

  /** Les queues : chaque nœud court après sa place, d'autant plus mollement qu'il est loin du corps. */
  private balancer(dt: number, dx: number, dy: number) {
    const n = QUEUES[this.etape];
    if (this.queues.length !== n) {
      this.queues = Array.from({ length: n }, () => ({ p: new Float32Array(N * 3), v: new Float32Array(N * 3) }));
      this.neuf = true;
    }
    const os = squelette(this);
    this.queues.forEach((q, i) => {
      const but = reposQueue(this, os, i, n);
      if (this.neuf || dt <= 0) {
        q.p.set(but);
        q.v.fill(0);
        return;
      }
      const seg = (longueurQueue(this.etape) * this.silhouette.queue.long * this.taille) / (N - 1);
      const pas = max(1, Math.ceil(dt / 12));
      const h = dt / pas / 1000;
      for (let e = 0; e < pas; e++)
        for (let k = 0; k < N; k++) {
          const u = k / (N - 1);
          const raide = 620 - 500 * u;
          const frein = 2 * Math.sqrt(raide) * 0.42;
          for (let a = 0; a < 3; a++) {
            const j = k * 3 + a;
            if (k === 0) {
              q.p[j] = but[j];
              q.v[j] = 0;
              continue;
            }
            if (e === 0) q.p[j] -= (a === 0 ? dx : a === 1 ? dy : 0) * 0.85 * u;
            q.v[j] += ((but[j] - q.p[j]) * raide - q.v[j] * frein) * h;
            q.p[j] += q.v[j] * h;
          }
        }
      // Elle ne s'étire pas.
      for (let k = 1; k < N; k++) {
        const [a, b] = [(k - 1) * 3, k * 3];
        const d = Math.hypot(q.p[b] - q.p[a], q.p[b + 1] - q.p[a + 1], q.p[b + 2] - q.p[a + 2]) || 1;
        const r = seg / d;
        for (let z = 0; z < 3; z++) q.p[b + z] = q.p[a + z] + (q.p[b + z] - q.p[a + z]) * r;
      }
    });
    this.neuf = false;
  }
}

const longueurQueue = (etape: number) => (etape <= 1 ? 20 : 22 + etape * 0.9);
/** Le renardeau est petit, avec une grosse tête ; il grandit avec ses formes. */
const taille = (etape: number) => (etape <= 1 ? 0.9 : min(1.02, 0.93 + etape * 0.014));
const tailleTete = (etape: number) => (etape <= 1 ? 1.34 : 1.26 - min(5, etape - 2) * 0.014);

interface Os {
  /** Le repère du corps (pattes comprises), et celui du tronc, qui peut rouler. */
  sol: Repere;
  tronc: Repere;
  /** Les points de l'échine, du bassin au poitrail, à l'écran. */
  echine: V3[];
  /** Les mêmes, dans le repère du tronc. */
  local: V3[];
  bassin: Repere;
  poitrail: Repere;
  tete: Repere;
  cou: V3;
  k: number;
  /** Ses quatre pattes, une fois posées : le bout, le genou, le repère du sol. */
  pattes: { bout: V3; genou: V3; rep: Repere; arriere: boolean; cote: 1 | -1; piece: number }[];
}

const HC = 13;
/** Place les os d'après la posture. */
export function squelette(c: Corps): Os {
  const p = c.p;
  const k = taille(c.etape) * c.taille;
  const cam: Repere = { o: [0, 0, 0], m: roulis(PENTE).map((v) => v * k) };
  const cap = c.cap();
  const pivot = HC;
  const sol = enfant(cam, [0, pivot, 0], lacet(cap), tangage(c.bascule + p.bascule));
  const roule = p.roule + c.roule;
  const gros = abs(roule) > 0.7;
  // Un petit roulis balance le tronc au-dessus de ses pattes ; un grand fait tourner tout le corps.
  const hr = gros ? p.by : 4;
  const tronc = enfant(sol, [0, hr - pivot, 0], roulis(roule));
  const local: V3[] = [];
  const echine: V3[] = [];
  const pas = 15 / 8;
  let [x, y, z] = [p.bx, p.by * p.ecrase - hr, 0];
  for (let i = 0; i <= 8; i++) {
    local.push([x, y, z]);
    echine.push(vers(tronc, x, y, z));
    const u = (i + 0.5) / 8;
    const tan = p.tang + p.arque * (1 - 2 * u) * 1.5;
    const lac = p.boucle * u * 1.6;
    x += pas * cos(tan) * cos(lac);
    y += pas * sin(tan) * p.ecrase;
    z += pas * cos(tan) * sin(lac);
  }
  const fin = local[8];
  const bassin = enfant(tronc, local[0], tangage(p.tang + p.arque));
  const poitrail = enfant(tronc, fin, lacet(p.boucle), tangage(p.tang - p.arque));
  const droit = enfant(tronc, fin, lacet(p.boucle));
  const kt = tailleTete(c.etape);
  const tete = enfant(droit, [p.tx, p.ty * p.ecrase, p.tz], lacet(p.tl), tangage(p.tt), roulis(p.tr));
  tete.m = tete.m.map((v) => v * kt);
  return { sol, tronc, echine, local, bassin, poitrail, tete, cou: vers(tete, -2.5, -4, 0), k, pattes: [] };
}

/** La place des nœuds de la queue `i` quand rien ne bouge. */
function reposQueue(c: Corps, os: Os, i: number, n: number): Float32Array {
  const p = c.p;
  const sortie = new Float32Array(N * 3);
  const f = n > 1 ? (i / (n - 1) - 0.5) * 2 : 0;
  // Beaucoup de queues : elles s'ouvrent en roue au lieu de s'enrouler toutes du même côté.
  const roue = n >= 3 && c.mouvement !== 'dort' ? min(1, (n - 1) / 4) : 0;
  const auSol = p.qh < 0.3 && p.qe > 0.4;
  const ouvre = n > 1 ? min(1.25, 0.34 + n * 0.11) : 0;
  const seg = (longueurQueue(c.etape) * c.silhouette.queue.long * c.taille) / (N - 1) / os.k;
  let [x, y, z] = [os.local[0][0] - 4.2 * cos(p.tang), os.local[0][1] + 0.6 - 4.2 * sin(p.tang) * 0.6, 0];
  const bat = sin(c.s * 0.0045 * p.qv + i * 0.7);
  for (let k = 0; k < N; k++) {
    const v = vers(os.tronc, x, y, z);
    sortie[k * 3] = v[0];
    sortie[k * 3 + 1] = v[1];
    sortie[k * 3 + 2] = v[2];
    const u = k / (N - 1);
    const haut =
      p.qh +
      (p.qc * u * u * 1.6 + c.silhouette.queue.enroule * u) * (1 - roue * 0.55) +
      (auSol ? roue * 1.05 : roue * 0.3) +
      (n > 1 ? f * (0.26 + roue * 0.6) : 0) +
      sin(c.s / 700 + i) * 0.05 * u;
    const lat = p.ql * (1 - roue * 0.7) + p.qe * u * 1.3 * (1 - roue) + f * ouvre + bat * p.qb * (0.4 + u * 1.5);
    x -= seg * cos(haut) * cos(lat);
    y += seg * sin(haut);
    z += seg * cos(haut) * sin(lat);
    // Assise ou couchée, elle repose par terre, elle n'y entre pas.
    const plancher = -(HC - 13) + 2.6 - 4;
    if (p.qh < 0.35 && p.qh > -0.1 && abs(p.roule) < 0.7 && y < plancher) y = plancher;
  }
  return sortie;
}

export interface Allures {
  pelage: Pelage;
  /** Les accessoires portés, plus ce qu'il transporte (rouleau, livre). */
  tenue: string[];
  soir: boolean;
}

/** Les matières du pelage du moment. */
export interface Matieres {
  B: Peau;
  corps: number;
  D: number;
  W: number;
  M: number;
  N: number;
  O: number;
  Y: number;
  /** La teinte la plus sombre, presque noire : les taches du panda, le dos de l'orque. */
  encre: number;
  iris: string;
  vivant: boolean;
}

function couleursDe(p: Pelage, soir: boolean, etape: number) {
  const c = { ...p.c, ...(soir ? p.soir : {}) };
  if (etape >= 5 && p.id === 'sumi') c.M = '#e5b24a';
  // Au 九尾, le Sumi devient blanc et or.
  if (etape >= 7 && p.id === 'sumi') Object.assign(c, { B: '#fbf3e2', D: '#d9c49b', W: '#ffffff', E: '#d0452b', M: '#e5b24a', N: '#2b2420' });
  return c;
}

/** Une petite sonde de hasard, toujours la même pour un même endroit. */
const grain = (x: number, y: number, z: number) => {
  const s = sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
};

/** Les pelages vivants : la matière du poil dépend de l'endroit et du temps. */
function poil(p: Pelage, c: Pelage['c'], t: number): Peau | null {
  const B = matiere(c.B, melange(c.B, c.D, 0.8));
  const eclat = (couleur: string) => lueur(couleur);
  switch (p.id) {
    case 'yozora': {
      // Un ciel profond : une lueur de voie lactée sur les flancs, des étoiles qui clignent.
      const lait = matiere(melange(c.B, '#6f7fd8', 0.45), c.B);
      const e = eclat('#ffffff');
      const o = eclat('#ffe9a8');
      return (x, y, z) => {
        const [i, j, k] = [Math.round(x / 1.7), Math.round(y / 1.7), Math.round(z / 2.4)];
        const g = grain(i, j, k);
        if (g > 0.945 && sin(t / 420 + g * 900) > -0.35) return g > 0.98 ? o : e;
        return sin(x * 0.33 + y * 0.42 + z * 0.2 + 0.8) > 0.72 ? lait : B;
      };
    }
    case 'homura': {
      const f = eclat(c.O);
      const v = matiere(melange(c.B, c.O, 0.5));
      return (x, y, z) => {
        const w = sin(x * 0.55 + sin(y * 0.5 - t / 170) * 1.6 + z * 0.3) + sin(y * 0.8 - t / 120);
        return w > 1.35 ? f : w > 0.8 ? v : B;
      };
    }
    case 'niji':
      return (x, y, z) => matiere(teinte(Math.round((t / 14 + x * 9 + y * 5 + z * 3) / 18) * 18, 0.78, 0.64));
    case 'umi': {
      const w = matiere(c.W);
      const m = matiere(c.M);
      return (x, y, z) => {
        const v = sin(x * 0.5 - t / 380 + sin(y * 0.7) * 0.9) + (y - 1) * 0.16 + sin(z * 0.6) * 0.3;
        return v > 1.62 ? w : v > 1.3 ? m : B;
      };
    }
    case 'ukiyo': {
      const f = matiere(c.D);
      const o = matiere(c.O);
      const w = matiere('#fffaf0');
      return (x, y, z) => {
        const v = sin(x * 0.55 - t / 520 + sin(y * 0.55 + z * 0.2) * 1.4);
        return y > 2.5 || v < 0.15 ? B : v > 0.82 ? w : v > 0.5 ? o : f;
      };
    }
    case 'kohaku': {
      const l = eclat('#ffd27a');
      const v = matiere('#f4bd5c');
      return (x, y, z) => {
        const w = sin(x * 0.3 + y * 0.42 + z * 0.25 + t / 900);
        return w > 0.93 ? l : w > 0.6 ? v : B;
      };
    }
    case 'tenko': {
      const l = eclat('#ffe9a0');
      return (x, y) => (sin(x * 0.28 - y * 0.35 - t / 420) > 0.965 ? l : B);
    }
    case 'raijin': {
      const l = eclat('#fff6a8');
      const n = Math.floor(t / 90);
      return (x, y, z) => (n % 17 < 2 && abs(((x + n * 7) % 13) - 6 + (Math.floor(y) % 3) - 1) < 0.7 && z > 0 ? l : B);
    }
    case 'kin': {
      const l = eclat('#fffbe0');
      return (x, y) => (abs(((x + y * 0.6 - t / 26 + 4000) % 74) - 4) < 1.3 ? l : B);
    }
    case 'hisui': {
      const v = matiere(melange(c.B, '#9fe8c0', 0.38));
      return (x, y, z) => (sin(x * 0.42 + sin(y * 0.7 + z * 0.4) * 1.7) > 0.86 ? v : B);
    }
    case 'kumo': {
      const v = matiere('#c6cfdb');
      return (x, y, z) => (sin(x * 0.36 + t / 1400) + sin(y * 0.6 + z * 0.4 + x * 0.12) > 1.25 ? v : B);
    }
  }
  return MOTIFS[p.id]?.(c, t, B) ?? null;
}

/** Le renard tel qu'on doit le dessiner, plus les points utiles autour de lui (à l'écran, sans la grille). */
export interface Rendu {
  tampon: Tampon;
  tete: V3;
  museau: V3;
  dos: V3;
  hauteur: number;
}

const EN_L_AIR = new Set<Mouvement>(['saut', 'vol', 'porte', 'accroche', 'plonge', 'epie']);

/** Pose tout le renard dans la grille. */
export function rendreRenard(g: Tampon, c: Corps, a: Allures): Rendu {
  const { pelage, soir } = a;
  const etape = c.etape;
  const coul = couleursDe(pelage, soir, etape);
  const p = c.p;
  const t = c.s;
  if (etape === 0) return flamme(g, c, a, coul);
  const sil = SILHOUETTES[a.tenue.find((x) => x.startsWith('s:')) ?? ''] ?? RENARD;
  c.prendre(sil);
  const os = squelette(c);
  const e = os.k;

  const corps = matiere(coul.B, melange(coul.B, coul.D, 0.8));
  let vivant = poil(pelage, coul, t);
  const D = matiere(coul.D);
  const W = matiere(coul.W);
  const M = matiere(coul.M);
  const NZ = matiere(coul.N);
  const O = etape >= 3 ? lueur(coul.O) : W;
  const Y = etape >= 3 ? lueur(coul.Y) : W;
  const B: Peau = vivant ?? (() => corps);
  const mat: Matieres = { B, corps, D, W, M, N: NZ, O, Y, encre: matiere(melange(coul.D, '#14101c', 0.72)), iris: coul.E, vivant: !!vivant };
  if (sil.robe) {
    // La robe de la silhouette se peint par-dessus le pelage, partout.
    const [dessous, robe] = [B, sil.robe];
    const dedans = { ...mat };
    vivant = mat.B = (x, y, z, tete) => {
      const r = robe(x, y, z, dedans, !!tete);
      return r >= 0 ? r : dessous(x, y, z, tete);
    };
  }

  // Posé, rien de ce qu'on lui ajoute ne passe sous le sol.
  const pose = !EN_L_AIR.has(c.mouvement) && abs(c.bascule) < 0.05 && abs(p.roule) < 0.7;
  const coupe = g.coupe;
  const auSol = pose ? min(coupe, g.cy + (g.fin ? 10 : 5)) : coupe;
  const meches = sil.lisse ? 0 : 0.17;
  g.poil = meches;
  if (sil !== RENARD) g.coupe = auSol;
  // ——— Les queues, du fond vers nous ———
  const n = c.queues.length;
  const sq = sil.queue;
  const maxi = (n === 1 ? 6.4 : n <= 3 ? 5.6 : n <= 5 ? 4.8 : 4.2) * e * sq.gros;
  const fil: V3[] = Array.from({ length: N }, () => [0, 0, 0]);
  c.queues.forEach((q, i) => {
    g.p = 20 + i;
    for (let k = 0; k < N; k++) fil[k] = [q.p[k * 3], q.p[k * 3 + 1], q.p[k * 3 + 2]];
    const brule = etape >= 3;
    const ondule = sin(t / 130 + i * 1.7);
    // La limite de la pointe blanche est en dents, comme un pinceau trempé.
    g.tube(
      fil.map((v) => [...v] as V3),
      (u) => {
        if (sq.profil) return sq.profil(u) * maxi;
        const r =
          u < 0.62
            ? 1.7 * e + (maxi - 1.7 * e) * Math.pow(sin((u / 0.62) * PI * 0.5), 0.85)
            : maxi * Math.pow(max(0, 1 - (u - 0.62) / 0.38), 0.62) + 0.35;
        return brule && u > 0.8 ? r * (1 + ondule * 0.12) : r;
      },
      (u) => {
        const p = sq.peau?.(u, mat) ?? -1;
        // Chaque point connaît sa place le long et en travers de la queue.
        const k = min(N - 2, Math.floor(u * (N - 1)));
        const [tx, ty] = [fil[k + 1][0] - fil[k][0], fil[k + 1][1] - fil[k][1]];
        const l = (Math.hypot(tx, ty) || 1) * e;
        if (g.fin && u > 0.4 && (brule || (sq.pointe && p < 0))) {
          // La pointe, en mèches : un pinceau trempé.
          const long = longueurQueue(etape) * sq.long;
          return (x, y, z) => {
            const a = u + (x * tx + y * ty) / l / long;
            const b = (x * ty - y * tx) / l;
            const dent = abs(((((b * 0.42 + z * 0.05 + i * 0.3) % 1) + 1) % 1) - 0.5) * 0.2;
            if (brule && a > 0.86 + dent) return Y;
            if (a > 0.66 + dent) return brule ? O : W;
            if (p >= 0) return p;
            return vivant
              ? pelage.lot
                ? vivant(u * 26 + i * 5 + (x * tx + y * ty) / l, 3 + i + b, z / e)
                : vivant(u * 26 + i * 5, 3 + i, i * 3)
              : corps;
          };
        }
        if (u > 0.72 && brule) return u > 0.88 ? Y : O;
        if (p >= 0) return p;
        if (u > 0.72 && sq.pointe) return W;
        if (!vivant) return corps;
        if (!pelage.lot) return vivant(u * 26 + i * 5, 3 + i, i * 3);
        // Un motif, peint sur toute sa longueur.
        return (x, y, z) => vivant(u * 26 + i * 5 + (x * tx + y * ty) / l, 3 + i + (x * ty - y * tx) / l, z / e);
      },
      1,
    );
    if (brule) {
      // La pointe est une flamme : des langues qui montent et s'effacent.
      const b = fil[N - 1];
      for (let k = 0; k < 3; k++) {
        const m = (((t / 420 + k / 3 + i * 0.37) % 1) + 1) % 1;
        const r = (1.7 - m * 1.6) * e;
        if (r > 0.4) g.boule([b[0] + sin(t / 140 + k * 2 + i) * 1.3 * m, b[1] + m * 5.5 * e, b[2]], r, m < 0.35 ? Y : O);
      }
    }
  });

  // ——— Le tronc ———
  g.p = 1;
  const kt = sil.tronc;
  const [r0, r1, r2] = [6.1 * e * kt, 5.5 * e * kt, 6.3 * e * kt];
  // Chaque anneau de l'échine : un œuf, pour que la peau connaisse son endroit.
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const j = min(7, Math.floor(u * 8));
    const w = u * 8 - j;
    const [A, C] = [os.local[j], os.local[j + 1]];
    const o: V3 = [A[0] + (C[0] - A[0]) * w, A[1] + (C[1] - A[1]) * w, A[2] + (C[2] - A[2]) * w];
    const r = (u < 0.5 ? r0 + (r1 - r0) * sin(u * PI) : r2 + (r1 - r2) * sin(u * PI)) / e;
    const dos = sil.robe ? 0 : etape >= 2 && !vivant ? 1 : etape >= 2 ? 2 : 0;
    const flanc: Peau = (_x, y, z) => {
      const Y2 = y - o[1];
      // Les marques : trois traits de pinceau en travers du dos.
      if (dos && Y2 > r * 0.42 && ((u > 0.24 && u < 0.36) || (u > 0.5 && u < 0.62) || (u > 0.74 && u < 0.84)) && abs(z - o[2]) < r * 0.86) return M;
      return vivant ? vivant(u * 22, Y2 * 0.9 + 1, z) : corps;
    };
    g.oeuf(os.tronc, o, [r, r, r * 0.93], flanc);
  }
  // Le poitrail blanc, touffu.
  g.oeuf(os.poitrail, [2.6, 0.2, 0], [4.9, 5.6, 4.7], W);
  g.p = 2;
  // Le cou, puis la gorge blanche par-dessus.
  const gorge = vers(os.poitrail, 3.4, 1.2, 0);
  const nuque = vers(os.poitrail, -1.6, 2.4, 0);
  const th = os.tete;
  g.p = 1;
  g.tube([nuque, vers(th, -3.4, -2.5, 0)], (u) => (5.6 - u * 0.7) * e, vivant ? (u) => vivant(20 + u * 5, 4, 2) : corps);
  g.tube([gorge, vers(th, 0.6, -5, 0)], (u) => (4.7 - u * 0.6) * e, W);

  if (g.fin && sil.touffes && !a.tenue.some((x) => AU_COU.has(x))) {
    // Le jabot : des mèches qui tombent en pointe, l'une sur l'autre.
    for (let i = 0; i < 7; i++) {
      const [z, y] = [((i % 4) - 1.5 + (i > 3 ? 0.5 : 0)) * 2.1, i > 3 ? 2.6 : -0.4];
      const v = sin(t / 420 + i * 1.3) * 0.25;
      g.tube(
        [
          vers(os.poitrail, 5.4 - abs(z) * 0.3, y, z),
          vers(os.poitrail, 7.7 - abs(z) * 0.5, y - 2.2, z * 1.15),
          vers(os.poitrail, 7.4 - abs(z) * 0.5 + v, y - 5, z * 1.2 + v),
        ],
        (u) => (1.7 - u * 1.35) * e,
        W,
        0.8,
      );
    }
  }

  // ——— Les pattes ———
  const gros = abs(p.roule + c.roule) > 0.7;
  const poser = (x: number, y: number, z: number): V3 => (gros ? vers(os.tronc, x, y - p.by, z) : vers(os.sol, x, y - HC, z));
  const pres = cos(c.cap()) >= 0 ? 1 : -1;
  const kp = sil.pattes;
  const pied = sil.pieds?.(mat) ?? D;
  const membre = (arriere: boolean, cote: 1 | -1, fx: number, fy: number, fz: number, piece: number) => {
    g.p = piece;
    // Celles du fond sont dans l'ombre, sauf de face.
    g.assombrit = cote !== pres && abs(cos(c.cap())) > 0.45 ? 1 : 0;
    const h = arriere ? vers(os.bassin, 0.4, -1.4, cote * 3.7) : vers(os.poitrail, -0.6, -1.6, cote * 3.5);
    const f = poser(fx, fy + 1.7, fz);
    const l1 = (arriere ? 7.6 : 6.4) * e;
    const l2 = (arriere ? 7.4 : 6.6) * e;
    // Le genou : là où les deux os se rejoignent, plié vers l'avant (arrière) ou l'arrière (avant).
    const d: V3 = [f[0] - h[0], f[1] - h[1], f[2] - h[2]];
    const L = Math.hypot(...d) || 1;
    const q = min(L, (l1 + l2) * 0.995);
    const m1 = (l1 * l1 - l2 * l2 + q * q) / (2 * q);
    const pli = Math.sqrt(max(0, l1 * l1 - m1 * m1));
    const base = arriere ? os.bassin : os.poitrail;
    const s = arriere ? 1 : -1;
    let ax: V3 = [base.m[0] * s, base.m[3] * s, base.m[6] * s];
    const pr = (ax[0] * d[0] + ax[1] * d[1] + ax[2] * d[2]) / L / L;
    ax = [ax[0] - d[0] * pr, ax[1] - d[1] * pr, ax[2] - d[2] * pr];
    const na = Math.hypot(...ax) || 1;
    const k = (m1 / L) * (L > l1 + l2 ? L / (l1 + l2) : 1);
    const g1: V3 = [h[0] + d[0] * k + (ax[0] / na) * pli, h[1] + d[1] * k + (ax[1] / na) * pli, h[2] + d[2] * k + (ax[2] / na) * pli];
    const chair = vivant ? (u: number) => vivant(u * 8 + piece * 4, 0, cote * 5) : () => corps;
    if (arriere) {
      g.tube([h, g1], (u) => (4.7 - u * 1.7) * e * kp, chair);
      g.tube(
        [g1, f],
        (u) => (2.9 - u * 0.75) * e * kp,
        (u) => (u > 0.42 ? pied : chair(0.5 + u)),
      );
    } else {
      g.tube([h, g1], (u) => (3.7 - u * 0.95) * e * kp, chair);
      g.tube(
        [g1, f],
        (u) => (2.7 - u * 0.45) * e * kp,
        (u) => (u > 0.3 ? pied : chair(0.5 + u)),
      );
    }
    // Le bout de la patte, un peu plus large, avec deux doigts.
    const rep: Repere = { o: f, m: (gros ? os.tronc : os.sol).m };
    g.oeuf(rep, [1.1, -0.1, 0], [3 * kp, 1.9, 2.5 * kp], pied);
    if (g.fin && !sil.lisse) {
      // Les doigts : deux plis sombres.
      const pli = lueur(melange(coul.D, '#120a10', 0.55));
      for (const q of [-0.75, 0.75]) g.tube([vers(rep, 2.6 * kp + 1.05, 0.3, q * kp), vers(rep, 2.4 * kp + 1.1, -1.2, q * kp)], () => 0.5, pli, 0.6);
    }
    os.pattes.push({ bout: f, genou: g1, rep, arriere, cote, piece });
    g.assombrit = 0;
  };
  if (kp > 0) {
    membre(true, -1, p.arlx, p.arly, p.arlz, 3);
    membre(false, -1, p.avlx, p.avly, p.avlz, 4);
    membre(true, 1, p.arpx, p.arpy, p.arpz, 5);
    membre(false, 1, p.avpx, p.avpy, p.avpz, 6);
  }

  if (sil.tetes)
    for (const s of [-1, 1] as const) {
      // Deux têtes de plus : chacune sur son cou, et chacune regarde de son côté.
      const o = enfant(os.poitrail, [-2, 5.4, s * 11.4]);
      const r = enfant(
        { o: o.o, m: os.sol.m },
        [0, 0, 0],
        lacet(s * (0.62 + sin(t / 900 + s) * 0.12)),
        tangage(-0.12 + sin(t / 640 + s * 2) * 0.09),
        roulis(s * 0.16),
      );
      const tete: Repere = { o: r.o, m: r.m.map((v) => v * tailleTete(etape) * 0.8) };
      g.p = 1;
      g.tube([vers(os.poitrail, 0, 2, s * 3), vers(tete, -3, -3, 0)], (u) => (4.6 - u) * e, vivant ? (u) => vivant!(20 + u * 5, 4, 2) : corps);
      visage(g, c, { ...os, tete }, mat, coul, a, sil);
      g.poil = meches;
    }
  visage(g, c, os, mat, coul, a, sil);
  g.poil = 0;
  g.coupe = auSol;
  sil.plus?.(g, c, os, a, mat);
  if (c.neige > 0.15) neige(g, c, os);
  habiller(g, c, os, a, mat);
  g.coupe = coupe;

  const tete: V3 = [...th.o];
  return { tampon: g, tete, museau: vers(th, 11.4, -2, 0), dos: os.echine[4], hauteur: g.cy - g.y0 };
}
export type { Os };

/** La neige tombée sur lui pendant qu'il ne bougeait pas : un petit bonnet blanc, une ligne sur le dos. */
function neige(g: Tampon, c: Corps, os: Os) {
  const b = matiere('#ffffff');
  const h = 8.6 - c.neige * 3;
  g.p = 19;
  g.oeuf(os.tete, [-0.4, 0.5 + c.neige * 0.7, 0], [7.4, 8.2, 7.6], (x, y, z) => (y < h + sin(x * 1.3 + z) * 0.5 ? -1 : b));
  for (let i = 1; i <= 5; i++) {
    const p = os.local[i];
    g.oeuf(os.tronc, [p[0], p[1] + 1 + c.neige * 0.7, p[2]], [3, 5.6, 4.4], (x, y, z) =>
      y - p[1] < 6.4 - c.neige * 1.6 + sin(x + z * 1.4) * 0.4 ? -1 : b,
    );
  }
}

/** La tête : crâne, joues, museau court, oreilles, et le visage au pixel. */
function visage(g: Tampon, c: Corps, os: Os, mat: Matieres, coul: Pelage['c'], a: Allures, sil: Silhouette) {
  const th = os.tete;
  const p = c.p;
  const { W, M, D } = mat;
  const B: Peau = (x, y, z) => mat.B(x, y, z, true);
  const etape = c.etape;
  const porte = new Set(a.tenue);
  const nu = matiere('#7a1f22');
  g.p = 8;

  // Les oreilles : un cornet creux, ourlé de sombre au bout.
  const creux = matiere(clarte(coul.B) < 0.3 ? melange(coul.W, coul.M, 0.42) : melange(coul.D, '#ffb0a0', 0.42), melange(coul.D, '#40101c', 0.3));
  const so = sil.oreille;
  const oreille = (s: 1 | -1, frisson: number) => {
    g.p = s === 1 ? 9 : 10;
    const plie = max(-0.25, min(1.1, p.ob + frisson));
    const [oy, oz, ecart] = [so.y ?? 4.6, so.z ?? 5.3, so.ecart ?? 0];
    const rep = enfant(th, [-0.9, oy, s * oz], roulis(s * (0.3 + ecart + plie * 0.75)), tangage(0.12 + plie * 0.95), lacet(s * (0.38 + plie * 0.4)));
    const H = so.H * (etape <= 1 ? 0.906 : 1);
    const L = so.L;
    if (so.genre === 'ronde') {
      g.oeuf(rep, [-0.5, H * 0.45, 0], [1.9, H * 0.55, L], so.bout ? D : (_x, y) => B(0, 6 + y * 0.5, s * 6));
      g.oeuf(rep, [0.7, H * 0.42, 0], [1.2, H * 0.36, L * 0.64], creux);
      return;
    }
    const pos = (u: number, v: number): V3 => {
      const w = (u - 0.5) * 2;
      const larg =
        so.genre === 'longue' ? L * Math.pow(max(0, sin(PI * (0.14 + v * 0.84))), 0.6) : L * Math.pow(1 - v, 0.72) * (1 + 0.18 * sin(v * PI));
      return [1.9 * w * w * (1 - v) - 0.6 - v * 0.7, v * H, w * larg];
    };
    // Le dos de l'oreille d'abord, un pixel derrière ; puis le creux.
    const bout = so.bout ? 0.66 : 2;
    g.nappe(
      rep,
      L * 2,
      H,
      (u, v) => {
        const q = pos(u, v);
        return [q[0] - 1.5 * (1 - v) - 0.35, q[1], q[2]];
      },
      (_u, v) => (v > bout ? D : B(0, 6 + v * 5, s * 6)),
    );
    g.nappe(rep, L * 2, H, pos, (u, v) => {
      const w = abs(u - 0.5) * 2;
      return v > bout + 0.06 ? D : w < 0.66 && v < (so.genre === 'longue' ? 0.9 : 0.62) ? creux : B(1, 6 + v * 5, s * 6);
    });
    if (g.fin && sil.touffes)
      // Le duvet clair, au creux.
      for (let i = 0; i < 3; i++)
        g.tube(
          [vers(rep, 0.7, 0.4, (i - 1) * L * 0.42 - s * 0.6), vers(rep, 1, H * (0.3 + (i === 1 ? 0.12 : 0)), (i - 1) * L * 0.2)],
          (u) => (1.25 - u * 1.05) * os.k,
          W,
          0.8,
        );
  };
  if (so.genre !== 'aucune') {
    oreille(-1, p.ol);
    oreille(1, p.op);
  }

  g.p = 8;
  // Le masque : le blanc monte sur les joues, le roux descend sur l'arête du nez.
  const bandeau = porte.has('hachimaki') ? matiere('#c4391f') : -1;
  const peau: Peau = (x, y, z) => {
    const az = abs(z);
    const m = sil.masque?.(x, y, z, mat) ?? -1;
    if (bandeau >= 0 && y - x * 0.05 > 2.7 && y - x * 0.05 < 5.1) return bandeau;
    if (m >= 0) return m;
    const bord = az < 1.7 ? -5.5 : -4.5 + az * 0.56;
    if (y < bord && x > -4.2 + az * 0.2) return W;
    if (etape >= 2 && x > 1 && !sil.robe) {
      // La flamme au front, comme sur les masques de fête.
      if (y > 3.6 && y < 6.9 && az < 1.5 - abs(y - 4.9) * 0.42) return M;
    }
    return B(x, y + 2, z);
  };
  const [kx, ky, kz] = sil.crane;
  g.oeuf(th, [0, 0, 0], [8.7 * kx, 7.9 * ky, 9.2 * kz], peau);
  // Les joues, avec leurs touffes.
  for (const s of [1, -1] as const) {
    g.oeuf(th, [2, -3.1, s * 4.6], [5, 4.1 * sil.joues, 4.6 * sil.joues], peau);
    if (!sil.touffes) continue;
    g.tube([vers(th, -0.5, -2.8, s * 7), vers(th, -2.4, -4.9, s * 11.2)], (u) => (2.7 - u * 2.3) * os.k, W);
    g.tube([vers(th, -0.8, -0.2, s * 7.6), vers(th, -3, -0.6, s * 11)], (u) => (2.2 - u * 1.9) * os.k, B(0, 2, 6));
  }
  // La mèche du front.
  if (sil.meche) g.tube([vers(th, 2, 7, 0), vers(th, 0.6, 10, 0.8), vers(th, 3, 10.6, 0.4)], (u) => (1.6 - u * 1.25) * os.k, B(2, 9, 0));

  // Le museau : court, jamais un bec.
  const bas = p.gueule * 2.6;
  if (p.gueule > 0.12) {
    // La gueule ouverte : la mâchoire descend, le fond rouge, la langue.
    g.oeuf(th, [6.6, -4.4 - bas, 0], [3.7, 1.7, 2.8], W);
    g.oeuf(th, [7, -3.9 - bas * 0.5, 0], [3.9, 1.2 + bas * 0.55, 2.5], nu);
    if (p.langue > 0.2) g.oeuf(th, [8.4, -4 - bas * 0.75, 0], [2.6 * p.langue + 0.6, 0.9, 1.6], lueur('#ff8f9a'));
  } else if (p.langue > 0.35) g.oeuf(th, [9.6, -4.6, 0], [2, 1.2 * p.langue, 1.3], lueur('#ff8f9a'));
  const nez: Peau = (x, y, z) => (y > -1.9 - max(0, x - 8) * 0.14 + abs(z) * -0.1 && abs(z) < 2.5 ? B(x, y, z) : W);
  const [mx, my, mz] = sil.museau;
  g.oeuf(th, [7.2, -2.9, 0], [4 * mx, 2.8 * my, 3.7 * mz], sil.nez?.(mat) ?? nez);
  g.p = 11;
  g.oeuf(th, [6.7 + 4 * mx, -1.5 - (1 - my), 0], [1.3, 1.15 * min(1, my), 1.45 * min(1, mz)], mat.N);

  if (g.fin) return traitsFins(g, c, os, coul, sil, B);
  // ——— Le visage, au pixel : yeux, bouche ———
  g.p = 8;
  const encre = clarte(coul.B) < 0.22 ? '#07060a' : '#1c1014';
  const noir = lueur(encre);
  const cil = clarte(coul.B) < 0.3 ? lueur(melange(coul.W, coul.B, 0.12)) : noir;
  const blanc = lueur('#ffffff');
  // Les yeux sombres : tout noir, un croissant de couleur en bas. Les yeux clairs : l'iris entier.
  const sombre = clarte(coul.E) < 0.35;
  const irisC = clarte(coul.E) < 0.2 ? '#8a4a22' : coul.E;
  const iris = lueur(irisC);
  const irisB = lueur(melange(irisC, '#fffbe0', 0.45));
  const rose = lueur('#ff8fa8');
  const ouvert = min(p.oeil, c.paupiere);
  const style = c.yeux;
  const orX = Math.round(g.cx);
  for (const s of [1, -1] as const) {
    // De quel côté regarde cet œil ? Trop de profil, on ne le voit plus.
    const nz = (th.m[6] * 0.78 + th.m[7] * 0.04 + th.m[8] * s * 0.62) / (os.k * tailleTete(etape));
    if (nz < 0.24) continue;
    const o = vers(th, 7.1, 0.9, s * 4.3);
    const l = nz > 0.8 ? 4 : nz > 0.45 ? 3 : 2;
    const X = Math.round(orX + o[0] - l / 2 + 0.001);
    const Y = Math.round(g.cy - o[1]) - 2;
    // Chaque trait passe devant le précédent.
    let z = o[2] + 5;
    const px = (i: number, j: number, m: number) => g.pixel(X + i, Y + j, (z += 0.002), m, 2);
    // Le coin de l'œil vers l'extérieur de la tête, à l'écran.
    const dehors = th.m[2] * s > 0 ? 1 : -1;
    const ext = dehors > 0 ? l : -1;
    if (sil.boutons && ouvert > 0.3 && !['heureux', 'coeurs', 'etoiles', 'spirale', 'fermes'].includes(style)) {
      // La peluche : deux boutons cousus.
      const [b, f] = [lueur('#33262e'), lueur('#fff3dc')];
      for (let j = 0; j < 5; j++) for (let i = 0; i < l + (l > 2 ? 1 : 0); i++) if (l < 3 || (j > 0 && j < 4) || (i > 0 && i < l)) px(i, j, b);
      px(1, 1, f);
      px(l - 1, 3, f);
      if (l > 2) (px(l - 1, 1, f), px(1, 3, f), px(2, 2, f));
    } else if (style === 'fermes' || ouvert < 0.22) {
      for (let i = 0; i < l; i++) px(i, i === 0 || i === l - 1 ? 2 : 3, cil);
      if (l > 2) px(ext, 1, cil);
    } else if (style === 'heureux') {
      for (let i = 0; i < l; i++) px(i, i === 0 || i === l - 1 ? 3 : 2, cil);
      if (l > 2) px(ext, 4, cil);
    } else if (style === 'coeurs' && l > 2) {
      const c2 = lueur('#ff4f6e');
      [
        [0, 1],
        [2, 1],
        [0, 2],
        [1, 2],
        [2, 2],
        [1, 3],
      ].forEach(([i, j]) => px(i, j, c2));
      px(0, 1, lueur('#ffb7c9'));
    } else if (style === 'etoiles' && l > 2) {
      const c2 = lueur('#ffd23e');
      [
        [1, 0],
        [0, 1],
        [1, 1],
        [2, 1],
        [1, 2],
        [0, 3],
        [2, 3],
      ].forEach(([i, j]) => px(i, j, c2));
      px(1, 1, blanc);
    } else if (style === 'spirale' && l > 2) {
      const k = Math.floor(c.s / 130) % 4;
      for (let j = 0; j < 4; j++) for (let i = 0; i < l; i++) px(i, j, blanc);
      [
        [0, 0],
        [2, 0],
        [2, 3],
        [0, 3],
      ].forEach(([i, j], q) => (q + k) % 4 < 2 && px(i, j, noir));
      px(1, 1 + (k % 2), noir);
    } else {
      // Cinq pixels de haut, arrondi : l'iris, la pupille qui suit ce qu'il regarde, deux reflets.
      const haut = ouvert < 0.6 || style === 'malins' ? 1 : 0;
      const grand = style === 'ronds' && haut === 0 ? -1 : 0;
      const dernier = l === 2 ? 3 : 4;
      const lx = Math.round(c.regX * 1.3);
      const ly = c.regY < -0.4 ? 1 : 0;
      for (let j = grand; j <= dernier; j++)
        for (let i = 0; i < l; i++) {
          if (j < haut) continue;
          if (l > 2 && (j === dernier || j === (haut || grand)) && (i === 0 || i === l - 1) && !(haut && j === haut)) continue;
          const pi = i - max(0, min(l - (l === 4 ? 2 : 1), (l === 2 ? 0 : 1) + lx));
          const pupille = sombre ? j < dernier : pi >= 0 && pi < (l === 4 ? 2 : 1) && j >= 1 + ly && j <= 3;
          px(i, j, pupille ? noir : j >= dernier - 1 ? irisB : iris);
        }
      if (haut) for (let i = 0; i < l; i++) px(i, haut, cil);
      const rx = max(0, min(l - 2, (l === 4 ? 1 : 0) + lx));
      px(rx, haut + 1, blanc);
      if (l === 4 && !haut) px(rx, 2, blanc);
      if (style === 'tristes' && l > 2) {
        px(dehors > 0 ? l - 1 : 0, 0, B(0, 2, 0));
        px(dehors > 0 ? l - 1 : 0, 1, B(0, 2, 0));
      }
    }
    if ((style === 'heureux' || style === 'coeurs') && l > 2) {
      for (let i = 0; i < 2; i++) px(dehors > 0 ? l - 1 + i : i - 1, 5, rose);
    }
    if (style === 'tristes' && l > 2) px(dehors > 0 ? l - 1 : 0, 5, lueur('#9fd4ff'));
  }
  // La bouche : un trait sous la truffe, un sourire s'il est content.
  if (p.gueule <= 0.12) {
    const v = vers(th, 6.9 + 4 * mx, -3.6, 0);
    const nz = th.m[6] / (os.k * tailleTete(etape));
    if (nz > -0.35) {
      const lev = lueur(melange(coul.W, '#2b1414', 0.62));
      const [X, Y] = [Math.round(g.cx + v[0]), Math.round(g.cy - v[1])];
      const z = v[2] + 3;
      const d = th.m[0] >= 0 ? -1 : 1;
      if (nz > 0.8) {
        g.pixel(X, Y, z, lev, 2);
        g.pixel(X - 1, Y + 1, z, lev, 2);
        g.pixel(X + 1, Y + 1, z, lev, 2);
      } else {
        g.pixel(X + d, Y, z, lev, 2);
        g.pixel(X + 2 * d, Y + (style === 'tristes' ? 0 : 1), z, lev, 2);
        g.pixel(X + 3 * d, Y + (style === 'tristes' ? 1 : 0), z, lev, 2);
      }
    }
  }
}

/**
 * Le visage du dessin fin : chaque œil est une petite forme lisse (un ovale, un arc, un cœur…), lue
 * point par point dans son propre repère, aussi nette à n'importe quelle taille.
 */
function traitsFins(g: Tampon, c: Corps, os: Os, coul: Pelage['c'], sil: Silhouette, B: Peau) {
  const th = os.tete;
  const p = c.p;
  const kt = os.k * tailleTete(c.etape);
  g.p = 8;
  g.poil = 0;
  const encre = clarte(coul.B) < 0.22 ? '#07060a' : '#1c1014';
  const noir = lueur(encre);
  const cil = clarte(coul.B) < 0.3 ? lueur(melange(coul.W, coul.B, 0.12)) : noir;
  const blanc = lueur('#ffffff');
  const sombre = clarte(coul.E) < 0.35;
  const irisC = clarte(coul.E) < 0.2 ? '#8a4a22' : coul.E;
  // L'iris, du plus sombre (en haut, sous la paupière) au plus clair (en bas).
  const iris = [melange(irisC, encre, 0.5), melange(irisC, encre, 0.2), irisC, melange(irisC, '#fffbe0', 0.35), melange(irisC, '#fffbe0', 0.65)].map(
    (h) => lueur(h),
  );
  const rose = lueur('#ff8fa8');
  const paup = B(3, 3, 5);
  const ouvert = min(p.oeil, c.paupiere);
  const style = c.yeux;
  for (const s of [1, -1] as const) {
    const nz = (th.m[6] * 0.78 + th.m[7] * 0.04 + th.m[8] * s * 0.62) / kt;
    if (nz < 0.34) continue;
    const o = vers(th, 7.3, 0.7, s * 4.4);
    const [H, L] = [2.25 * kt, 1.85 * kt * min(1, 0.3 + nz * 0.8)];
    const dehors = th.m[2] * s > 0 ? 1 : -1;
    // Le haut de la tête à l'écran : l'œil penche avec elle.
    const n = Math.hypot(th.m[1], th.m[4]) || 1;
    const [ux, uy] = [th.m[1] / n, th.m[4] / n];
    const z = o[2] + 9;
    const [rx, ry] = [c.regX * 0.3, c.regY * 0.22];
    const R = Math.ceil(H * 1.75);
    const [X0, Y0] = [Math.round(g.cx + o[0]), Math.round(g.cy - o[1])];
    for (let j = -R; j <= R; j++)
      for (let i = -R; i <= R; i++) {
        const u = ((i * uy + j * ux) / L) * dehors;
        const v = (-j * uy + i * ux) / H;
        const m = trait(u, v, rx * dehors, ry);
        if (m >= 0) g.pixel(X0 + i, Y0 + j, z, m, 2);
      }
  }
  /** La matière d'un point de l'œil : u vers l'extérieur de la tête, v vers le haut ; -1 : la peau. */
  function trait(u: number, v: number, rx: number, ry: number): number {
    const r = Math.hypot(u, v);
    const joue = (style === 'heureux' || style === 'coeurs') && Math.hypot((u - 0.75) / 0.72, (v + 1.32) / 0.3) < 1;
    if (joue) return rose;
    if (sil.boutons && ouvert > 0.3 && (style === 'ouverts' || style === 'ronds' || style === 'malins' || style === 'tristes')) {
      if (r > 0.98) return -1;
      if (Math.hypot(abs(u) - 0.3, abs(v) - 0.3) < 0.17 || (abs(abs(u) - abs(v)) < 0.1 && abs(u) < 0.3)) return lueur('#fff3dc');
      return r > 0.8 ? lueur('#15101a') : lueur('#33262e');
    }
    if (style === 'fermes' || (ouvert < 0.2 && style !== 'heureux')) {
      const y = -0.12 - 0.42 * (1 - u * u);
      return abs(u) < 1.02 && abs(v - y) < 0.17 ? cil : u > 0.86 && u < 1.36 && abs(v - (u - 0.86) * 0.5 + 0.12) < 0.13 ? cil : -1;
    }
    if (style === 'heureux') {
      const y = 0.34 - 0.72 * u * u;
      return abs(u) < 1.12 && abs(v - y) < 0.2 ? cil : -1;
    }
    if (style === 'coeurs') {
      const [x, y] = [u * 1.12, v * 1.12 + 0.12];
      const q = x * x + y * y - 0.62;
      if (q * q * q - x * x * y * y * y * 1.5 > 0) return -1;
      return Math.hypot(x + 0.36, y - 0.36) < 0.2 ? lueur('#ffd8e2') : y < -0.35 ? lueur('#d8304f') : lueur('#ff4f6e');
    }
    if (style === 'etoiles') {
      const a = Math.atan2(u, v);
      const b = 0.46 + 0.62 * (abs((((a / (2 * PI)) * 5 + 50.5) % 1) - 0.5) * 2) ** 1.4;
      if (r > b * 1.08) return -1;
      return r < 0.26 ? blanc : r > b * 0.86 ? lueur('#e59a1f') : lueur('#ffd23e');
    }
    if (style === 'spirale') {
      if (r > 1) return -1;
      const a = Math.atan2(v, u) / (2 * PI);
      return (((r * 2.4 - a - c.s / 700) % 1) + 1) % 1 < 0.42 || r > 0.9 ? noir : blanc;
    }
    // L'œil ouvert : un ovale un peu plus pointu vers l'extérieur, la paupière qui descend.
    const grand = style === 'ronds' ? 1.1 : 1;
    const bord = Math.hypot(u * (u > 0 ? 0.94 : 1), v * 0.96) / grand;
    const plaf = (style === 'malins' ? 0.4 + u * 0.5 : style === 'tristes' ? 0.62 - u * 0.55 : 1.1) - (1 - min(1, ouvert)) * 1.5;
    if (bord > 1) return u > 0.5 && u < 1.32 && abs(v - 0.42 - (u - 0.5) * 0.62) < 0.13 && plaf > 0.9 ? cil : -1;
    if (v > plaf) return v < plaf + 0.24 ? cil : paup;
    if (bord > 0.8 && v > -0.45) return cil;
    if (bord > 0.88) return lueur(melange(irisC, encre, 0.72));
    const [x, y] = [u - rx, v - ry];
    if (Math.hypot(x + 0.3, y - 0.36) < 0.27) return blanc;
    if (Math.hypot(x - 0.34, y + 0.34) < 0.14) return blanc;
    if (Math.hypot(x * (sombre ? 1.05 : 1.7), y * (sombre ? 1.05 : 1.1)) < (sombre ? 0.66 : 0.6)) return sombre && y < -0.36 ? iris[1] : noir;
    return iris[max(0, min(4, Math.floor((0.75 - v) * 2.7)))];
  }
  // La bouche : la fente sous la truffe, puis un sourire de chaque côté.
  if (p.gueule <= 0.12) {
    const [mx] = sil.museau;
    const lev = lueur(melange(coul.W, '#2b1414', 0.62));
    const pt = (x: number, y: number, zz: number) => {
      const v = vers(th, x, y, zz);
      return [v[0], v[1], v[2] + 5] as V3;
    };
    const bas = style === 'tristes' ? 0.7 : -0.5;
    const x0 = 6.7 + 4 * mx;
    const nez = pt(x0 + 0.5, -2.6, 0);
    const creux = pt(x0 + 0.1, -3.8, 0);
    g.tube([nez, creux], () => 0.55, lev, 0.5);
    for (const s of [1, -1]) {
      if ((th.m[6] * 0.7 + th.m[8] * s) / kt < -0.1) continue;
      g.tube([creux, pt(x0 - 0.9, -4.4 + bas * 0.2, s * 1.4), pt(x0 - 2.2, -4 - bas * 0.9, s * 2.5)], () => 0.55, lev, 0.5);
    }
  }
}

/** 狐火, la première forme : une flamme qui vit, avec deux yeux. */
function flamme(g: Tampon, c: Corps, a: Allures, coul: Pelage['c']): Rendu {
  const t = c.s;
  const p = c.p;
  const sumi = a.pelage.id === 'sumi';
  const couches: [string, number, number][] = [
    [sumi ? '#d0452b' : coul.D, 10, 27],
    [coul.O, 7.6, 20],
    [coul.Y, 5, 12.5],
    [melange(coul.Y, '#ffffff', 0.7), 2.8, 6],
  ];
  const flotte = 3 + sin(t / 420) * 1.6 + (p.by - 14.5) * 0.3;
  const penche = -c.regX * 1.5;
  couches.forEach(([coulr, L, H], k) => {
    const m = lueur(coulr);
    g.p = 1;
    for (let y = -L * 0.8; y < H; y += 1) {
      const u = max(0, y / H);
      const bord = y < 0 ? Math.sqrt(max(0, 1 - (y / (L * 0.8)) ** 2)) : Math.pow(1 - u, 0.62) * (1 + 0.16 * sin(u * 7 - t / 95 + k));
      const w = L * bord;
      const cx = sin(u * 4.2 - t / 150) * u * 3.6 + penche * u * 4;
      for (let x = -Math.floor(w); x <= Math.floor(w); x++) {
        // Des langues détachées, en haut.
        if (u > 0.55 && sin(x * 1.3 + t / 70 + y) > 0.75 + (1 - u)) continue;
        g.pixel(Math.round(g.cx + cx + x), Math.round(g.cy - flotte - L * 0.8 - y), k * 2, m, 2);
      }
    }
  });
  // Des étincelles s'en détachent.
  for (let i = 0; i < 4; i++) {
    const v = (((t / 900 + i / 4) % 1) + 1) % 1;
    g.pixel(Math.round(g.cx + sin(t / 200 + i * 2.4) * (3 + v * 5)), Math.round(g.cy - flotte - 26 - v * 14), 1, lueur(v < 0.5 ? coul.O : coul.D), 2);
  }
  const noir = lueur('#2b1414');
  const blanc = lueur('#ffffff');
  const ferme = c.yeux === 'fermes' || min(c.paupiere, p.oeil) < 0.3;
  const Y = Math.round(g.cy - flotte - 10);
  const dx = Math.round(c.regX * 2) + (c.cote > 0.5 ? -1 : 1);
  for (const s of [-1, 1]) {
    const X = Math.round(g.cx + dx + s * 3.5 - (s < 0 ? 1 : 0));
    if (ferme || c.yeux === 'heureux') {
      for (let i = 0; i < 3; i++) g.pixel(X - 1 + i, Y + (i === 1 ? (ferme ? 2 : 0) : 1), 30, noir, 2);
    } else {
      for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) g.pixel(X + i, Y - 1 + j, 30, noir, 2);
      g.pixel(X, Y - 1, 31, blanc, 2);
    }
  }
  if (p.gueule > 0.12) for (let i = 0; i < 2; i++) g.pixel(Math.round(g.cx + dx + i - 0.5), Y + 4, 30, noir, 2);
  const tete: V3 = [0, flotte + 14, 0];
  if (a.tenue.includes('chochin')) habiller(g, c, squelette(c), { ...a, tenue: ['chochin'] }, null);
  return { tampon: g, tete, museau: [6, 12, 0], dos: [0, 10, 0], hauteur: g.cy - g.y0 };
}
