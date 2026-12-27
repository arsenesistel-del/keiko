// Le squelette du renard : une posture est une poignée de nombres, un mouvement est une posture qui
// change avec le temps. On passe toujours de l'une à l'autre en douceur : rien ne « saute » d'image
// en image. Repère du corps : x vers le nez, y vers le haut, z vers son flanc proche de nous.

export interface Posture {
  /** Le bassin (centre), en pixels ; l'échine part de là. */
  bx: number;
  by: number;
  /** L'échine : son inclinaison (vers le haut), sa flexion, son enroulement sur le côté. */
  tang: number;
  arque: number;
  boucle: number;
  /** Tout le corps : vers nous, en avant (salto), sur le côté. */
  lacet: number;
  bascule: number;
  roule: number;
  /** Écrasé (< 1) ou étiré (> 1). */
  ecrase: number;
  /** La tête : où elle est par rapport au poitrail, puis son lacet, son tangage, son roulis. */
  tx: number;
  ty: number;
  tz: number;
  tl: number;
  tt: number;
  tr: number;
  /** Les pattes (avant proche, avant loin, arrière proche, arrière loin) : x, hauteur, écart. */
  avpx: number;
  avpy: number;
  avpz: number;
  avlx: number;
  avly: number;
  avlz: number;
  arpx: number;
  arpy: number;
  arpz: number;
  arlx: number;
  arly: number;
  arlz: number;
  /** Les oreilles : couchées (1) ou dressées (0), et ce qui bouge dans chacune. */
  ob: number;
  op: number;
  ol: number;
  /** La queue : hauteur (0 à l'horizontale), courbure, côté, enroulement, battement et sa vitesse. */
  qh: number;
  qc: number;
  ql: number;
  qe: number;
  qb: number;
  qv: number;
  /** Les yeux (1 ouverts), la gueule (1 grande ouverte), la langue. */
  oeil: number;
  gueule: number;
  langue: number;
}

const BASE: Posture = {
  bx: -8,
  by: 14.5,
  tang: 0.06,
  arque: 0.1,
  boucle: 0,
  lacet: 0.6,
  bascule: 0,
  roule: 0,
  ecrase: 1,
  tx: 6,
  ty: 10.5,
  tz: 0,
  tl: 0.4,
  tt: 0,
  tr: 0,
  avpx: 5.5,
  avpy: 0,
  avpz: 3.8,
  avlx: 5.5,
  avly: 0,
  avlz: -3.8,
  arpx: -9.5,
  arpy: 0,
  arpz: 4.2,
  arlx: -9.5,
  arly: 0,
  arlz: -4.2,
  ob: 0,
  op: 0,
  ol: 0,
  qh: 0.62,
  qc: 0.75,
  ql: 0,
  qe: 0,
  qb: 0.14,
  qv: 1,
  oeil: 1,
  gueule: 0,
  langue: 0,
};
export const CLES = Object.keys(BASE) as (keyof Posture)[];
export const base = (): Posture => ({ ...BASE });

const ASSIS: Partial<Posture> = {
  bx: -5,
  by: 6.6,
  tang: 0.92,
  arque: -0.12,
  lacet: 0.72,
  tx: 3,
  ty: 9,
  avpx: 5.6,
  avlx: 5.6,
  avpz: 3.1,
  avlz: -3.1,
  arpx: 2.6,
  arlx: 2.6,
  arpz: 6.4,
  arlz: -6.4,
  qh: 0.02,
  qc: 0.5,
  ql: 0.7,
  qe: 1.5,
  qb: 0.12,
};
const COUCHE: Partial<Posture> = {
  bx: -8,
  by: 6,
  tang: 0.04,
  arque: 0.12,
  tx: 6.5,
  ty: 8,
  avpx: 12,
  avlx: 11,
  avpz: 4,
  avlz: -4,
  arpx: -3,
  arlx: -3,
  arpz: 7,
  arlz: -7,
  qh: 0.05,
  qc: 0.4,
  ql: 0.7,
  qe: 1.3,
  qb: 0.08,
};

