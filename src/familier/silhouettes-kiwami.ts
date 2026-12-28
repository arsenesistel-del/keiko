// 姿 極 Les six silhouettes suprêmes, reprises de fond en comble (28/12) : l'automate et ses rouages, le kirin
// en flammes, le petit dragon ; et l'oni, le dragon des mers, le loup de glace, poussés plus loin.
// Tout est en volumes : aucune forme plate posée dessus, chaque pièce prend la lumière.

import type { Dessin } from './accroches';
import type { Corps, Os } from './corps';
import { lueur, matiere, vers, type Tampon, type V3 } from './rendu';
import { forme, pleine, type Silhouette } from './silhouette';
import { SILHOUETTES_RARES } from './silhouettes-rares';

const { sin, cos, PI, abs, floor, max, min, hypot } = Math;
const TOUR = PI * 2;
const mod = (a: number, n: number) => ((a % n) + n) % n;
const deuxCotes = (f: (s: 1 | -1) => void) => (f(-1), f(1));
const entre = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
/** Le côté où il regarde, à l'écran. */
const cote = (c: Corps) => (cos(c.cap()) >= 0 ? 1 : -1);
/** Le bout de la queue `q`, et la direction où elle part. */
const boutDe = (c: Corps, q: number) => {
  const p = c.queues[q].p;
  const [b, a]: V3[] = [
    [p[21], p[22], p[23]],
    [p[15], p[16], p[17]],
  ];
  const n = hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { b, ux: (b[0] - a[0]) / n, uy: (b[1] - a[1]) / n };
};

/** Une flamme : une langue souple qui part d'un point, ondule et s'effile, du blanc au rouge. */
function flamme(g: Tampon, o: V3, dx: number, dy: number, r: number, t: number, i: number, cs: number[]) {
  const pts: V3[] = [];
  for (let j = 0; j <= 5; j++) {
    const u = j / 5;
    const w = sin(t / 150 + i * 1.7 - u * 3.4) * u * 0.24;
    pts.push([o[0] + dx * u - dy * w, o[1] + dy * u + dx * w + u * u * 2, o[2] - u * 1.5]);
  }
  g.tube(
    pts,
    (u) => r * (u < 0.25 ? 0.72 + u * 1.12 : 1 - ((u - 0.25) / 0.75) ** 1.25) + 0.12,
    (u) => cs[min(cs.length - 1, floor(u * cs.length * 0.98))],
    0.6,
  );
}

/** Des écailles en éventail, le ventre à anneaux. `ourlet` : ce qui brille au bord de quelques-unes. */
const ecailles =
  (ourlet?: number): Silhouette['robe'] =>
  (x, y, z, m, tete) => {
    if (tete || y === 0) return -1;
    if (y < -3.4) return mod(x, 2.6) < 0.55 ? m.D : m.W;
    const r = floor((y + 9) / 2);
    const X = x + (r % 2) * 1.6;
    const u = mod(X, 3.2) - 1.6;
    const v = mod(y + 9, 2);
    if (hypot(u / 1.6, v / 2) > 0.93 && abs(z) < 9) return m.D;
    return ourlet !== undefined && v < 0.5 && mod(floor(X / 3.2) * 3 + r * 5, 7) === 0 ? ourlet : -1;
  };

/** Un rouage vu de face : une couronne épaisse, ses dents, ses rayons, son moyeu. */
function rouage(g: Tampon, o: V3, R: number, dents: number, a: number, ep: number, m: number, fonce: number, clair: number) {
  const P = (r: number, w: number, z = 0): V3 => [o[0] + cos(w) * r, o[1] + sin(w) * r, o[2] + z];
  const n = max(18, floor(R * 4));
  for (let i = 0; i < 3 + floor(R / 5); i++) {
    const w = a + (i / (3 + floor(R / 5))) * TOUR;
    g.tube([o, P(R * 0.86, w)], () => ep * 0.62, fonce, 0.6);
  }
  g.tube(
    Array.from({ length: n + 1 }, (_, i) => P(R * 0.84, (i / n) * TOUR, 0.3)),
    () => ep,
    (u) => (floor(u * 8) % 8 === 2 ? clair : m),
    0.6,
  );
  for (let i = 0; i < dents; i++)
    g.tube([P(R * 0.9, a + (i / dents) * TOUR, 0.4), P(R * 1.12, a + (i / dents) * TOUR, 0.4)], () => ep * 0.78, m, 0.6);
  g.boule([o[0], o[1], o[2] + ep * 0.6], ep * 1.7, m);
  g.boule([o[0], o[1], o[2] + ep * 1.7], ep * 0.75, fonce);
}

