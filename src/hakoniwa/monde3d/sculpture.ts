// 箱庭 Le modelage : des volumes qui se fondent les uns dans les autres, comme une boule de glaise
// qu'on presse sur une autre, puis la peau est tirée dessus et peinte point par point.

import { BufferAttribute, BufferGeometry, Color } from 'three';

type P3 = [number, number, number];

export interface Volume {
  d: (x: number, y: number, z: number) => number;
  /** Bornes approchées : centre et rayon. */
  c: P3;
  r: number;
  couleur: Color;
  /** Douceur de la jonction avec le reste. */
  k: number;
  /** De la peinture seulement (fondu en unités), ou un creux. */
  flou?: number;
  creux?: boolean;
}
interface Options {
  /** Douceur de la jonction. */
  k?: number;
  /** Rotation en radians. */
  t?: P3;
  /** Ne fait que peindre, avec ce fondu. */
  peint?: number;
  creux?: boolean;
}

const couleurs = new Map<string, Color>();
const coul = (c: string) => couleurs.get(c) ?? (couleurs.set(c, new Color(c)), couleurs.get(c)!);

/** Une boule étirée, tournée. */
export function oeuf(x: number, y: number, z: number, rx: number, ry: number, rz: number, couleur: string, o: Options = {}): Volume {
  const [a, b, c] = o.t ?? [0, 0, 0];
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  const droit = !o.t;
  const d = (px: number, py: number, pz: number) => {
    let X = px - x;
    let Y = py - y;
    let Z = pz - z;
    if (!droit) {
      // L'inverse de la rotation XYZ.
      const x1 = cc * X + sc * Y;
      const y1 = -sc * X + cc * Y;
      const x2 = cb * x1 - sb * Z;
      const z2 = sb * x1 + cb * Z;
      X = x2;
      Y = ca * y1 + sa * z2;
      Z = -sa * y1 + ca * z2;
    }
    const k0 = Math.sqrt((X / rx) ** 2 + (Y / ry) ** 2 + (Z / rz) ** 2);
    const k1 = Math.sqrt((X / (rx * rx)) ** 2 + (Y / (ry * ry)) ** 2 + (Z / (rz * rz)) ** 2);
    return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  };
  return { d, c: [x, y, z], r: Math.max(rx, ry, rz), couleur: coul(couleur), k: o.k ?? 0.06, flou: o.peint, creux: o.creux };
}

/** Un fuseau d'un point à l'autre, d'un rayon à l'autre : pattes, oreilles, queues. */
export function fuseau(a: P3, b: P3, ra: number, rb: number, couleur: string, o: Options & { plat?: number } = {}): Volume {
  const plat = o.plat ?? 1;
  const [ax, ay, az] = a;
  const [bx, by, bz] = [b[0] - ax, b[1] - ay, (b[2] - az) / plat];
  const l2 = bx * bx + by * by + bz * bz;
  const d = (px: number, py: number, pz: number) => {
    const X = px - ax;
    const Y = py - ay;
    const Z = (pz - az) / plat;
    const h = Math.max(0, Math.min(1, (X * bx + Y * by + Z * bz) / l2));
    return (Math.sqrt((X - bx * h) ** 2 + (Y - by * h) ** 2 + (Z - bz * h) ** 2) - (ra + (rb - ra) * h)) * Math.min(1, plat);
  };
  return {
    d,
    c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    r: Math.sqrt(l2) / 2 + Math.max(ra, rb),
    couleur: coul(couleur),
    k: o.k ?? 0.05,
    flou: o.peint,
    creux: o.creux,
  };
}

/** Une dernière touche : rend la couleur à poser et sa force. */
export type Pinceau = (x: number, y: number, z: number) => [string, number] | null;

const memo = new Map<string, BufferGeometry>();

