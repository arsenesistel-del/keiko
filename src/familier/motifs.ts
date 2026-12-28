// Les motifs peints sur le poil : la matière d'un point selon sa place et le temps. Sur le tronc, x va
// de la croupe (0) au poitrail (22), y monte vers le dos ; sur la tête, x va vers le nez.
// Les matières sont préparées une fois par image : la fonction rendue ne fait que choisir.

import type { Pelage } from './garde-robe';
import { lueur, matiere, melange, teinte, type Peau } from './rendu';

const { sin, abs, floor, round, hypot, atan2, PI } = Math;
/** Un hasard toujours le même pour un même endroit. */
const grain = (x: number, y: number, z: number) => {
  const s = sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - floor(s);
};
const mod = (a: number, n: number) => ((a % n) + n) % n;
/** Une tache douce, irrégulière, entre -1 et 1. */
const nuage = (x: number, y: number, z: number) => sin(x * 0.36 + sin(z * 0.4 + y * 0.3) * 1.3) * 0.6 + sin(y * 0.52 + x * 0.17 + z * 0.33) * 0.4;
/** Des cellules (pavage de points tirés au sort) : la distance au bord le plus proche, et le numéro de la cellule. */
function cellule(x: number, y: number, pas: number): [number, number] {
  const [i0, j0] = [floor(x / pas), floor(y / pas)];
  let d1 = 1e9;
  let d2 = 1e9;
  let n = 0;
  for (let i = i0 - 1; i <= i0 + 1; i++)
    for (let j = j0 - 1; j <= j0 + 1; j++) {
      const d = hypot(x - (i + 0.2 + grain(i, j, 1) * 0.6) * pas, y - (j + 0.2 + grain(i, j, 2) * 0.6) * pas);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        n = i * 31 + j * 17;
      } else if (d < d2) d2 = d;
    }
  return [d2 - d1, n];
}
/** Une rampe de matières, du premier au dernier : on la lit de 0 à 1. */
const rampeDe = (cs: string[], n = 12, brille = false) => {
  const ms = Array.from({ length: n }, (_, i) => {
    const u = (i / (n - 1)) * (cs.length - 1);
    const k = Math.min(cs.length - 2, floor(u));
    const c = melange(cs[k], cs[k + 1], u - k);
    return brille ? lueur(c) : matiere(c);
  });
  return (u: number) => ms[Math.max(0, Math.min(n - 1, floor(u * n)))];
};

type Motif = (c: Pelage['c'], t: number, B: number) => Peau;