const karakuri: Dessin = (g, c, os) => {
  const k = os.k;
  const [or, ombre, clair, fer, cuir] = [
    matiere('#e8b03a', '#8a4e14'),
    matiere('#9a6420', '#4a2a10'),
    matiere('#fff0b0', '#d89a30'),
    matiere('#8a94a4', '#3a4254'),
    matiere('#3a2a26'),
  ];
  const [braise, coeur] = [lueur('#ff9a2a'), lueur('#fff2b0')];
  const s = cote(c);
  // Le grand rouage derrière lui, comme un soleil, et deux petits qui l'entraînent.
  const dos = os.echine[4];
  const centre: V3 = [dos[0] - s * 5 * k, dos[1] + 11.5 * k, -16];
  const a = c.s / 1500;
  g.p = 11;
  rouage(g, centre, 13 * k, 14, a, 1.45 * k, or, ombre, clair);
  g.p = 12;
  rouage(g, [centre[0] - s * 13.6 * k, centre[1] - 9.4 * k, -14], 6 * k, 8, -a * 1.75 + 0.2, 1.1 * k, fer, cuir, clair);
  g.p = 13;
  rouage(g, [centre[0] + s * 3 * k, centre[1] + 16.8 * k, -14], 4.6 * k, 7, -a * 2, 1 * k, matiere('#c86a3a', '#6a2a1a'), ombre, clair);

  // Deux cheminées de cuivre dans le dos, et leur vapeur.
  deuxCotes((z) => {
    const p = os.local[3 + (z > 0 ? 1 : 0)];
    const [b, h] = [vers(os.tronc, p[0], p[1] + 4, z * 2.6), vers(os.tronc, p[0] - 1.6, p[1] + 10.4, z * 3.4)];
    g.p = 15;
    g.tube([b, h], () => 1.35 * k, matiere('#c86a3a', '#6a2a1a'), 0.7);
    g.boule(h, 1.9 * k, or);
    for (let i = 0; i < 4; i++) {
      const v = mod(c.s / 1500 + i / 4 + (z > 0 ? 0.12 : 0), 1);
      g.p = 9;
      g.boule(
        [h[0] - s * v * 7 * k + sin(v * 7 + i) * k, h[1] + (2 + v * 13) * k, h[2] - 3],
        (1 + v * 2.2) * (1 - v * v) * k + 0.2,
        lueur(v < 0.4 ? '#fff6e4' : '#cfc4c0'),
      );
    }
  });

  // Des cerclages rivetés autour du tronc.
  for (const i of [1, 4, 7]) {
    const p = os.local[i];
    for (let j = -7; j <= 7; j++) {
      const w = j * 0.26;
      g.p = 14;
      g.boule(vers(os.tronc, p[0], p[1] + cos(w) * 6.7, p[2] + sin(w) * 6.5), 0.95 * k, j % 3 ? or : clair);
    }
  }
  // Le hublot du flanc : le cœur bat derrière, un rouage tourne devant.
  const f = os.local[5];
  deuxCotes((z) => {
    const o = vers(os.tronc, f[0] + 0.4, f[1] + 0.2, z * 6.3);
    if (o[2] < os.echine[5][2]) return;
    const bat = 0.75 + 0.25 * max(0, sin(c.s / 210)) ** 3;
    g.p = 17;
    g.boule([o[0], o[1], o[2] - 1.6], 3.9 * k, cuir);
    g.boule([o[0], o[1], o[2] + 0.6], 2.9 * k * bat, braise);
    g.boule([o[0], o[1], o[2] + 1.9], 1.7 * k * bat, coeur);
    rouage(g, [o[0], o[1], o[2] + 3.4], 3.9 * k, 0, -a * 2.4, 0.62 * k, or, ombre, clair);
  });

  // Les pattes : un pivot au genou, une bague à la cheville.
  for (const p of os.pattes) {
    g.assombrit = p.piece <= 4 ? 1 : 0;
    g.p = 16;
    g.boule([p.genou[0], p.genou[1], p.genou[2] + 1.4], 2.3 * k, or);
    g.boule([p.genou[0], p.genou[1], p.genou[2] + 3.2], 0.9 * k, fer);
    const w = entre(p.bout, p.genou, 0.3);
    for (let j = 0; j < 9; j++) g.boule([w[0] + cos((j / 9) * TOUR) * 2.5 * k, w[1], w[2] + sin((j / 9) * TOUR) * 2.5 * k], 0.85 * k, or);
    g.assombrit = 0;
  }
  // La tête : un bandeau de laiton, une aigrette de soleil, les vis des tempes.
  g.p = 18;
  for (let j = -10; j <= 10; j++) {
    const w = j * 0.2;
    g.boule(vers(os.tete, -0.6 + cos(w) * 1.2, cos(w) * 8.1, sin(w) * 9), 0.85 * k, j % 4 ? or : clair);
  }
  deuxCotes((z) => {
    const t = vers(os.tete, -0.4, 0.4, z * 9.6);
    g.p = 19;
    g.boule(t, 2.5 * k, or);
    g.boule([t[0], t[1], t[2] + 1.6], 1.2 * k, cuir);
  });
  for (let i = -2; i <= 2; i++)
    g.tube(
      [vers(os.tete, 5, 6.4, i * 1.1), vers(os.tete, 4 - abs(i), 11.6 - abs(i) * 1.7, i * 2.7)],
      (u) => (1.05 - u * 0.7) * k,
      i % 2 ? clair : or,
      0.6,
    );
  g.boule(vers(os.tete, 6.6, 6, 0), 1.7 * k, braise);
  g.boule(vers(os.tete, 7.4, 6.4, 0), 0.8 * k, coeur);

  // Au bout de chaque queue, un éventail de lames de laiton.
  c.queues.forEach((_, q) => {
    const { b, ux, uy } = boutDe(c, q);
    const ouvre = 0.3 + 0.07 * sin(c.s / 420 + q);
    for (let i = -2; i <= 2; i++) {
      const w = i * ouvre;
      const L = (13 - abs(i) * 2) * k;
      const [vx, vy] = [ux * cos(w) - uy * sin(w), ux * sin(w) + uy * cos(w)];
      g.p = 20 + (q % 4) * 2 + (i % 2 ? 1 : 0);
      g.tube(
        [b, [b[0] + vx * L, b[1] + vy * L, b[2] + 1]],
        (u) => (0.4 + sin(min(1, u * 1.1) * PI * 0.86) * 0.95) * k,
        (u) => (u > 0.8 ? clair : u < 0.2 ? ombre : or),
        0.6,
      );
    }
    g.boule([b[0], b[1], b[2] + 2], 1.8 * k, fer);
  });
};

