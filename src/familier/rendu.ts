// Le petit moteur du renard : des volumes (boules, ellipsoïdes, tubes, plaques) posés dans l'espace,
// aplatis sur une grille de pixels avec une profondeur, puis ombrés en cinq tons comme un dessin de
// pixel art. Pas de WebGL : quelques milliers de pixels par image, en entiers, sans rien allouer.
// Repère de l'écran : X à droite, Y vers le haut, Z vers nous.

export type V3 = [number, number, number];

/** Un repère : la matrice (colonnes = axes x, y, z du repère) et l'origine. */
export interface Repere {
  m: number[];
  o: V3;
}
export const REPERE: Repere = { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], o: [0, 0, 0] };

export const vers = (r: Repere, x: number, y: number, z: number): V3 => [
  r.o[0] + r.m[0] * x + r.m[1] * y + r.m[2] * z,
  r.o[1] + r.m[3] * x + r.m[4] * y + r.m[5] * z,
  r.o[2] + r.m[6] * x + r.m[7] * y + r.m[8] * z,
];
const fois = (a: number[], b: number[]) => {
  const c = new Array<number>(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return c;
};
/** Lacet : le nez (x) se tourne vers nous (z). */
export const lacet = (a: number) => [Math.cos(a), 0, -Math.sin(a), 0, 1, 0, Math.sin(a), 0, Math.cos(a)];
/** Tangage : le nez se lève. */
export const tangage = (a: number) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
/** Roulis : la tête se penche sur le côté. */
export const roulis = (a: number) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
/** Un repère posé dans un autre : d'abord l'origine, puis les rotations dans l'ordre. */
export const enfant = (p: Repere, o: V3, ...rot: number[][]): Repere => ({ o: vers(p, ...o), m: rot.reduce(fois, p.m) });
/** Le même repère, agrandi. */
export const agrandi = (p: Repere, k: number): Repere => ({ o: p.o, m: p.m.map((v) => v * k) });

// ——— Les couleurs : chaque matière a cinq tons ———

const rvb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const hex = (v: number[]) =>
  `#${v
    .map((x) =>
      Math.max(0, Math.min(255, Math.round(x)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
export const melange = (a: string, b: string, k: number) => {
  const [x, y] = [rvb(a), rvb(b)];
  return hex(x.map((v, i) => v + (y[i] - v) * k));
};
export const clarte = (c: string) => {
  const [r, g, b] = rvb(c);
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
};
/** Une teinte (0 à 360) en #rrggbb. */
export function teinte(h: number, s = 0.8, l = 0.6): string {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + (((h % 360) + 360) % 360) / 30) % 12;
    return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
  };
  return hex([f(0), f(8), f(4)]);
}

/** ABGR, comme ImageData sur une machine petit-boutiste. */
export const paquet = (c: string) => {
  const [r, g, b] = rvb(c);
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
};
const RAMPES: Uint32Array[] = [];
const CONNUES = new Map<string, number>();
/** Les matières qui brillent d'elles-mêmes : la nuit ne les éteint pas. */
const BRILLANTES = new Set<number>();
export const rampe = (n: number) => RAMPES[n];
/** La même rampe, avec un ton de plus entre chacun : pour les dessins fins. */
const FINES: Uint32Array[] = [];
export function rampeFine(n: number): Uint32Array {
  let r = FINES[n];
  if (!r) {
    const a = RAMPES[n];
    r = FINES[n] = new Uint32Array(9);
    for (let i = 0; i < 9; i++) r[i] = i % 2 ? moyenne(a[(i - 1) / 2], a[(i + 1) / 2], 0.5) : a[i / 2];
  }
  return r;
}
/** Entre deux couleurs déjà rangées comme dans une image. */
export const moyenne = (a: number, b: number, k: number) => {
  let v = 0xff000000;
  for (const d of [0, 8, 16]) {
    const [x, y] = [(a >>> d) & 255, (b >>> d) & 255];
    v |= Math.round(x + (y - x) * k) << d;
  }
  return v >>> 0;
};
export const brille = (n: number) => BRILLANTES.has(n);
/** La matière d'une couleur : trait, ombre, base, clair, éclat. Rend son numéro. */
export function matiere(base: string, ombre?: string): number {
  const cle = base + (ombre ?? '');
  let n = CONNUES.get(cle);
  if (n === undefined) {
    const l = clarte(base);
    // L'ombre tire vers le violet, la lumière vers le jaune : la couleur reste vivante.
    const sombre = ombre ?? melange(base, l > 0.6 ? '#8a6a9a' : '#1a0c20', l > 0.6 ? 0.42 : 0.45);
    const trait = melange(sombre, '#160a12', l > 0.6 ? 0.62 : 0.6);
    const lumiere = l < 0.25 ? '#8a7f9a' : '#fff3c8';
    n = RAMPES.length;
    RAMPES.push(
      Uint32Array.from([
        paquet(trait),
        paquet(melange(base, sombre, 0.72)),
        paquet(base),
        paquet(melange(base, lumiere, l > 0.85 ? 0.3 : 0.17)),
        paquet(melange(base, l < 0.25 ? '#b8aec8' : '#fffbe8', l > 0.85 ? 0.8 : 0.34)),
      ]),
    );
    CONNUES.set(cle, n);
  }
  return n;
}
/** Une matière qui brille d'elle-même : la même couleur partout, à peine plus claire au cœur. */
export function lueur(base: string): number {
  const cle = `${base}*`;
  let n = CONNUES.get(cle);
  if (n === undefined) {
    n = RAMPES.length;
    BRILLANTES.add(n);
    RAMPES.push(
      Uint32Array.from([
        paquet(melange(base, '#3a1020', 0.35)),
        paquet(base),
        paquet(base),
        paquet(melange(base, '#ffffff', 0.25)),
        paquet(melange(base, '#ffffff', 0.55)),
      ]),
    );
    CONNUES.set(cle, n);
  }
  return n;
}

/** Choisit la matière d'un point : normale ou position dans le repère de la pièce ; -1 : rien ici. `tete` : c'est la tête. */
export type Peau = (x: number, y: number, z: number, tete?: boolean) => number;

// La lumière vient d'en haut, un peu de côté et devant.
const LX = -0.3;
const LY = 0.78;
const LZ = 0.55;
const ton = (n: number) => (n > 0.9 ? 4 : n > 0.6 ? 3 : n > 0.02 ? 2 : 1);
/** Neuf tons au lieu de cinq, rangés de deux en deux dans la même échelle (2 = ton 1, 4 = ton 2…). */
const tonFin = (n: number) => (n > 0.97 ? 8 : n > 0.86 ? 7 : n > 0.64 ? 6 : n > 0.4 ? 5 : n > 0.08 ? 4 : n > -0.28 ? 3 : 2);

/** Une lumière derrière lui : sa couleur (voir `paquet`), sa force (0 à 1), le côté d'où elle vient. */
export interface ContreJour {
  c: number;
  force: number;
  cote: 1 | -1;
}

export class Tampon {
  readonly l: number;
  readonly h: number;
  readonly mat: Int16Array;
  readonly tons: Int8Array;
  readonly prof: Float32Array;
  readonly piece: Uint8Array;
  /** Le point du sol, sous le corps. */
  cx: number;
  cy: number;
  /** Zone touchée. */
  x0 = 0;
  y0 = 0;
  x1 = -1;
  y1 = -1;
  /** La pièce qu'on dessine : deux pièces voisines sont séparées par un trait d'ombre. */
  p = 0;
  /** Décale tous les tons (les pattes du fond sont dans l'ombre). */
  assombrit = 0;
  /** Rien sous cette ligne (il est derrière un bord). */
  coupe = 1e9;
  /** Dessin fin : neuf tons, le poil peint mèche par mèche (voir `poil`), un liseré de lumière. */
  readonly fin: boolean;
  /** La force du poil sur ce qu'on dessine : 0 pour le tissu, le bois, le métal. */
  poil = 0;
  /** L'écart de profondeur à partir duquel un trait sépare deux pièces. */
  seuil = 2.2;

  constructor(l: number, h: number, cx: number, cy: number, fin = false) {
    this.fin = fin;
    if (fin) this.seuil = 3.4;
    this.l = l;
    this.h = h;
    this.cx = cx;
    this.cy = cy;
    this.mat = new Int16Array(l * h).fill(-1);
    this.tons = new Int8Array(l * h);
    this.prof = new Float32Array(l * h).fill(-1e9);
    this.piece = new Uint8Array(l * h);
  }
  vider() {
    this.mat.fill(-1);
    this.prof.fill(-1e9);
    this.x0 = this.l;
    this.y0 = this.h;
    this.x1 = -1;
    this.y1 = -1;
    this.assombrit = 0;
    this.poil = 0;
    this.p = 0;
    this.coupe = 1e9;
  }
  private poser(i: number, X: number, Y: number, z: number, m: number, t: number) {
    this.prof[i] = z;
    this.mat[i] = m;
    this.tons[i] = this.fin ? Math.max(2, t - this.assombrit * 2) : Math.max(1, t - this.assombrit);
    this.piece[i] = this.p;
    if (X < this.x0) this.x0 = X;
    if (X > this.x1) this.x1 = X;
    if (Y < this.y0) this.y0 = Y;
    if (Y > this.y1) this.y1 = Y;
  }
  /** Le ton d'une pente ; dans un dessin fin, les mèches du poil l'éclairent ou l'ombrent un peu. */
  private ton(n: number, x: number, y: number, z: number) {
    if (!this.fin) return ton(n);
    if (this.poil) n += Math.sin(x * 0.9 + y * 0.55 + Math.sin(z * 0.7 + x * 0.3) * 1.6) * Math.sin(y * 1.25 - x * 0.35 + z * 0.8) * this.poil;
    return tonFin(n);
  }
  /** Un pixel, à une profondeur, avec son ton. */
  point(v: V3, m: number, t = 2, avance = 0) {
    this.pixel(Math.round(this.cx + v[0]), Math.round(this.cy - v[1]), v[2] + avance, m, t);
  }
  pixel(X: number, Y: number, z: number, m: number, t = 2) {
    if (X < 0 || Y < 0 || X >= this.l || Y >= this.h || Y >= this.coupe) return;
    const i = Y * this.l + X;
    if (z > this.prof[i]) this.poser(i, X, Y, z, m, this.fin ? t * 2 : t);
  }
  /** Une boule ; sa peau reçoit la place du point par rapport au centre, à l'écran. */
  boule(c: V3, r: number, m: number | Peau) {
    const X0 = Math.max(0, Math.ceil(this.cx + c[0] - r));
    const X1 = Math.min(this.l - 1, Math.floor(this.cx + c[0] + r));
    const Y0 = Math.max(0, Math.ceil(this.cy - c[1] - r));
    const Y1 = Math.min(this.h - 1, this.coupe - 1, Math.floor(this.cy - c[1] + r));
    const r2 = r * r;
    for (let Y = Y0; Y <= Y1; Y++) {
      const dy = this.cy - Y - c[1];
      for (let X = X0; X <= X1; X++) {
        const dx = X - this.cx - c[0];
        const d = r2 - dx * dx - dy * dy;
        if (d < 0) continue;
        const dz = Math.sqrt(d);
        const i = Y * this.l + X;
        if (c[2] + dz > this.prof[i])
          this.poser(
            i,
            X,
            Y,
            c[2] + dz,
            typeof m === 'number' ? m : m(dx, dy, dz),
            this.ton((dx * LX + dy * LY + dz * LZ) / r, c[0] + dx, c[1] + dy, 0),
          );
      }
    }
  }
  /** Un ellipsoïde dans un repère ; la peau reçoit la position du point dans ce repère. */
  oeuf(rep: Repere, o: V3, r: V3, peau: number | Peau) {
    const c = vers(rep, ...o);
    const m = rep.m;
    // A = Σ axe·axeᵀ / (r·|axe|²)² ; les axes portent déjà l'échelle.
    let [a, b, d, e, f, g] = [0, 0, 0, 0, 0, 0];
    let [ex, ey] = [0, 0];
    for (let k = 0; k < 3; k++) {
      const [ux, uy, uz] = [m[k], m[3 + k], m[6 + k]];
      const n2 = ux * ux + uy * uy + uz * uz;
      const q = 1 / (r[k] * r[k] * n2 * n2);
      a += ux * ux * q;
      b += ux * uy * q;
      d += uy * uy * q;
      e += ux * uz * q;
      f += uy * uz * q;
      g += uz * uz * q;
      ex += ux * ux * r[k] * r[k];
      ey += uy * uy * r[k] * r[k];
    }
    ex = Math.sqrt(ex);
    ey = Math.sqrt(ey);
    const X0 = Math.max(0, Math.ceil(this.cx + c[0] - ex));
    const X1 = Math.min(this.l - 1, Math.floor(this.cx + c[0] + ex));
    const Y0 = Math.max(0, Math.ceil(this.cy - c[1] - ey));
    const Y1 = Math.min(this.h - 1, this.coupe - 1, Math.floor(this.cy - c[1] + ey));
    const s2 = m[0] * m[0] + m[3] * m[3] + m[6] * m[6];
    for (let Y = Y0; Y <= Y1; Y++) {
      const y = this.cy - Y - c[1];
      for (let X = X0; X <= X1; X++) {
        const x = X - this.cx - c[0];
        const B = e * x + f * y;
        const D = B * B - g * (a * x * x + 2 * b * x * y + d * y * y - 1);
        if (D < 0) continue;
        const z = (-B + Math.sqrt(D)) / g;
        const i = Y * this.l + X;
        if (c[2] + z <= this.prof[i]) continue;
        let mat: number;
        if (typeof peau === 'number') mat = peau;
        else {
          mat = peau(
            o[0] + (m[0] * x + m[3] * y + m[6] * z) / s2,
            o[1] + (m[1] * x + m[4] * y + m[7] * z) / s2,
            o[2] + (m[2] * x + m[5] * y + m[8] * z) / s2,
          );
          if (mat < 0) continue;
        }
        const nx = a * x + b * y + e * z;
        const ny = b * x + d * y + f * z;
        const nz = e * x + f * y + g * z;
        this.poser(i, X, Y, c[2] + z, mat, this.ton((nx * LX + ny * LY + nz * LZ) / Math.hypot(nx, ny, nz), x, y, 0));
      }
    }
  }
  /** Un tube : des boules serrées le long d'une ligne (points déjà à l'écran), rayon et matière selon l'avancée. */
  tube(pts: V3[], r: (u: number) => number, m: number | ((u: number) => number | Peau), pas = 1.3) {
    let total = 0;
    const L: number[] = [0];
    for (let i = 1; i < pts.length; i++)
      L.push((total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])));
    const n = Math.max(1, Math.ceil(total / pas));
    let j = 1;
    for (let k = 0; k <= n; k++) {
      const d = (total * k) / n;
      while (j < pts.length - 1 && L[j] < d) j++;
      const w = L[j] > L[j - 1] ? (d - L[j - 1]) / (L[j] - L[j - 1]) : 0;
      const [A, B] = [pts[j - 1], pts[j]];
      const u = k / n;
      this.boule([A[0] + (B[0] - A[0]) * w, A[1] + (B[1] - A[1]) * w, A[2] + (B[2] - A[2]) * w], r(u), typeof m === 'number' ? m : m(u));
    }
  }
  /** Une surface (u, v de 0 à 1) dans un repère : tissu, papier, oreille… `m` rend -1 pour un trou. */
  nappe(
    rep: Repere,
    l: number,
    h: number,
    f: (u: number, v: number) => V3,
    m: number | ((u: number, v: number, face: boolean) => number),
    t?: number,
  ) {
    const e = Math.hypot(rep.m[0], rep.m[3], rep.m[6]);
    const nu = Math.max(2, Math.ceil(l * e * 1.5));
    const nv = Math.max(2, Math.ceil(h * e * 1.5));
    const haut = (nu + 1) * (nv + 1) * 3;
    if (GRILLE.length < haut) GRILLE = new Float32Array(haut * 2);
    for (let j = 0, k = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++, k += 3) {
        const p = vers(rep, ...f(i / nu, j / nv));
        GRILLE[k] = p[0];
        GRILLE[k + 1] = p[1];
        GRILLE[k + 2] = p[2];
      }
    const l3 = (nu + 1) * 3;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const k = (j * (nu + 1) + i) * 3;
        const a = i < nu ? k + 3 : k - 3;
        const b = j < nv ? k + l3 : k - l3;
        const s = (i < nu ? 1 : -1) * (j < nv ? 1 : -1);
        const [ux, uy, uz] = [GRILLE[a] - GRILLE[k], GRILLE[a + 1] - GRILLE[k + 1], GRILLE[a + 2] - GRILLE[k + 2]];
        const [wx, wy, wz] = [GRILLE[b] - GRILLE[k], GRILLE[b + 1] - GRILLE[k + 1], GRILLE[b + 2] - GRILLE[k + 2]];
        let nx = (uy * wz - uz * wy) * s;
        let ny = (uz * wx - ux * wz) * s;
        let nz = (ux * wy - uy * wx) * s;
        const n = Math.hypot(nx, ny, nz) || 1;
        const face = nz >= 0;
        if (!face) [nx, ny, nz] = [-nx, -ny, -nz];
        const mat = typeof m === 'number' ? m : m(i / nu, j / nv, face);
        if (mat < 0) continue;
        this.pixel(
          Math.round(this.cx + GRILLE[k]),
          Math.round(this.cy - GRILLE[k + 1]),
          GRILLE[k + 2],
          mat,
          t ?? (this.fin ? tonFin((nx * LX + ny * LY + nz * LZ) / n) / 2 : ton((nx * LX + ny * LY + nz * LZ) / n)),
        );
      }
  }

  /**
   * Un parallélogramme : un coin et ses deux côtés, déjà à l'écran. `m` reçoit l'avancée sur chaque
   * côté (0 à 1) et rend la matière, ou -1 pour un trou. Un seul ton, celui de sa pente.
   */
  plan(a: V3, u: V3, v: V3, m: number | ((u: number, v: number) => number), t?: number) {
    const det = u[0] * v[1] - u[1] * v[0];
    if (Math.abs(det) < 1e-6) return;
    let nx = u[1] * v[2] - u[2] * v[1];
    let ny = u[2] * v[0] - u[0] * v[2];
    let nz = u[0] * v[1] - u[1] * v[0];
    if (nz < 0) [nx, ny, nz] = [-nx, -ny, -nz];
    const pente = (nx * LX + ny * LY + nz * LZ) / (Math.hypot(nx, ny, nz) || 1);
    const tn = this.fin ? (t === undefined ? tonFin(pente) : t * 2) : (t ?? ton(pente));
    const xs = [a[0], a[0] + u[0], a[0] + v[0], a[0] + u[0] + v[0]];
    const ys = [a[1], a[1] + u[1], a[1] + v[1], a[1] + u[1] + v[1]];
    const X0 = Math.max(0, Math.floor(this.cx + Math.min(...xs)));
    const X1 = Math.min(this.l - 1, Math.ceil(this.cx + Math.max(...xs)));
    const Y0 = Math.max(0, Math.floor(this.cy - Math.max(...ys)));
    const Y1 = Math.min(this.h - 1, this.coupe - 1, Math.ceil(this.cy - Math.min(...ys)));
    for (let Y = Y0; Y <= Y1; Y++)
      for (let X = X0; X <= X1; X++) {
        const x = X - this.cx - a[0];
        const y = this.cy - Y - a[1];
        const p = (x * v[1] - y * v[0]) / det;
        const q = (y * u[0] - x * u[1]) / det;
        if (p < -0.001 || q < -0.001 || p > 1.001 || q > 1.001) continue;
        const z = a[2] + p * u[2] + q * v[2];
        const i = Y * this.l + X;
        if (z <= this.prof[i]) continue;
        const mat = typeof m === 'number' ? m : m(p, q);
        if (mat >= 0) this.poser(i, X, Y, z, mat, tn);
      }
  }

  /**
   * Les traits d'ombre entre deux pièces, puis les couleurs et le contour dans `sortie` (l × h).
   * `teinte` remplace la rampe d'une matière (la nuit, la brume du lointain).
   */
  resoudre(sortie: Uint32Array, contour?: number, teinte: (m: number) => Uint32Array = this.fin ? rampeFine : rampe, contre?: ContreJour) {
    sortie.fill(0);
    const { l, mat, tons, prof, piece, fin } = this;
    const [x0, y0, x1, y1] = [Math.max(1, this.x0 - 1), Math.max(1, this.y0 - 1), Math.min(l - 2, this.x1 + 1), Math.min(this.h - 2, this.y1 + 1)];
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const i = y * l + x;
        if (mat[i] >= 0) {
          let t = tons[i];
          // Quelque chose passe devant, nettement : un trait d'ombre juste derrière.
          for (const j of [i - 1, i + 1, i - l, i + l])
            if (mat[j] >= 0 && piece[j] !== piece[i] && prof[j] - prof[i] > (piece[i] >= 20 && piece[j] >= 20 ? 0.25 : this.seuil)) {
              t = fin ? (prof[j] - prof[i] > this.seuil * 2 ? 1 : Math.min(t, 2)) : prof[j] - prof[i] > this.seuil * 2 ? 0 : Math.min(t, 1);
              break;
            }
          sortie[i] = teinte(mat[i])[t];
          // Le contre-jour : un liseré sur le bord éclairé par-derrière.
          if (contre) {
            const [a, b] = [y - 1 < 1 || mat[i - l + contre.cote] < 0, y < 3 || mat[i - 2 * l + 2 * contre.cote] < 0];
            if (a || b) sortie[i] = moyenne(sortie[i], contre.c, contre.force * (a ? 1 : 0.5));
          }
        } else if (y < this.coupe) {
          // Le contour prend la couleur la plus sombre de ce qu'il borde.
          let v = -1;
          let z = -1e9;
          for (const j of [i - 1, i + 1, i - l, i + l])
            if (mat[j] >= 0 && prof[j] > z) {
              z = prof[j];
              v = mat[j];
            }
          if (v >= 0) sortie[i] = contour ?? teinte(v)[0];
        }
      }
  }
}
let GRILLE = new Float32Array(3000);
