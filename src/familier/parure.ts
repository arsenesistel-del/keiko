// Ce qu'il porte. Chaque accessoire est un petit volume accroché à un os (tête, poitrail, dos) :
// il suit les mouvements, se voit de tous les côtés, passe derrière une oreille ou devant le cou.
// Repère de la tête : x vers le nez, y vers le haut, z vers sa joue proche ; le crâne fait environ 9.
// Règle : rien ne prolonge le museau (sauf les masques, dont c'est la forme) et rien ne passe sous ses pattes.

import type { Allures, Corps, Matieres, Os } from './corps';
import { enfant, lacet, lueur, matiere, roulis, tangage, vers, type Repere, type Tampon, type V3 } from './rendu';

const { sin, cos, PI, abs, max, min, round, floor } = Math;
const ROUGE = '#c4391f';
const OR = '#e5b24a';
const CREME = '#fffaf0';
const LAQUE = '#2b2230';

/** Un disque plat, face à l'axe x du repère. */
const disque = (g: Tampon, r: Repere, o: V3, ray: number, m: number | ((d: number, a: number) => number), t?: number) =>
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
function ruban(g: Tampon, c: Corps, depart: V3, long: number, larg: number, m: (u: number) => number, k: number, phase = 0, tombe = 0.9) {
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

/** Tout ce qui se porte, dans l'ordre de la tenue. */
export function habiller(g: Tampon, c: Corps, os: Os, a: Allures, mat: Matieres | null) {
  a.tenue.forEach((id, i) => {
    g.p = 12 + (i % 6);
    PARURES[id]?.(g, c, os, a, mat);
  });
}

type Dessin = (g: Tampon, c: Corps, os: Os, a: Allures, mat: Matieres | null) => void;

const PARURES: Record<string, Dessin> = {
  // ——— Tête ———
  hachimaki(g, c, os) {
    // Le tour de tête est peint sur le crâne (corps.ts) ; ici le rond du front, le nœud et les pans.
    const k = os.k;
    const t = os.tete;
    disque(g, enfant(t, [7.3, 4.1, 0], tangage(0.35)), [0.8, 0, 0], 1.5, lueur(CREME));
    disque(g, enfant(t, [7.3, 4.1, 0], tangage(0.35)), [1.1, 0, 0], 0.8, lueur('#ff5a3c'));
    const n = vers(t, -8, 3.4, 1);
    const r = matiere(ROUGE);
    g.boule(n, 1.7 * k, r);
    ruban(g, c, n, 11, 1, () => r, k, 0);
    ruban(g, c, [n[0], n[1] - 0.6, n[2] - 1], 9, 1, () => r, k, 1.6, 1.1);
  },
  hana(g, _c, os) {
    const r = enfant(os.tete, [1.6, 6.6, 5.4], roulis(0.75), lacet(-0.5));
    const p = matiere('#ff8fb1');
    for (let i = 0; i < 5; i++) {
      const an = (i * 2 * PI) / 5 + 0.3;
      g.oeuf(r, [cos(an) * 2.1, 0.4, sin(an) * 2.1], [1.5, 0.8, 1.5], p);
    }
    g.oeuf(r, [0, 1, 0], [1, 0.8, 1], lueur('#ffd36a'));
    g.oeuf(r, [-3.2, -0.2, 1.6], [1.9, 0.5, 1], matiere('#4f9a3a'));
  },
  kabuto(g, c, os, a) {
    const fer = matiere(a.soir ? '#5a5270' : '#3f3850');
    const bord = matiere(a.soir ? '#7a2a22' : '#8f2d1a');
    const or = lueur(OR);
    // La bombe à lamelles, la visière, la couvre-nuque laquée, le croissant d'or.
    g.oeuf(os.tete, [-0.4, 1.4, 0], [9.6, 8.6, 10.1], (_x, y, z) => (y < 3.6 ? -1 : y < 4.6 ? or : abs((abs(z) % 3) - 1.5) < 0.24 ? bord : fer));
    for (let i = 0; i < 3; i++)
      g.oeuf(os.tete, [-1.2 - i * 0.4, 1 - i * 1.7, 0], [9.6 + i * 0.7, 3.4, 10.4 + i * 0.8], (x, y, _z) =>
        x > -1.5 - i || y > 2.6 - i * 1.7 || y < 0.6 - i * 1.7 ? -1 : i % 2 ? or : bord,
      );
    const f = enfant(os.tete, [8.4, 5.6, 0], tangage(-0.15));
    const pts: V3[] = [];
    for (let i = 0; i <= 10; i++) {
      const an = -PI * 0.12 + (i / 10) * PI * 1.24;
      pts.push(vers(f, 0.6, 5.2 - sin(an) * 5.4, cos(an) * 6.2));
    }
    g.tube(pts, (u) => (0.35 + sin(u * PI) * 1.15) * os.k, or, 0.7);
    void c;
  },
  kasa(g, c, os) {
    // L'ombrelle huilée, au-dessus de lui ; elle tourne, plus vite quand il court.
    const vit = c.mouvement === 'galop' ? 130 : c.mouvement === 'marche' ? 320 : 1500;
    const f = enfant(os.tete, [-1.5, 13.6, 0], roulis(-0.1), tangage(0.12));
    const pap = matiere(ROUGE);
    const cl = matiere('#e8694a');
    const nr = matiere('#5a1c10');
    g.tube([vers(os.tete, -4, 2, 8.6), vers(f, 0, 4, 0)], () => 0.55 * os.k, matiere('#8a6a2a'));
    g.oeuf(f, [0, -5, 0], [15, 10, 15], (x, y, z) => {
      if (y < -0.6) return -1;
      const an = Math.atan2(z, x) + c.s / vit;
      const q = ((an / (2 * PI)) * 16 + 160) % 2;
      return y < 0 ? nr : q < 0.2 || (q > 1 && q < 1.2) ? nr : q < 1 ? pap : cl;
    });
    g.boule(vers(f, 0, 5.6, 0), 0.9 * os.k, matiere(LAQUE));
  },
  zukin(g, c, os, a, mat) {
    // Le capuchon des shinobi : une fente pour les yeux, les oreilles couvertes, deux pans au vent.
    const n = matiere(a.soir ? '#453d58' : '#2a2434');
    const pli = matiere(a.soir ? '#6a5f84' : '#4a4058');
    g.oeuf(os.tete, [-0.5, -0.1, 0], [9.5, 8.7, 10], (x, y, z) =>
      x > 1.5 && y > -1.9 && y < 3.8 && abs(z) < 8.4 ? -1 : abs(y - 4.4) < 0.5 && x > 0 ? pli : n,
    );
    g.oeuf(os.tete, [2.2, -4, 0], [8.4, 4.2, 8.4], (_x, y) => (y > -2.2 ? -1 : y > -2.9 ? pli : n));
    const p = vers(os.tete, -8.8, 1.5, 0);
    ruban(g, c, p, 13, 1.3, (u) => (floor(u * 6) % 2 ? pli : n), os.k, 0);
    ruban(g, c, [p[0], p[1] - 1.4, p[2] + 1], 10, 1.2, () => n, os.k, 1.4, 1.1);
    void mat;
  },
  kanzashi(g, c, os) {
    const or = lueur(OR);
    const t = os.tete;
    const k = os.k;
    g.tube([vers(t, -4, 8.4, 6.8), vers(t, 2.6, 5.4, 8.2)], () => 0.6 * k, or);
    const r = enfant(t, [2.6, 5.6, 8.4], roulis(1.1));
    for (let i = 0; i < 5; i++) {
      const an = (i * 2 * PI) / 5;
      g.oeuf(r, [cos(an) * 1.5, 0.2, sin(an) * 1.5], [1.1, 0.7, 1.1], matiere('#ff8fb1'));
    }
    g.oeuf(r, [0, 0.7, 0], [0.8, 0.6, 0.8], or);
    const o = vers(t, -3.4, 7.6, 7.6);
    for (let i = 0; i < 3; i++) {
      const b = sin(c.s / 260 + i) * 1.1;
      const X = o[0] + (i - 1) * 1.6 * k;
      g.tube(
        [
          [X, o[1], o[2]],
          [X + b, o[1] - (4.5 + i) * k, o[2]],
        ],
        () => 0.35 * k,
        or,
        0.7,
      );
      g.boule([X + b, o[1] - (5 + i) * k, o[2]], 0.9 * k, matiere(i === 1 ? '#ff8fb1' : OR));
    }
  },
  yuzu(g, c, os) {
    const f = enfant(os.tete, [0.6, 10.4, 0], roulis(sin(c.s / 700) * 0.12));
    g.oeuf(f, [0, 0, 0], [4.2, 3.7, 4.2], (x, y, z) => (sin(x * 3.1) * sin(y * 3.7) * sin(z * 3.3) > 0.5 ? matiere('#d99a12') : matiere('#f7c92e')));
    g.oeuf(f, [0, 3.6, 0], [0.7, 0.9, 0.7], matiere('#6a4a1a'));
    g.oeuf(enfant(f, [2, 4.4, 0], tangage(0.4)), [0, 0, 0], [2.3, 0.6, 1.2], matiere('#4f9a3a'));
  },
  noel(g, c, os) {
    const r = matiere('#d0302a');
    const b = matiere('#ffffff');
    const t = os.tete;
    const k = os.k;
    // Le bonnet : un cône qui retombe derrière, l'ourlet et le pompon.
    const pend = sin(c.s / 420) * 0.8;
    const pts: V3[] = [
      vers(t, 0.4, 6.2, 0),
      vers(t, -0.6, 10.4, 0),
      vers(t, -4, 13.4, 3),
      vers(t, -7.4, 11.6 + pend, 8),
      vers(t, -8.4, 7.6 + pend * 1.6, 11.6),
    ];
    g.tube(pts, (u) => (6.4 - u * 5.2) * k, r);
    const o: V3[] = [];
    for (let i = 0; i <= 14; i++) o.push(vers(t, 0.6 + cos((i / 14) * 2 * PI) * 6.6, 5.7, sin((i / 14) * 2 * PI) * 7));
    g.tube(o, () => 1.7 * k, b);
    g.boule(vers(t, -8.4, 5.6 + pend * 2, 12.6), 2.6 * k, b);
  },
  usagi(g, c, os) {
    const b = matiere('#ffffff');
    const r = matiere('#ffb7c9');
    const t = os.tete;
    const o: V3[] = [];
    for (let i = 0; i <= 10; i++) o.push(vers(t, 1.4, 1 + sin((i / 10) * PI) * 7.6, cos((i / 10) * PI) * 9.4));
    g.tube(o, () => 0.8 * os.k, b);
    for (const s of [1, -1]) {
      const f = enfant(t, [1.6, 7.8, s * 2.7], roulis(s * (0.16 + sin(c.s / 800 + s) * 0.05)), tangage(s > 0 ? 0.05 : 0.2));
      g.oeuf(f, [0, 6.6, 0], [1.5, 7, 2.5], b);
      g.oeuf(f, [0.9, 6.4, 0], [1, 5.4, 1.4], r);
    }
  },
  kabocha(g, _c, os) {
    const f = enfant(os.tete, [0, 8.4, 0], tangage(0.08));
    const o = matiere('#f08a24');
    const f2 = matiere('#c8641a');
    const n = lueur('#3a1a08');
    const j = lueur('#ffd36a');
    g.oeuf(f, [0, 1.6, 0], [7.4, 5, 7.6], (x, y, z) => {
      if (y < -1.4) return -1;
      if (x > 3) {
        const az = abs(z);
        if (y > 1.7 && y < 3.6 && az > 1.2 && az < 3.2 && az - 1.2 < (3.8 - y) * 1.2) return j;
        if (y > -0.6 && y < 0.7 && az < 3.8 && !(az > 1 && az < 2 && y > 0)) return j;
      }
      return abs((((Math.atan2(z, x) / (2 * PI)) * 10 + 20) % 1) - 0.5) > 0.42 ? f2 : o;
    });
    g.tube([vers(f, 0, 6, 0), vers(f, -0.6, 8.2, 0), vers(f, -2, 9.4, 0.4)], (u) => (1.2 - u * 0.5) * os.k, matiere('#4f9a3a'));
    void n;
  },
  shishi(g, c, os) {
    // 獅子舞 : la tête de lion laquée, posée comme une coiffe ; la mâchoire claque, le drap vert suit.
    const t = os.tete;
    const k = os.k;
    const laque = matiere('#c4241a');
    const or = lueur(OR);
    const bl = matiere(CREME);
    const vert = matiere('#2f7a4a');
    const claque = max(0, sin(c.s / 90)) * (floor(c.s / 1400) % 3 === 0 ? 1 : 0);
    const f = enfant(t, [0.6, 7.2 + claque * 1.6, 0], tangage(claque * 0.2));
    // Le drap, sur la nuque et le dos.
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const p = os.echine[max(0, 8 - round(u * 7))];
      const q = vers(t, -6, 1, 0);
      const v = min(1, u * 1.8);
      const m = floor(u * 9) % 3 === 1 ? bl : vert;
      g.boule(
        [q[0] + (p[0] - q[0]) * v, q[1] + (p[1] + 1.6 * k - q[1]) * v + sin(c.s / 200 + i) * 0.4, q[2] + (p[2] - q[2]) * v],
        (7 - u * 0.6) * k,
        m,
      );
    }
    g.oeuf(f, [-0.4, 0, 0], [9.6, 6, 10], (x, y, z) => {
      if (y < -2.6) return -1;
      if (x > 5.6 && y < -1.2) return floor(abs(z) * 0.8) % 2 ? or : bl;
      return laque;
    });
    for (const s of [1, -1]) {
      g.oeuf(f, [7, 2.6, s * 4.2], [2.2, 2, 2.4], bl);
      g.oeuf(f, [8.8, 2.5, s * 4.3], [0.9, 1, 1], lueur('#1c1014'));
      g.tube([vers(f, 7, 5, s * 1.6), vers(f, 5.6, 6.2, s * 5), vers(f, 3.4, 5.4, s * 8)], () => 1.1 * k, or);
      g.oeuf(f, [-1, 3.6, s * 9.4], [2, 2.4, 1.2], laque);
      g.oeuf(f, [-0.4, 3.6, s * 9.9], [1.2, 1.5, 1], or);
    }
    g.oeuf(f, [9.6, 0.4, 0], [1.3, 1.2, 2.4], or);
    // La crinière.
    for (let i = 0; i < 5; i++) g.oeuf(f, [-6 - i * 0.4, 5 - i * 2, (i % 2 ? 1 : -1) * 2.5], [3, 2.4, 4.6], bl);
  },

  // ——— Visage ———
  megane(g, _c, os, a, mat) {
    const sombre = mat && ['kage', 'yozora', 'raijin', 'ai', 'umi'].includes(a.pelage.id);
    const m = lueur(sombre || (a.pelage.id === 'sumi' && !a.soir) ? OR : '#3a241c');
    const t = os.tete;
    for (const s of [1, -1]) {
      const pts: V3[] = [];
      const l = enfant(t, [8.2, 0.7, s * 4.3], lacet(s * 0.42));
      for (let i = 0; i <= 16; i++) pts.push(vers(l, 1, sin((i / 16) * 2 * PI) * 3.6, cos((i / 16) * 2 * PI) * 3.6));
      g.tube(pts, () => 0.42, m, 0.6);
      g.tube([vers(t, 6.8, 1.4, s * 7.9), vers(t, 0, 2, s * 9.8)], () => 0.42, m, 0.6);
      // Un reflet dans le verre.
      const v = vers(l, 1.4, 1.7, -s * 1.7);
      g.pixel(round(g.cx + v[0]), round(g.cy - v[1]), v[2] + 6, lueur('#ffffff'), 2);
    }
    g.tube([vers(t, 9.6, 1.4, -1), vers(t, 9.8, 1.7, 0), vers(t, 9.6, 1.4, 1)], () => 0.42, m, 0.6);
  },
  kitsunemen(g, c, os) {
    // Le masque des fêtes, porté sur le côté de la tête.
    const f = enfant(os.tete, [-2.4, 4.4, 7.4], lacet(1.05), tangage(0.45), roulis(-0.25));
    const b = matiere(CREME);
    const r = lueur(ROUGE);
    const n = lueur('#2b2420');
    const or = lueur(OR);
    g.oeuf(f, [1.4, 0, 0], [1.8, 4.7, 4.3], (_x, y, z) => {
      const az = abs(z);
      if (y > 2.6 && az < 0.8) return r;
      if (y > 0 && y < 1.3 && az > 1 && az < 3) return y > 0.9 ? r : n;
      if (y < -0.7 && y > -1.6 && az > 2.4) return r;
      if (y < -2.2 && y > -3 && az > 1.4 && az < 3.4) return or;
      return b;
    });
    g.oeuf(f, [2.8, -1.8, 0], [1.6, 1.6, 1.5], b);
    g.oeuf(f, [4.2, -1.4, 0], [0.7, 0.7, 0.8], n);
    for (const s of [1, -1])
      g.nappe(
        enfant(f, [1.2, 3, s * 2.6], roulis(s * 0.25)),
        3,
        4.4,
        (u, v) => [0, v * 4.4, (u - 0.5) * 3 * (1 - v)],
        (u) => (abs(u - 0.5) < 0.22 ? r : b),
      );
    // Le cordon rouge, noué derrière.
    g.tube([vers(f, 0, 1, -4.4), vers(os.tete, -6.5, 5.5, 2), vers(os.tete, -8.4, 2, -2)], () => 0.5 * os.k, r, 0.8);
    void c;
  },
  tengu(g, _c, os) {
    const t = os.tete;
    const r = matiere('#cf331f');
    const b = matiere(CREME);
    const n = lueur('#1c1014');
    g.oeuf(t, [0.6, -0.4, 0], [9.3, 8, 9.2], (x, y, z) => {
      if (x < 3.2 || y > 5.4 || y < -5.6) return -1;
      const az = abs(z);
      if (y < -3 && y > -4 && az < 3.2) return n;
      if (az > 1.6 && az < 5.6 && y > 0.2 && y < 1.9) return y > 0.7 && y < 1.5 && az > 2.6 && az < 4 ? n : lueur('#ffd36a');
      return r;
    });
    for (const s of [1, -1]) {
      g.tube([vers(t, 9.2, 2.6, s * 1.6), vers(t, 7.6, 4.4, s * 5), vers(t, 5, 4.6, s * 8.2)], (u) => (1.4 - u * 0.5) * os.k, b);
      g.tube([vers(t, 7.6, -5.6, s * 1.6), vers(t, 6, -8.6, s * 1.2)], (u) => (1.5 - u * 0.9) * os.k, b);
    }
    g.tube([vers(t, 8.6, -0.8, 0), vers(t, 18.5, 0.9, 0)], (u) => (2.1 - u * 0.7) * os.k, r);
  },
  oni(g, _c, os) {
    const t = os.tete;
    const r = matiere('#d8322a');
    const n = lueur('#1c1014');
    const j = lueur('#ffe14d');
    const cr = matiere('#3a2414');
    g.oeuf(t, [0.6, 0, 0], [9.4, 8.4, 9.6], (x, y, z) => {
      const az = abs(z);
      if (y > 4.2 && x > -4) return sin(x * 2.2 + z * 1.7) > 0.4 ? matiere('#5a3a20') : cr;
      if (x < 3 || y < -6) return -1;
      if (az > 1.8 && az < 5.8 && y > 2.2 && y < 3.6 - (6 - az) * 0.1) return n;
      if (az > 2 && az < 5.4 && y > 0 && y < 2) return az > 3 && az < 4.4 && y < 1.6 ? n : j;
      if (y < -2.6 && y > -4.4 && az < 4.4) return az > 2.6 && az < 3.6 ? lueur('#ffffff') : n;
      return r;
    });
    g.oeuf(t, [9.6, -1.2, 0], [1.4, 1.5, 2], r);
    for (const s of [1, -1]) {
      const pts: V3[] = [vers(t, 4.4, 6.6, s * 3.4), vers(t, 5, 9.6, s * 4.4), vers(t, 6.2, 12.6, s * 4)];
      g.tube(
        pts,
        (u) => (1.8 - u * 1.4) * os.k,
        (u) => (floor(u * 6) % 2 ? matiere('#d99a12') : matiere('#ffdf6a')),
      );
    }
  },

  // ——— Cou ———
  suzu(g, c, os) {
    collier(g, os, matiere(ROUGE), 1.1);
    const o = pend(os, 7.4, -3.4 + abs(sin(c.s / 60)) * (c.mouvement === 'saut' || c.mouvement === 'galop' ? 0.9 : 0));
    const or = matiere(OR);
    g.oeuf(o, [0, 0, 0], [2.4, 2.4, 2.4], (x, y, z) =>
      y < -0.6 && y > -1.2 ? matiere('#8a5a0a') : y < -0.6 && abs(z) < 0.5 && x > 0 ? matiere('#5a3a08') : or,
    );
  },
  eri(g, c, os) {
    // L'écharpe : un tour bien épais, puis deux longs pans qui volent.
    const r = matiere(ROUGE);
    const f = matiere('#fff3dc');
    collier(g, os, r, 2.1, (u) => (floor(u * 14) % 7 === 0 ? f : r));
    const n = vers(os.poitrail, -3.2, 4, 3.4);
    g.boule(n, 2.2 * os.k, r);
    const raye = (u: number) => (u > 0.93 || (u > 0.72 && u < 0.8) ? f : r);
    ruban(g, c, n, 21, 1.7, raye, os.k, 0, 0.85);
    ruban(g, c, [n[0], n[1] - 1.5, n[2] + 1.4], 15, 1.6, raye, os.k, 1.9, 1.1);
  },
  omamori(g, c, os) {
    collier(g, os, matiere('#f3e6cf'), 0.6);
    const b = sin(c.s / 330) * 0.25;
    const f = pend(os, 7.6, -2.6, b);
    const r = matiere('#b8243a');
    const or = lueur(OR);
    // La bourse de brocart : bords pincés en haut, le nœud blanc, le caractère d'or.
    g.nappe(
      f,
      5.4,
      6.6,
      (u, v) => [0.4 - (u - 0.5) ** 2 * 1.6, -1 - v * 6.4, (u - 0.5) * (v < 0.18 ? 3.6 : 5.4)],
      (u, v) =>
        v > 0.4 && v < 0.82 && abs(u - 0.5) < 0.12
          ? or
          : v > 0.52 && v < 0.62 && abs(u - 0.5) < 0.3
            ? or
            : u < 0.08 || u > 0.92 || v > 0.94
              ? matiere('#7a1424')
              : (floor(u * 7) + floor(v * 8)) % 4 === 0
                ? matiere('#d8506a')
                : r,
    );
    g.oeuf(f, [0.8, -1.2, 0], [0.8, 0.8, 1.7], matiere(CREME));
  },
  furin(g, c, os) {
    collier(g, os, matiere('#3a5a8a'), 0.7);
    const f = pend(os, 7.4, -3);
    const verre = matiere('#c4ecff', '#6fa8d0');
    g.oeuf(f, [0, -1, 0], [2.8, 2.6, 2.8], (x, y, z) => (y < -2.6 ? -1 : abs(sin(x * 1.3 + z * 1.6)) > 0.93 && y < 0 ? lueur('#ff5a4a') : verre));
    const b = sin(c.s / 240) * 0.5;
    const g2 = enfant(f, [0.4, -3.4, 0], roulis(b));
    g.tube([vers(g2, 0, 0, 0), vers(g2, 0, -2, 0)], () => 0.35, matiere(CREME), 0.6);
    g.nappe(
      g2,
      2,
      4.4,
      (u, v) => [0, -1.8 - v * 4.4, (u - 0.5) * 2.2],
      (_u, v) => (v > 0.4 && v < 0.6 ? lueur('#7fb0e0') : matiere(CREME)),
    );
  },

  // ——— Objets ———
  chochin(g, c, os) {
    // La lanterne le suit en flottant, un peu devant ; couché, elle se pose.
    const cap = c.cap();
    const bas = c.mouvement === 'dort' || c.mouvement === 'couche' || c.mouvement === 'lit';
    const y = (bas ? 7 : 17 + sin(c.s / 520) * 1.4) * os.k;
    const sx = cos(cap) >= 0 ? 1 : -1;
    const o: V3 = [sx * (25 + sin(c.s / 800)) * os.k, y, 10];
    const r: Repere = { o, m: [os.k, 0, 0, 0, os.k, 0, 0, 0, os.k] };
    const l = lueur('#ff6a3c');
    const v = lueur('#ffb04a');
    const cl = lueur('#ffe9a8');
    const n = matiere(LAQUE);
    g.oeuf(r, [0, 0, 0], [4.4, 5.4, 4.4], (x, yy) => {
      const d = Math.hypot(x, yy * 0.8);
      const cote = abs(((yy + 60) % 1.9) - 0.95) < 0.25;
      return cote ? l : d < 1.7 + sin(c.s / 110) * 0.3 ? cl : d < 3 ? v : l;
    });
    for (const s of [1, -1]) g.oeuf(r, [0, s * 5, 0], [2.6, 0.9, 2.6], n);
    g.tube([vers(r, 0, 5.6, 0), vers(r, 0, 8.6, 0)], () => 0.4, n, 0.6);
    g.tube([vers(r, 0, -5.6, 0), vers(r, sin(c.s / 300) * 0.8, -9, 0)], () => 0.45, lueur(OR), 0.6);
  },
  fude(g, c, os, a) {
    // Le pinceau glissé derrière l'oreille, la pointe en l'air.
    const t = os.tete;
    const k = os.k;
    const A = vers(t, 3.4, 2.2, 9.2);
    const B = vers(t, -6.4, 9, 8);
    const C = vers(t, -9.6, 11.2, 7.6);
    g.tube(
      [A, B],
      () => 0.75 * k,
      (u) => (u > 0.92 ? matiere('#8a2a1a') : matiere('#d0a85c')),
      0.8,
    );
    g.tube(
      [B, C],
      (u) => (1.35 - u * 1.1) * k,
      (u) => (u > 0.45 ? matiere(a.soir ? '#5a5266' : '#2b2420') : matiere('#f3e6cf')),
      0.6,
    );
    void c;
  },
  katana(g, _c, os, a) {
    const [A, B, D] = dos(os);
    const l = matiere(a.soir ? '#4a4460' : '#2a2434');
    const k = os.k;
    const f = (u: number): V3 => [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u + sin(u * PI) * 1.2 * k, A[2] + (B[2] - A[2]) * u];
    g.tube(
      [f(0), f(0.35), f(0.7)],
      () => 1.15 * k,
      (u) => (u > 0.5 && u < 0.58 ? matiere(ROUGE) : u < 0.05 ? lueur(OR) : l),
      0.8,
    );
    g.oeuf({ o: f(0.72), m: os.poitrail.m }, [0, 0, 0], [0.8, 2, 2], lueur(OR));
    g.tube(
      [f(0.74), f(1)],
      () => 0.95 * k,
      (u) => (floor(u * 9) % 2 ? matiere('#f3e6cf') : l),
      0.7,
    );
    void D;
  },
  dango(g, c, os) {
    // La brochette, plantée sur son dos comme une bannière : jamais devant le museau.
    const p = os.echine[2];
    const f = enfant({ o: [p[0], p[1] + 4 * os.k, p[2]], m: os.sol.m }, [0, 0, 0], tangage(0.18 + sin(c.s / 500) * 0.04));
    g.tube([vers(f, 0, -1, 0), vers(f, 0, 21, 0)], () => 0.5 * os.k, matiere('#d8b06a'), 0.7);
    ['#8fcf6a', CREME, '#ff9fbf'].forEach((h, i) => g.oeuf(f, [0, 6 + i * 5.4, 0], [2.9, 2.7, 2.9], matiere(h)));
  },
  koinobori(g, c, os) {
    const p = os.echine[1];
    const k = os.k;
    const h = 30 * k;
    const [x, y, z] = [p[0], p[1] + 3 * k, p[2]];
    g.tube(
      [
        [x, y, z],
        [x, y + h, z],
      ],
      () => 0.6 * k,
      matiere('#8a6a2a'),
      0.8,
    );
    g.boule([x, y + h + 1, z], 1.5 * k, lueur(OR));
    // La carpe nage à l'opposé de sa course.
    const s = cos(c.cap()) >= 0 ? -1 : 1;
    const carpe = (haut: number, long: number, a: string, b: string, ph: number) => {
      const pts: V3[] = [];
      for (let i = 0; i <= 10; i++)
        pts.push([x + s * (1 + (i / 10) * long * k), y + haut * k + sin(c.s / 190 - i * 0.62 + ph) * (0.3 + i * 0.16) * k, z + 0.5]);
      const [m1, m2, bl] = [matiere(a), matiere(b), matiere('#ffffff')];
      g.tube(
        pts,
        (u) => (u > 0.86 ? 1.6 + (u - 0.86) * 13 : 2.9 - u * 1.5) * k,
        (u) => (u < 0.07 ? bl : u < 0.24 ? m1 : u > 0.86 ? m2 : floor(u * 15) % 2 ? m2 : m1),
        0.9,
      );
      g.pixel(round(g.cx + pts[1][0] + s), round(g.cy - pts[1][1] - 0.6), z + 9, bl, 2);
      g.pixel(round(g.cx + pts[1][0] + s * 2), round(g.cy - pts[1][1] - 0.6), z + 9, lueur('#1c1014'), 2);
    };
    carpe(25, 19, '#2f6fd0', '#1d4fa0', 0);
    carpe(17, 14, '#e0553a', '#b03420', 1.3);
  },
  tanzaku(g, c, os) {
    const [A, B] = dos(os);
    const k = os.k;
    const v = matiere('#4f9a3a');
    const cl = matiere('#8fcf6a');
    const bout: V3 = [B[0] - (B[0] - A[0]) * 1.3, max(A[1], B[1]) + 13 * k, A[2]];
    const f = (u: number): V3 => [B[0] + (bout[0] - B[0]) * u, B[1] + (bout[1] - B[1]) * u - u * u * 2.5 * k, B[2] + (bout[2] - B[2]) * u];
    g.tube([f(0), f(0.5), f(1)], (u) => (0.95 - u * 0.5) * k, v, 0.8);
    for (let i = 1; i <= 5; i++) {
      const p = f(i / 5.4);
      g.tube([p, [p[0] + (i % 2 ? 3 : -2.4) * k, p[1] + 2.4 * k, p[2] + 1]], (u) => (1.1 - u * 0.8) * k, cl, 0.7);
    }
    ['#ff8fb1', '#ffd36a', '#7fb0e0', '#b48cff'].forEach((h, i) => {
      const p = f(0.32 + i * 0.21);
      const b = sin(c.s / 300 + i * 1.3) * 0.35;
      const r = enfant({ o: p, m: [k, 0, 0, 0, k, 0, 0, 0, k] }, [0, 0, 2], [cos(b), -sin(b), 0, sin(b), cos(b), 0, 0, 0, 1]);
      const m = matiere(h);
      g.nappe(
        r,
        2.4,
        6.4,
        (u, w) => [(u - 0.5) * 2.4, -1 - w * 6.4, 0],
        (u, w) => (abs(u - 0.5) < 0.16 && w > 0.2 && w < 0.85 && floor(w * 9) % 2 ? matiere('#2b2420') : m),
      );
    });
  },

  // ——— Ce qu'il transporte ou lit (rien à gagner) ———
  makimono(g, _c, os) {
    // Le rouleau à livrer, attaché en travers du dos par un ruban rouge.
    const i = 2;
    const p = os.echine[i];
    const [A, B] = [os.echine[i - 1], os.echine[i + 1]];
    const up: V3 = [os.tronc.m[1], os.tronc.m[4], os.tronc.m[7]];
    const L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1;
    const d: V3 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L, (B[2] - A[2]) / L];
    // Perpendiculaire à l'échine, du côté du ciel.
    const n0: V3 = [
      up[0] - d[0] * (up[0] * d[0] + up[1] * d[1] + up[2] * d[2]),
      up[1] - d[1] * (up[0] * d[0] + up[1] * d[1] + up[2] * d[2]),
      up[2] - d[2] * (up[0] * d[0] + up[1] * d[1] + up[2] * d[2]),
    ];
    const ln = Math.hypot(...n0) || 1;
    const h = 7.2 * os.k;
    const o: V3 = [p[0] + (n0[0] / ln) * h, p[1] + (n0[1] / ln) * h, p[2] + (n0[2] / ln) * h];
    const z: V3 = [os.tronc.m[2], os.tronc.m[5], os.tronc.m[8]];
    const pt = (u: number): V3 => [
      o[0] + z[0] * u * 0.55 + d[0] * u * 0.8,
      o[1] + z[1] * u * 0.55 + d[1] * u * 0.8,
      o[2] + z[2] * u * 0.55 + d[2] * u * 0.8,
    ];
    const cr = matiere('#f7ead0', '#b89a6a');
    const bois = matiere('#7a4320');
    g.tube(
      [pt(-7.4), pt(7.4)],
      () => 2.4 * os.k,
      (u) => (abs(u - 0.5) < 0.1 ? matiere(ROUGE) : cr),
      0.8,
    );
    for (const s of [-1, 1]) {
      g.tube([pt(s * 7.4), pt(s * 9.4)], () => 1.5 * os.k, bois, 0.8);
      g.boule(pt(s * 9.8), 1.7 * os.k, bois);
    }
    // Le ruban fait le tour du ventre.
    const tour: V3[] = [];
    for (let k = 0; k <= 14; k++) {
      const an = (k / 14) * 2 * PI;
      const r = 6.1 * os.k;
      tour.push([
        p[0] + (n0[0] / ln) * cos(an) * r + z[0] * sin(an) * 5.9,
        p[1] + (n0[1] / ln) * cos(an) * r + z[1] * sin(an) * 5.9,
        p[2] + (n0[2] / ln) * cos(an) * r + z[2] * sin(an) * 5.9,
      ]);
    }
    g.tube(tour, () => 0.85 * os.k, matiere(ROUGE), 0.8);
  },
  livre(g, c, os) {
    // Un livre ouvert, posé devant lui ; une page tourne de temps en temps.
    const f = enfant(os.sol, [22, -13 + 1.2, 1], tangage(0.42));
    const pap = matiere('#fbf6ea', '#b8a888');
    const enc = matiere('#8a7a66');
    const cuir = matiere('#8f2d1a');
    for (const s of [1, -1]) {
      g.nappe(f, 8.4, 10, (u, v) => [(v - 0.5) * 10, u * 2.4 - 0.6, s * u * 8.4], cuir);
      g.nappe(
        f,
        7.6,
        9,
        (u, v) => [(v - 0.5) * 9, u * 2.2 + sin(u * PI) * 1.4 + 0.4, s * u * 7.6],
        (u, v) =>
          u > 0.16 && u < 0.86 && v > 0.12 && v < 0.88 && floor(v * 9) % 2 && sin(floor(u * 9) * 3.7 + floor(v * 9) * 2.1 + s) > -0.55 ? enc : pap,
      );
    }
    const k = (c.s % 5200) / 700;
    if (k < 1) {
      const an = k * PI;
      g.nappe(f, 7.4, 9, (u, v) => [(v - 0.5) * 9, 0.8 + sin(an) * u * 7.4, cos(an) * u * 7.4], pap);
    }
  },
};