const kirin: Dessin = (g, c, os) => {
  const k = os.k;
  const t = os.tete;
  const s = cote(c);
  const feu = ['#fffbe0', '#ffe27a', '#ffb03a', '#ff6a4a', '#d8407a', '#8a3ab8'].map((h) => lueur(h));
  const bleu = ['#f0ffff', '#a8f4ff', '#5ac8f8', '#4a7af0'].map((h) => lueur(h));
  const [or, creux, nacre] = [matiere('#ffd25a', '#b8701a'), matiere('#d8922a', '#7a4410'), lueur('#fffbe0')];
  // La crinière : du front jusqu'au milieu du dos, des langues de feu couchées par le vent.
  for (let i = 0; i < 15; i++) {
    const u = i / 14;
    const j = min(8, max(0, 8 - (u - 0.4) * 11));
    const [p, q] = [os.local[floor(j)], os.local[min(8, floor(j) + 1)]];
    const m = entre(p, q, j - floor(j));
    const z = (i % 3) - 1;
    const o = u < 0.4 ? vers(t, 1.4 - u * 17, 7.8 - u * u * 26, z * 1.8) : vers(os.tronc, m[0], m[1] + 5, z * 1.6);
    const L = (u < 0.4 ? 13 - u * 4 : 11.5 - (u - 0.4) * 8) * (1 + 0.12 * sin(c.s / 260 + i * 2)) * k;
    g.p = 10 + (i % 4);
    flamme(g, [o[0], o[1], o[2] - abs(z)], -s * L * 0.78, L * 0.74, (2.9 - u * 0.8) * k, c.s, i, feu);
  }
  // La corne : un fût torsadé qui luit, deux andouillers couchés vers l'arrière.
  g.p = 17;
  const fut: V3[] = [vers(t, 5, 6, 0), vers(t, 6.6, 11, 0), vers(t, 6.8, 16.4, 0), vers(t, 5.6, 21.5, 0)];
  g.tube(fut, (u) => (2.2 - u * 1.8) * k, creux, 0.6);
  for (let i = 0; i <= 42; i++) {
    const u = i / 42;
    const q = min(2.999, u * 3);
    const o = entre(fut[floor(q)], fut[floor(q) + 1], q - floor(q));
    const w = u * 26;
    g.boule([o[0] + cos(w) * (1.8 - u * 1.4) * k, o[1], o[2] + sin(w) * (1.8 - u * 1.4) * k], (1.15 - u * 0.6) * k, u > 0.66 ? nacre : or);
  }
  deuxCotes((z) => {
    const a: V3[] = [vers(t, 1.6, 7, z * 4), vers(t, -2.4, 12, z * 6), vers(t, -8, 15, z * 6.6), vers(t, -12.5, 19.6, z * 5.8)];
    g.p = 16;
    g.tube(
      a,
      (u) => (1.7 - u * 1.15) * k,
      (u) => (u > 0.7 ? nacre : or),
      0.6,
    );
    g.tube(
      [a[1], vers(t, -2, 17, z * 7.4)],
      (u) => (1.15 - u * 0.7) * k,
      (u) => (u > 0.6 ? nacre : or),
      0.6,
    );
    g.tube(
      [a[2], vers(t, -7.4, 19.4, z * 7.4)],
      (u) => (1 - u * 0.6) * k,
      (u) => (u > 0.6 ? nacre : or),
      0.6,
    );
  });
  // La barbiche et les longs fils des joues.
  deuxCotes((z) => {
    g.p = 18;
    const pts: V3[] = [vers(t, 8.4, -4, z * 3.4)];
    for (let i = 1; i <= 6; i++) pts.push(vers(t, 8.4 - i * 2.1, -4 - i * 0.6 + sin(c.s / 260 - i + z) * 1.1, z * (3.6 + i * 1.4)));
    g.tube(pts, (u) => 0.95 - u * 0.5, or, 0.6);
  });
  // Un collier de nacre et d'or, son joyau.
  for (let i = 0; i < 16; i++) {
    const w = (i / 16) * TOUR;
    g.p = 15;
    g.boule(vers(os.poitrail, 1, 2 + cos(w) * 7.4, sin(w) * 7.8), (i % 4 ? 1.05 : 1.6) * k, i % 4 ? or : nacre);
  }
  // Ses sabots d'or marchent sur de petites nuées bleues.
  os.pattes.forEach((p, i) => {
    g.assombrit = p.piece <= 4 ? 1 : 0;
    g.p = 14;
    g.boule([p.bout[0], p.bout[1] + 0.8 * k, p.bout[2] + 0.4], 2.7 * k, or);
    g.assombrit = 0;
    for (let j = 0; j < 3; j++) {
      g.p = 13;
      flamme(
        g,
        [p.bout[0] - s * (1.4 + j) * k, p.bout[1] + (0.4 + j * 0.9) * k, p.bout[2] + 1.4 - j],
        -s * (5.6 - j) * k,
        (2.4 + j * 1.7) * k,
        1.35 * k,
        c.s,
        i * 3 + j,
        bleu,
      );
    }
  });
  // Chaque queue finit en brasier.
  c.queues.forEach((_, q) => {
    const { b, ux, uy } = boutDe(c, q);
    for (let i = 0; i < 7; i++) {
      const w = (i - 3) * 0.3 + sin(c.s / 340 + i + q) * 0.08;
      const L = (15 - abs(i - 3) * 2.1) * k;
      g.p = 20 + (q % 4) * 2 + (i % 2);
      flamme(
        g,
        [b[0] - ux * 3 * k, b[1] - uy * 3 * k, b[2] + (i % 2)],
        (ux * cos(w) - uy * sin(w)) * L,
        (ux * sin(w) + uy * cos(w)) * L,
        2.9 * k,
        c.s,
        i + q * 3,
        feu,
      );
    }
  });
  // Des étincelles s'en vont.
  for (let i = 0; i < 9; i++) {
    const v = mod(c.s / 1700 + i * 0.618, 1);
    const o = os.echine[i % 8];
    g.p = 9;
    g.boule([o[0] - s * (4 + v * 17) * k + sin(v * 8 + i) * 2, o[1] + (7 + v * 22) * k, 8], (1.1 - v) * k, feu[min(4, floor(v * 5))]);
  }
};