/** Tire la peau sur les volumes. `cle` : le même modelage n'est calculé qu'une fois. */
export function modeler(cle: string, volumes: Volume[], pas = 0.032, pinceau?: Pinceau): BufferGeometry {
  const deja = memo.get(cle);
  if (deja) return deja;
  const pleins = volumes.filter((v) => v.flou === undefined && !v.creux);
  const creux = volumes.filter((v) => v.creux);
  const peints = volumes.filter((v) => v.flou !== undefined);
  const champ = (x: number, y: number, z: number) => {
    let d = pleins[0].d(x, y, z);
    for (let i = 1; i < pleins.length; i++) {
      const v = pleins[i];
      const e = v.d(x, y, z);
      const h = Math.max(v.k - Math.abs(d - e), 0) / v.k;
      d = Math.min(d, e) - h * h * v.k * 0.25;
    }
    for (const v of creux) {
      const e = -v.d(x, y, z);
      const h = Math.max(v.k - Math.abs(d - e), 0) / v.k;
      d = Math.max(d, e) + h * h * v.k * 0.25;
    }
    return d;
  };
  const min: P3 = [Infinity, Infinity, Infinity];
  const max: P3 = [-Infinity, -Infinity, -Infinity];
  for (const v of pleins)
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], v.c[i] - v.r - 0.05);
      max[i] = Math.max(max[i], v.c[i] + v.r + 0.05);
    }
  const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / pas / 4) * 4 + 1);
  const val = new Float32Array(nx * ny * nz).fill(1);
  const ix = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  // Par paquets : loin de la surface, on ne calcule rien.
  const rayon = pas * 4 * 0.87 + pas;
  for (let k = 0; k < nz - 1; k += 4)
    for (let j = 0; j < ny - 1; j += 4)
      for (let i = 0; i < nx - 1; i += 4) {
        const m = champ(min[0] + (i + 2) * pas, min[1] + (j + 2) * pas, min[2] + (k + 2) * pas);
        const loin = Math.abs(m) > rayon * 1.5;
        for (let c = k; c <= k + 4; c++)
          for (let b = j; b <= j + 4; b++)
            for (let a = i; a <= i + 4; a++) {
              const n = ix(a, b, c);
              if (loin) {
                if (val[n] === 1) val[n] = m;
              } else val[n] = champ(min[0] + a * pas, min[1] + b * pas, min[2] + c * pas);
            }
      }
  // Un point par case traversée, puis un carré par arête traversée.
  const pts: number[] = [];
  const case_ = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let [sx, sy, sz, n] = [0, 0, 0, 0];
        const arete = (a: number, b: number, c: number, x: number, y: number, z: number) => {
          const u = val[ix(i + a, j + b, k + c)];
          const w = val[ix(i + a + x, j + b + y, k + c + z)];
          if (u < 0 === w < 0) return;
          const t = u / (u - w);
          sx += a + x * t;
          sy += b + y * t;
          sz += c + z * t;
          n++;
        };
        for (const p of [0, 1])
          for (const q of [0, 1]) {
            arete(0, p, q, 1, 0, 0);
            arete(p, 0, q, 0, 1, 0);
            arete(p, q, 0, 0, 0, 1);
          }
        if (!n) continue;
        case_[ix(i, j, k)] = pts.length / 3;
        pts.push(min[0] + (i + sx / n) * pas, min[1] + (j + sy / n) * pas, min[2] + (k + sz / n) * pas);
      }
  const tris: number[] = [];
  const carre = (a: number, b: number, c: number, d: number, sens: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (sens) tris.push(a, b, c, a, c, d);
    else tris.push(a, c, b, a, d, c);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const u = val[ix(i, j, k)] < 0;
        if (u !== val[ix(i + 1, j, k)] < 0) carre(case_[ix(i, j - 1, k - 1)], case_[ix(i, j, k - 1)], case_[ix(i, j, k)], case_[ix(i, j - 1, k)], u);
        if (u !== val[ix(i, j + 1, k)] < 0) carre(case_[ix(i - 1, j, k - 1)], case_[ix(i - 1, j, k)], case_[ix(i, j, k)], case_[ix(i, j, k - 1)], u);
        if (u !== val[ix(i, j, k + 1)] < 0) carre(case_[ix(i - 1, j - 1, k)], case_[ix(i, j - 1, k)], case_[ix(i, j, k)], case_[ix(i - 1, j, k)], u);
      }
  const n = pts.length / 3;
  const nor = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const c = new Color();
  const e = pas * 0.6;
  for (let i = 0; i < n; i++) {
    let [x, y, z] = [pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]];
    let gx = champ(x + e, y, z) - champ(x - e, y, z);
    let gy = champ(x, y + e, z) - champ(x, y - e, z);
    let gz = champ(x, y, z + e) - champ(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1;
    [gx, gy, gz] = [gx / l, gy / l, gz / l];
    // On ramène le point tout contre la surface : plus de marches d'escalier.
    const ecart = Math.max(-pas, Math.min(pas, champ(x, y, z)));
    [x, y, z] = [x - gx * ecart, y - gy * ecart, z - gz * ecart];
    pts[i * 3] = x;
    pts[i * 3 + 1] = y;
    pts[i * 3 + 2] = z;
    nor.set([gx, gy, gz], i * 3);
    let total = 0;
    let [r, g, b] = [0, 0, 0];
    const ds = pleins.map((v) => v.d(x, y, z));
    const pres = Math.min(...ds);
    pleins.forEach((v, q) => {
      const w = Math.exp(-(ds[q] - pres) / 0.014);
      total += w;
      r += v.couleur.r * w;
      g += v.couleur.g * w;
      b += v.couleur.b * w;
    });
    c.setRGB(r / total, g / total, b / total);
    for (const v of peints) {
      const f = v.flou!;
      const t = Math.max(0, Math.min(1, 0.5 - v.d(x, y, z) / (2 * f)));
      if (t > 0) c.lerp(v.couleur, t * t * (3 - 2 * t));
    }
    const p = pinceau?.(x, y, z);
    if (p && p[1] > 0) c.lerp(coul(p[0]), Math.min(1, p[1]));
    col.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
  geo.setAttribute('normal', new BufferAttribute(nor, 3));
  geo.setAttribute('color', new BufferAttribute(col, 3));
  geo.setIndex(tris);
  // Gardé d'une ouverture à l'autre : le modelage est ce qui coûte le plus.
  geo.userData.garde = true;
  memo.set(cle, geo);
  return geo;
}
