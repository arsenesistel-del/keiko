// 後光 Les auras de la machine : ce qui tourne, brille ou coule derrière le renard. Dessinées sur la même
// grille que lui, en pixels nets, en deux temps : le fond, puis ce qui passe devant.

type Ctx = CanvasRenderingContext2D;
interface Place {
  ctx: Ctx;
  /** Le milieu de son corps, et le sol sous lui. */
  x: number;
  y: number;
  sol: number;
  /** Sa taille (1 : adulte debout). */
  k: number;
  t: number;
  soir: boolean;
}
const { sin, cos, PI, round, floor, max, sqrt, hypot, atan2, abs } = Math;
const TOUR = PI * 2;

const px = (p: Place, x: number, y: number, c: string, l = 1, h = 1) => {
  p.ctx.fillStyle = c;
  p.ctx.fillRect(round(x), round(y), l, h);
};
/** Un disque, une rangée à la fois ; `f` rend la couleur d'un point, ou null. */
function disque(p: Place, X: number, Y: number, r: number, f: (x: number, y: number, d: number) => string | null) {
  const R = floor(r);
  for (let j = -R; j <= R; j++) {
    const l = floor(sqrt(max(0, r * r - j * j)));
    // On regroupe les pixels voisins de même couleur : bien moins de rectangles.
    let debut = -l;
    let c = f(-l, j, hypot(l, j));
    for (let i = -l + 1; i <= l + 1; i++) {
      const n = i <= l ? f(i, j, hypot(i, j)) : null;
      if (n === c && i <= l) continue;
      if (c) px(p, X + debut, Y + j, c, i - debut);
      debut = i;
      c = n;
    }
  }
}
/** Une ellipse penchée autour de lui : la moitié du fond, ou celle de devant. */
function ronde(n: number, rx: number, ry: number, tour: number, devant: boolean, f: (x: number, y: number, a: number, i: number) => void) {
  for (let i = 0; i < n; i++) {
    const a = tour + (i / n) * TOUR;
    if (sin(a) > 0 === devant) f(cos(a) * rx, sin(a) * ry, a, i);
  }
}

type Dessin = (p: Place, devant: boolean) => void;