/** Un collier autour du cou. */
function collier(g: Tampon, os: Os, m: number, r: number, mu?: (u: number) => number) {
  const f = cou(os);
  const pts: V3[] = [];
  for (let i = 0; i <= 16; i++) {
    const an = (i / 16) * 2 * PI;
    pts.push(vers(f, cos(an) * 5.9, cos(an) * -0.8, sin(an) * 5.9));
  }
  g.tube(pts, () => r * os.k, mu ?? m, 0.8);
}
/** Le milieu du cou, incliné entre le poitrail et la tête. */
function cou(os: Os): Repere {
  const a = vers(os.poitrail, 0.6, 2.6, 0);
  const b = vers(os.tete, -1.6, -6, 0);
  return { o: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], m: enfant({ o: [0, 0, 0], m: os.poitrail.m }, [0, 0, 0], tangage(-0.55)).m };
}
/** Ce qui pend devant le cou, toujours vers le bas. */
function pend(os: Os, x: number, y: number, balance = 0): Repere {
  const f = cou(os);
  const o = vers(f, x, -0.8, 0);
  // L'avant du corps, à plat : le pendentif reste droit.
  const h = Math.hypot(os.sol.m[0], os.sol.m[6]) || 1;
  const [cx, cz] = [os.sol.m[0] / h, os.sol.m[6] / h];
  const k = os.k;
  const base: Repere = { o: [o[0], max(o[1] + (y + 1.5) * k * 0.5, 7.5), o[2] + 1.2], m: [cx * k, 0, -cz * k, 0, k, 0, cz * k, 0, cx * k] };
  return enfant(base, [0, 0, 0], roulis(balance));
}
/** En travers du dos : de la hanche à la nuque, côté proche. */
function dos(os: Os): [V3, V3, number] {
  const a = vers({ o: os.echine[1], m: os.bassin.m }, -5, 4.6, 5.6);
  const b = vers({ o: os.echine[7], m: os.poitrail.m }, 1.5, 8.4, 4.2);
  return [a, b, 1];
}
