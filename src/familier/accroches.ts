// Où et comment s'accroche ce qu'il porte : autour du cou, en pendentif, en travers du dos, en ruban
// qui flotte. Les accessoires (parure.ts, parures-gacha.ts) s'en servent.

import type { Allures, Corps, Matieres, Os } from './corps';
import { enfant, roulis, tangage, vers, type Repere, type Tampon, type V3 } from './rendu';

const { sin, cos, PI, abs, max, min } = Math;
/** Ce qui se porte au cou : son jabot s'efface dessous (rempli par garde-robe.ts). */
export const AU_COU = new Set<string>();
export type Dessin = (g: Tampon, c: Corps, os: Os, a: Allures, mat: Matieres | null) => void;

/** Un disque plat, face à l'axe x du repère. */
export const disque = (g: Tampon, r: Repere, o: V3, ray: number, m: number | ((d: number, a: number) => number), t?: number) =>
  g.nappe(
    r,
    ray * 2,
    ray * 2,
    (u, v) => [o[0], o[1] + (v - 0.5) * 2 * ray, o[2] + (u - 0.5) * 2 * ray],
    (u, v) => {
      const d = Math.hypot(u - 0.5, v - 0.5) * 2;
      return d > 1 ? -1 : typeof m === 'number' ? m : m(d, Math.atan2(v - 0.5, u - 0.5));
    },
    t,
  );

/** Un ruban qui part d'un point et flotte derrière lui, plus haut quand il court. */
export function ruban(
  g: Tampon,
  c: Corps,
  depart: V3,
  long: number,
  larg: number,
  m: (u: number) => number,
  k: number,
  phase = 0,
  tombe = 0.9,
) {
  const v = min(1, max(c.mouvement === 'galop' ? 1 : c.mouvement === 'marche' ? 0.45 : c.mouvement === 'saut' || c.mouvement === 'vol' ? 0.8 : 0.08));
  const sens = -cos(c.cap());
  const pts: V3[] = [depart];
  let [x, y, z] = depart;
  for (let i = 1; i <= 7; i++) {
    const u = i / 7;
    const onde = sin(c.s / (150 - v * 70) - i * 0.9 + phase) * (0.18 + v * 0.35);
    const a = -tombe * (1 - v) * 1.35 + onde;
    x += ((sens >= 0 ? 1 : -1) * max(0.35, abs(sens)) * cos(a) * long * k) / 7;
    y += (sin(a) * long * k) / 7;
    z += -sin(c.cap()) * 0.3 * u;
    pts.push([x, max(y, 1.5), z]);
  }
  g.tube(pts, () => larg * k, m, 0.8);
}

/** Un collier autour du cou. */
export function collier(g: Tampon, os: Os, m: number, r: number, mu?: (u: number) => number) {
  const f = cou(os);
  const pts: V3[] = [];
  for (let i = 0; i <= 16; i++) {
    const an = (i / 16) * 2 * PI;
    pts.push(vers(f, cos(an) * 5.9, cos(an) * -0.8, sin(an) * 5.9));
  }
  g.tube(pts, () => r * os.k, mu ?? m, 0.8);
}
/** Le milieu du cou, incliné entre le poitrail et la tête. */
export function cou(os: Os): Repere {
  const a = vers(os.poitrail, 0.6, 2.6, 0);
  const b = vers(os.tete, -1.6, -6, 0);
  return { o: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], m: enfant({ o: [0, 0, 0], m: os.poitrail.m }, [0, 0, 0], tangage(-0.55)).m };
}
/** Ce qui pend devant le cou, toujours vers le bas. */
export function pend(os: Os, x: number, y: number, balance = 0): Repere {
  const f = cou(os);
  const o = vers(f, x, -0.8, 0);
  // L'avant du corps, à plat : le pendentif reste droit.
  const h = Math.hypot(os.sol.m[0], os.sol.m[6]) || 1;
  const [cx, cz] = [os.sol.m[0] / h, os.sol.m[6] / h];
  const k = os.k;
  const base: Repere = { o: [o[0], max(o[1] + (y + 1.5) * k * 0.5, 7.5), o[2] + 1.6 * max(1, k)], m: [cx * k, 0, -cz * k, 0, k, 0, cz * k, 0, cx * k] };
  return enfant(base, [0, 0, 0], roulis(balance));
}
/** En travers du dos : de la hanche à la nuque, côté proche. */
export function dos(os: Os): [V3, V3, number] {
  const a = vers({ o: os.echine[1], m: os.bassin.m }, -5, 4.6, 5.6);
  const b = vers({ o: os.echine[7], m: os.poitrail.m }, 1.5, 8.4, 4.2);
  return [a, b, 1];
}