export const AURAS_DESSINS: Record<string, Dessin> = {
  hamon(p, devant) {
    if (devant) return;
    const a = p.ctx.globalAlpha;
    for (let i = 0; i < 3; i++) {
      const v = (((p.t / 2400 + i / 3) % 1) + 1) % 1;
      p.ctx.globalAlpha = a * (1 - v) * 0.95;
      const [rx, ry] = [(8 + v * 32) * p.k, (2 + v * 6.4) * p.k];
      const n = floor(rx * 4);
      for (let j = 0; j < n; j++) px(p, p.x + cos((j / n) * TOUR) * rx, p.sol - 1 + sin((j / n) * TOUR) * ry, i % 2 ? '#9fdcff' : '#e6f8ff');
    }
    p.ctx.globalAlpha = a;
  },
  soyokaze(p, devant) {
    const a = p.ctx.globalAlpha;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 26; j++) {
        const an = p.t / 520 + i * 2.1 - j * 0.075;
        if (sin(an) > 0 !== devant) continue;
        p.ctx.globalAlpha = a * (1 - j / 26) * 0.85;
        px(p, p.x + cos(an) * (25 + i * 4) * p.k, p.y - 4 + i * 9 * p.k + sin(an) * 6 * p.k, p.soir ? '#d8f4ec' : '#7fc4b4', j < 6 ? 2 : 1);
      }
    p.ctx.globalAlpha = a;
  },
  hanawa(p, devant) {
    ronde(16, 32 * p.k, 9 * p.k, p.t / 1500, devant, (x, y, _a, i) => {
      const f = floor(p.t / 170 + i) % 4;
      const [X, Y] = [p.x + x, p.y + 4 + y + sin(p.t / 400 + i * 1.7) * 4];
      const c = ['#ffb7c9', '#ff8fb1', '#ffe0ea'][i % 3];
      px(p, X, Y, c, f === 1 ? 2 : 3, f === 2 ? 1 : 2);
      if (f !== 1) px(p, X + 1, Y - 1, c, 2);
    });
  },
  mangetsu(p, devant) {
    if (devant) return;
    const [X, Y, R] = [p.x + 4, p.y - 12 * p.k, 30 * p.k];
    const a = p.ctx.globalAlpha;
    p.ctx.globalAlpha = a * 0.2;
    disque(p, X, Y, R + 5 + sin(p.t / 900), () => '#fff2c0');
    p.ctx.globalAlpha = a;
    const mers = [
      [-10, -7, 7],
      [6, -13, 5],
      [9, 3, 8],
      [-13, 9, 4],
      [0, 14, 5],
    ];
    disque(p, X, Y, R, (x, y, d) => {
      const q = 30 / R;
      if (mers.some(([u, v, r]) => hypot(x * q - u, y * q - v) < r)) return '#efd893';
      return d > R - 2 ? '#f2dc9c' : '#fff3c4';
    });
  },
  onpu(p, devant) {
    const c = p.soir ? '#ffe9b0' : '#8a5a2a';
    const a = p.ctx.globalAlpha;
    p.ctx.globalAlpha = a * (devant ? 0.5 : 0.75);
    for (let l = 0; l < 5; l++)
      ronde(120, 33 * p.k, 8 * p.k, 0, devant, (x, y, an) => px(p, p.x + x, p.y - 4 + l * 3 + y + sin(an * 3 + p.t / 500) * 2, c));
    p.ctx.globalAlpha = a;
    ronde(8, 33 * p.k, 8 * p.k, -p.t / 2100, devant, (x, y, an, i) => {
      const Y = p.y - 1 + (i % 4) * 3 + y + sin(an * 3 + p.t / 500) * 2;
      const n = ['#ff6a4a', '#5a9bf5', '#e8a820', '#5fc09a'][i % 4];
      px(p, p.x + x, Y, n, 3, 2);
      px(p, p.x + x + 2, Y - 7, n, 1, 7);
      if (i % 2) px(p, p.x + x + 3, Y - 7, n, 2, 2);
    });
  },
  nichirin(p, devant) {
    if (devant) return;
    const [Y, R] = [p.y - 8 * p.k, 21 * p.k];
    const grand = R + 15 * p.k;
    disque(p, p.x, Y, grand, (x, y, d) => {
      if (d < R) return d > R - 2 ? '#ff7a5a' : d > R - 7 ? '#e63a30' : '#d62a2a';
      if (d < R + 1.4) return null;
      // Des flammes pointues, une longue, une courte, qui respirent.
      const a = ((atan2(y, x) + p.t / 6000) / TOUR) * 12 + 48;
      const q = (a % 1) - 0.5;
      const n = floor(a) % 2;
      const long = (n ? 13 : 8.5) * p.k + sin(p.t / 500 + n * 2) * 1.6;
      const u = (d - R - 1.4) / long;
      return u < 1 && abs(q) < 0.4 * (1 - u) ? (u < 0.4 ? '#ff7a3a' : u < 0.75 ? '#ffae4a' : '#ffe08a') : null;
    });
  },
  mizunowa(p, devant) {
    // Un ruban d'eau : trois filets tressés, de l'écume, des gouttes.
    for (let f = 0; f < 4; f++)
      ronde(110, (31 + sin(f * 1.6) * 1.4) * p.k, 8.5 * p.k, 0, devant, (x, y, a) => {
        const h = sin(a * 3 - p.t / 260) * 3.4 + f * 1.5 - 2;
        px(p, p.x + x, p.y + 4 + y + h, ['#e8fbff', '#8fdcff', '#3fa4ec', '#1f6ac0'][f], 2, 2);
      });
    ronde(9, 34 * p.k, 9 * p.k, -p.t / 900, devant, (x, y, _a, i) =>
      px(p, p.x + x, p.y - 3 + y - abs(sin(p.t / 300 + i)) * 7, '#c8f2ff', i % 3 ? 1 : 2, 2),
    );
  },
  seiza(p, devant) {
    if (devant) return;
    const e: [number, number][] = [
      [-34, -20],
      [-22, -26],
      [-13, -22],
      [-3, -17],
      [1, -5],
      [18, -3],
      [21, -18],
    ];
    const P = e.map(([x, y], i): [number, number] => [p.x + 8 + x * p.k * 1.05, p.y - 6 + y * p.k + sin(p.t / 1200 + i) * 1.2]);
    const a = p.ctx.globalAlpha;
    p.ctx.globalAlpha = a * 0.62;
    const trait = (A: [number, number], B: [number, number]) => {
      const n = max(1, round(max(abs(B[0] - A[0]), abs(B[1] - A[1]))));
      for (let i = 0; i <= n; i += 2) px(p, A[0] + ((B[0] - A[0]) * i) / n, A[1] + ((B[1] - A[1]) * i) / n, p.soir ? '#a8c0ff' : '#6a82d8');
    };
    for (let i = 1; i < P.length; i++) trait(P[i - 1], P[i]);
    trait(P[6], P[3]);
    p.ctx.globalAlpha = a;
    P.forEach(([x, y], i) => {
      const g = sin(p.t / 360 + i * 1.9);
      const c = p.soir ? '#fff6d0' : '#f0b020';
      px(p, x - 1, y, c, 3);
      px(p, x, y - 1, c, 1, 3);
      if (g > 0.2) (px(p, x - 3, y, c, 7), px(p, x, y - 3, c, 1, 7));
      if (g > 0.75) px(p, x - 1, y - 1, '#ffffff', 3, 3);
    });
  },
  mandara(p, devant) {
    if (devant) return;
    const [Y, o] = [p.y - 9 * p.k, 0.5 + 0.5 * sin(p.t / 1500)];
    const R = (30 + o * 5) * p.k;
    disque(p, p.x, Y, R, (x, y, d) => {
      const a = atan2(y, x);
      const u = d / R;
      const pet = (n: number, r0: number, r1: number, tour: number, c: string, b: string) => {
        const q = abs((((((a + tour) / TOUR) * n + n * 4) % 1) - 0.5) * 2);
        const bord = r0 + (r1 - r0) * sqrt(max(0, 1 - q ** 2.2));
        return u < bord && u > r0 ? (u > bord - 0.055 ? b : c) : null;
      };
      return (
        pet(8, 0.2, 0.46, -p.t / 5200, '#ffe9a0', '#d8901a') ??
        pet(12, 0.44, 0.74, p.t / 7000, '#ffb84a', '#c4501a') ??
        pet(16, 0.72, 1, -p.t / 9000, '#ff8a6a', '#fff0b8') ??
        (u < 0.2 ? '#fffbe0' : null)
      );
    });
  },
  raiko(p, devant) {
    if (devant) return;
    const Y = p.y - 8 * p.k;
    const r = 32 * p.k;
    for (let j = 0; j < 150; j++) px(p, p.x + cos((j / 150) * TOUR) * r, Y + sin((j / 150) * TOUR) * r, '#c8921e', 2, 2);
    const frappe = floor(p.t / 210) % 24;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TOUR - PI / 2 + p.t / 9000;
      const [x, y] = [p.x + cos(a) * r, Y + sin(a) * r];
      const joue = frappe === i || frappe === i + 12;
      disque(p, round(x), round(y), joue ? 7 : 6, (u, v, d) => {
        if (d > 5) return '#8a1f1a';
        if (d > 4) return '#ffd34a';
        // 巴 : trois virgules qui tournent.
        const q = (((atan2(v, u) + d * 0.5 + p.t / 700) / TOUR) * 3 + 30) % 1;
        return d > 1 && q < 0.42 ? '#c4281f' : joue ? '#ffffff' : '#fff3d6';
      });
      if (joue) {
        let [ex, ey] = [x, y];
        for (let n = 0; n < 5; n++) {
          const s = sin(p.t + n * 9 + i) > 0 ? 1 : -1;
          px(p, ex, ey, '#fff6a8', 3);
          px(p, ex + s * 2, ey, '#ffffff', 1, 4);
          ex += cos(a) * 3 + s * 2;
          ey += sin(a) * 3 + 1;
        }
      }
    }
  },
  karin(p, devant) {
    if (devant) return;
    const Y = p.y - 8 * p.k;
    const n = 26;
    // De la plus rouge à la plus claire, des langues qui penchent dans le sens de la roue.
    ['#c4201a', '#ff6a1a', '#ffb52e', '#fff3b8'].forEach((c, q) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TOUR + p.t / 1300;
        const h = (12 - q * 3 + sin(p.t / 90 + i * 2.7) * 2.6) * p.k;
        for (let j = 0; j < h; j++) {
          const u = j / h;
          const r = (27 + j) * p.k;
          const b = a + u * u * 0.22;
          const l = max(1, round((1 - u) * (5.6 - q)));
          px(p, p.x + cos(b) * r - l / 2, Y + sin(b) * r - l / 2, c, l, l);
        }
      }
    });
  },
  ryuujin(p, devant) {
    // Il s'enroule sur deux tours : la tête en haut, la queue en bas.
    const N = 84;
    const place = (u: number): [number, number, number] => {
      const a = p.t / 1100 - u * TOUR * 1.7;
      return [cos(a) * (31 - u * 5) * p.k, -24 * p.k + u * 40 * p.k + sin(a) * 7 * p.k, sin(a)];
    };
    const or = (i: number) => (floor(p.t / 90 + i) % 9 === 0 ? '#ffffff' : i % 3 === 0 ? '#f0a828' : '#ffd95a');
    for (let i = N; i >= 0; i--) {
      const u = i / N;
      const [x, y, z] = place(u);
      if (z > 0 !== devant) continue;
      const r = max(1, round((u < 0.1 ? 2.6 : 3 - u * 2.4) * p.k * 1.15));
      const [X, Y] = [p.x + x, p.y + y];
      px(p, X - r, Y - r, z > 0 ? '#a8641a' : '#8a5018', r * 2 + 1, r * 2 + 1);
      px(p, X - r + 1, Y - r, z > 0 ? or(i) : '#d09a38', max(1, r * 2 - 1), max(1, r * 2 - 1));
      if (i % 4 === 0 && u > 0.05) px(p, X - 1, Y - r - 2, z > 0 ? '#ff7a4a' : '#b8502a', 2, 2);
    }
    const [x, y, z] = place(0);
    if (z > 0 !== devant) return;
    const [x2] = place(0.03);
    const s = x >= x2 ? 1 : -1;
    const [X, Y] = [round(p.x + x), round(p.y + y)];
    const m = (i: number, j: number, c: string, l = 1, h = 1) => px(p, X + (s > 0 ? i : -i - l + 1), Y + j, c, l, h);
    // La tête : museau, œil, bois, moustaches.
    m(-4, -4, '#a8641a', 10, 8);
    m(-3, -4, '#ffd95a', 8, 6);
    m(4, -2, '#a8641a', 5, 5);
    m(4, -2, '#ffd95a', 4, 3);
    m(5, 2, '#d8322a', 3);
    m(1, -3, '#2b1010', 2, 2);
    m(2, -3, '#ffffff');
    m(-3, -8, '#fff0b8', 1, 4);
    m(-5, -10, '#fff0b8', 2, 3);
    m(0, -8, '#fff0b8', 1, 4);
    m(-6, -3, '#ff7a4a', 3, 2);
    m(-7, 0, '#ff7a4a', 4, 2);
    const o = round(sin(p.t / 260) * 2);
    m(8, 1 + o, '#fff0b8', 3);
    m(10, 2 + o, '#fff0b8', 2);
  },
};
