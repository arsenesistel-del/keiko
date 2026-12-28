// Les accessoires de la machine à capsules, en volumes comme ceux de parure.ts. Mêmes règles : rien ne
// prolonge le museau, rien ne passe sous ses pattes, tout suit l'os auquel c'est accroché.

import { collier, cou, disque, dos, pend, ruban, type Dessin } from './accroches';
import type { Corps, Os } from './corps';
import { enfant, lacet, lueur, matiere, roulis, tangage, vers, type Repere, type Tampon, type V3 } from './rendu';

const { sin, cos, PI, abs, max, min, round, floor, hypot, atan2 } = Math;
const TOUR = 2 * PI;
const ROUGE = '#c4391f';
const OR = '#e5b24a';
const CREME = '#fffaf0';

/** Un anneau dans un repère, autour de l'axe y. */
const anneau = (g: Tampon, r: Repere, o: V3, rx: number, rz: number, ep: number, m: number | ((u: number) => number), a0 = 0, a1 = TOUR) => {
  const pts: V3[] = [];
  const n = 18;
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push(vers(r, o[0] + cos(a) * rx, o[1], o[2] + sin(a) * rz));
  }
  g.tube(pts, () => ep, m, 0.7);
};
/** Sur l'échine, à la vertèbre `i` : x vers l'avant le long du dos, y qui s'en éloigne. */
function surDos(os: Os, i: number, h = 0): Repere {
  const [a, b] = [os.local[max(0, i - 1)], os.local[min(8, i + 1)]];
  const r = enfant(os.tronc, os.local[i], tangage(atan2(b[1] - a[1], b[0] - a[0])));
  return h ? enfant(r, [0, h, 0]) : r;
}
/** Un repère droit, à plat, à un point de l'écran : ce qui flotte ou se dresse sans pencher avec lui. */
const droit = (o: V3, k: number): Repere => ({ o, m: [k, 0, 0, 0, k, 0, 0, 0, k] });
/** L'élan de sa course, de 0 à 1. */
const elan = (c: Corps) => (c.mouvement === 'galop' ? 1 : c.mouvement === 'saut' || c.mouvement === 'vol' ? 0.8 : c.mouvement === 'marche' ? 0.4 : 0);
/** De quel côté de l'écran il regarde. */
const cote = (c: Corps) => (cos(c.cap()) >= 0 ? 1 : -1);
/** Le bord d'une étoile à cinq branches dans cette direction (0 à 1). */
const branche = (a: number) => 0.42 + 0.58 * (1 - abs((((a / TOUR) * 5 + 50) % 1) - 0.5) * 2) ** 1.5;

/** Une paire d'ailes : `f(u, v)` rend le bord de la plume, `u` le long de l'aile, `v` dans sa largeur. */
function ailes(
  g: Tampon,
  c: Corps,
  os: Os,
  o: {
    L: number;
    H: number;
    ouvre: number;
    bat: number;
    vit: number;
    forme: (u: number) => [number, number];
    m: (u: number, v: number) => number;
    haut?: number;
  },
) {
  const vite = elan(c);
  const b = sin(c.s / (o.vit * (1 - vite * 0.55))) * o.bat * (1 + vite * 1.4);
  for (const s of [-1, 1]) {
    g.p = s < 0 ? 12 : 17;
    // Elles partent des épaules, vers le haut et l'arrière.
    // Assis ou en plein bond, elles restent dressées : elles ne suivent son dos qu'à moitié.
    const [p, q] = [os.local[5], os.local[7]];
    const base = enfant(os.tronc, [os.local[6][0], os.local[6][1] + 4, os.local[6][2]], tangage(atan2(q[1] - p[1], q[0] - p[0]) * 0.3));
    const r = enfant(base, [-1, 0, s * 1.8], roulis(s * (PI / 2 - o.ouvre - b)), lacet(0));
    g.nappe(
      r,
      o.L,
      o.H,
      (u, v) => {
        const [bas, ht] = o.forme(u);
        // u : de l'épaule au bout ; v : du bord d'attaque au bord de fuite.
        return [-(bas + (ht - bas) * v) + (o.haut ?? 0) * u, u * o.L, sin(u * PI) * 1.4 * s];
      },
      o.m,
    );
  }
}

/** Le bas de chaque patte : une chaussette, une botte… `h` : jusqu'où elle monte (0 à 1), `ep` : son épaisseur. */
function chausser(g: Tampon, os: Os, h: number, ep: number, m: (u: number) => number, pied: number, k2 = 1) {
  os.pattes.forEach((p, i) => {
    g.p = 13 + i;
    g.assombrit = p.piece <= 4 ? 1 : 0;
    const a: V3 = [p.bout[0] + (p.genou[0] - p.bout[0]) * h, p.bout[1] + (p.genou[1] - p.bout[1]) * h, p.bout[2] + (p.genou[2] - p.bout[2]) * h];
    g.tube([a, p.bout], () => (2.5 + ep) * os.k, m, 0.7);
    g.oeuf(p.rep, [1.1, 0, 0], [(3 + ep) * k2, 2 + ep * 0.4, 2.5 + ep], pied);
    g.assombrit = 0;
  });
}

/** Un anneau autour de la queue `q`, au nœud `n` (0 à la base, 7 au bout). */
function autourQueue(g: Tampon, c: Corps, os: Os, q: number, n: number, ray: number, ep: number, m: number | ((u: number) => number)) {
  const f = c.queues[q].p;
  const P = (i: number): V3 => [f[i * 3], f[i * 3 + 1], f[i * 3 + 2]];
  const [a, b] = [P(max(0, n - 1)), P(min(7, n + 1))];
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = hypot(...d) || 1;
  d.forEach((_, i) => (d[i] /= L));
  // Deux directions en travers de la queue.
  const e: V3 = abs(d[2]) < 0.8 ? [d[1], -d[0], 0] : [0, d[2], -d[1]];
  const le = hypot(...e) || 1;
  e.forEach((_, i) => (e[i] /= le));
  const h: V3 = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
  const o = P(n);
  const pts: V3[] = [];
  for (let i = 0; i <= 14; i++) {
    const an = (i / 14) * TOUR;
    pts.push([
      o[0] + (e[0] * cos(an) + h[0] * sin(an)) * ray * os.k,
      o[1] + (e[1] * cos(an) + h[1] * sin(an)) * ray * os.k,
      o[2] + (e[2] * cos(an) + h[2] * sin(an)) * ray * os.k,
    ]);
  }
  g.tube(pts, () => ep * os.k, m, 0.7);
  return { o, d };
}
const grosseurQueue = (c: Corps) => (c.queues.length === 1 ? 5.6 : c.queues.length <= 3 ? 4.8 : 4) * c.silhouette.queue.gros;

/** Un dessin plat tourné vers nous, centré en `o` ; la couleur se lit en (x, y) de -1 à 1, -1 : rien. */
function deFace(g: Tampon, o: V3, l: number, h: number, angle: number, m: (x: number, y: number) => number) {
  const [u, v]: V3[] = [
    [cos(angle) * l, sin(angle) * l, 0],
    [-sin(angle) * h, cos(angle) * h, 0],
  ];
  g.plan([o[0] - (u[0] + v[0]) / 2, o[1] - (u[1] + v[1]) / 2, o[2]], u, v, (x, y) => m(x * 2 - 1, y * 2 - 1));
}