const ryuuko: Dessin = (g, c, os, _a, m) => {
  const k = os.k;
  const t = os.tete;
  const s = cote(c);
  const [or, creux, clair] = [matiere('#ffcf4a', '#a8641a'), matiere('#c8862a', '#6a3a10'), matiere('#fff4c0', '#e0a43a')];
  const crins = [m?.M ?? or, m?.D ?? creux];
  const [perle, reflet, aura] = [lueur('#6ae0ff'), lueur('#ffffff'), lueur('#2a8af0')];
  // Des bois de cerf à trois andouillers.
  deuxCotes((z) => {
    const a: V3[] = [vers(t, 1, 6.6, z * 3.4), vers(t, -1.4, 11.4, z * 5.6), vers(t, -5.8, 15.4, z * 6.6), vers(t, -7.6, 20.4, z * 5.4)];
    g.p = 16;
    g.tube(
      a,
      (u) => (2 - u * 1.35) * k,
      (u) => (u < 0.1 ? creux : u > 0.8 ? clair : floor(u * 16) % 5 === 4 ? creux : or),
      0.6,
    );
    for (const [i, x, y, w] of [
      [1, 3.4, 15.2, 7.4],
      [2, -11.4, 17.2, 8.4],
      [2, -2.4, 19.4, 8],
    ])
      g.tube(
        [a[i], vers(t, x, y, z * w)],
        (u) => (1.3 - u * 0.9) * k,
        (u) => (u > 0.65 ? clair : or),
        0.6,
      );
  });
  // La crinière : de grosses mèches derrière les joues et sur la nuque, puis la crête jusqu'à la croupe.
  for (let i = 0; i < 13; i++) {
    const w = -1.9 + (i / 12) * 3.8;
    const L = 7.4 + (i % 2) * 3 + sin(c.s / 300 + i) * 0.6;
    g.p = 11 + (i % 3);
    g.tube(
      [
        vers(t, -2.4, 0.4 + cos(w) * 6.6, sin(w) * 7.4),
        vers(t, -6.4, 0.6 + cos(w) * (6.6 + L * 0.5), sin(w) * (7.4 + L * 0.42)),
        vers(t, -10.6, -0.6 + cos(w) * (6.6 + L * 0.7) + sin(c.s / 240 + i) * 0.8, sin(w) * (7.4 + L * 0.72)),
      ],
      (u) => (2.8 - u * 2.4) * k,
      (u) => (u > 0.72 ? clair : crins[i % 2]),
      0.7,
    );
  }
  for (let i = 0; i <= 8; i++) {
    const p = os.local[i];
    const h = 5.4 + sin((i / 8) * PI) * 3.4;
    g.p = 13 + (i % 2);
    g.tube(
      [vers(os.tronc, p[0] + 0.8, p[1] + 4.4, 0), vers(os.tronc, p[0] - 0.8, p[1] + 4.4 + h * 0.6, 0), vers(os.tronc, p[0] - 4, p[1] + 4.4 + h, 0)],
      (u) => (2.2 - u * 1.9) * k,
      (u) => (u > 0.66 ? clair : crins[0]),
      0.6,
    );
  }
  // De petites ailes de cuir, trop courtes pour voler.
  const o = os.local[4];
  const bat = sin(c.s / 300) * 0.22;
  deuxCotes((z) => {
    const a = vers(os.tronc, o[0] - 1, o[1] + 3.4, z * 3.4);
    const doigts = [0, 1, 2, 3].map((i) => {
      const w = 1.25 + i * 0.52 + bat * (1 - i * 0.2);
      const L = 23 - i * 3;
      return vers(os.tronc, o[0] - 1 + cos(w) * L, o[1] + 3.4 + sin(w) * L, z * (3.4 + 9 * sin(1 + bat)));
    });
    g.p = z < 0 ? 9 : 17;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j <= 9; j++) {
        const q = j / 9;
        const b = entre(doigts[i], doigts[i + 1], q);
        g.tube(
          [a, entre(b, a, sin(q * PI) * 0.2)],
          () => 0.66 * k,
          (u) => (u > 0.9 ? clair : crins[1]),
          0.6,
        );
      }
    g.p++;
    for (const d of doigts) {
      g.tube([a, d], (u) => (1.25 - u * 0.7) * k, or, 0.6);
      g.boule(d, 0.8 * k, clair);
    }
  });
  // Les longues moustaches qui ondulent.
  deuxCotes((z) => {
    g.p = 19;
    const pts: V3[] = [vers(t, 9, -2.6, z * 3)];
    for (let i = 1; i <= 9; i++) pts.push(vers(t, 10 - i * 2.5, -2.6 + sin(c.s / 260 - i * 0.8 + z) * 1.9 + i * 0.3, z * (4.4 + i * 1.4)));
    g.tube(
      pts,
      (u) => (1.15 - u * 0.7) * k,
      (u) => (u > 0.75 ? clair : or),
      0.6,
    );
  });
  // Griffes d'or.
  for (const p of os.pattes) {
    g.assombrit = p.piece <= 4 ? 1 : 0;
    g.p = 15;
    for (let j = -1; j <= 1; j++) g.tube([vers(p.rep, 2.4, 0.4, j * 1.6), vers(p.rep, 4.6, -0.6, j * 1.9)], (u) => (1 - u * 0.7) * k, clair, 0.5);
    g.assombrit = 0;
  }
  // Sa queue finit en flamme de crins.
  c.queues.forEach((_, q) => {
    const { b, ux, uy } = boutDe(c, q);
    for (let i = 0; i < 6; i++) {
      const w = (i - 2.5) * 0.27 + sin(c.s / 300 + i + q) * 0.1;
      const L = (16 - abs(i - 2.5) * 2) * k;
      g.p = 20 + (q % 4) * 2 + (i % 2);
      flamme(g, [b[0], b[1], b[2] + (i % 2)], (ux * cos(w) - uy * sin(w)) * L, (ux * sin(w) + uy * cos(w)) * L, 2.2 * k, c.s, i + q, [
        crins[0],
        crins[i % 2],
        crins[i % 2],
        crins[0],
        or,
      ]);
    }
  });
  // Et la perle qu'il ne quitte pas des yeux.
  const w = c.s / 1500;
  const pe: V3 = [os.tete.o[0] + s * (15 + cos(w) * 3) * k, os.tete.o[1] + (7 + sin(w * 2) * 2.6) * k, 22];
  g.p = 27;
  g.boule(pe, 3.2 * k, (x, y) => (hypot(x + 1.1 * k, y - 1.2 * k) < 1 * k ? reflet : hypot(x, y) > 2.4 * k ? aura : perle));
  for (let i = 0; i < 4; i++)
    flamme(g, [pe[0], pe[1] + 1.6 * k, pe[2] - 2], (i - 1.5) * 2.4 * k, (6 - abs(i - 1.5)) * k, 1.4 * k, c.s, i, [aura, perle, reflet]);
};