export const MOTIFS: Record<string, Motif> = {
  goma(c, _t, B) {
    const m = matiere(c.M);
    return (x, y, z) => (grain(round(x / 1.6), round(y / 1.6), round(z / 2.2)) > 0.87 ? m : B);
  },
  ushi(c, _t, B) {
    const m = matiere(c.D);
    return (x, y, z) => (nuage(x * 1.05 + 1.4, y * 1.1, z * 0.7) > 0.3 ? m : B);
  },
  sora(c, t, B) {
    const w = matiere(c.W);
    return (x, y, z) => (sin(x * 0.42 + t / 2600 + z * 0.2) + sin(y * 0.95 + x * 0.12 + z * 0.3) > 1.18 ? w : B);
  },
  mike(c, _t, B) {
    const o = matiere(c.M);
    const n = matiere('#3a2c26');
    return (x, y, z) => {
      const v = nuage(x * 1.05, y * 0.95 + 2, z * 0.55 + 1);
      return v > 0.34 ? o : nuage(x + 9, y * 1.05 + 5, z * 0.7) > 0.42 ? n : B;
    };
  },
  tora(c, _t, B) {
    const n = matiere(c.D);
    return (x, y, z) => {
      const v = sin(x * 0.98 + sin(y * 0.55) * 0.9 + abs(z) * 0.14);
      return v > 0.62 - Math.max(0, y) * 0.03 && y > -3.5 ? n : B;
    };
  },
  hyou(c, _t, B) {
    const n = matiere(c.M);
    const f = matiere(melange(c.B, c.D, 0.45));
    return (x, y, z) => {
      const pas = 4.6;
      const j = floor((y + z * 0.35) / pas);
      const u = mod(x + (j % 2 ? pas / 2 : 0), pas) - pas / 2;
      const v = mod(y + z * 0.35, pas) - pas / 2;
      const d = hypot(u, v) + sin(atan2(v, u) * 3 + j) * 0.25;
      return d < 0.9 ? f : d < 1.85 && atan2(v, u) < 2.2 ? n : B;
    };
  },
  panda(c, _t, B) {
    const n = matiere(c.D);
    // Sur le tronc, l'épaule noire ; sur la tête, les ronds autour des yeux.
    return (x, y, z, tete) => {
      if (tete) return x > 2.6 && hypot(y - 2.9, abs(z) - 4.6) < 3.1 ? n : B;
      return x > 14.5 && x < 24 ? n : B;
    };
  },
  ichimatsu(c, _t, B) {
    const n = matiere(c.M);
    return (x, y, z) => (mod(floor(x / 3) + floor((y + 30) / 3) + (z > 0 ? 0 : 1), 2) ? n : B);
  },
  asanoha(c, _t, B) {
    const w = matiere(c.M);
    // Trois familles de lignes à soixante degrés, et leurs rayons.
    return (x, y, z) => {
      const Y = y + z * 0.3;
      const a = mod(x, 7) - 3.5;
      const b = mod(x * 0.5 + Y * 0.866, 7) - 3.5;
      const d = mod(-x * 0.5 + Y * 0.866, 7) - 3.5;
      return abs(a) < 0.5 || abs(b) < 0.5 || abs(d) < 0.5 ? w : B;
    };
  },
  seigaiha(c, _t, B) {
    const w = matiere(c.M);
    const f = matiere(c.D);
    return (x, y, z) => {
      const pas = 6;
      const Y = y + z * 0.25 + 40;
      const j = floor(Y / 2.4);
      // L'éventail du dessus couvre ceux d'en dessous.
      for (let k = j; k >= j - 2; k--) {
        const u = mod(x + (k % 2 ? pas / 2 : 0), pas) - pas / 2;
        const d = hypot(u, Y - k * 2.4);
        if (d < 3.2) return d > 2.6 ? w : d > 1.9 ? B : d > 1.2 ? w : f;
      }
      return B;
    };
  },
  suika(c, _t, B) {
    const n = matiere(c.D);
    return (x, y, z) => (sin(x * 0.95 + sin(y * 1.5 + z * 0.3) * 0.75) > 0.4 ? n : B);
  },
  mizutama(c, _t, B) {
    const w = matiere(c.W);
    return (x, y, z) => {
      const pas = 4.4;
      const Y = y + z * 0.4;
      const j = floor(Y / pas);
      return hypot(mod(x + (mod(j, 2) ? pas / 2 : 0), pas) - pas / 2, mod(Y, pas) - pas / 2) < 1.25 ? w : B;
    };
  },
  ajisai(_c, t) {
    const r = rampeDe(['#6f8fe8', '#9a8ae6', '#d58ad0', '#f0a0c4'], 9);
    const w = matiere('#fffaff');
    return (x, y, z) => {
      const X = mod(x, 3.4) - 1.7;
      const Y = mod(y + z * 0.3, 3.4) - 1.7;
      // De petites fleurs à quatre pétales.
      if (hypot(X, Y) < 0.5) return w;
      return r(0.5 + 0.5 * sin(floor(x / 3.4) * 1.3 + floor((y + z * 0.3) / 3.4) * 0.9 + t / 1800) + (abs(abs(X) - abs(Y)) < 0.35 ? -0.16 : 0));
    };
  },
  yuuyake() {
    const r = rampeDe(['#ffd070', '#ff9a4a', '#f0644a', '#c04478', '#6a3a8a'], 14);
    return (x, y, z) => r((y + 7 + sin(x * 0.4 + z * 0.3) * 0.9) / 15);
  },
  ichigo(c, _t, B) {
    const j = lueur(c.M);
    return (x, y, z) => {
      const Y = y + z * 0.35;
      const k = floor(Y / 2.8);
      return abs(mod(x + (mod(k, 2) ? 1.6 : 0), 3.2) - 1.6) < 0.45 && abs(mod(Y, 2.8) - 1.4) < 0.75 ? j : B;
    };
  },
  hotaru(c, t, B) {
    const l = lueur(c.M);
    const h = lueur(melange(c.M, c.B, 0.6));
    const f = matiere(melange(c.B, '#4a7a4a', 0.35));
    return (x, y, z) => {
      const [i, j, k] = [floor(x / 5), floor(y / 5), floor(z / 6)];
      const g = grain(i, j, k);
      if (g > 0.45) {
        const d = hypot(mod(x, 5) - 1.6 - g * 1.8, mod(y, 5) - 1.4 - grain(j, i, 3) * 2);
        const vie = sin(t / 700 + g * 60);
        if (d < 0.8 && vie > -0.2) return l;
        if (d < 1.9 && vie > 0.35) return h;
      }
      return sin(x * 0.8 + y * 1.1 + z) > 0.72 ? f : B;
    };
  },
  karakusa(c, _t, B) {
    const w = matiere(c.M);
    return (x, y, z) => {
      const pas = 7.5;
      const Y = y + z * 0.3;
      const j = floor(Y / pas);
      const u = mod(x + (mod(j, 2) ? pas / 2 : 0), pas) - pas / 2;
      const v = mod(Y, pas) - pas / 2;
      const r = hypot(u, v);
      const a = atan2(v, u);
      // Une spirale : son bras passe où le rayon suit l'angle.
      return r < 3.4 && abs(mod(r - (a / (2 * PI)) * 1.75, 1.75) - 0.87) < 0.36 ? w : B;
    };
  },
  kintsugi(_c, t, B) {
    const or = matiere('#e0ac34');
    const l = lueur('#fff0a8');
    return (x, y, z) => {
      const [d] = cellule(x + z * 0.35, y + z * 0.2, 7.5);
      if (d > 0.75) return B;
      return abs(mod(x + y * 0.5 - t / 45, 60) - 5) < 2.4 ? l : or;
    };
  },
  makie(c, t, B) {
    const or = matiere(c.M);
    const l = lueur('#fff2b0');
    return (x, y, z) => {
      // La poudre, plus dense le long d'une courbe ; de temps en temps un grain attrape la lumière.
      const courbe = abs(sin(x * 0.27 + sin(y * 0.4 + z * 0.2) * 1.2 + 0.6));
      const g = grain(round(x * 1.1), round(y * 1.1), round(z));
      if (g < 0.62 - courbe * 0.68) return sin(t / 260 + g * 190) > 0.86 ? l : or;
      return courbe < 0.09 ? or : B;
    };
  },
  ryuusei(c, t, B) {
    const w = lueur('#ffffff');
    const q = lueur('#a8b8ff');
    const q2 = lueur(melange(c.B, '#8fa0ff', 0.45));
    return (x, y, z) => {
      const k = floor((y - x * 0.45 + z * 0.4 + 60) / 3.4);
      const g = grain(k, 3, 7);
      const u = mod(x - t / (38 + g * 40) + g * 90, 46);
      if (abs(mod(y - x * 0.45 + z * 0.4 + 60, 3.4) - 1.7) < 0.62) {
        if (u > 9 && u < 10.6) return w;
        if (u > 5.4 && u <= 9) return q;
        if (u > 0.5 && u <= 5.4) return q2;
      }
      return grain(round(x / 1.5), round(y / 1.5), round(z / 2)) > 0.965 ? w : B;
    };
  },
  koori(c, t) {
    const tons = [c.B, melange(c.B, '#ffffff', 0.55), melange(c.B, c.D, 0.35), melange(c.B, '#e8d8ff', 0.5), melange(c.B, '#7fc0f0', 0.7)].map((h) => matiere(h));
    const w = lueur('#ffffff');
    return (x, y, z) => {
      const [d, n] = cellule(x + z * 0.5, y - z * 0.3, 5.6);
      if (d < 0.5) return tons[1];
      return sin(t / 900 + n * 2.7) > 0.96 ? w : tons[mod(n, 5)];
    };
  },
  yougan(_c, t, B) {
    const [a, b, j] = [lueur('#c8281a'), lueur('#ff6a1a'), lueur('#ffd23e')];
    return (x, y, z) => {
      const [d] = cellule(x + z * 0.35, y + z * 0.3, 6);
      const chaud = 0.55 + 0.45 * sin(t / 620 + x * 0.24 + y * 0.3);
      return d < 0.35 + chaud * 0.35 ? j : d < 0.8 + chaud * 0.45 ? b : d < 1.15 + chaud * 0.5 ? a : B;
    };
  },
  kokemori(_c, _t, B) {
    const cl = matiere('#8fb85e');
    const f = matiere('#3f6a34');
    const bl = matiere('#ffffff');
    const r = matiere('#ffb0c8');
    const co = lueur('#ffd84a');
    return (x, y, z) => {
      const pas = 6.2;
      const [i, j] = [floor(x / pas), floor((y + z * 0.3) / pas)];
      const g = grain(i, j, z > 0 ? 1 : 2);
      if (g > 0.52 && y > -3) {
        const d = hypot(mod(x, pas) - pas / 2, mod(y + z * 0.3, pas) - pas / 2);
        if (d < 0.65) return co;
        if (d < 1.7) return g > 0.78 ? r : bl;
      }
      const v = nuage(x * 1.7, y * 1.7, z);
      return v > 0.42 ? cl : v < -0.42 ? f : B;
    };
  },
  dennou(c, t, B) {
    const p = matiere('#1f5a78');
    const l = lueur(c.M);
    const r = lueur('#ff4fc8');
    return (x, y, z) => {
      const Y = y + (z > 0 ? 0 : 2) + 40;
      const k = floor(Y / 3);
      const g = grain(k, 5, 1);
      const X = x + 60;
      const palier = floor(X / 8 + g * 4);
      // Des pistes à l'horizontale, des liaisons, des pastilles ; une impulsion les parcourt.
      const piste = abs(mod(Y, 3) - 1.5) < 0.52;
      const liaison = abs(mod(X + g * 32, 8) - 0.5) < 0.52 && grain(palier, k, 2) > 0.45;
      if (piste && mod(X + g * 32, 8) < 1.6 && grain(palier, k, 4) > 0.7) return r;
      if (piste || liaison) return mod(X - t / 22 + g * 70, 44) < 9 ? l : p;
      return B;
    };
  },
  nishikigoi(c, _t, B) {
    const o = matiere(c.D);
    const n = matiere(c.M);
    const e = matiere('#e9ddd0');
    return (x, y, z) => {
      if (y > -1.5) {
        if (nuage(x * 1.1 + 2, y * 0.8 + 1, z * 0.5) > 0.12) return o;
        if (nuage(x * 1.3 + 14, y + 3, z * 0.6) > 0.5) return n;
      }
      return abs(hypot(mod(x + (mod(floor(y / 2), 2) ? 1.5 : 0), 3) - 1.5, mod(y, 2)) - 1.5) < 0.24 ? e : B;
    };
  },
  garasu(_c, t) {
    const vs = ['#e8504a', '#f0a83a', '#4ab07a', '#3f8fd0', '#8a5ac0', '#f0d868', '#e88ab0'].map((h) => [matiere(h), lueur(melange(h, '#ffffff', 0.35))]);
    const n = matiere('#1c1a24');
    return (x, y, z) => {
      const [d, i] = cellule(x + z * 0.4, y + z * 0.25, 5.4);
      if (d < 0.62) return n;
      return vs[mod(i, 7)][sin(t / 700 + i) > 0.7 ? 1 : 0];
    };
  },
  shinkirou(_c, t) {
    const r = rampeDe(['#f6c0a0', '#f0a0b0', '#c89ad8', '#a0b8f0', '#b8e8e0', '#f8e8b0', '#f6c0a0'], 20);
    return (x, y, z) => r(mod(y * 0.045 + sin(x * 0.3 + t / 620) * 0.09 + sin(y * 0.7 - t / 400) * 0.05 + z * 0.01 + t / 9000, 1));
  },
  higan(c, _t, B) {
    const r = lueur(c.M);
    const s = matiere('#a81828');
    return (x, y, z) => {
      const pas = 9.5;
      const Y = y + z * 0.3;
      const j = floor(Y / pas);
      const u = mod(x + (mod(j, 2) ? pas / 2 : 0), pas) - pas / 2;
      const v = mod(Y, pas) - pas / 2 + 1;
      const d = hypot(u, v);
      const a = atan2(v, u);
      // Des étamines recourbées, en éventail, sur une tige.
      if (d < 4 && d > 0.6 && a > -0.5 && a < 3.7 && abs(sin(a * 4 + d * 0.35)) > 0.88) return d > 3 ? r : s;
      return d < 0.9 ? r : B;
    };
  },
  ginga(c, t, B) {
    const bras = rampeDe([c.B, '#4a2a9a', '#a04ad0', '#ff8ae0', '#ffe8ff'], 12, true);
    const w = lueur('#ffffff');
    const j = lueur('#8ff0ff');
    return (x, y, z) => {
      const g = grain(round(x / 1.4), round(y / 1.4), round(z / 2));
      if (g > 0.955) return sin(t / 330 + g * 900) > -0.2 ? (g > 0.98 ? j : w) : B;
      const [u, v] = [x - 10, y * 1.5 + z * 0.3 - 1];
      const d = hypot(u, v);
      const s = sin(atan2(v, u) * 2 + d * 0.42 - t / 1100);
      const k = (s * 0.5 + 0.5) * Math.max(0, 1 - d / 21) + Math.max(0, 0.75 - d / 6);
      return k < 0.24 ? B : bras(Math.min(0.99, k));
    };
  },
  kyokkou(c, t, B) {
    const v = rampeDe([c.B, '#1a6a6a', '#2fd090', '#9affc0'], 9, true);
    const m = rampeDe([c.B, '#4a3a9a', '#b06ae8', '#ffb0f0'], 9, true);
    const w = lueur('#ffffff');
    return (x, y, z) => {
      const X = x + z * 0.4;
      // Deux rideaux qui ondulent : nets en bas, ils s'effacent vers le haut.
      const b1 = -2.4 + sin(X * 0.32 + t / 900) * 2.6 + sin(X * 0.13 - t / 1500) * 1.4;
      const b2 = 2.6 + sin(X * 0.27 - t / 1100 + 2) * 2.2;
      const k1 = y > b1 ? 1 - (y - b1) / 7 : -1;
      const k2 = y > b2 ? 1 - (y - b2) / 6 : -1;
      const raie = 0.82 + 0.18 * sin(X * 2.1 + t / 260);
      if (k2 > 0.08 && k2 > k1 - 0.35) return m(Math.min(0.99, k2 * raie));
      if (k1 > 0.08) return v(Math.min(0.99, k1 * raie));
      return grain(round(x / 1.5), round(y / 1.5), round(z / 2)) > 0.972 ? w : B;
    };
  },
  ryuurin(c, t, B) {
    const or = matiere(c.M);
    const l = lueur('#fff6c0');
    const f = matiere(melange(c.B, c.D, 0.55));
    const cl = matiere(melange(c.B, '#6af0d8', 0.45));
    return (x, y, z) => {
      const Y = y + z * 0.25 + 40;
      const j = floor(Y / 2.3);
      for (let k = j; k >= j - 1; k--) {
        const u = mod(x + (mod(k, 2) ? 1.9 : 0), 3.8) - 1.9;
        const d = hypot(u, (Y - k * 2.3) * 1.05);
        if (d < 2.35) {
          if (d > 1.75) return abs(mod(x - y * 0.4 - t / 30, 70) - 4) < 2.6 ? l : or;
          return d > 1 ? B : cl;
        }
      }
      return f;
    };
  },
  houou(_c, t) {
    const r = rampeDe(['#7a0f2a', '#c0202a', '#f0502a', '#ff9a2a', '#ffd84a', '#fffbd0'], 14);
    const or = lueur('#fff2a0');
    return (x, y, z) => {
      const Y = y + z * 0.25 + 40;
      const X = x + sin(t / 500 + y * 0.3) * 0.5;
      const j = floor(Y / 3);
      const u = mod(X + (mod(j, 2) ? 2 : 0), 4) - 2;
      const v = mod(Y, 3);
      // Des plumes : une nervure d'or, un bord sombre, et la couleur qui monte vers le dos.
      if (abs(u) < 0.3 && v > 0.6) return or;
      const bord = hypot(u, v - 1.4) > 1.85 ? -0.2 : 0;
      return r(Math.max(0, Math.min(0.99, 0.44 + y * 0.05 + sin(x * 0.25 - t / 700) * 0.14 + bord)));
    };
  },
  hakumen(c, t, B) {
    const w = matiere('#ffffff');
    const l = lueur('#fffbe0');
    const cl = matiere('#ffe08a');
    const r = lueur(c.M);
    return (x, y, z, tete) => {
      // Le visage est blanc, un trait rouge au-dessus des yeux ; ailleurs, de l'or peigné.
      if (tete && x > 0.5) return abs(z) > 2.6 && abs(z) < 6.4 && y > 6 && y < 7.2 ? r : w;
      if (sin(x * 0.35 - y * 0.4 - t / 520) > 0.95) return l;
      return sin(x * 0.9 + sin(y * 0.8) * 1.4 + z * 0.3) > 0.74 ? cl : B;
    };
  },
  mugen(_c, t) {
    const ms = Array.from({ length: 36 }, (_, i) => matiere(teinte(i * 10, 0.72, 0.8)));
    const w = lueur('#ffffff');
    return (x, y, z) => {
      if (grain(round(x / 1.6), round(y / 1.6), round(z / 2) + floor(t / 300) * 0.01) > 0.978) return w;
      const v = sin(x * 0.21 + t / 900) + sin(y * 0.33 - t / 1200) + sin((x + y + z) * 0.17 + t / 700);
      return ms[mod(round((v / 3 + t / 6000) * 36), 36)];
    };
  },
  suiboku(c, t, B) {
    const r = rampeDe([c.B, '#d8d4ca', '#a09c94', '#5a5650', '#1a1816'], 9);
    return (x, y, z) => {
      const X = x + z * 0.5;
      const souffle = sin(t / 2100) * 0.6;
      let k = 0;
      // Trois plans de montagnes, chacune plus pâle que la précédente, et l'encre qui fuse au pied.
      for (let i = 0; i < 3; i++) {
        const h = -3.4 + i * 3.1 + sin(X * (0.5 - i * 0.09) + i * 2) * 1.9 + abs(sin(X * 0.8 + i)) * 1.1 + souffle;
        if (y < h) {
          k = Math.max(0, 1 - (h - y) / 3.4) * (1 - i * 0.24);
          break;
        }
      }
      return k < 0.08 ? B : r(Math.min(0.99, k + grain(round(x), round(y), round(z)) * 0.12));
    };
  },
};