export const PARURES_GACHA: Record<string, Dessin> = {
  // ——— Tête ———
  ribon(g, _c, os) {
    const r = matiere('#e0384a');
    const f = matiere('#a81e34');
    const t = enfant(os.tete, [-0.6, 8.2, 0], tangage(0.2));
    for (const s of [1, -1]) {
      g.oeuf(enfant(t, [0, 1.6, s * 3.7], roulis(s * 0.42)), [0, 0, 0], [1.7, 2.5, 3.6], (x, y, z) =>
        x > 0.6 && abs(y) < 0.5 && z * s < 0.4 ? f : r,
      );
      g.tube([vers(t, 0, 0.6, s * 0.8), vers(t, -2.4, -1.2, s * 4.6)], (u) => (1.1 + u * 0.5) * os.k, f, 0.8);
    }
    g.oeuf(t, [0.7, 1.5, 0], [1.6, 1.7, 1.5], matiere('#f0607a'));
  },
  bere(g, _c, os) {
    const m = matiere('#3a4a7a');
    const b = matiere('#26325a');
    const t = enfant(os.tete, [-0.4, 6.8, 0.8], roulis(0.22), tangage(0.06));
    g.oeuf(t, [0, 1.8, 0.6], [8.4, 3.4, 9], (_x, y) => (y < 0 ? -1 : m));
    anneau(g, t, [0, 0.2, 0], 6.4, 6.8, 1.1 * os.k, b);
    g.tube([vers(t, 0, 4.8, 0.6), vers(t, 0.3, 6.8, 0.6)], () => 0.65 * os.k, m, 0.7);
  },
  onigiri(g, c, os) {
    // De face, pour qu'on reconnaisse le triangle et son algue.
    const [riz, ombre, nori] = [matiere('#fffdf6'), matiere('#e4dccc'), matiere('#23302a')];
    const o = vers(os.tete, -0.6, 13.6, 0);
    deFace(g, [o[0], o[1], o[2] + 2], 17 * os.k, 14.5 * os.k, sin(c.s / 600) * 0.05 - os.tete.m[1] * 0.25, (x, y) => {
      const bord = 1 - abs(x) * 1.06 - y * 0.5 - 0.44;
      if (bord < 0 || (y < -0.92 && abs(x) > 0.8) || y > 0.94) return -1;
      if (y < 0.06 && abs(x) < 0.34) return nori;
      return y < -0.7 || sin(x * 17 + y * 5) * sin(y * 13) > 0.86 ? ombre : riz;
    });
  },
  gakuseibou(g, _c, os) {
    const n = matiere('#22263a');
    const t = enfant(os.tete, [0, 6.4, 0], tangage(0.06));
    g.oeuf(t, [-0.6, 2.2, 0], [7.8, 4, 8], (_x, y) => (y < 0.4 ? -1 : n));
    anneau(g, t, [-0.2, 0.6, 0], 6.8, 7, 1.3 * os.k, matiere('#161826'));
    g.oeuf(t, [5.2, 0.4, 0], [4.2, 0.8, 5.4], matiere('#0e0f18'));
    g.oeuf(t, [6.8, 2, 0], [0.8, 1.4, 1.4], lueur('#ffd76a'));
  },
  happa(g, c, os) {
    // La feuille des métamorphoses, posée à plat sur le front dans les contes ; ici, bien visible.
    const [v, clair, n] = [matiere('#6fbf46'), matiere('#a4e06a'), matiere('#3f8432')];
    const o = vers(os.tete, 1.2, 12, 0);
    const a = 0.5 + sin(c.s / 480) * 0.12;
    deFace(g, [o[0], o[1], o[2] + 2.4], 19 * os.k, 10.5 * os.k, a, (x, y) => {
      if (x < -0.72) return abs(y) < 0.16 ? n : -1;
      const u = (x + 0.72) / 1.72;
      if (abs(y) > sin(PI * u ** 0.8) ** 0.75) return -1;
      if (abs(y) < 0.12) return n;
      return abs(((((u * 5 + abs(y) * 1.4) % 1) + 1) % 1) - 0.5) < 0.1 ? n : y > 0 ? clair : v;
    });
  },
  purin(g, c, os) {
    const b = sin(c.s / (elan(c) ? 90 : 420)) * (0.05 + elan(c) * 0.12);
    const t = enfant(os.tete, [0, 7.4, 0], tangage(b), roulis(b * 0.8));
    const cr = matiere('#ffd976');
    const ca = matiere('#8a3f12');
    for (let i = 0; i <= 5; i++) g.oeuf(t, [0, 0.6 + i * 1.15, 0], [6.4 - i * 0.38, 1.5, 6.4 - i * 0.38], i >= 4 ? ca : cr);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TOUR + 0.3;
      g.tube([vers(t, cos(a) * 4.4, 6.4, sin(a) * 4.4), vers(t, cos(a) * 5.4, 4.4 - (i % 3) * 0.9, sin(a) * 5.4)], () => 0.9 * os.k, ca, 0.7);
    }
    g.oeuf(t, [0, 8.2, 0], [2.8, 1.8, 2.8], matiere(CREME));
    g.oeuf(t, [0, 10.4, 0], [1.7, 1.7, 1.7], matiere('#e0283a'));
  },
  mugiwara(g, c, os) {
    const p = matiere('#ecc86a');
    const f = matiere('#c89a3e');
    const r = matiere('#c8302a');
    const t = enfant(os.tete, [-0.8, 7, 0], tangage(0.1 + sin(c.s / 900) * 0.02));
    g.nappe(
      t,
      25,
      25,
      (u, v) => {
        const [x, z] = [(u - 0.5) * 25, (v - 0.5) * 25];
        const d = hypot(x, z);
        return [x, 0.6 - (d / 12.5) ** 2 * 1.7 + sin(atan2(z, x) * 3) * 0.25, z];
      },
      (u, v) => {
        const d = hypot(u - 0.5, v - 0.5) * 2;
        return d > 1 ? -1 : floor(d * 9) % 2 ? f : p;
      },
    );
    g.oeuf(t, [0, 0.4, 0], [6.4, 6.6, 6.6], (_x, y) => (y < 0.4 ? -1 : y < 2.6 ? r : floor(y * 1.4) % 2 ? f : p));
  },
  hiyoko(g, c, os) {
    const j = matiere('#ffd94a');
    const t = enfant(os.tete, [-0.4, 8, 0]);
    const saute = max(0, sin(c.s / 260)) * (floor(c.s / 1800) % 3 === 0 ? 1.6 : 0);
    g.oeuf(t, [0, 3 + saute, 0], [4.4, 3.7, 4.1], j);
    g.oeuf(t, [2, 7 + saute, 0], [3.2, 3, 3.1], j);
    g.oeuf(t, [5.2, 6.6 + saute, 0], [1.3, 0.8, 1.1], matiere('#f08a24'));
    for (const s of [1, -1]) {
      g.oeuf(t, [4, 7.7 + saute, s * 1.9], [0.8, 0.9, 0.7], lueur('#2b1c14'));
      g.oeuf(enfant(t, [-0.6, 3.6 + saute, s * 3.8], roulis(s * (saute > 0.3 ? 0.9 : 0.1))), [0, 0, 0], [2.4, 1.7, 0.9], matiere('#f2c022'));
    }
    g.tube([vers(t, 1.6, 9.8 + saute, 0), vers(t, 0.4, 11.4 + saute, 0.4)], () => 0.5 * os.k, j, 0.6);
  },
  kinoko(g, _c, os) {
    const r = matiere('#d8322c');
    const b = matiere('#fff6ea');
    const t = enfant(os.tete, [-0.6, 6.6, 0], tangage(0.08));
    const pois: V3[] = [
      [4, 6, 3.6],
      [5.2, 4.4, -3.8],
      [-1, 8, 0.4],
      [-4.4, 5, 5.4],
      [0.6, 5, 7.6],
      [-5.6, 5.6, -3],
      [1.4, 5.4, -7.4],
    ];
    g.oeuf(t, [0, 0, 0], [10.4, 8.4, 10.8], (x, y, z) =>
      y < 0.4 ? -1 : y < 1.3 ? b : pois.some((p) => hypot(x - p[0], y - p[1], z - p[2]) < 2) ? b : r,
    );
  },
  kappa(g, c, os) {
    const v = matiere('#4f9a4a');
    const t = enfant(os.tete, [0, 7.2, 0], roulis(sin(c.s / 700) * 0.04));
    // La frange de cheveux verts, la coupelle, l'eau qui tremble.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TOUR;
      g.tube(
        [vers(t, cos(a) * 4.6, 0.8, sin(a) * 4.8), vers(t, cos(a) * 7.9, -1.6 - (i % 2) * 0.8, sin(a) * 8.2)],
        (u) => (1.5 - u * 0.8) * os.k,
        v,
        0.8,
      );
    }
    g.oeuf(t, [0, 0.9, 0], [5.6, 1.7, 5.8], matiere('#fff3dc'));
    g.oeuf(t, [0, 1.9, 0], [4.6, 1.1, 4.8], (x, _y, z) => (sin(hypot(x, z) * 2 - c.s / 200) > 0.6 ? lueur('#e8fbff') : lueur('#7fc8f0')));
  },
  sugegasa(g, _c, os) {
    const p = matiere('#d8b878');
    const f = matiere('#a8844a');
    const t = enfant(os.tete, [-1, 6.4, 0], tangage(0.1));
    g.nappe(
      t,
      27,
      27,
      (u, v) => {
        const [x, z] = [(u - 0.5) * 27, (v - 0.5) * 27];
        return [x, 8.4 - hypot(x, z) * 0.62, z];
      },
      (u, v) => {
        const [x, z] = [u - 0.5, v - 0.5];
        const d = hypot(x, z) * 2;
        if (d > 1) return -1;
        return d > 0.93 || abs((((atan2(z, x) / TOUR) * 14 + 14) % 1) - 0.5) < 0.09 ? f : floor(d * 11) % 3 === 0 ? matiere('#c8a462') : p;
      },
    );
    for (const s of [1, -1]) g.tube([vers(t, 2.6, 1, s * 9.4), vers(os.tete, 2.4, -6.6, s * 4)], () => 0.45, matiere(ROUGE), 0.7);
  },
  heddohon(g, c, os) {
    const t = os.tete;
    const n = matiere('#2b2f3a');
    const l = lueur(`#${['ff4fa0', '4fd8ff', '8fff7a'][floor(c.s / 700) % 3]}`);
    const pts: V3[] = [];
    for (let i = 0; i <= 14; i++) pts.push(vers(t, -1.4, 0.4 + sin((i / 14) * PI) * 9.4, cos((i / 14) * PI) * 10.6));
    g.tube(pts, () => 1.2 * os.k, n);
    for (const s of [1, -1]) {
      g.oeuf(t, [-1.6, -0.2, s * 9.4], [4.1, 4.4, 2], n);
      g.oeuf(t, [-1.6, -0.2, s * 10.4], [2.8, 3, 1.5], (x, y) => (hypot(x + 1.6, y + 0.2) > 1.7 ? l : matiere('#e8ecf4')));
    }
  },
  hanakanmuri(g, _c, os) {
    const t = enfant(os.tete, [-0.2, 5.8, 0], tangage(0.12));
    anneau(g, t, [0, 0, 0], 6.8, 7.4, 1.1 * os.k, matiere('#5a9a3e'));
    ['#ff9fc0', '#fff6ea', '#ffd36a', '#b48cff', '#ff9fc0', '#8fc8ff', '#fff6ea', '#ff8a6a', '#ffd36a', '#ff9fc0'].forEach((h, i) => {
      const a = (i / 10) * TOUR;
      const o: V3 = [cos(a) * 7, 0.7 + (i % 2) * 0.5, sin(a) * 7.6];
      g.p = 12 + (i % 4);
      g.oeuf(t, o, [2, 1.9, 2], matiere(h));
      g.oeuf(t, [o[0] * 1.16, o[1] + 0.5, o[2] * 1.16], [1, 1, 1], lueur(h === '#ffd36a' ? '#ffffff' : '#ffe27a'));
    });
  },
  eboshi(g, _c, os) {
    const n = matiere('#1c1a24');
    const t = os.tete;
    g.tube(
      [vers(t, 1, 6, 0), vers(t, 0, 10, 0), vers(t, -2, 14.4, 0), vers(t, -5, 17.6, 0)],
      (u) => (5 - u * 1.9) * os.k,
      (u) => (abs(((u * 6) % 1) - 0.5) < 0.1 ? matiere('#3a3646') : n),
    );
    anneau(g, enfant(t, [0.8, 6, 0], tangage(0.12)), [0, 0, 0], 5.6, 5.9, 0.8 * os.k, lueur(OR));
    for (const s of [1, -1]) g.tube([vers(t, 0.6, 5.4, s * 6.2), vers(t, 2.4, -6.4, s * 4.4)], () => 0.45, matiere('#8a4ac0'), 0.7);
  },
  ryuunotsuno(g, _c, os) {
    const t = os.tete;
    const [a, b] = [matiere('#f0c860'), matiere('#b88420')];
    for (const s of [1, -1]) {
      g.p = s > 0 ? 16 : 12;
      const P = [vers(t, 1.6, 6.8, s * 3), vers(t, -0.6, 11.4, s * 4.8), vers(t, -4.6, 15.4, s * 6), vers(t, -9, 17.6, s * 5.6)];
      g.tube(
        P,
        (u) => (1.8 - u * 1.3) * os.k,
        (u) => (floor(u * 12) % 3 === 0 ? b : a),
        0.7,
      );
      g.tube([P[1], vers(t, 3, 14.6, s * 6)], (u) => (1.3 - u * 0.9) * os.k, a, 0.7);
      g.tube([P[2], vers(t, -3, 19.4, s * 7.4)], (u) => (1.1 - u * 0.8) * os.k, a, 0.7);
    }
  },
  oukan(g, _c, os) {
    const t = enfant(os.tete, [-0.4, 6.6, 0], tangage(0.1));
    const or = matiere('#ffcf4a');
    const l = lueur('#fff2b0');
    for (let i = 0; i < 3; i++) anneau(g, t, [0, i * 1.1, 0], 5.8 + i * 0.1, 6.2 + i * 0.1, 0.9 * os.k, i === 1 ? or : matiere('#d89a1a'));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TOUR;
      const [x, z] = [cos(a) * 6.1, sin(a) * 6.5];
      g.tube([vers(t, x, 2, z), vers(t, x * 1.1, 6 - (i % 2) * 1.6, z * 1.1)], (u) => (1.5 - u * 0.9) * os.k, or, 0.7);
      g.boule(vers(t, x * 1.12, 6.6 - (i % 2) * 1.6, z * 1.12), 0.95 * os.k, i % 2 ? l : lueur('#ff4a5a'));
      if (i % 2 === 0) g.boule(vers(t, x * 1.12, 1.2, z * 1.12), 0.9 * os.k, lueur(i % 4 ? '#4ab0ff' : '#ff4a5a'));
    }
    g.oeuf(t, [0, 1.4, 0], [5.4, 3.4, 5.8], matiere('#a01e34'));
  },
  tenshinowa(g, c, os) {
    const f = sin(c.s / 480) * 0.7;
    const t = enfant(os.tete, [-1.2, 17.4 + f, 0], tangage(0.16), roulis(sin(c.s / 700) * 0.05));
    const or = lueur('#ffe27a');
    const b = lueur('#fffbe0');
    anneau(g, t, [0, 0, 0], 6.6, 7, 1.05 * os.k, (u) => ((u * 2 + c.s / 1400) % 1 < 0.2 ? b : or));
  },
  tenkan(g, c, os) {
    const or = matiere('#ffcf4a');
    const l = lueur('#fff2b0');
    const t = enfant(os.tete, [5.8, 5.4, 0], tangage(0.2));
    anneau(g, enfant(os.tete, [-0.2, 5, 0], tangage(0.1)), [0, 0, 0], 7.4, 7.9, 0.8 * os.k, or);
    // Le soleil au front, ses rayons.
    for (let i = 0; i < 9; i++) {
      const a = PI * (i / 8);
      g.tube(
        [vers(t, 1, 3.4 + sin(a) * 2, cos(a) * 2), vers(t, 0.2, 3.4 + sin(a) * (i % 2 ? 6 : 8.4), cos(a) * (i % 2 ? 6 : 8))],
        (u) => (1 - u * 0.6) * os.k,
        i % 2 ? or : l,
        0.7,
      );
    }
    g.oeuf(t, [1.2, 3.4, 0], [1.6, 2.7, 2.7], (_x, y, z) => (hypot(y - 3.4, z) < 1.4 ? lueur('#ff5a4a') : or));
    for (const s of [1, -1])
      for (let i = 0; i < 3; i++) {
        const o = vers(os.tete, 1 - i * 2, 4.4, s * 8.6);
        const b = sin(c.s / 280 + i + s) * 0.9;
        g.tube([o, [o[0] + b, o[1] - (4.2 + i) * os.k, o[2]]], () => 0.38, or, 0.6);
        g.boule([o[0] + b, o[1] - (4.8 + i) * os.k, o[2]], 0.85 * os.k, i === 1 ? lueur('#ff5a4a') : l);
      }
  },

  // ——— Visage ———
  sangurasu(g, _c, os) {
    const t = os.tete;
    const n = matiere('#17141c');
    const r = lueur('#8a6aff');
    for (const s of [1, -1]) {
      const l = enfant(t, [8.3, 0.9, s * 4.2], lacet(s * 0.44));
      g.nappe(
        l,
        7.4,
        5.4,
        (u, v) => [1, (v - 0.5) * 5.2, (u - 0.5) * 7.2],
        (u, v) => {
          const [x, y] = [abs(u - 0.5) * 2, (v - 0.5) * 2];
          if (y > 0 ? x ** 4 + y ** 4 > 1 : x * x + y * y > 1) return -1;
          return abs(u - 0.32 - v * 0.18) < 0.07 && y > -0.4 ? r : n;
        },
        2,
      );
      g.tube([vers(t, 7, 2, s * 7.6), vers(t, 0, 2.4, s * 9.8)], () => 0.6, n, 0.6);
    }
    g.tube([vers(t, 9.8, 2, -1.4), vers(t, 9.8, 2, 1.4)], () => 0.6, n, 0.6);
  },
  hige(g, _c, os) {
    const n = matiere('#2a1a14');
    for (const s of [1, -1])
      g.tube(
        [vers(os.tete, 9.6, -3.4, s * 0.8), vers(os.tete, 8.8, -4, s * 3), vers(os.tete, 7, -2.8, s * 5.4), vers(os.tete, 6.6, -0.9, s * 6.6)],
        (u) => (0.7 + sin(min(1, u * 1.5) * PI) * 0.9) * os.k,
        n,
        0.6,
      );
  },
  hoppe(g, _c, os) {
    for (const s of [1, -1]) disque(g, enfant(os.tete, [4.2, -2.4, s * 7.4], lacet(s * 1.15)), [1.2, 0, 0], 1.7, lueur('#ff7f92'), 2);
  },
  gantai(g, _c, os) {
    const t = os.tete;
    const n = matiere('#1c1a22');
    const l = enfant(t, [8, 0.8, 4.3], lacet(0.45));
    g.nappe(
      l,
      6.4,
      6,
      (u, v) => [1, (v - 0.5) * 6, (u - 0.5) * 6.4],
      (u, v) => {
        const [x, y] = [abs(u - 0.5) * 2, (v - 0.5) * 2];
        return y < -0.1 ? (x * x + y * y > 1 ? -1 : n) : x > 1 - y * 0.12 ? -1 : hypot(x, y - 0.1) < 0.36 ? lueur(OR) : n;
      },
      2,
    );
    g.tube([vers(t, 7.4, 3, 6.8), vers(t, 0, 5, 9), vers(t, -7, 5.4, 4)], () => 0.6, n, 0.6);
    g.tube([vers(t, 8.8, 3.4, 1.6), vers(t, 7.4, 5.4, -3), vers(t, 1, 6, -8.4)], () => 0.6, n, 0.6);
  },
  goguru(g, _c, os) {
    const t = os.tete;
    const cu = matiere('#6a4a2a');
    anneau(g, enfant(t, [-0.2, 5, 0], tangage(0.16)), [0, 0, 0], 7.9, 8.5, 1.1 * os.k, cu);
    for (const s of [1, -1]) {
      const l = enfant(t, [6.8, 5.9, s * 3.1], lacet(s * 0.36), tangage(0.5));
      g.oeuf(l, [0.6, 0, 0], [1.8, 3, 3.1], (_x, y, z) =>
        hypot(y, z) > 2.2 ? matiere('#c08a3a') : y - z * 0.5 > 0.7 ? lueur('#e8fbff') : lueur('#5ac0e8'),
      );
    }
    g.oeuf(t, [8.2, 6.2, 0], [0.8, 0.8, 1], cu);
  },
  katamegane(g, c, os) {
    const t = os.tete;
    const or = lueur(OR);
    const l = enfant(t, [8.2, 0.8, 4.3], lacet(0.42));
    const pts: V3[] = [];
    for (let i = 0; i <= 16; i++) pts.push(vers(l, 1.1, sin((i / 16) * TOUR) * 3.8, cos((i / 16) * TOUR) * 3.8));
    g.tube(pts, () => 0.6, or, 0.6);
    const a = vers(l, 0.8, -3.6, 1);
    const b = sin(c.s / 300) * 0.7;
    g.tube([a, [a[0] + b - 1, a[1] - 4, a[2] + 0.6], vers(t, -1, -7, 7)], () => 0.35, or, 0.6);
    const v = vers(l, 1.4, 1.7, -1.4);
    g.pixel(round(g.cx + v[0]), round(g.cy - v[1]), v[2] + 6, lueur('#ffffff'), 2);
  },
  hyottoko(g, _c, os) {
    // Porté sur le côté, comme aux fêtes, sous un foulard bleu à pois.
    const b = matiere('#3f78c8');
    const w = matiere('#ffffff');
    g.oeuf(os.tete, [-0.6, 0.6, 0], [9.2, 8.4, 9.8], (x, y, z) =>
      y < 4 - max(0, x) * 0.05 || (x > 5 && y < 5) ? -1 : hypot(((x + 30) % 4) - 2, ((z + 30) % 4) - 2) < 1.05 ? w : b,
    );
    g.tube([vers(os.tete, 2.4, 4, -8), vers(os.tete, 3, -7.4, -2.4)], () => 0.8 * os.k, b, 0.8);
    const f = enfant(os.tete, [-1.6, 4.2, 8.2], lacet(1.1), tangage(0.3), roulis(-0.2));
    const p = matiere('#f4d2b0');
    const n = lueur('#2b1a14');
    g.oeuf(f, [1.2, 0, 0], [1.9, 4.9, 4.5], (_x, y, z) => {
      const az = abs(z);
      if (y > 1.6 && y < 2.7 && az > 1.1 && az < 3.4) return n;
      if (y > -0.1 && y < 1 && az > 1.2 && az < 2.9) return n;
      return az > 2.3 && y < -0.5 && y > -2.6 ? matiere('#f09a8a') : p;
    });
    g.tube([vers(f, 2.8, -2.2, 0.4), vers(f, 4.2, -2.8, 1.6)], () => 1.1 * os.k, matiere('#d0503a'), 0.6);
  },
  kumadori(g, _c, os) {
    const r = lueur('#d8202a');
    const t = os.tete;
    const trait = (pts: V3[], e: number) => g.tube(pts, (u) => e * (1 - u * 0.55) * os.k, r, 0.5);
    for (const s of [1, -1]) {
      trait([vers(t, 8.6, 3.2, s * 2), vers(t, 6.8, 5, s * 5.6), vers(t, 3, 7, s * 7.4)], 0.9);
      trait([vers(t, 7.6, -1.9, s * 5.4), vers(t, 4.6, -1.6, s * 8.6), vers(t, 1.4, 0.6, s * 9.6)], 0.9);
      trait([vers(t, 6.8, -4, s * 5.2), vers(t, 4, -4.4, s * 8.2), vers(t, 1, -3, s * 9.6)], 0.8);
    }
    trait([vers(t, 8.6, 3.4, 0), vers(t, 7, 6.4, 0)], 0.8);
  },
  hannya(g, _c, os) {
    // Un demi-masque relevé sur le côté du crâne : les cornes et les crocs d'or.
    const f = enfant(os.tete, [-1.8, 4.8, 7.6], lacet(1.02), tangage(0.4), roulis(-0.22));
    const p = matiere('#f2e2c4');
    const n = lueur('#241418');
    const or = lueur('#ffc83a');
    g.oeuf(f, [1.4, 0, 0], [2, 5.4, 4.7], (_x, y, z) => {
      const az = abs(z);
      if (y > 1 && y < 2.6 && az > 0.9 && az < 3.6 && y < 1.6 + az * 0.3) return az > 1.7 && az < 2.7 && y < 2 ? or : n;
      if (y < -1.4 && y > -3.6 && az < 3.4) return y > -2 || y < -3 ? (floor(az * 1.4) % 2 ? or : n) : matiere('#a8202a');
      return y > 3.4 && az < 2.6 ? matiere('#3a2620') : p;
    });
    g.oeuf(f, [3.2, -0.2, 0], [1.2, 1.4, 1.2], p);
    for (const s of [1, -1])
      g.tube([vers(f, 1.6, 4.2, s * 2.4), vers(f, 1.8, 7.4, s * 4), vers(f, 1.4, 10.2, s * 3.4)], (u) => (1.3 - u) * os.k, matiere('#d8a840'), 0.7);
    g.tube([vers(f, 0, 1, -4.6), vers(os.tete, -6.5, 5.5, 1), vers(os.tete, -8.4, 2, -3)], () => 0.5 * os.k, lueur('#8a3ac0'), 0.8);
  },

  // ——— Cou ———
  bandana(g, c, os) {
    const v = matiere('#2f8a50');
    const b = matiere('#eef8e4');
    collier(g, os, v, 1.8);
    const f = pend(os, 7.2, -1.2);
    g.nappe(
      f,
      10,
      9,
      (u, w) => [0.8 - (u - 0.5) ** 2 * 5, 0.6 - w * 8, (u - 0.5) * 11 * (1 - w)],
      (u, w) => (sin(u * 21 + sin(w * 9) * 2) * cos(w * 15) > 0.45 ? b : v),
    );
    const n = vers(cou(os), -6, 0.4, 0);
    g.boule(n, 1.8 * os.k, v);
    ruban(g, c, n, 8, 1.2, () => v, os.k, 0.4, 1);
  },
  nekutai(g, c, os) {
    collier(g, os, matiere('#ffffff'), 1.2);
    const f = pend(os, 7.4, -1.6, sin(c.s / 400) * 0.12);
    const [a, b] = [matiere('#2f4a9a'), matiere('#e8c050')];
    g.oeuf(f, [0.6, 0, 0], [1, 1.4, 1.6], a);
    g.nappe(
      f,
      5,
      10,
      (u, v) => [0.6, -1 - v * 9.4, (u - 0.5) * (v < 0.86 ? 2.4 + v * 3 : 5 * (1 - v) * 7)],
      (u, v) => (floor(v * 9 + u * 1.6) % 3 === 0 ? b : a),
    );
  },
  chounekutai(g, _c, os) {
    collier(g, os, matiere('#ffffff'), 1);
    const f = pend(os, 7.6, -0.4);
    const r = matiere('#d8283a');
    for (const s of [1, -1])
      g.nappe(
        f,
        5,
        5,
        (u, v) => [0.8 + u * 0.4, (v - 0.5) * (1.6 + u * 4.6), s * u * 5.4],
        (u, v) => (u > 0.9 || abs(v - 0.5) < 0.08 ? matiere('#a01a2c') : r),
      );
    g.oeuf(f, [1.3, 0, 0], [1.1, 1.4, 1.2], matiere('#f05a6a'));
  },
  juzu(g, _c, os) {
    const f = cou(os);
    const [a, b] = [matiere('#7a4422'), matiere('#a8622e')];
    for (let i = 0; i < 16; i++) {
      const an = (i / 16) * TOUR;
      g.p = 12 + (i % 2);
      g.boule(vers(f, cos(an) * 6.4, cos(an) * -1.8 - 0.4, sin(an) * 6.3), 1.55 * os.k, i === 0 ? lueur('#e0485a') : i % 2 ? a : b);
    }
    const p = pend(os, 7.6, -4.4);
    g.tube([vers(p, 0, 1, 0), vers(p, 0, -3.6, 0)], (u) => (0.6 + u * 0.9) * os.k, matiere('#8a3ac0'), 0.7);
  },
  koban(g, c, os) {
    collier(g, os, matiere('#d0302a'), 1.3);
    const f = pend(os, 7.8, -2.2, sin(c.s / 380) * 0.16);
    const [or, fo] = [matiere('#ffcf4a'), matiere('#b8801a')];
    g.nappe(
      f,
      6.2,
      9,
      (u, v) => [0.8, 0.8 - v * 8.8, (u - 0.5) * 6.2],
      (u, v) => {
        const [x, y] = [abs(u - 0.5) * 2, abs(v - 0.5) * 2];
        const d = x ** 2.6 + y ** 2.6;
        if (d > 1) return -1;
        return d > 0.72 || (x < 0.16 && y < 0.6) || (abs(y - 0.36) < 0.1 && x < 0.5) ? fo : or;
      },
    );
  },
  rei(g, _c, os) {
    const f = cou(os);
    ['#ff5a8a', '#ffb03a', '#ffffff', '#ff5a8a', '#b45af0', '#ffb03a', '#ff5a8a', '#ffffff', '#ff7a5a', '#b45af0', '#ffb03a', '#ff5a8a'].forEach(
      (h, i) => {
        const an = (i / 12) * TOUR;
        g.p = 12 + (i % 3);
        const o: V3 = [cos(an) * 6.6, cos(an) * -2.4 - 0.2, sin(an) * 6.5];
        g.oeuf(f, o, [2, 2.1, 2], matiere(h));
        g.boule(vers(f, o[0] * 1.24, o[1] + 0.2, o[2] * 1.24), 0.7 * os.k, lueur('#ffe27a'));
      },
    );
  },
  magatama(g, c, os) {
    collier(g, os, matiere('#f0e2c8'), 0.6);
    const f = pend(os, 7.8, -2.8, sin(c.s / 420) * 0.2);
    const [j, l] = [matiere('#3fc08a'), lueur('#c8ffe4')];
    const pts: V3[] = [];
    for (let i = 0; i <= 10; i++) {
      const a = 1.9 - (i / 10) * 3.6;
      pts.push(vers(f, 0.8, -3 + sin(a) * 2.5, cos(a) * 2.3));
    }
    g.tube(pts, (u) => (2.3 - u * 1.7) * os.k, j, 0.6);
    const o = vers(f, 2.8, -1, -0.6);
    g.pixel(round(g.cx + o[0]), round(g.cy - o[1]), o[2] + 4, lueur('#1c5a40'), 2);
    if (sin(c.s / 500) > 0.4) g.pixel(round(g.cx + o[0] + 1), round(g.cy - o[1]) + 1, o[2] + 4, l, 2);
  },
  shimenawa(g, c, os) {
    const [p, f] = [matiere('#e6cc8a'), matiere('#b89650')];
    collier(g, os, p, 2, (u) => (floor(u * 26) % 2 ? p : f));
    const b = matiere('#ffffff');
    for (let i = -1; i <= 1; i++) {
      const o = vers(cou(os), cos(i * 0.85) * 7.4, -1.8, sin(i * 0.85) * 7);
      const bal = sin(c.s / 340 + i) * 0.6;
      // Un shide : la bande de papier pliée en éclair.
      g.p = 15 + i;
      g.tube(
        [
          [o[0], o[1], o[2] + 1.6],
          [o[0] + 1.4 + bal * 0.4, o[1] - 2 * os.k, o[2] + 1.8],
          [o[0] - 0.8 + bal * 0.7, o[1] - 3.4 * os.k, o[2] + 2],
          [o[0] + 1 + bal, o[1] - 6 * os.k, o[2] + 2.2],
        ],
        () => 0.95,
        b,
        0.6,
      );
    }
  },

  // ——— Objet : planté sur le dos comme une bannière, ou en travers ———
  kazaguruma(g, c, os) {
    const k = os.k;
    const p = os.echine[2];
    const s = cote(c);
    const b: V3 = [p[0], p[1] + 3 * k, p[2]];
    const h: V3 = [p[0] - s * 3 * k, p[1] + 22 * k, p[2] + 2];
    g.tube([b, h], () => 0.6 * k, matiere('#d8b06a'), 0.7);
    const a = c.s / (560 - elan(c) * 470);
    const r = droit([h[0], h[1], h[2] + 2], k);
    const cs = ['#ff5a5a', '#ffd34a', '#4ab0ff', '#5fd08a'].map((x) => matiere(x));
    const cl = ['#ff9a9a', '#ffe99a', '#9ad4ff', '#a8ecc0'].map((x) => matiere(x));
    g.nappe(
      r,
      17,
      17,
      (u, v) => [(u - 0.5) * 17, (v - 0.5) * 17, 0],
      (u, v) => {
        const d = hypot(u - 0.5, v - 0.5) * 2;
        const q = (((atan2(v - 0.5, u - 0.5) + a) / TOUR) * 4 + 40) % 4;
        const w = q % 1;
        if (d < 0.14) return lueur('#ffffff');
        return d > 1 - w * 0.62 ? -1 : (w > 0.34 ? cs : cl)[floor(q)];
      },
      2,
    );
  },
  ringoame(g, _c, os) {
    const p = os.echine[2];
    const f = enfant({ o: [p[0], p[1] + 4 * os.k, p[2]], m: os.sol.m }, [0, 0, 0], tangage(0.16));
    g.tube([vers(f, 0, -1, 0), vers(f, 0, 20, 0)], () => 0.6 * os.k, matiere('#e8cf9a'), 0.7);
    g.oeuf(f, [0, 23, 0], [5.6, 5.4, 5.6], (x, y, z) =>
      y > 22.6 && y < 26.4 && hypot(x - 1, z - 3.6) < 1.7 ? lueur('#ffd0c8') : matiere('#d0142a'),
    );
    g.oeuf(f, [0, 18.4, 0], [3, 0.9, 3], matiere('#f0a040'));
  },
  wataame(g, c, os) {
    const p = os.echine[2];
    const f = enfant({ o: [p[0], p[1] + 4 * os.k, p[2]], m: os.sol.m }, [0, 0, 0], tangage(0.16 + sin(c.s / 620) * 0.03));
    g.tube([vers(f, 0, -1, 0), vers(f, 0, 16, 0)], () => 0.6 * os.k, matiere('#fff3dc'), 0.7);
    const cs = ['#ffc4dc', '#ffb0d0', '#ffd8e8'].map((h) => matiere(h));
    [
      [0, 15, 0, 5],
      [-3.6, 17.4, 1, 4.4],
      [3.4, 17, -1, 4.6],
      [0.6, 20.4, 0.4, 5.2],
      [-2.6, 22.6, 0, 3.6],
      [2.8, 23, 0.6, 3.4],
      [0, 25, 0, 3],
    ].forEach(([x, y, z, r], i) => g.boule(vers(f, x, y + 4, z), r * os.k, cs[i % 3]));
  },
  taiyaki(g, c, os) {
    const p = os.echine[3];
    const k = os.k;
    const s = cote(c);
    const o: V3 = [p[0] - s * 3 * k, p[1] + (28 + sin(c.s / 500) * 0.8) * k, p[2] + 1];
    const [d, f] = [matiere('#d8934a'), matiere('#9a5a22')];
    // Il flotte au-dessus de son dos, le ventre plein de haricots rouges, dans sa pochette de papier.
    g.nappe(
      droit(o, k),
      19,
      11,
      (u, v) => [(u - 0.5) * 19 * s, (v - 0.5) * 11, sin(u * PI) * sin(v * PI) * 2],
      (u, v) => {
        const x = (u - 0.56) * 2.55;
        const y = (v - 0.5) * 2;
        const corps = x * x + y * y < 0.94;
        const queue = u < 0.24 && abs(y) < 0.3 + (0.24 - u) * 2.4;
        if (!corps && !queue) return -1;
        if (hypot(x - 0.56, y - 0.26) < 0.13) return lueur('#3a1c0a');
        if (corps && x * x + y * y > 0.74) return f;
        if (queue && floor(v * 11) % 2) return f;
        return corps && x < 0.34 && sin(x * 13 + (floor(v * 6) % 2) * 1.6) > 0.55 ? f : d;
      },
      2,
    );
  },
  uchiwa(g, c, os) {
    const p = os.echine[2];
    const k = os.k;
    const b = sin(c.s / (260 - elan(c) * 120)) * 0.2;
    const f = enfant(
      { o: [p[0], p[1] + 4 * k, p[2] + 1], m: [k, 0, 0, 0, k, 0, 0, 0, k] },
      [0, 0, 0],
      [cos(b), -sin(b), 0, sin(b), cos(b), 0, 0, 0, 1],
    );
    g.tube([vers(f, 0, -1, 0), vers(f, 0, 17, 0)], () => 0.9 * k, matiere('#d8b06a'), 0.7);
    const [bl, r, w] = [matiere('#bfe4f6'), matiere('#f0503a'), matiere('#ffffff')];
    g.nappe(
      f,
      17,
      16,
      (u, v) => [(u - 0.5) * 17, 15 + v * 15, 0.6],
      (u, v) => {
        const [x, y] = [(u - 0.5) * 2, (v - 0.5) * 2];
        if (x * x + y * y > 1) return -1;
        if (x * x + y * y > 0.86) return w;
        // Un poisson rouge et deux rides d'eau.
        if (hypot(x / 0.42, (y - 0.16) / 0.24) < 1 || (x < -0.3 && x > -0.62 && abs(y - 0.16) < (-0.26 - x) * 0.8)) return r;
        return abs(y + 0.42 - sin(x * 5) * 0.06) < 0.05 || abs(y + 0.62 - sin(x * 5 + 2) * 0.06) < 0.05 ? w : bl;
      },
      2,
    );
  },
  gemuki(g, c, os) {
    const p = os.echine[3];
    const k = os.k;
    const o: V3 = [p[0] - cote(c) * 5 * k, p[1] + (29 + sin(c.s / 520) * 0.8) * k, p[2] + 2];
    const [b, e] = [matiere('#e8e4da'), lueur('#9fc45a')];
    const v = lueur('#2f4a1c');
    g.nappe(
      droit(o, k),
      13,
      19,
      (u, w) => [(u - 0.5) * 13, (w - 0.5) * 19, 0],
      (u, w) => {
        if ((u < 0.06 || u > 0.94) && (w < 0.05 || w > 0.95)) return -1;
        if (u > 0.12 && u < 0.88 && w > 0.5 && w < 0.92) {
          if (u < 0.18 || u > 0.82 || w < 0.54 || w > 0.88) return matiere('#4a4a5a');
          // Un petit renard court et saute sur l'écran.
          const t = c.s / 260;
          const y = 0.6 + max(0, sin(t * 0.8)) * 0.13;
          if (hypot((u - 0.36) * 1.4, w - y) < 0.055) return v;
          return w < 0.575 || (abs(((u + c.s / 1500) % 0.34) - 0.17) < 0.035 && w < 0.64) ? v : e;
        }
        if (hypot(u - 0.3, (w - 0.28) * 1.4) < 0.17 && (abs(u - 0.3) < 0.055 || abs(w - 0.28) < 0.036)) return matiere('#2b2b34');
        return hypot(u - 0.66, (w - 0.24) * 1.4) < 0.075 || hypot(u - 0.83, (w - 0.32) * 1.4) < 0.075 ? matiere('#b8285a') : b;
      },
      2,
    );
  },
  sensu(g, _c, os) {
    const p = os.echine[4];
    const k = os.k;
    const [or, r, l] = [matiere('#f2cf6a'), matiere('#d0302a'), matiere('#8a5a1a')];
    // Ouvert en grand derrière lui.
    g.nappe(
      droit([p[0], p[1] + 1 * k, -13], k),
      64,
      34,
      (u, v) => {
        const a = PI * (0.04 + u * 0.92);
        const d = 9 + v * 24;
        return [cos(a) * d, sin(a) * d, (floor(u * 26) % 2) * 0.8];
      },
      (u, v) => {
        if (v < 0.24) return floor(u * 26) % 2 ? l : -1;
        if (v > 0.95) return l;
        const a = PI * (0.04 + u * 0.92);
        const d = 9 + v * 24;
        return hypot(cos(a) * d, sin(a) * d - 23) < 7.6 ? r : floor(u * 26) % 2 ? or : matiere('#e0b84e');
      },
    );
  },
  shamisen(g, c, os) {
    // En bandoulière, la caisse tournée vers nous et le manche qui dépasse du dos.
    const [bois, clair, peau, corde] = [matiere('#6a2f1a'), matiere('#a8582e'), matiere('#fff6e6'), matiere('#c8b088')];
    const k = os.k;
    const [A, B] = dos(os);
    const s = cote(c) || 1;
    // Le manche part vers l'arrière : devant, sa tête le cacherait.
    const a = 1.12;
    const [ux, uy] = [-s * cos(a), sin(a)];
    const o: V3 = [A[0] + (B[0] - A[0]) * 0.5, A[1] + (B[1] - A[1]) * 0.5 + 1 * k, max(A[2], B[2]) + 3.5];
    const L = 29 * k;
    g.tube(
      [
        [o[0], o[1], o[2]],
        [o[0] + ux * L, o[1] + uy * L, o[2]],
      ],
      () => 1.05 * k,
      bois,
      0.6,
    );
    g.tube(
      [
        [o[0] + ux * L * 0.4, o[1] + uy * L * 0.4, o[2] + 1.4],
        [o[0] + ux * L * 0.94, o[1] + uy * L * 0.94, o[2] + 1.4],
      ],
      () => 0.4 * k,
      corde,
      0.6,
    );
    deFace(g, [o[0], o[1], o[2] + 1.6], 12.5 * k, 11.5 * k, -s * a, (x, y) => {
      if (abs(x) > 0.86 && abs(y) > 0.8) return -1;
      if (max(abs(x), abs(y)) > 0.74) return y > 0.74 ? clair : bois;
      return abs(y) < 0.1 ? corde : peau;
    });
    // Les trois chevilles de la tête.
    for (let i = 0; i < 3; i++) {
      const q = L * (0.86 + i * 0.07);
      const [X, Y] = [o[0] + ux * q, o[1] + uy * q];
      const e = (i % 2 ? -1 : 1) * 2.4 * k;
      g.tube(
        [
          [X, Y, o[2] + 0.6],
          [X - uy * e, Y + abs(ux) * e, o[2] + 0.6],
        ],
        () => 0.6 * k,
        matiere(CREME),
        0.6,
      );
    }
  },
  nobori(g, c, os) {
    const p = os.echine[1];
    const k = os.k;
    const s = -cote(c);
    const h = 40 * k;
    const [x, y, z] = [p[0], p[1] + 3 * k, p[2] - 2];
    g.tube(
      [
        [x, y, z],
        [x, y + h, z],
      ],
      () => 0.6 * k,
      matiere('#3a2a1a'),
      0.8,
    );
    g.tube(
      [
        [x, y + h - 1, z],
        [x + s * 10 * k, y + h - 1, z],
      ],
      () => 0.55 * k,
      matiere('#3a2a1a'),
      0.8,
    );
    const [r, b] = [matiere('#c4281f'), matiere('#fffaf0')];
    g.nappe(
      { o: [x, y + h - 1.6, z], m: [k, 0, 0, 0, k, 0, 0, 0, k] },
      10,
      28,
      (u, v) => [s * (0.6 + u * 9.6), -v * 28, sin(c.s / 240 + v * 5 + u * 2) * 1.3 * v],
      (u, v) => {
        // 狐 stylisé : un masque blanc dans un cercle.
        const [X, Y] = [(u - 0.5) * 9.6, v * 28 - 8];
        const d = hypot(X, Y);
        if (d < 4.2)
          return d > 3.4 ? b : (Y < 0 && Y > -2.6 && abs(abs(X) - 1.5) < 0.2 - Y * 0.34) || (Y >= 0 && Y < 2.8 && abs(X) < 2.3 - Y * 0.72) ? b : r;
        return v > 0.94 || (v > 0.58 && v < 0.62) || (v > 0.66 && v < 0.7) ? b : r;
      },
    );
  },
  gohei(g, c, os) {
    const p = os.echine[2];
    const f = enfant({ o: [p[0], p[1] + 3 * os.k, p[2]], m: os.sol.m }, [0, 0, 0], tangage(0.22));
    g.tube([vers(f, 0, -1, 0), vers(f, 0, 22, 0)], () => 0.7 * os.k, matiere('#a8743a'), 0.7);
    const w = matiere('#ffffff');
    for (const s of [1, -1]) {
      const b = sin(c.s / 300 + s) * 0.8;
      const pts: V3[] = [];
      for (let i = 0; i <= 6; i++) pts.push(vers(f, 0.4 + b * (i / 6), 21 - i * 2.5, s * (1.6 + (i % 2) * 2.6 + i * 0.34)));
      g.tube(pts, () => 1.25 * os.k, w, 0.7);
    }
    g.boule(vers(f, 0, 22.4, 0), 1.3 * os.k, lueur(OR));
  },
  oofude(g, c, os, a) {
    const k = os.k;
    const p = os.echine[2];
    const s = cote(c);
    const b: V3 = [p[0] + s * 7 * k, p[1] + 2 * k, p[2] + 6];
    const h: V3 = [p[0] - s * 13 * k, p[1] + 25 * k, p[2] + 3];
    const v = (u: number): V3 => [b[0] + (h[0] - b[0]) * u, b[1] + (h[1] - b[1]) * u, b[2] + (h[2] - b[2]) * u];
    g.tube(
      [b, v(0.72)],
      () => 1.3 * k,
      (u) => (u > 0.9 || u < 0.06 ? lueur(OR) : floor(u * 20) % 7 === 0 ? matiere('#7a1a14') : matiere('#b8322a')),
      0.8,
    );
    const n = matiere(a.soir ? '#4a4458' : '#1c1a22');
    g.tube(
      [v(0.72), v(1), [v(1.14)[0] + sin(c.s / 300) * 1.4, v(1.14)[1] - 0.6, v(1.14)[2]]],
      (u) => (u < 0.4 ? 2 + u * 3 : 3.2 * (1 - (u - 0.4) / 0.62) + 0.4) * k,
      (u) => (u > 0.5 ? n : matiere('#f2e6d0')),
      0.7,
    );
    // Une goutte d'encre tombe de temps en temps.
    const w = (c.s % 2600) / 700;
    if (w < 1) g.boule([v(1.14)[0], v(1.14)[1] - w * w * 26, v(1.14)[2]], 0.9 * k, n);
  },
  kitsunebi(g, c, os) {
    const p = os.echine[3];
    const k = os.k;
    const cs = ['#1f5ad8', '#4aa8ff', '#a8e4ff', '#ffffff'].map((h) => lueur(h));
    for (let i = 0; i < 3; i++) {
      const a = c.s / 1300 + (i / 3) * TOUR;
      const o: V3 = [p[0] + cos(a) * 24 * k, p[1] + (13 + sin(c.s / 420 + i * 2) * 3) * k, p[2] + sin(a) * 17];
      g.p = 13 + i;
      for (let j = 0; j < 4; j++) {
        const r = (4 - j) * k;
        g.boule([o[0], o[1] - j * 0.5, o[2] + j * 1.5], r * 0.82, cs[j]);
        if (j < 3)
          for (let q = 1; q <= 4; q++)
            g.boule(
              [o[0] + sin(c.s / 110 + i + q) * q * 0.5, o[1] + q * (2.1 - j * 0.45) * k, o[2] + j * 1.5],
              max(0.4, r * 0.82 - q * 0.78 * k),
              cs[j],
            );
      }
    }
  },
  ryuuju(g, c, os) {
    const p = os.echine[4];
    const k = os.k;
    const a = c.s / 1700;
    const o: V3 = [p[0] + cos(a) * 7 * k, p[1] + (33 + sin(c.s / 520) * 2) * k, p[2] + 4 + sin(a) * 5];
    const [b1, b2, w] = [lueur('#5a7af0'), lueur('#b8c8ff'), lueur('#ffffff')];
    g.p = 16;
    g.oeuf(droit(o, k), [0, 0, 0], [5.6, 5.6, 5.6], (x, y, z) => {
      if (hypot(x + 1.9, y - 2.1) < 1.3) return w;
      return sin(x * 0.7 + sin(y * 0.8 + c.s / 400) * 1.6 + z * 0.3) > 0.35 ? b2 : b1;
    });
    // Des flammes dorées en montent, comme sur les peintures.
    const f = [lueur('#ffb03a'), lueur('#ffe27a')];
    for (let i = 0; i < 7; i++) {
      const an = PI * (0.1 + i * 0.133);
      const v = (((c.s / 620 + i * 0.41) % 1) + 1) % 1;
      g.p = 15;
      g.tube(
        [
          [o[0] + cos(an) * 5 * k, o[1] + sin(an) * 5 * k, o[2] - 2],
          [o[0] + cos(an) * 6.4 * k + sin(c.s / 130 + i), o[1] + (sin(an) * 7 + 2 + v * 4) * k, o[2] - 2],
        ],
        (u) => (1.9 - u * 1.6) * k,
        f[i % 2],
        0.7,
      );
    }
  },
  maiken(g, c, os) {
    const p = os.echine[4];
    const k = os.k;
    const [ac, cl, or, l] = [matiere('#c8d2e0'), lueur('#ffffff'), lueur(OR), lueur('#8fd0ff')];
    for (let i = 0; i < 5; i++) {
      const a = c.s / 1500 + (i / 5) * TOUR;
      const z = sin(a);
      g.p = z > 0 ? 17 : 12;
      const o: V3 = [p[0] + cos(a) * 27 * k, p[1] + (8 + sin(c.s / 500 + i * 1.3) * 1.6) * k, p[2] + z * 18];
      const pen = cos(a) * 0.32;
      const q = (d: number, x = 0): V3 => [o[0] + sin(pen) * d * k + x, o[1] + cos(pen) * d * k, o[2]];
      g.tube(
        [q(-3), q(12)],
        (u) => (u > 0.86 ? 1.3 - (u - 0.86) * 7 : 1.3) * k,
        (u) => (abs(((u * 2 - c.s / 900 + i) % 2) - 0.2) < 0.12 ? cl : ac),
        0.7,
      );
      g.tube([q(-3.6, -2.2 * k), q(-3.6, 2.2 * k)], () => 0.8 * k, or, 0.7);
      g.tube([q(-4), q(-8)], () => 0.85 * k, matiere('#8a1f28'), 0.7);
      g.pixel(round(g.cx + q(13.6)[0]), round(g.cy - q(13.6)[1]), o[2] + 1, l, 2);
    }
  },

  // ——— Dos ———
  randoseru(g, _c, os) {
    const [r, f, or] = [matiere('#c8242e'), matiere('#8f141e'), lueur('#e8ecf4')];
    const b = surDos(os, 2, 8.4);
    g.oeuf(b, [0, 1.6, 0], [6.6, 5.6, 6.4], (x, y, z) => {
      if (max(abs(x) / 5.4, abs(z) / 5.4) > 1 || y < -3) return -1;
      if (abs(z) > 3.4 && abs(z) < 4.2 && y > 3) return f;
      return x > 2.4 && x < 3.2 ? f : r;
    });
    g.oeuf(b, [-4.4, 4.2, 0], [1, 1, 1.4], or);
    // Les bretelles, devant les épaules.
    const p = surDos(os, 6);
    for (const s of [1, -1])
      g.tube([vers(b, 4.4, 1, s * 3.6), vers(p, 4.2, 3.4, s * 5), vers(p, 4.6, -3.4, s * 5.2), vers(b, 0, -5.6, s * 5.4)], () => 0.85 * os.k, f, 0.8);
  },
  koura(g, _c, os) {
    const [v, l, b] = [matiere('#4a8a4a'), matiere('#2a5a30'), matiere('#e8d49a')];
    const r = surDos(os, 3, 3);
    g.oeuf(r, [-0.6, 0, 0], [10.8, 9, 8.6], (x, y, z) => {
      if (y < 0) return -1;
      if (y < 1.2) return b;
      const X = x + 30;
      const j = floor((z + 30) / 4.6);
      const u = ((X + (j % 2) * 2.7) % 5.4) - 2.7;
      const w = ((z + 30) % 4.6) - 2.3;
      return abs(u) > 2.2 || abs(w) > 1.86 ? l : v;
    });
  },
  furoshiki(g, _c, os) {
    const [v, w] = [matiere('#7a4aa8'), matiere('#e8d8ff')];
    const r = surDos(os, 2, 9);
    g.oeuf(r, [0, 0.8, 0], [6.6, 5.4, 6.4], (x, y, z) => (hypot(((x + 30) % 5) - 2.5, ((z + y + 30) % 5) - 2.5) < 1.1 ? w : v));
    for (const s of [1, -1])
      g.tube([vers(r, 0, 5.6, 0), vers(r, s * 2.4, 8.6, s * 1.4), vers(r, s * 5, 7, s * 2)], (u) => (1.5 - u * 0.7) * os.k, v, 0.7);
    const p = surDos(os, 6);
    g.tube([vers(r, 3, 0, 4.4), vers(p, 3.6, 2, 6), vers(p, 6, -3.6, 1), vers(p, 3.6, 2, -6)], () => 1 * os.k, v, 0.8);
  },
  manto(g, c, os) {
    const [r, o, f] = [matiere('#d8283a'), matiere('#f0c050'), matiere('#7a0f1a')];
    const vent = max(0.3, elan(c));
    const a = surDos(os, 7, 3.4);
    // Un pan accroché aux épaules : il retombe sur la croupe, ou claque derrière lui.
    g.nappe(
      a,
      18,
      24,
      (u, v) => {
        const w = (u - 0.5) * 2;
        const long = 21 + vent * 5;
        const onde = sin(c.s / (190 - vent * 90) - v * 4 + w) * (0.5 + vent * 1.7) * v;
        const larg = 5.2 + v * 4;
        return [-v * long, 3.6 + vent * v * 7 - (1 - vent) * v * v * 5 - abs(w) ** 2 * (3.6 + v * 4.6) * (1 - vent * 0.55) + onde, w * larg];
      },
      (u, v, face) => (v > 0.93 || u < 0.05 || u > 0.95 ? o : face ? r : abs(((u * 5) % 1) - 0.5) < 0.12 ? f : r),
    );
    collier(g, os, o, 0.9);
    g.boule(vers(cou(os), 6.4, -0.8, 0), 1.5 * os.k, lueur('#ffe27a'));
  },
  koumori(g, c, os) {
    const [n, v, d] = [matiere('#4a3560'), matiere('#7a5a9a'), matiere('#2a1c38')];
    ailes(g, c, os, {
      L: 22,
      H: 15,
      ouvre: 0.85,
      bat: 0.2,
      vit: 300,
      haut: -3,
      forme: (u) => [-1 + u * 2, 13 * (1 - u * 0.55) - abs(sin(u * PI * 3)) * 3.6 + 1],
      m: (u, w) => (w < 0.13 || abs(((u * 3) % 1) - 0.04) < 0.07 ? d : w > 0.6 ? v : n),
    });
  },
  tonbo(g, c, os) {
    const [a, b, n] = [lueur('#bdeef0'), lueur('#e8ffff'), matiere('#3a6a78')];
    for (const e of [0, 1])
      ailes(g, c, os, {
        L: 25 - e * 5,
        H: 6,
        ouvre: 0.7 - e * 0.55,
        bat: 0.13,
        vit: 46,
        haut: 2 - e * 11,
        forme: (u) => [e * 3, e * 3 + 6 * sin(PI * min(1, 0.12 + u * 0.88)) ** 0.7],
        m: (u, v) =>
          v < 0.1 || (u > 0.84 && u < 0.92 && v < 0.5)
            ? n
            : (floor(u * 11) + floor(v * 3)) % 3 === 0
              ? a
              : (floor(u * 24) + floor(v * 6)) % 2
                ? -1
                : b,
      });
  },
  chou(g, c, os) {
    const [n, b, cl, w] = [matiere('#1c2040'), matiere('#2f7ae0'), lueur('#7fd0ff'), lueur('#ffffff')];
    const peint = (u: number, v: number) => {
      const bord = u > 0.86 || v > 0.86 || v < 0.08;
      if (bord) return (floor(u * 14) + floor(v * 9)) % 3 === 0 && u > 0.8 ? w : n;
      return abs(((v * 4 + u * 0.7) % 1) - 0.5) < 0.09 ? n : hypot(u - 0.66, v - 0.5) < 0.12 ? w : u < 0.5 ? cl : b;
    };
    ailes(g, c, os, {
      L: 27,
      H: 19,
      ouvre: 0.72,
      bat: 0.42,
      vit: 520,
      haut: 4,
      forme: (u) => [-3 + u * 2, 6 + sin(min(1, u * 1.15) * PI * 0.62) * 12 - (u > 0.88 ? (u - 0.88) * 60 : 0)],
      m: peint,
    });
    ailes(g, c, os, {
      L: 17,
      H: 15,
      ouvre: 0.12,
      bat: 0.36,
      vit: 520,
      haut: -6,
      forme: (u) => [2, 4 + sin(min(1, 0.2 + u) * PI * 0.8) * 11],
      m: peint,
    });
  },
  jettopakku(g, c, os) {
    const [a, r, n] = [matiere('#c8d0dc'), matiere('#e0482a'), matiere('#3a4252')];
    const v = elan(c);
    const b = surDos(os, 3, 8.4);
    const cs = ['#fff6c8', '#ffd23e', '#ff8a2a', '#e0402a'].map((h) => lueur(h));
    for (const s of [1, -1]) {
      g.p = s > 0 ? 16 : 13;
      g.tube(
        [vers(b, 4.6, 0.6, s * 3.2), vers(b, -5.4, 0.6, s * 3.2)],
        (u) => (u < 0.16 ? 1.4 + u * 11 : 3) * os.k,
        (u) => (u < 0.2 ? r : abs(u - 0.6) < 0.06 ? n : a),
        0.8,
      );
      g.tube([vers(b, -5.4, 0.6, s * 3.2), vers(b, -7.4, 0.6, s * 3.2)], (u) => (1.8 + u * 1) * os.k, n, 0.8);
      const L = 5 + v * 11 + sin(c.s / 50 + s) * 1.6;
      for (let i = 0; i < 4; i++)
        g.tube(
          [vers(b, -7.6, 0.6, s * 3.2), vers(b, -7.6 - L * (1 - i * 0.06) * (0.42 + i * 0.2), 0.6, s * 3.2)],
          (u) => (2.6 - i * 0.3) * (1 - u * 0.85) * os.k * (i === 0 ? 0.6 : 1),
          cs[i],
          0.8,
        );
    }
    g.oeuf(b, [0, -0.6, 0], [3.6, 2, 3], n);
  },
  yoroi(g, _c, os) {
    const [l, r, or] = [matiere('#2c2838'), matiere('#c4281f'), lueur(OR)];
    // Des rangs de lamelles sur le dos et les flancs, deux grandes épaulières.
    for (let i = 1; i <= 7; i++) {
      const p = os.local[i];
      g.p = 12 + (i % 2);
      g.oeuf(os.tronc, p, [2.1, 7, 6.9], (x, y, z) => {
        const Y = y - p[1];
        if (Y < -2.4) return -1;
        if (i === 7 || i === 1) return abs(x - p[0]) > 0.8 ? or : l;
        return abs(((atan2(z - p[2], Y) * 4 + 20) % 1) - 0.5) < 0.2 ? r : l;
      });
    }
    const e = surDos(os, 7);
    for (const s of [1, -1])
      for (let j = 0; j < 4; j++) {
        g.p = 14 + (j % 2);
        g.oeuf(enfant(e, [0, 3 - j * 2.1, s * (6.8 + j * 0.35)], roulis(-s * 0.16)), [0, 0, 0], [4.4, 1.5, 1.2], (x) =>
          j === 0 ? or : abs(((x * 0.6 + 20) % 1) - 0.5) < 0.18 ? r : l,
        );
      }
  },
  hagoromo(g, c, os) {
    // Un long voile qui passe en arche au-dessus de lui et flotte de chaque côté.
    const p = os.echine[5];
    const k = os.k;
    const s = cote(c);
    const pts: V3[] = [];
    const v = elan(c);
    for (let i = 0; i <= 22; i++) {
      const u = i / 22;
      const a = PI * (1.12 - u * 1.24);
      const o = sin(c.s / 340 - i * 0.55) * 1.7;
      const bord = abs(u - 0.5) * 2;
      pts.push([
        p[0] + s * (cos(a) * (17 + bord * 5) - v * bord * 6) * k + o * bord,
        p[1] + max(-9 + bord * 2, sin(a) * 24 + 3) * k + o,
        p[2] - 9 + bord * 21,
      ]);
    }
    const cs = ['#ffd8ec', '#e8d0ff', '#c8e8ff', '#e8fff4'].map((h) => lueur(h));
    g.tube(
      pts,
      (u) => (1.2 + sin(u * PI * 5 + c.s / 400) * 0.6) * k,
      (u) => cs[floor((u * 6 + c.s / 1600) % 4)],
      0.7,
    );
    for (const i of [0, 22]) g.boule(pts[i], 1.7 * k, lueur('#fff6c8'));
  },
  tenshi(g, c, os) {
    // De vraies plumes, sur trois rangs, chacune avec son ombre ; une lumière les parcourt.
    const [w, o, b] = [matiere('#ffffff', '#a0b0dc'), matiere('#dfe8fa', '#8292c8'), matiere('#b4c4ea', '#6a7cb8')];
    const [l, or] = [lueur('#ffffff'), lueur('#ffe9a0')];
    const v = elan(c);
    const bat = sin(c.s / (v ? 110 : 620)) * (v ? 0.42 : 0.1);
    const e = os.local[6];
    for (const s of [-1, 1]) {
      // Dressées et ouvertes ; celle du fond, un peu en avant, dans l'ombre.
      const base = enfant(os.tronc, [e[0] - 1 + (s < 0 ? 4 : 0), e[1] + 3.6, e[2] + s * 2.6], tangage(-os.tronc.m[3] * 0.4));
      const P = (x: number, y: number, q: number): V3 => {
        const t = bat + (s < 0 ? -0.12 : 0) + v * 0.35;
        return vers(base, x * cos(t) - y * sin(t), y * cos(t) + x * sin(t), s * q * (4 + 9 * abs(bat)));
      };
      g.assombrit = s < 0 ? 1 : 0;
      for (let rang = 0; rang < 3; rang++) {
        const n = [13, 11, 8][rang];
        for (let i = 0; i < n; i++) {
          // k : 0 à l'épaule, 1 au bout de l'aile. L'os monte, puis les grandes plumes s'ouvrent en éventail.
          const k = i / (n - 1);
          const [ax, ay] = [-10 * k - 1.5 * sin(k * PI), 17 * k ** 0.8 - rang * -0.7];
          const an = 3.75 - k ** 1.35 * 1.95 + sin(c.s / 520 - k * 2.4) * 0.05;
          const L = (11 + 12 * sin(min(1, k * 1.15) * PI * 0.62)) * [1, 0.64, 0.36][rang];
          const [dx, dy] = [cos(an) * L, sin(an) * L];
          const passe = (((k * 0.7 + rang * 0.14 - c.s / 3000) % 1) + 1) % 1;
          g.p = (s < 0 ? 9 : 16) + ((rang * 2 + (i % 2)) % 6);
          g.tube(
            [
              P(ax, ay, 0.2 + k * 0.5),
              P(ax + dx * 0.55 + dy * 0.07, ay + dy * 0.55 - dx * 0.07, 0.5 + k * 0.7 + rang * 0.1),
              P(ax + dx, ay + dy, 0.7 + k + rang * 0.1),
            ],
            (u) => (0.7 + 1.35 * sin(min(1, 0.22 + u * 0.82) * PI * 0.92)) * os.k,
            (u) =>
              passe < 0.06 && abs(u - 0.3 - passe * 11) < 0.13
                ? passe < 0.03
                  ? l
                  : or
                : u < 0.2
                  ? b
                  : rang === 0 && u > 0.86
                    ? b
                    : (i + rang) % 2
                      ? w
                      : u < 0.5
                        ? o
                        : w,
            0.6,
          );
        }
      }
      // Le duvet, le long de l'os.
      for (let i = 0; i < 12; i++) {
        const k = i / 11;
        g.p = (s < 0 ? 9 : 16) + 6;
        g.boule(P(-10 * k - 1.5 * sin(k * PI) + 0.4, 17 * k ** 0.8 + 2, 0.4 + k * 0.8), (2.5 - k * 0.9 + (i % 2) * 0.3) * os.k, i % 3 ? w : o);
      }
      g.assombrit = 0;
    }
    // Quelques plumes se détachent et tombent en se balançant.
    for (let i = 0; i < 4; i++) {
      const v = (c.s / 4200 + i / 4) % 1;
      const p = os.echine[2 + i];
      const [x, y] = [p[0] + ((i % 2 ? 15 : -15) + sin(v * 11 + i) * 4) * os.k, p[1] + (20 - v * 32) * os.k];
      const a = cos(v * 11 + i) * 0.7;
      g.p = 19;
      g.tube(
        [
          [x - cos(a) * 2.4, y - sin(a) * 2, 10],
          [x + cos(a) * 2.4, y + sin(a) * 2, 10],
        ],
        (u) => sin(v * PI) * (0.4 + sin(u * PI) * 0.8) * os.k,
        i % 2 ? w : l,
        0.6,
      );
    }
  },
  hououyoku(g, c, os) {
    // Des plumes de braise, une à une : pourpres à la racine, d'or sur la tranche, et le bout qui brûle.
    const braise = [matiere('#8a1230', '#4a0a2a'), matiere('#c8201e', '#7a1230'), matiere('#f0561c', '#a8241e'), matiere('#ffa02a', '#d8501a')];
    const [or, vif, blanc] = [lueur('#ffc83a'), lueur('#ff8a1e'), lueur('#fff6c8')];
    const v = elan(c);
    const bat = sin(c.s / (v ? 110 : 560)) * (v ? 0.42 : 0.13);
    const e = os.local[6];
    for (const s of [-1, 1]) {
      const base = enfant(os.tronc, [e[0] - 1 + (s < 0 ? 4 : 0), e[1] + 3.6, e[2] + s * 2.6], tangage(-os.tronc.m[3] * 0.4));
      const P = (x: number, y: number, q: number): V3 => {
        const t = bat + (s < 0 ? -0.12 : 0) + v * 0.35;
        return vers(base, x * cos(t) - y * sin(t), y * cos(t) + x * sin(t), s * q * (4 + 9 * abs(bat)));
      };
      g.assombrit = s < 0 ? 1 : 0;
      for (let rang = 0; rang < 3; rang++) {
        const n = [12, 10, 7][rang];
        for (let i = 0; i < n; i++) {
          const k = i / (n - 1);
          const [ax, ay] = [-9 * k - 2 * sin(k * PI), 18 * k ** 0.8 + rang * 0.7];
          const an = 3.95 - k ** 1.25 * 2.1 + sin(c.s / 430 - k * 2.6) * 0.07;
          // Une longue, une courte : la silhouette est découpée comme une flamme.
          const L = (12 + 13 * sin(min(1, k * 1.15) * PI * 0.62)) * [i % 2 ? 0.86 : 1.06, 0.62, 0.36][rang];
          const [dx, dy] = [cos(an) * L, sin(an) * L];
          // Le bout se relève et tremble.
          const f = 0.16 + 0.07 * sin(c.s / 130 + i * 1.9 + rang);
          const feu = 0.8 + 0.07 * sin(c.s / 170 + i * 2.3);
          g.p = (s < 0 ? 9 : 16) + ((rang * 2 + (i % 2)) % 6);
          g.tube(
            [
              P(ax, ay, 0.2 + k * 0.5),
              P(ax + dx * 0.5 + dy * 0.1, ay + dy * 0.5 - dx * 0.1, 0.5 + k * 0.7 + rang * 0.1),
              P(ax + dx * 0.85, ay + dy * 0.85, 0.7 + k + rang * 0.1),
              P(ax + dx * 1.05 - dy * f, ay + dy * 1.05 + dx * f + 1, 0.8 + k),
            ],
            // Large au milieu, effilée au bout comme une flamme.
            (u) => (0.3 + 2.15 * sin(min(1, 0.24 + u * 0.76) * PI) ** 0.8) * os.k,
            (u) => {
              const bord = i % 2;
              // Les rémiges : pourpre, écarlate, orange, puis l'or qui brûle. Les couvertures restent unies, elles les font ressortir.
              if (rang === 0) return u > 0.93 ? blanc : u > feu ? or : u > feu - 0.13 ? vif : u > 0.52 ? braise[1 + bord] : braise[bord];
              if (rang === 1) return u > 0.88 ? vif : u < 0.35 ? braise[1] : braise[2];
              return u > 0.8 ? or : bord ? braise[3] : braise[2];
            },
            0.6,
          );
        }
      }
      // Le duvet, or et feu, le long de l'os.
      for (let i = 0; i < 12; i++) {
        const k = i / 11;
        g.p = (s < 0 ? 9 : 16) + 6;
        g.boule(P(-9 * k - 2 * sin(k * PI) + 0.4, 18 * k ** 0.8 + 2, 0.4 + k * 0.8), (2.4 - k + (i % 2) * 0.3) * os.k, i % 3 ? braise[3] : braise[2]);
      }
      g.assombrit = 0;
    }
    // Des braises s'en échappent.
    for (let i = 0; i < 7; i++) {
      const v = (c.s / 1900 + i * 0.618) % 1;
      const p = os.echine[2 + (i % 4)];
      g.p = 20;
      g.boule(
        [p[0] + ((i % 3) * 9 - 24 + sin(v * 8 + i) * 2.5) * os.k, p[1] + (4 + v * 26) * os.k, 9],
        (1.1 - v) * os.k,
        v < 0.35 ? blanc : v < 0.7 ? or : vif,
      );
    }
  },

  // ——— Pattes ———
  kutsushita(g, _c, os) {
    const [a, b] = [matiere('#ff6a7a'), matiere('#fff6ea')];
    chausser(g, os, 0.72, 0.35, (u) => (u < 0.16 ? a : floor(u * 7) % 2 ? b : a), a);
  },
  nagagutsu(g, _c, os) {
    const [j, f] = [matiere('#ffcf2a'), matiere('#d89a10')];
    chausser(g, os, 0.78, 0.8, (u) => (u < 0.2 ? f : j), j, 1.05);
  },
  tabi(g, _c, os) {
    const b = matiere('#ffffff', '#b8bcc8');
    chausser(g, os, 0.5, 0.3, () => b, b);
    for (const p of os.pattes) {
      const v = vers(p.rep, 4, 0.6, 0.6);
      g.pixel(round(g.cx + v[0]), round(g.cy - v[1]), v[2] + 3, matiere('#8a90a8'), 1);
    }
  },
  geta(g, _c, os) {
    const [b, f, r] = [matiere('#b07a42'), matiere('#7a4c22'), matiere(ROUGE)];
    os.pattes.forEach((p, i) => {
      g.p = 13 + i;
      g.assombrit = p.piece <= 4 ? 1 : 0;
      // Une planchette ; ses deux dents dépassent à peine : il garde les pattes au sol.
      for (const x of [-1.6, 0.4, 2.4, 4]) g.oeuf(p.rep, [x, -1.5, 0], [1.7, 0.9, 3.1], b);
      for (const x of [-0.6, 3]) g.oeuf(p.rep, [x, -2.6, 0], [0.8, 1, 2.8], f);
      g.tube([vers(p.rep, 0, 0, 2.7), vers(p.rep, 3.2, 1.4, 0), vers(p.rep, 0, 0, -2.7)], () => 0.75 * os.k, r, 0.6);
      g.assombrit = 0;
    });
  },
  suniikaa(g, c, os) {
    const [w, b] = [matiere('#ffffff', '#a8b0c4'), matiere('#2f6af0')];
    const s = lueur(floor(c.s / 240) % 2 && elan(c) ? '#ffef4a' : '#ff5a8a');
    chausser(g, os, 0.42, 0.7, (u) => (u < 0.4 ? b : w), w, 1.12);
    for (const p of os.pattes) {
      g.p = 17;
      g.tube([vers(p.rep, -1.6, -1.5, 2.6), vers(p.rep, 4.4, -1.5, 2.4)], () => 0.6 * os.k, s, 0.6);
      g.tube([vers(p.rep, 0, 0.4, 3.1), vers(p.rep, 2.6, 1.3, 2.7)], () => 0.5 * os.k, b, 0.6);
    }
  },
  honooashi(g, c, os) {
    const cs = ['#d8281a', '#ff7a1a', '#ffd23e', '#fffbe0'].map((h) => lueur(h));
    os.pattes.forEach((p, i) => {
      g.p = 13 + i;
      for (let j = 0; j < 7; j++) {
        const v = (((c.s / 520 + j / 7 + i * 0.23) % 1) + 1) % 1;
        const an = j * 2.4;
        g.boule(
          [
            p.bout[0] + (cos(an) * 2.6 * (1 - v * 0.5) + sin(c.s / 100 + j) * 0.6) * os.k,
            p.bout[1] + (v * 8.4 - 0.4) * os.k,
            p.bout[2] + sin(an) * 2.6 + 1,
          ],
          (2.5 - v * 2.2) * os.k,
          cs[v < 0.18 ? 3 : v < 0.42 ? 2 : v < 0.72 ? 1 : 0],
        );
      }
    });
  },
  kintoun(g, c, os) {
    // Un vrai nuage : des dizaines de bouillons qui gonflent et roulent, de l'or en haut au rose dessous.
    if (!os.pattes.length) return;
    const tons = [matiere('#fff6c8', '#ffcf6a'), matiere('#ffe07a', '#e89a3a'), matiere('#ffbf4a', '#d8703a'), matiere('#f08a4a', '#a8486a')];
    const [l, clair] = [lueur('#fffbe0'), lueur('#ffe48a')];
    const s = cote(c);
    const k = os.k;
    const xs = os.pattes.map((p) => p.bout[0]);
    const y = min(...os.pattes.map((p) => p.bout[1]));
    const [x0, x1] = [min(...xs), max(...xs)];
    const m = (x0 + x1) / 2;
    const L = (x1 - x0) / 2 + 9 * k;
    for (let i = 0; i < 46; i++) {
      const u = sin(i * 12.9898) * 43758.5453;
      const h = (n: number) => abs((u * n) % 1);
      const a = h(1) * 2 - 1;
      const z = h(3) * 2 - 1;
      const bord = Math.sqrt(max(0, 1 - a * a));
      const r = (2.3 + 3.3 * bord * (0.6 + h(7) * 0.4)) * (1 + 0.11 * sin(c.s / 420 + i * 2.1)) * k;
      const bas = h(5) * 4.4 * bord;
      const haut = y - bas * k + 0.4 - (z > 0.2 ? 1.4 * k : 0);
      g.p = 12 + (i % 5);
      g.boule(
        [m + a * L + sin(c.s / 900 + i) * 0.7, haut, z * 9 * bord + 1],
        r,
        (_x, dy) => tons[max(0, min(3, floor(bas * 0.66 + (dy < -r * 0.35 ? 1.4 : dy > r * 0.55 ? -0.6 : 0.4))))],
      );
    }
    // La volute de devant, comme sur les estampes.
    g.p = 18;
    g.tube(
      Array.from({ length: 22 }, (_, i): V3 => {
        const w = (i / 21) * 7.4;
        const r = (4.6 - i * 0.18) * k;
        return [m + s * (L - 2 * k) + s * cos(w) * r, y + 0.8 * k + sin(w) * r, 11];
      }),
      (u) => (1.7 - u * 0.9) * k,
      (u) => (u > 0.7 ? l : tons[u < 0.35 ? 1 : 0]),
      0.6,
    );
    // Sa traîne : des bouffées qui se détachent, et une poussière d'or.
    for (let i = 0; i < 12; i++) {
      const v = (c.s / 1500 + i / 12) % 1;
      g.p = 11;
      g.boule(
        [m - s * (L - 3 * k + v * 24 * k), y - 0.6 * k + sin(c.s / 260 + i * 2) * 1.2 + v * 2.4 * k, 3 - v * 4],
        (3.7 * (1 - v) ** 0.8 + 0.2) * k,
        tons[min(3, floor(v * 3.4))],
      );
    }
    for (let i = 0; i < 9; i++) {
      const v = (c.s / 1300 + i * 0.618) % 1;
      g.p = 19;
      g.boule([m - s * (v * 34 - 12) * k, y + (sin(i * 4 + v * 5) * 5 - 1) * k, 12], sin(v * PI) * 0.8 * k, i % 2 ? l : clair);
    }
  },

  // ——— Queue ———
  shippuribon(g, c, os) {
    const [r, f] = [matiere('#ff7fa8'), matiere('#d04a7a')];
    c.queues.forEach((_, q) => {
      if (q % 2 && c.queues.length > 3) return;
      g.p = 12 + (q % 6);
      const { o } = autourQueue(g, c, os, q, 2, grosseurQueue(c) * 0.82, 1, r);
      const e = droit([o[0], o[1] + grosseurQueue(c) * 0.86 * os.k, o[2] + 2.4], os.k);
      for (const s of [1, -1]) g.oeuf(e, [s * 2.7, 0.7, 0], [2.7, 2, 1.4], (x) => (abs(x) < 1.6 ? f : r));
      g.oeuf(e, [0, 0.5, 1], [1.2, 1.3, 1], f);
    });
  },
  shippusuzu(g, c, os) {
    const or = matiere('#f0c050');
    c.queues.forEach((_, q) => {
      if (q % 2 && c.queues.length > 3) return;
      g.p = 12 + (q % 6);
      const { o } = autourQueue(g, c, os, q, 4, grosseurQueue(c), 0.8, matiere(ROUGE));
      const b = droit([o[0] + sin(c.s / 190 + q) * 0.8, o[1] - (grosseurQueue(c) + 0.6) * os.k, o[2] + 5.5 * os.k], os.k);
      g.oeuf(b, [0, 0, 0], [2.1, 2.1, 2.1], (x, y) =>
        y < -0.4 && abs(x) < 0.5 ? matiere('#5a3a08') : abs(y + 0.1) < 0.35 ? matiere('#a87418') : or,
      );
    });
  },
  kinnowa(g, c, os) {
    const [or, l] = [matiere('#f2c14a'), lueur('#fff2b0')];
    c.queues.forEach((_, q) => {
      g.p = 12 + (q % 6);
      for (const n of [1, 3])
        autourQueue(g, c, os, q, n, grosseurQueue(c) * (n === 1 ? 0.7 : 1), 1.1, (u) =>
          abs(((u + c.s / 2600 + q * 0.2) % 1) - 0.5) < 0.05 ? l : or,
        );
    });
  },
  shippuhoshi(g, c, os) {
    c.queues.forEach((f, q) => {
      if (q % 2 && c.queues.length > 5) return;
      const p = f.p;
      const a = c.s / 900 + q;
      const o = droit([p[21] + sin(c.s / 400 + q) * 1, p[22] + 7 * os.k, p[23] + 4], os.k);
      g.p = 13 + (q % 5);
      g.nappe(
        o,
        13,
        13,
        (u, v) => [(u - 0.5) * 13 * max(0.25, abs(cos(a))), (v - 0.5) * 13, 0],
        (u, v) => {
          const [x, y] = [(u - 0.5) * 2, (v - 0.5) * 2];
          const d = hypot(x, y);
          return d > branche(atan2(y, x) - PI / 2 + PI / 5) ? -1 : lueur(d < 0.36 ? '#fffbe0' : '#ffd23e');
        },
        2,
      );
    });
  },
};