export type Mouvement =
  | 'debout'
  | 'marche'
  | 'galop'
  | 'saut'
  | 'atterrit'
  | 'vol'
  | 'porte'
  | 'assis'
  | 'couche'
  | 'dort'
  | 'renifle'
  | 'creuse'
  | 'baille'
  | 'etire'
  | 'joue'
  | 'gratte'
  | 'toilette'
  | 'kon'
  | 'patte'
  | 'leve'
  | 'danse'
  | 'salue'
  | 'lit'
  | 'pense'
  | 'ecoute'
  | 'acquiesce'
  | 'triste'
  | 'non'
  | 'dos'
  | 'eternue'
  | 'ebroue'
  | 'guette'
  | 'plonge'
  | 'accroche'
  | 'epie'
  | 'regarde'
  | 'queue'
  | 'calin'
  | 'fier'
  | 'flocon'
  | 'vertige'
  | 'pousse';

/** Le chemin parcouru en une foulée (unités du corps) : ce qui l'empêche de patiner. */
export const FOULEE = { marche: 11 / 0.62, galop: 16 / 0.36 };

const { sin, cos, PI, max, min, abs, floor } = Math;
const borne = (v: number, a = 0, b = 1) => max(a, min(b, v));
/** Monte de 0 à 1 entre a et b, tout en douceur. */
const monte = (v: number, a: number, b: number) => {
  const k = borne((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** Une cloche entre a et d, pleine entre b et c. */
const cloche = (v: number, a: number, b: number, c: number, d: number) => monte(v, a, b) * (1 - monte(v, c, d));

/** Ce dont un mouvement a besoin, au-delà du temps. */
export interface Allure {
  /** Où il en est de sa foulée (1 = un cycle complet) : avancée avec la distance, il ne patine pas. */
  foulee: number;
  /** Vitesse verticale en l'air, de 1 (il monte) à -1 (il retombe). */
  elan: number;
}

/** Une patte pendant la foulée : au sol elle recule, en l'air elle revient devant. */
function patte(phase: number, x: number, pas: number, haut: number, appui: number): [number, number] {
  const k = phase - floor(phase);
  if (k < appui) return [x + pas * (0.5 - k / appui), 0];
  const v = (k - appui) / (1 - appui);
  return [x + pas * (-0.5 + monte(v, 0, 1)), sin(v * PI) * haut];
}

/**
 * La posture d'un mouvement, `t` ms après son début (`s` : le temps qui passe, pour le souffle).
 * Les mouvements courts ont une fin (DUREES) ; les autres bouclent.
 */
export function posture(m: Mouvement, t: number, s: number, a: Allure = { foulee: 0, elan: 0 }): Posture {
  const p: Posture = { ...BASE };
  const souffle = sin(s / 560);
  // Le souffle : la poitrine monte, la tête suit un peu après.
  const respire = (k = 1) => {
    p.ecrase += souffle * 0.012 * k;
    p.ty += sin(s / 560 - 0.7) * 0.45 * k;
  };
  const assis = () => Object.assign(p, ASSIS);
  const couche = () => Object.assign(p, COUCHE);
  switch (m) {
    case 'debout':
      respire();
      break;
    case 'marche': {
      const f = a.foulee;
      [p.arpx, p.arpy] = patte(f, -9, 11, 3.4, 0.62);
      [p.avpx, p.avpy] = patte(f + 0.25, 7.5, 11, 3.4, 0.62);
      [p.arlx, p.arly] = patte(f + 0.5, -9, 11, 3.4, 0.62);
      [p.avlx, p.avly] = patte(f + 0.75, 7.5, 11, 3.4, 0.62);
      p.by += sin(f * 4 * PI) * 0.5;
      p.tang += sin(f * 4 * PI + 1) * 0.03;
      p.ty += sin(f * 4 * PI + 2) * 0.7;
      p.tl = 0.42;
      p.tt = -0.04;
      p.lacet = 0.34;
      p.roule = sin(f * 2 * PI) * 0.05;
      p.qh = 0.5;
      p.qb = 0.2;
      p.qv = 1.6;
      break;
    }
    case 'galop': {
      // Deux temps : il s'étire, il se ramasse, l'échine travaille comme un ressort.
      const f = a.foulee;
      const c = cos(f * 2 * PI);
      [p.arpx, p.arpy] = patte(f, -8, 16, 6, 0.36);
      [p.arlx, p.arly] = patte(f + 0.1, -8, 16, 6, 0.36);
      [p.avpx, p.avpy] = patte(f + 0.5, 8, 16, 6, 0.36);
      [p.avlx, p.avly] = patte(f + 0.6, 8, 16, 6, 0.36);
      p.by += 0.5 + sin(f * 4 * PI) * 1.3;
      p.arque = 0.12 - c * 0.42;
      p.tang = 0.05 + sin(f * 2 * PI) * 0.16;
      p.ecrase = 1 - c * 0.03;
      p.tx = 8;
      p.ty = 8.5 - sin(f * 2 * PI) * 1.2;
      p.tt = -sin(f * 2 * PI) * 0.1;
      p.lacet = 0.26;
      p.ob = 0.55;
      p.qh = 0.28;
      p.qc = 0.3;
      p.qb = 0.3;
      p.qv = 3;
      p.gueule = 0.35;
      break;
    }
    case 'saut': {
      // Il monte étiré vers le ciel, se ramasse en haut, tend les pattes pour retomber.
      const e = a.elan;
      const haut = 1 - abs(e);
      p.tang = e * 0.42;
      p.arque = -0.1 + haut * 0.45;
      p.ecrase = 1 + abs(e) * 0.05;
      p.avpx = 9 + e * 3 - haut * 2;
      p.avlx = p.avpx + 1.5;
      p.avpy = 3 + e * 7 + haut * 4;
      p.avly = p.avpy + 1.5;
      p.arpx = -10 - e * 5 + haut * 5;
      p.arlx = p.arpx - 1.5;
      p.arpy = 4 - e * 2 + haut * 4;
      p.arly = p.arpy + 1;
      p.tt = e * 0.12;
      p.ob = max(0, e) * 0.5;
      p.qh = 0.5 - e * 0.7;
      p.qc = 0.4;
      p.lacet = 0.4;
      p.gueule = 0.4;
      break;
    }
    case 'atterrit': {
      const k = 1 - monte(t, 60, 260);
      p.ecrase = 1 - 0.13 * k;
      p.by -= 4.5 * k;
      p.ty -= 2.5 * k;
      p.arque += 0.2 * k;
      p.avpx += 1.5 * k;
      p.avlx += 1.5 * k;
      p.arpx -= 1.5 * k;
      p.arlx -= 1.5 * k;
      p.ob = 0.6 * k;
      p.oeil = 1 - 0.5 * k;
      p.qh = 0.9;
      break;
    }
    case 'vol':
      // Lancé : roulé en boule, les pattes rentrées ; c'est `bascule` qui tourne, donnée par l'élan.
      p.arque = 0.7;
      p.tang = 0;
      p.tx = 7;
      p.ty = 7;
      p.avpx = 7;
      p.avlx = 8;
      p.avpy = p.avly = 6;
      p.arpx = -5;
      p.arlx = -4;
      p.arpy = p.arly = 6;
      p.qh = -0.2;
      p.qc = 0.2;
      p.ob = 0.7;
      p.gueule = 0.9;
      p.langue = 1;
      break;
    case 'porte': {
      // Tenu par la peau du cou : tout pend, les pattes pédalent un peu.
      const q = sin(s / 170);
      p.bx = -3;
      p.by = 8;
      p.tang = 1.25;
      p.arque = 0.35;
      p.tx = 5;
      p.ty = 9;
      p.lacet = 0.95;
      p.avpx = 9 + q * 1.4;
      p.avlx = 9 - q * 1.4;
      p.avpy = 11 + q;
      p.avly = 11 - q;
      p.arpx = 1 - q * 1.6;
      p.arlx = 1 + q * 1.6;
      p.arpy = 0.5 - q * 0.8;
      p.arly = 0.5 + q * 0.8;
      p.qh = -0.7;
      p.qc = 0.8;
      p.ob = 0.25;
      p.qb = 0.3;
      p.qv = 2;
      break;
    }
    case 'assis':
      assis();
      respire();
      break;
    case 'couche':
      couche();
      respire();
      break;
    case 'calin':
      // Il se couche, ferme les yeux et pousse sa tête contre le doigt.
      couche();
      respire(1.6);
      p.tr = sin(t / 420) * 0.22;
      p.tt = 0.18;
      p.ty += 1;
      p.tl = 0.35;
      p.ob = 0.45;
      p.qb = 0.3;
      p.lacet = 0.7;
      break;
    case 'dort':
      // Roulé en boule, le nez dans la queue.
      couche();
      p.bx = -9;
      p.by = 6.4 + souffle * 0.35;
      p.ecrase = 1 + souffle * 0.03;
      p.boucle = 0.95;
      p.lacet = -0.1;
      p.tx = 3.5;
      p.ty = 1.4 + souffle * 0.4;
      p.tz = 3.5;
      p.tl = 0.15;
      p.tt = -0.1;
      p.tr = 0.16;
      p.avpx = 8;
      p.avlx = 9;
      p.avpz = 9;
      p.avlz = 3;
      p.arpx = -4;
      p.arlx = -6;
      p.ql = 0.9;
      p.qe = 2.05;
      p.qh = 0;
      p.qc = 0.05;
      p.qb = 0.02;
      p.ob = 0.35;
      p.oeil = 0;
      break;
    case 'renifle':
    case 'creuse': {
      // Le nez au ras du sol, qui frémit ; quand il creuse, les pattes avant grattent tour à tour.
      p.tang = -0.24;
      p.by = 15;
      p.tx = 9.5;
      p.ty = -0.5 + sin(t / 90) * 0.5;
      p.tt = -0.42;
      p.tl = 0.18 + sin(t / 460) * 0.22;
      p.qh = 0.95;
      p.ob = 0.15;
      if (m === 'creuse') {
        const g = t / 75;
        p.avpx = 10.5 + sin(g) * 3.4;
        p.avpy = max(0, cos(g)) * 3.4;
        p.avlx = 10.5 - sin(g) * 3.4;
        p.avly = max(0, -cos(g)) * 3.4;
        p.bx += sin(g) * 0.5;
        p.qb = 0.45;
        p.qv = 4;
        p.oeil = 0.6;
      }
      break;
    }
    case 'baille': {
      assis();
      const k = cloche(t, 150, 620, 1050, 1450);
      p.tt = 0.42 * k;
      p.ty += 1.4 * k;
      p.gueule = k;
      p.langue = k;
      p.oeil = 1 - k;
      p.ob = 0.8 * k;
      p.arque -= 0.12 * k;
      p.tr = 0.1 * k;
      break;
    }
    case 'etire': {
      // L'avant s'abaisse, les pattes loin devant, le derrière en l'air ; puis il s'allonge dans l'autre sens.
      const k = cloche(t, 0, 420, 1150, 1500);
      const q = cloche(t, 1450, 1750, 2150, 2500);
      p.tang = 0.06 - 0.5 * k + 0.2 * q;
      p.by = 14.5 + 1.4 * k;
      p.arque = 0.1 - 0.35 * k - 0.2 * q;
      p.avpx += 9 * k + 2.5 * q;
      p.avlx += 9 * k + 2.5 * q;
      p.bx += 3.5 * q - 1.5 * k;
      p.arpx -= 3.5 * q;
      p.arlx -= 5.5 * q;
      p.arly += 2.5 * q;
      p.ty = 11 - 3.5 * k + q;
      p.tt = 0.2 * k + 0.25 * q;
      p.oeil = 1 - 0.95 * max(k, q);
      p.gueule = 0.7 * cloche(t, 500, 750, 950, 1200);
      p.ob = 0.6 * k;
      p.qh = 0.62 + 0.55 * k;
      p.qc = 1.1;
      break;
    }
    case 'joue': {
      // On joue ? L'avant au sol, le derrière qui remue.
      p.tang = -0.46;
      p.by = 15.5;
      p.bx = -9 + sin(t / 80) * 0.7;
      p.roule = sin(t / 80) * 0.08;
      p.avpx = p.avlx = 15;
      p.avpz = 5;
      p.avlz = -5;
      p.tx = 6;
      p.ty = 9 + abs(sin(t / 160)) * 0.8;
      p.tl = 0.35;
      p.tt = 0.14;
      p.gueule = 0.55;
      p.langue = 0.6;
      p.qh = 1.15;
      p.qb = 0.55;
      p.qv = 5;
      break;
    }
    case 'gratte': {
      // Assis, la patte arrière qui gratte derrière l'oreille à toute vitesse.
      assis();
      const k = cloche(t, 0, 260, 1700, 2000);
      const g = sin(t / 38);
      p.tr = 0.5 * k;
      p.tl = 0.35 * k;
      p.ty -= 5 * k;
      p.tx += 2 * k;
      p.roule = 0.14 * k;
      p.arpx = 2.6 + 1.5 * k + g * 1.4 * k;
      p.arpy = (20 + g * 2.6) * k;
      p.arpz = 6.4 + 9 * k;
      p.oeil = 1 - 0.9 * k;
      p.op = g * 0.4 * k;
      p.gueule = 0.25 * k;
      break;
    }
    case 'toilette': {
      // Il se lèche la patte, puis se la passe sur l'oreille.
      assis();
      const k = cloche(t, 0, 320, 2500, 2850);
      const lave = monte(t, 1350, 1600);
      const g = sin(t / 105);
      p.avpx = 5.6 + (9.5 - 5 * lave) * k;
      p.avpy = (11.5 + g * 0.9 + lave * (6 + g * 3)) * k;
      p.avpz = 3.1 + (5 + 7 * lave) * k;
      p.tt = -0.34 * k * (1 - lave * 0.4);
      p.tr = 0.32 * lave * k;
      p.tl = 0.3 * k;
      p.ty += (g * 0.7 - 1.4) * k;
      p.langue = k * (1 - lave);
      p.gueule = 0.25 * k * (1 - lave);
      p.oeil = 1 - 0.95 * k;
      p.op = lave * k * max(0, g) * 0.7;
      break;
    }
    case 'kon': {
      // コン ! コン ! Le museau au ciel, deux cris.
      assis();
      const cri = max(cloche(t, 180, 260, 420, 540), cloche(t, 760, 840, 1050, 1200));
      const k = cloche(t, 0, 200, 1250, 1500);
      p.tt = 0.36 * k + 0.12 * cri;
      p.ty += 1.4 * k + cri;
      p.gueule = cri;
      p.oeil = 1 - k;
      p.ob = 0.55 * k;
      p.ecrase = 1 + 0.035 * cri;
      p.qb = 0.3;
      break;
    }
    case 'patte': {
      assis();
      respire();
      const k = cloche(t, 80, 340, 1e9, 1e9 + 1);
      p.avpx = 6.5 + 8.5 * k;
      p.avpy = (12.5 + sin(t / 210) * 1.4) * k;
      p.avpz = 3.1 + k;
      p.tr = 0.16 * k;
      p.lacet = 0.7;
      p.qb = 0.35;
      p.qv = 3;
      break;
    }
    case 'leve': {
      // Debout sur les pattes arrière, il fait le beau.
      const k = monte(t, 0, 320);
      p.bx = -3;
      p.by = 13;
      p.tang = 1.28 * k;
      p.arque = -0.12;
      p.arpx = -2;
      p.arlx = -3;
      p.arpz = 5;
      p.arlz = -5;
      p.tx = 2.5;
      p.ty = 10.5;
      p.lacet = 0.85;
      p.avpx = 6 + sin(t / 150) * 0.8;
      p.avlx = 6 - sin(t / 150) * 0.8;
      p.avpy = 21 + sin(t / 150) * 1.4;
      p.avly = 21 - sin(t / 150) * 1.4;
      p.bx += sin(t / 300) * 0.8;
      p.qh = 0.1;
      p.qc = 0.9;
      p.qb = 0.3;
      p.qv = 2.4;
      break;
    }
    case 'danse': {
      // Huit temps : pas à gauche, pas à droite, debout, tour complet.
      const b = t / 270;
      const n = floor(b) % 8;
      const k = b - floor(b);
      const coup = sin(k * PI);
      p.lacet = PI / 2;
      p.tl = 0;
      p.by += coup * 2;
      p.ty += coup;
      p.qb = 0.5;
      p.qv = 4;
      p.gueule = 0.5;
      if (n < 4) {
        const cote = n % 2 ? 1 : -1;
        p.roule = 0.2 * cote * coup;
        p.tr = -0.28 * cote * coup;
        if (cote > 0) p.avpy = 7 * coup;
        else p.avly = 7 * coup;
      } else if (n < 6) {
        p.bx = -3;
        p.by = 13 + coup;
        p.tang = 1.28;
        p.arpx = p.arlx = -2;
        p.tx = 2.5;
        p.ty = 10.5;
        p.avpx = p.avlx = 7;
        p.avpy = 21 + (n % 2 ? 6 * coup : 0);
        p.avly = 21 + (n % 2 ? 0 : 6 * coup);
        p.qh = 0.1;
      } else {
        p.lacet = PI / 2 + ((n - 6 + monte(k, 0, 1)) / 2) * 2 * PI;
        p.by += 1.5;
      }
      break;
    }
    case 'salue': {
      // お辞儀 : assis de face, il s'incline, tient, se redresse.
      assis();
      const k = cloche(t, 200, 620, 1150, 1600);
      p.lacet = 1.2;
      p.tang -= 0.42 * k;
      p.by += 1.2 * k;
      p.ty -= 4 * k;
      p.tx += 3 * k;
      p.tt = -0.6 * k;
      p.oeil = 1 - k;
      p.ob = 0.35 * k;
      p.avpx += 2.5 * k;
      p.avlx += 2.5 * k;
      break;
    }
    case 'lit':
      couche();
      respire();
      p.tt = -0.34;
      p.ty = 8.5;
      p.tl = 0.1 + sin(t / 900) * 0.2;
      p.op = max(0, sin(t / 700) - 0.93) * 8;
      break;
    case 'pense':
      // La tête penchée, une oreille qui tourne.
      assis();
      respire();
      p.tr = 0.36 * monte(t, 0, 260) * (floor(t / 2300) % 2 ? -1 : 1);
      p.tl = 0.35;
      p.lacet = 0.7;
      p.ol = 0.3 + sin(t / 260) * 0.2;
      break;
    case 'ecoute':
      // Il se tourne vers toi, oreilles dressées, et suit ta voix d'un petit hochement.
      assis();
      respire();
      p.lacet = 0.95;
      p.tl = 0.1;
      p.tr = sin(t / 1300) * 0.2;
      p.tt = max(0, sin(t / 520)) * -0.13;
      p.ob = -0.18;
      p.op = max(0, sin(t / 610) - 0.7) * 0.8;
      p.ol = max(0, sin(t / 470 + 2) - 0.7) * 0.8;
      p.qb = 0.2;
      p.qv = 1.6;
      break;
    case 'acquiesce': {
      assis();
      const k = max(0, sin(t / 95)) * (1 - monte(t, 850, 1100));
      p.lacet = 0.9;
      p.tt = -0.3 * k;
      p.ty -= 1.2 * k;
      p.qb = 0.4;
      p.qv = 3.4;
      break;
    }
    case 'triste':
      assis();
      p.ty -= 2.4;
      p.tt = -0.3;
      p.ob = 1;
      p.tr = 0.08;
      p.oeil = 0.75;
      p.qb = 0.03;
      p.tang -= 0.08;
      break;
    case 'non':
      p.tl = 0.12 + sin(t / 62) * 0.5 * (1 - monte(t, 420, 620));
      p.ob = 0.5;
      p.oeil = 0.4;
      break;
    case 'dos': {
      // Il se roule sur le dos, les quatre pattes en l'air.
      const k = cloche(t, 0, 420, 2300, 2750);
      couche();
      p.by = 6 + 1.5 * k;
      p.roule = -2.6 * k + sin(t / 210) * 0.2 * k;
      p.ty = 8 - 12.5 * k;
      p.tx = 6.5 + 4 * k;
      p.tr = 2.35 * k - sin(t / 210) * 0.14 * k;
      p.tl = 0.4 + 0.2 * k;
      p.ob = 0.6 * k;
      p.lacet = 0.5;
      p.avpx = 14 - 5 * k + sin(t / 130) * 1.2 * k;
      p.avlx = 13 - 4 * k - sin(t / 130) * 1.2 * k;
      p.avpy = 0;
      p.oeil = 1 - 0.95 * k;
      p.gueule = 0.6 * k;
      p.langue = k;
      p.qe = 1.3 * (1 - k);
      p.qb = 0.4;
      p.qv = 3;
      break;
    }
    case 'eternue': {
      const monteNez = cloche(t, 100, 520, 560, 640);
      const coup = cloche(t, 600, 650, 700, 980);
      p.tt = 0.32 * monteNez - 0.5 * coup;
      p.ty += 1.6 * monteNez - 4 * coup;
      p.tx += 3 * coup;
      p.oeil = 1 - max(monteNez * 0.8, coup);
      p.gueule = 0.35 * monteNez + 0.8 * coup;
      p.ob = 0.7 * coup;
      p.ecrase = 1 + 0.03 * monteNez - 0.08 * coup;
      p.by -= 2 * coup;
      break;
    }
    case 'ebroue': {
      // Il s'ébroue : la tête d'abord, puis tout le corps, puis la queue.
      const g = sin(t / 34);
      const tete = cloche(t, 0, 80, 520, 700);
      const corps = cloche(t, 160, 300, 700, 880);
      p.tr = g * 0.5 * tete;
      p.roule = -g * 0.24 * corps;
      p.op = -g * 0.8 * tete;
      p.ol = g * 0.8 * tete;
      p.oeil = 1 - tete;
      p.by -= 1.5 * corps;
      p.avpz += corps;
      p.avlz -= corps;
      p.qb = 0.8;
      p.qv = 9;
      break;
    }
    case 'guette':
      // Ras du sol, l'arrière-train qui frétille : il va bondir.
      p.by = 9.5;
      p.tang = -0.1;
      p.bx = -8 + sin(t / 55) * 0.8;
      p.roule = sin(t / 55) * 0.1;
      p.tx = 9;
      p.ty = 4.5;
      p.tt = 0.05;
      p.ob = -0.15;
      p.avpx = 10;
      p.avlx = 12;
      p.arpx = -6;
      p.arlx = -5;
      p.qh = 0.15;
      p.qc = 0.3;
      p.qb = 0.35;
      p.qv = 6;
      p.lacet = 0.35;
      break;
    case 'plonge': {
      // Le bond du renard : il monte droit, puis plonge le nez le premier.
      const e = a.elan;
      p.tang = 0.1;
      p.bascule = e * 0.95;
      p.arque = 0.35 - abs(e) * 0.2;
      p.avpx = 13;
      p.avlx = 12;
      p.avpy = p.avly = 9;
      p.arpx = -12;
      p.arlx = -13;
      p.arpy = p.arly = 9;
      p.tx = 8;
      p.ty = 8;
      p.ob = 0.6;
      p.qh = 0.1;
      p.qc = 0.1;
      p.lacet = 0.25;
      break;
    }
    case 'accroche': {
      // Pendu au bord par les pattes avant, il se hisse : l'arrière pédale.
      const g = sin(t / 80);
      p.bx = -4;
      p.by = 8;
      p.tang = 1.15;
      p.tx = 4;
      p.ty = 9;
      p.avpx = 10;
      p.avlx = 10;
      p.avpy = p.avly = 22;
      p.arpx = -1 + g * 3;
      p.arlx = -1 - g * 3;
      p.arpy = 2 + g * 2;
      p.arly = 2 - g * 2;
      p.lacet = 0.8;
      p.ob = 0.3;
      p.qh = -0.5;
      break;
    }
    case 'epie':
      // Derrière le bord, de face : on ne voit que les oreilles, puis les yeux, et deux pattes posées.
      assis();
      p.lacet = PI / 2;
      p.tl = sin(max(0, t - 500) / 330) * 0.45 * (1 - monte(t, 1500, 1800));
      p.avpx = p.avlx = 9;
      p.avpy = p.avly = 14;
      p.avpz = 6;
      p.avlz = -6;
      p.ob = -0.1;
      break;
    case 'regarde':
      assis();
      respire();
      p.tt = 0.34;
      p.ty += 0.8;
      p.tl = 0.2 + sin(t / 700) * 0.2;
      p.gueule = 0.3;
      break;
    case 'queue': {
      // Il tourne sur lui-même après sa queue, vraiment : on le voit de tous les côtés.
      const f = t / 240;
      p.lacet = 0.4 + t / 150;
      p.boucle = 0.75;
      p.tl = 0.5;
      p.tx = 7.5;
      p.ty = 6;
      p.tt = -0.15;
      p.by = 13.5 + abs(sin(f * PI)) * 1.4;
      [p.arpx, p.arpy] = patte(f, -9, 7, 3, 0.5);
      [p.avpx, p.avpy] = patte(f + 0.5, 7.5, 7, 3, 0.5);
      [p.arlx, p.arly] = patte(f + 0.5, -9, 7, 3, 0.5);
      [p.avlx, p.avly] = patte(f, 7.5, 7, 3, 0.5);
      p.ql = 0.7;
      p.qh = 0.3;
      p.gueule = 0.45;
      break;
    }
    case 'fier':
      // Le poitrail en avant, le menton haut.
      assis();
      respire();
      p.tang = 1.16;
      p.tt = 0.2;
      p.ty += 1.2;
      p.lacet = 0.75;
      p.qb = 0.4;
      p.qv = 2.6;
      break;
    case 'flocon': {
      // Il suit un flocon des yeux et le happe.
      assis();
      const k = monte(t, 1250, 1360) * (1 - monte(t, 1400, 1650));
      const suit = 1 - monte(t, 1300, 1700);
      p.tt = 0.42 * suit + 0.1 * k;
      p.tl = 0.25 + sin(t / 330) * 0.35 * suit;
      p.ty += 3.2 * k;
      p.tx += 2 * k;
      p.gueule = cloche(t, 1100, 1260, 1330, 1400);
      p.langue = cloche(t, 1600, 1750, 1950, 2100);
      p.oeil = 1 - monte(t, 1500, 1600) * (1 - monte(t, 1950, 2100));
      break;
    }
    case 'vertige':
      p.roule = sin(t / 210) * 0.16;
      p.tr = sin(t / 210 - 0.8) * 0.36;
      p.tl = 0.3 + cos(t / 210) * 0.3;
      p.ty -= 1;
      p.avpz = 6;
      p.avlz = -6;
      p.arpz = 6;
      p.arlz = -6;
      p.ob = 0.6;
      p.gueule = 0.3;
      p.langue = 0.5;
      break;
    case 'pousse': {
      // Un coup de museau dans la balle.
      const k = cloche(t, 0, 90, 130, 330);
      p.tang = -0.16;
      p.tx = 9 + 3.5 * k;
      p.ty = 3.5 - k;
      p.tt = -0.2 + 0.3 * k;
      p.bx += 2 * k;
      p.qb = 0.4;
      p.qv = 3;
      p.qh = 0.9;
      break;
    }
  }
  return p;
}

/** Combien de temps dure un mouvement qui a une fin (ms). */
export const DUREES: Partial<Record<Mouvement, number>> = {
  atterrit: 260,
  baille: 1500,
  etire: 2500,
  gratte: 2000,
  toilette: 2900,
  kon: 1500,
  salue: 1700,
  acquiesce: 1100,
  non: 620,
  dos: 2800,
  eternue: 1150,
  ebroue: 900,
  flocon: 2200,
  pousse: 330,
};

/** Combien de temps il met pour passer dans ce mouvement (ms) : vif quand il est vif. */
export const TRANSITION: Partial<Record<Mouvement, number>> = {
  marche: 70,
  galop: 45,
  saut: 45,
  atterrit: 22,
  vol: 40,
  plonge: 45,
  pousse: 30,
  ebroue: 40,
  eternue: 40,
  non: 40,
  gratte: 80,
  dort: 260,
  couche: 170,
  assis: 130,
  triste: 200,
  danse: 45,
  queue: 60,
};