/** Une silhouette, et ce qu'on lui ajoute. */
const plusLoin = (id: string, x: Partial<Silhouette>, plus: Dessin): Silhouette => {
  const s = SILHOUETTES_RARES[id];
  return {
    ...s,
    ...x,
    plus: (g, c, os, a, m) => {
      s.plus?.(g, c, os, a, m);
      plus(g, c, os, a, m);
    },
  };
};

/** Un ruban qui tourne autour de lui, vu de trois quarts : la moitié de derrière passe derrière. */
function ronde(os: Os, R: number, haut: number, t: number, long: number, f: (p: V3, u: number, i: number) => void) {
  const o = os.echine[4];
  const n = 46;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const w = t - u * long;
    f([o[0] + cos(w) * R * os.k, o[1] + (haut + sin(w * 2) * 1.6) * os.k - sin(w) * 8.5 * os.k, sin(w) * 24], u, i);
  }
}

export const SILHOUETTES_KIWAMI: Record<string, Silhouette> = {
  's:karakuri': forme({
    lisse: true,
    oreille: { genre: 'pointe', H: 9.8, L: 4, y: 4.8, z: 5.2, bout: true },
    queue: {
      long: 1.06,
      gros: 0.8,
      enroule: 0.6,
      profil: (u) => (mod(u * 7, 1) > 0.76 ? 0.5 : 1.05 - u * 0.42),
      peau: (u) => (mod(u * 7, 1) > 0.76 ? matiere('#3a2a26') : mod(u * 7, 1) > 0.58 ? matiere('#e8b03a', '#8a4e14') : -1),
    },
    touffes: false,
    meche: false,
    museau: [0.96, 1.02, 1],
    tronc: 1.04,
    pattes: 0.92,
    // Une laque en plaques : la jointure, puis un filet d'or.
    masque: (x, y, z) => {
      if (abs(abs(z) - 4.4) < 0.42 && y < -2.2 && x > 2) return matiere('#3a2a26');
      if (abs(z) < 0.4 && y > 1.6 && x > 0) return matiere('#3a2a26');
      return abs(abs(z) - 1.1) < 0.34 && y > 1.8 && x > 0 ? matiere('#e8b03a', '#8a4e14') : -1;
    },
    robe: (x, y, _z, _m, tete) => {
      if (tete || y === 0) return -1;
      const u = mod(x + 1.4, 5.4);
      return u < 0.55 ? matiere('#3a2a26') : u < 1.1 ? matiere('#e8b03a', '#8a4e14') : -1;
    },
    plus: karakuri,
  }),
  's:kirin': forme({
    lisse: true,
    oreille: { genre: 'pointe', H: 9.4, L: 2.7, y: 3.6, z: 7, ecart: 0.8 },
    queue: { long: 1, gros: 0.6, enroule: 1, profil: (u) => 1 - u * 0.4, peau: (u, m) => (mod(u * 11, 1) < 0.2 ? m.D : -1) },
    touffes: false,
    meche: false,
    joues: 0.96,
    museau: [1.02, 1, 0.92],
    tronc: 0.98,
    pattes: 0.94,
    robe: ecailles(lueur('#ffe27a')),
    plus: kirin,
  }),
  's:ryuuko': forme({
    lisse: true,
    oreille: { genre: 'pointe', H: 9, L: 3, y: 1.8, z: 7.6, ecart: 1.05 },
    queue: { long: 1.36, gros: 0.82, enroule: 0.9, profil: (u) => 1.3 - u * 0.9, peau: (u, m) => (mod(u * 15, 1) < 0.24 ? m.D : -1) },
    joues: 0.98,
    touffes: false,
    meche: false,
    museau: [1.02, 1.06, 1.1],
    tronc: 1.04,
    pattes: 1.08,
    robe: ecailles(matiere('#ffcf4a', '#a8641a')),
    plus: ryuuko,
  }),

  // L'oni : des épaulières de fer à pointes, une massue qui flotte à son côté, et sa colère en feu.
  's:oni': plusLoin(
    's:oni',
    { queue: { long: 0.94, gros: 1.04, enroule: 0.9, profil: pleine, peau: (u, m) => (floor(u * 14) % 4 === 0 ? m.encre : -1) } },
    (g, c, os) => {
      const k = os.k;
      const s = cote(c);
      const [fer, sombre, or, pic] = [
        matiere('#9a8aa6', '#4a3a58'),
        matiere('#6e5c80', '#32263e'),
        matiere('#f0c040', '#9a5a14'),
        matiere('#fff0d0', '#b89a78'),
      ];
      const feu = ['#ffffff', '#c8f0ff', '#5ab4ff', '#4a5af0', '#5a2ab0'].map((h) => lueur(h));
      const p = os.local[7];
      deuxCotes((z) => {
        for (let i = 0; i < 3; i++) {
          g.p = 15 + i;
          const o = vers(os.tronc, p[0] - 1 - i * 1.6, p[1] + 3.4 - i * 2.6, z * (6.4 + i * 0.6));
          g.boule(o, (3.5 - i * 0.3) * k, (_x, y) => (y < -1.9 * k ? or : i % 2 ? sombre : fer));
          g.tube([o, vers(os.tronc, p[0] - 2 - i * 2, p[1] + 7.6 - i * 2.4, z * (11 + i))], (u) => (1.4 - u * 1.2) * k, pic, 0.6);
        }
      });
      // La corde sacrée, ses papiers blancs.
      for (let i = 0; i < 22; i++) {
        const w = (i / 22) * TOUR;
        g.p = 14;
        g.boule(
          vers(os.poitrail, -2.2 + sin(i * 2.1) * 0.4, 1 + cos(w) * 8, sin(w) * 8.4),
          1.3 * k,
          i % 2 ? matiere('#fff0c8', '#c8a060') : matiere('#e0c080', '#9a7030'),
        );
      }
      // Le feu bleu de ses pas et de son dos.
      for (let i = 0; i < 6; i++) {
        const q = os.local[i];
        g.p = 10 + (i % 3);
        const o = vers(os.tronc, q[0], q[1] + 4.6, ((i % 3) - 1) * 2);
        flamme(g, [o[0], o[1], o[2] - 3], -s * (3 + (i % 2) * 2) * k, (9 + (i % 3) * 2.4) * k, 2.2 * k, c.s, i, feu);
      }
      os.pattes.forEach((q, i) => {
        g.p = 13;
        for (let j = -1; j <= 1; j += 2)
          flamme(g, [q.bout[0] + j * 1.6 * k, q.bout[1], q.bout[2] - 1], (j * 1.4 - s * 2) * k, 5 * k, 1.3 * k, c.s, i * 2 + j, feu);
      });
      // La massue à pointes.
      const y = sin(c.s / 520) * 1.8;
      const [a, b]: V3[] = [
        [os.echine[2][0] - s * 11 * k, os.echine[4][1] + (2 + y) * k, -9],
        [os.echine[2][0] - s * 21 * k, os.echine[4][1] + (23 + y) * k, -9],
      ];
      g.p = 8;
      g.tube(
        [a, b],
        (u) => (u < 0.3 ? 1.2 : 1.6 + (u - 0.3) * 3.4) * k,
        (u) => (u < 0.26 ? matiere('#a83a2a') : u < 0.32 || u > 0.94 ? or : mod(u * 9, 1) < 0.16 ? or : sombre),
        0.6,
      );
      for (let i = 0; i < 12; i++) {
        const o = entre(a, b, 0.42 + (floor(i / 3) / 3) * 0.48);
        const w = (i % 3) * 1.2 - 1.2;
        const r = (1.8 + floor(i / 3) * 0.55) * k;
        const [nx, ny] = [cos(s * 0.42), sin(s * 0.42)];
        g.tube(
          [
            [o[0] + nx * sin(w) * r, o[1] + ny * sin(w) * r, o[2] + cos(w) * r],
            [o[0] + nx * sin(w) * r * 1.9, o[1] + ny * sin(w) * r * 1.9, o[2] + cos(w) * r * 1.9],
          ],
          (u) => (1.1 - u * 0.9) * k,
          pic,
          0.5,
        );
      }
    },
  ),

  // Le dragon des mers : un ruban d'eau vive tourne autour de lui, sa couronne est de corail et de perles.
  's:kairyuu': plusLoin('s:kairyuu', {}, (g, c, os) => {
    const k = os.k;
    const eau = ['#ffffff', '#c8f8ff', '#6adcf4', '#2a9ade', '#1a5ab8'].map((h) => lueur(h));
    for (const [d, R, haut] of [
      [0, 24, 5],
      [PI, 21, 9],
    ])
      ronde(os, R, haut, c.s / 900 + d, 3.6, (p, u, i) => {
        g.p = 21;
        const r = sin(min(1, u * 5) * PI * 0.5) * (1 - u) ** 0.7;
        g.boule(
          p,
          (2.1 * r + 0.15) * k,
          (_x, y) => eau[y > r * 1.1 * k ? 1 : u < 0.06 ? 0 : 2 + (floor(i / 4 + y / k) % 2) + (u > 0.6 ? 1 : 0)] ?? eau[4],
        );
        if (i % 5 === 0 && u < 0.7) g.boule([p[0] + sin(i * 3) * 2.6 * k, p[1] + (2.6 + mod(i, 3)) * k, p[2] + 1], 0.75 * k, eau[i % 2]);
      });
    const [corail, tendre, perle] = [matiere('#ff6a6a', '#a82a4a'), matiere('#ffa890', '#d85a5a'), matiere('#fff6f0', '#c8b8d0')];
    deuxCotes((z) => {
      const a: V3[] = [vers(os.tete, 1.4, 7, z * 3.6), vers(os.tete, 0.4, 12, z * 5), vers(os.tete, -2.6, 17, z * 5.6)];
      g.p = 17;
      g.tube(
        a,
        (u) => (1.7 - u * 0.9) * k,
        (u) => (u > 0.75 ? tendre : corail),
        0.6,
      );
      for (const [i, x, y, w] of [
        [1, 4.4, 15, 6.6],
        [1, -3.6, 14, 7.4],
        [2, 1, 20, 6.4],
        [2, -6, 19, 6.8],
      ])
        g.tube(
          [a[i], vers(os.tete, x, y, z * w)],
          (u) => (1.2 - u * 0.5) * k,
          (u) => (u > 0.6 ? tendre : corail),
          0.6,
        );
    });
    for (let i = -4; i <= 4; i++) {
      const w = i * 0.36;
      g.p = 18;
      g.boule(vers(os.tete, 2.6 + cos(w) * 2, cos(w) * 7.4, sin(w) * 8.6), (i % 2 ? 1.05 : 1.5) * k, perle);
    }
  }),

  // Le loup de glace : une couronne de givre, des griffes de cristal, le sol qui gèle sous ses pas.
  's:hyourou': plusLoin('s:hyourou', {}, (g, c, os) => {
    const k = os.k;
    const [glace, clair, fond] = [matiere('#7accf4', '#2a6ab4'), matiere('#e8fbff', '#8ac8f0'), matiere('#3a7ac8', '#1a3a7a')];
    const [luit, blanc] = [lueur('#a8f0ff'), lueur('#ffffff')];
    const cristal = (a: V3, b: V3, r: number, i: number) => {
      g.tube(
        [a, b],
        (u) => (u < 0.6 ? r * (0.75 + u * 0.4) : r * (1 - (u - 0.6) / 0.4)) * k + 0.1,
        (u) => (u > 0.88 ? blanc : i % 3 ? glace : fond),
        0.5,
      );
      const m = (q: V3): V3 => [q[0] - 0.38 * r * k, q[1] + 0.25 * k, q[2] + 0.8 * r * k];
      g.tube([m(a), m(b)], (u) => max(0.1, r * 0.44 * (1 - u)) * k, clair, 0.5);
    };
    // Une couronne de cinq grands cristaux.
    for (let i = -2; i <= 2; i++) {
      g.p = 18 + (abs(i) % 2);
      const L = 13.6 - abs(i) * 3;
      cristal(
        vers(os.tete, 2.2 - abs(i) * 0.6, 6.6 - abs(i) * 0.6, i * 2.5),
        vers(os.tete, -1.6 - abs(i), 7 + L, i * 4.4),
        1.9 - abs(i) * 0.2,
        i + 4,
      );
    }
    // Les épaules et la croupe en plaques de glace.
    deuxCotes((z) => {
      for (const [j, n] of [
        [7, 5],
        [1, 4],
      ])
        for (let i = 0; i < n; i++) {
          const p = os.local[j];
          const w = 0.1 + i * 0.42;
          g.p = 14 + (i % 2);
          cristal(
            vers(os.tronc, p[0] + 1 - i * 0.5, p[1] + cos(w) * 5.4, z * (3 + sin(w) * 4)),
            vers(os.tronc, p[0] - 5 - i * 0.7, p[1] + 2 + cos(w) * 9.4, z * (5 + sin(w) * 8.4)),
            1.75,
            i + j,
          );
        }
    });
    // Le sol gèle : des éclats poussent et fondent autour des pattes.
    os.pattes.forEach((p, i) => {
      for (let j = 0; j < 4; j++) {
        const v = mod(c.s / 2600 + j * 0.25 + i * 0.13, 1);
        const h = sin(min(1, v * 2.2) * PI * 0.5) * (1 - max(0, v - 0.75) * 4);
        const w = j * 1.7 + i;
        const o: V3 = [p.bout[0] + cos(w) * 4.4 * k, p.bout[1] - 1 * k, p.bout[2] + sin(w) * 4];
        g.p = 12;
        cristal(o, [o[0] + cos(w) * 1.6 * k, o[1] + (1 + h * 5.4) * k, o[2]], 1.15 * h, j);
      }
      g.p = 16;
      for (let j = -1; j <= 1; j++) g.tube([vers(p.rep, 2.4, 0.3, j * 1.5), vers(p.rep, 5, -0.7, j * 1.9)], (u) => (0.95 - u * 0.8) * k, clair, 0.5);
    });
    // Un vent de neige tourne autour de lui.
    ronde(os, 24, 8, c.s / 1100, 4.4, (p, u, i) => {
      if (i % 2) return;
      g.p = 9;
      g.boule([p[0] + sin(i * 5) * 2 * k, p[1] + cos(i * 7) * 3 * k, p[2]], (0.5 + mod(i * 7, 5) * 0.24) * (1 - u) * k + 0.2, i % 3 ? blanc : luit);
    });
  }),
};
