// 箱庭 La vie des habitants quand personne ne leur demande rien : respirer, cligner, bouger une
// oreille, suivre des yeux celui qui agit. La queue et les oreilles ont leur propre élan.

import { Vector3 } from 'three';
import { NOM, type Id } from '../lexique';
import type { Figurine, Humeur } from './creatures';

/** Un ressort amorti : il suit sa cible avec un peu de retard, dépasse, revient. */
class Ressort {
  x = 0;
  v = 0;
  constructor(
    private raideur: number,
    private frein: number,
  ) {}
  vers(cible: number, dt: number) {
    // Par petits pas : une image longue ne fait pas exploser le ressort.
    for (let reste = dt; reste > 0; reste -= 0.012) {
      const h = Math.min(0.012, reste);
      this.v += (this.raideur * (cible - this.x) - this.frein * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

/** Les petites manies, quand tout est calme. */
type Manie = 'saute' | 'tend' | 'tique' | 'etire' | 'salue' | 'picore' | 'baille';
const MANIES: Partial<Record<Id, Manie[]>> = {
  kitsune: ['tend', 'tique', 'salue', 'etire'],
  neko: ['etire', 'baille', 'tique', 'tend'],
  inu: ['saute', 'salue', 'tend'],
  tanuki: ['baille', 'tend', 'etire'],
  tori: ['picore', 'saute', 'tend'],
  usagi: ['saute', 'tique', 'tique', 'tend'],
  kame: ['baille', 'tend', 'etire'],
};
const DUREE: Record<Manie, number> = { saute: 0.75, tend: 1.9, tique: 0.6, etire: 1.6, salue: 1.4, picore: 1.1, baille: 1.7 };

export interface Pose {
  teteY: number;
  teteZ: number;
  brasZ: number;
}
export type Etat = 'debout' | 'dort' | 'assis' | 'nage' | 'bain' | 'tambour' | 'cache';

export interface Vie {
  base: Pose;
  etat: Etat;
  /** Il porte quelque chose devant lui. */
  porte: boolean;
  /** Une scène le tient : la vie calme se retire. */
  occupe: boolean;
  humeur: Humeur;
  /** Une humeur de passage, et jusqu'à quand. */
  passage: { h: Humeur; fin: number } | null;
  manie: { m: Manie; t: number } | null;
  prochaine: number;
  cligne: number;
  graine: number;
  avant: Vector3;
  lacet: number;
  queue: Ressort;
  dresse: Ressort;
  oreilles: Ressort;
  regard: { x: number; y: number };
  dernier: number;
}

export const neuve = (f: Figurine, graine: number): Vie => ({
  base: { teteY: f.tete.position.y, teteZ: f.tete.position.z, brasZ: f.id === 'tori' ? 0.25 : 0.5 },
  etat: 'debout',
  porte: false,
  occupe: false,
  humeur: 'calme',
  passage: null,
  manie: null,
  prochaine: 2 + graine * 1.3,
  cligne: 1 + graine * 0.7,
  graine,
  avant: new Vector3(NaN),
  lacet: 0,
  queue: new Ressort(90, 9),
  dresse: new Ressort(120, 10),
  oreilles: new Ressort(150, 11),
  regard: { x: 0, y: 0 },
  dernier: 0,
});

/** Les bras au repos, ou autour de ce qu'on porte. */
export function tenir(f: Figurine, v: Vie) {
  f.bras.forEach((b, i) => {
    const s = i ? 1 : -1;
    if (v.porte && f.id !== 'tori') b.rotation.set(-1.15, 0, s * -0.12);
    else b.rotation.set(0, 0, s * v.base.brasZ);
  });
}
/** Tout revient à la pose neutre : la scène est finie, ou elle recommence. */
export function remettre(f: Figurine, v: Vie) {
  f.corps.position.set(0, 0, 0);
  f.corps.rotation.set(0, 0, 0);
  f.corps.scale.setScalar(1);
  f.tete.rotation.set(0, 0, 0);
  f.tete.position.set(0, v.base.teteY, v.base.teteZ);
  f.tete.scale.setScalar(1);
  f.pieds.forEach((p) => p.rotation.set(0, 0, 0));
  f.bouche(0);
  tenir(f, v);
}
/** Couché sur le côté ; l'oiseau rentre la tête, la tortue rentre dans sa carapace. */
export function coucher(f: Figurine, v: Vie, k: number) {
  if (f.id === 'tori') {
    f.corps.position.y = -0.1 * k;
    f.tete.rotation.x = 0.55 * k;
    f.tete.rotation.y = 0.5 * k;
    return;
  }
  if (f.id === 'kame') {
    f.tete.position.y = v.base.teteY - 0.34 * k;
    f.tete.scale.setScalar(1 - 0.18 * k);
    f.corps.position.y = -0.1 * k;
    f.bras.forEach((b, i) => (b.rotation.z = (i ? 1 : -1) * (0.5 - 0.45 * k)));
    return;
  }
  f.corps.rotation.x = -0.14 * k;
  f.corps.rotation.z = 1.22 * k;
  f.corps.position.set(0.35 * k, 0.27 * k, 0);
  f.pieds.forEach((p, i) => (p.rotation.x = (i ? -0.5 : -0.8) * k));
  f.bras.forEach((b, i) => b.rotation.set(-0.9 * k, 0, (i ? 1 : -1) * (0.5 - 0.3 * k)));
}
export function asseoir(f: Figurine, k: number) {
  f.corps.position.y = -0.13 * k;
  f.pieds.forEach((p, i) => p.rotation.set(-1.25 * k, (i ? 1 : -1) * 0.22 * k, 0));
}

const borne = (x: number, m: number) => Math.max(-m, Math.min(m, x));

export interface Air {
  t: number;
  dt: number;
  calme: boolean;
  pluie: number;
  neige: number;
  vent: number;
  nuit: number;
  /** Ce que tout le monde regarde, s'il se passe quelque chose. */
  attention: Vector3 | null;
  camera: Vector3;
  /** Dehors et sans abri. */
  mouille: boolean;
}

const ici = new Vector3();

/** Une image de vie calme pour un habitant. */
export function vivre(f: Figurine, v: Vie, a: Air) {
  const { t, dt } = a;
  const etre = NOM.get(f.id)?.genre === 'etre';
  const c = a.calme ? 0 : 1;
  const g = v.graine * 1.7;
  const dort = v.etat === 'dort';
  f.racine.getWorldPosition(ici);

  // ——— Le visage ———
  if (v.passage && t > v.passage.fin) v.passage = null;
  const h: Humeur = dort ? 'dort' : (v.passage?.h ?? (v.etat === 'bain' ? 'joie' : v.humeur));
  f.humeur(h);
  if (h === 'calme' || h === 'effort' || h === 'triste') {
    if (t > v.cligne + 0.13) v.cligne = t + 1.6 + ((t * 7.3 + g) % 3.4);
    f.cligner(t > v.cligne);
  } else f.cligner(false);

  // ——— L'élan : la queue et les oreilles suivent avec du retard ———
  if (Number.isNaN(v.avant.x)) v.avant.copy(ici);
  const lacet = f.racine.rotation.y;
  if (dt > 0 && c) {
    const saut = borne((ici.y + f.corps.position.y - v.avant.y) / dt, 6);
    const vire = borne((lacet - v.lacet) / dt, 9);
    const va = borne(Math.hypot(ici.x - v.avant.x, ici.z - v.avant.z) / dt, 7);
    v.queue.vers(-vire * 0.09, dt);
    v.dresse.vers(-saut * 0.1 + va * 0.05, dt);
    v.oreilles.vers(-saut * 0.07 - va * 0.03 - 0.22 * a.vent, dt);
  }
  v.avant.set(ici.x, ici.y + f.corps.position.y, ici.z);
  v.lacet = lacet;
  if (f.queue) {
    const gai = h === 'joie' ? 2.2 : 1;
    const remue = dort ? 0.05 * Math.sin(t * 0.8 + g) : (f.id === 'inu' ? 0.42 : 0.24) * Math.sin(t * (f.id === 'inu' ? 7 : 2.4) * gai + g);
    f.queue.rotation.y = c * (remue + v.queue.x);
    f.queue.rotation.x = c * (v.dresse.x + 0.06 * Math.sin(t * 1.3 + g) + (h === 'triste' ? -0.5 : 0));
  }
  const basses = (h === 'triste' ? 0.42 : 0) + (a.mouille ? 0.26 : 0) + (dort ? 0.2 : 0);
  f.oreilles.forEach((o, i) => {
    const s = i ? 1 : -1;
    const tique = v.manie?.m === 'tique' && i === v.graine % 2 ? 0.35 * Math.sin((v.manie.t / DUREE.tique) * Math.PI * 4) : 0;
    o.rotation.z = (o.userData.repos as number) + s * (-v.oreilles.x * c - basses + tique);
    o.rotation.x = v.oreilles.x * 0.8 * c;
  });
  if (v.occupe) {
    v.manie = null;
    return;
  }

  // ——— Le souffle ———
  const s = dort ? 0.035 * Math.sin(t * 1.5 + g) : 0.013 * Math.sin(t * 2.3 + g);
  const frisson = a.mouille && !dort ? 0.02 * Math.sin(t * 38) * Math.max(0, Math.sin(t * 1.1 + g)) : 0;
  f.corps.scale.set(1 - s * c * 0.5 + frisson * c, 1 + s * c, 1 - s * c * 0.5);
  if (!etre || dort || !f.pieds.length) return;

  // ——— Le regard : vers celui qui agit, sinon vers nous de temps en temps ———
  const cible = a.attention ?? (Math.sin(t * 0.31 + g * 2) > 0.25 ? a.camera : null);
  let lx = 0.22 * Math.sin(t * 0.43 + g * 2);
  let ly = 0;
  if (cible) {
    const dx = cible.x - ici.x;
    const dz = cible.z - ici.z;
    if (Math.hypot(dx, dz) > 0.2) {
      const e = Math.atan2(dx, dz) - lacet;
      lx = borne(Math.atan2(Math.sin(e), Math.cos(e)), 0.85) * (a.attention ? 1 : 0.5);
      ly = borne(-Math.atan2(cible.y - (ici.y + f.haut * 0.75), Math.hypot(dx, dz)), 0.5) * (a.attention ? 0.9 : 0.35);
    }
  }
  const pas = 1 - Math.exp(-dt * 5);
  v.regard.x += (lx - v.regard.x) * pas;
  v.regard.y += (ly - v.regard.y) * pas;
  f.tete.rotation.set(v.regard.y * c, v.regard.x * c, 0.05 * c * Math.sin(t * 0.8 + g));

  // ——— Une manie, parfois ———
  if (v.manie) {
    v.manie.t += dt;
    if (v.manie.t >= DUREE[v.manie.m]) {
      v.manie = null;
      v.prochaine = t + 3.5 + ((t * 3.7 + g * 5) % 6);
      f.bouche(0);
      if (v.etat === 'debout') {
        f.corps.position.y = 0;
        f.corps.rotation.set(0, 0, 0);
        tenir(f, v);
      }
    }
  } else if (c && t > v.prochaine && v.etat === 'debout') {
    const ms = MANIES[f.id] ?? ['tend'];
    v.manie = { m: ms[Math.floor(t * 13 + g) % ms.length], t: 0 };
  }
  const m = v.manie;
  if (!m || v.etat !== 'debout') return;
  const k = m.t / DUREE[m.m];
  const o = Math.sin(Math.PI * k);
  switch (m.m) {
    case 'saute': {
      const b = Math.abs(Math.sin(Math.PI * 2 * k));
      f.corps.position.y = 0.16 * b;
      f.corps.scale.set(1 - 0.06 * (b - 0.4), 1 + 0.09 * (b - 0.4), 1 - 0.06 * (b - 0.4));
      break;
    }
    case 'tend':
      f.tete.rotation.z += 0.26 * o * (v.graine % 2 ? 1 : -1);
      break;
    case 'etire':
      f.corps.scale.y *= 1 + 0.08 * o;
      if (!v.porte) f.bras.forEach((b, i) => (b.rotation.z = (i ? 1 : -1) * (v.base.brasZ + 1.9 * o)));
      f.tete.rotation.x -= 0.2 * o;
      if (k > 0.2 && k < 0.8) f.humeur('joie');
      break;
    case 'salue':
      if (!v.porte && f.bras[1]) f.bras[1].rotation.z = v.base.brasZ + o * (2 + 0.35 * Math.sin(m.t * 16));
      f.humeur('joie');
      break;
    case 'picore':
      f.corps.rotation.x = 0.75 * Math.max(0, Math.sin(Math.PI * 3 * k));
      break;
    case 'baille':
      f.bouche(o);
      f.tete.rotation.x -= 0.22 * o;
      if (k > 0.25 && k < 0.8) f.humeur('joie');
      break;
  }
}
