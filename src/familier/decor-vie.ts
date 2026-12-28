// 景 Ce qui vit dans les décors : pétales, neige, pluie, bulles, lanternes qui vacillent, feux d'artifice…
// Tout se calcule à partir du temps (rien ne s'accumule), en pixels du renard, sur une toile de 480 × 240
// posée devant la scène. `lum` : les points lumineux de la scène, relevés au moment du rendu (decors.json).

export const VIE_L = 480;
export const VIE_H = 240;
/** La ligne où le renard pose les pattes, sur cette toile. */
export const VIE_SOL = 189;

type Ctx = CanvasRenderingContext2D;
type Points = Record<string, number[][]>;
type Effet = (g: Ctx, t: number, p: Points) => void;
const { sin, cos, PI, floor, abs, max, min } = Math;

const h = (i: number, j = 0) => {
  const v = sin(i * 127.1 + j * 311.7 + 7.3) * 43758.5453;
  return v - floor(v);
};
const px = (g: Ctx, x: number, y: number, l: number, H: number, c: string, a = 1) => {
  if (a <= 0.02) return;
  g.globalAlpha = min(1, a);
  g.fillStyle = c;
  g.fillRect(floor(x), floor(y), max(1, floor(l)), max(1, floor(H)));
};

/** Un halo doux, peint une fois par couleur puis réutilisé. */
const halos = new Map<string, HTMLCanvasElement>();
const halo = (g: Ctx, x: number, y: number, r: number, c: string, a: number) => {
  let e = halos.get(c);
  if (!e) {
    e = document.createElement('canvas');
    e.width = e.height = 64;
    const q = e.getContext('2d')!;
    const d = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, c);
    d.addColorStop(0.35, `${c}66`);
    d.addColorStop(1, `${c}00`);
    q.fillStyle = d;
    q.fillRect(0, 0, 64, 64);
    halos.set(c, e);
  }
  g.globalAlpha = max(0, min(1, a));
  g.drawImage(e, x - r, y - r, r * 2, r * 2);
};

// ——— Les effets ———

/** Ce qui tombe en tournoyant : pétales, feuilles, plumes. */
const chute =
  (n: number, cs: string[], { vent = 60, duree = 9000, taille = 3, graine = 1 } = {}): Effet =>
  (g, t) => {
    for (let i = 0; i < n; i++) {
      const u = (t / (duree * (0.7 + h(i, graine) * 0.7)) + h(i, graine + 1)) % 1;
      const x = ((h(i, graine + 2) * 1.4 - 0.3) * VIE_L + sin(u * 9 + i) * 13 + u * vent) % (VIE_L + 20);
      const y = -8 + u * (VIE_SOL + 40 + h(i, graine + 3) * 30);
      const s = taille * (0.6 + h(i, graine + 4) * 0.7);
      const f = cos(t / 260 + i * 2);
      px(g, x, y, s * (0.35 + abs(f) * 0.75), s * (0.45 + abs(sin(t / 340 + i)) * 0.4), cs[i % cs.length], min(1, u * 8, (1 - u) * 6) * 0.95);
    }
  };
const neige =
  (n: number, vent = 30, taille = 2): Effet =>
  (g, t) => {
    for (let i = 0; i < n; i++) {
      const u = (t / (7000 + h(i) * 7000) + h(i, 1)) % 1;
      const s = 1 + floor(h(i, 4) * taille);
      px(g, (h(i, 2) * 1.2 - 0.1) * VIE_L + sin(u * 7 + i) * 9 + u * vent, u * (VIE_H + 4) - 4, s, s, '#ffffff', 0.45 + h(i, 3) * 0.5);
    }
  };
const pluie =
  (n: number): Effet =>
  (g, t) => {
    for (let i = 0; i < n; i++) {
      const u = (t / (420 + h(i) * 260) + h(i, 1)) % 1;
      const k = floor(t / (420 + h(i) * 260) + h(i, 1));
      const x = h(i, k % 17) * (VIE_L + 30);
      px(g, x - u * 14, u * VIE_H, 1, 8 + h(i, 2) * 7, '#c8dcff', 0.2 + h(i, 3) * 0.22);
    }
    // Les gouttes s'écrasent sur l'asphalte.
    for (let i = 0; i < 26; i++) {
      const k = floor(t / 380 + h(i, 5));
      const u = (t / 380 + h(i, 5)) % 1;
      const y = 150 + h(i, k % 23) * 80;
      const x = h(i, (k % 19) + 30) * VIE_L;
      px(g, x - u * 4, y, 2, 1, '#e6f0ff', (1 - u) * 0.6);
      px(g, x + u * 4, y, 2, 1, '#e6f0ff', (1 - u) * 0.6);
      px(g, x, y - u * 4, 1, 1, '#ffffff', (1 - u) * 0.7);
    }
  };
const BULLES = [['X'], ['XX', 'XX'], ['.XX.', 'XO.X', 'X..X', '.XX.'], ['..XXX..', '.X...X.', 'X.OO..X', 'X.O...X', 'X.....X', '.X...X.', '..XXX..']];
const bulle = (g: Ctx, x: number, y: number, k: number, a: number) =>
  BULLES[k].forEach((l, j) => {
    for (let i = 0; i < l.length; i++) if (l[i] !== '.') px(g, floor(x) + i, floor(y) + j, 1, 1, l[i] === 'O' ? '#ffffff' : '#c8f6ff', a);
  });
const bulles =
  (sources: number[]): Effet =>
  (g, t) => {
    sources.forEach((sx, k) => {
      for (let i = 0; i < 9; i++) {
        const u = (t / (5200 + h(i, k) * 2600) + h(i, k + 5)) % 1;
        bulle(g, sx + sin(u * 11 + i) * (3 + u * 7), 200 - u * 210 - h(k) * 20, floor(h(i, k + 9) * 4), min(1, u * 9) * 0.8);
      }
    });
  };
/** Les poussières prises dans la lumière. */
const poussieres =
  (n: number, c = '#fff2c8', a = 0.6, monte = 14): Effet =>
  (g, t) => {
    for (let i = 0; i < n; i++) {
      const u = (t / (9000 + h(i) * 9000) + h(i, 1)) % 1;
      const s = h(i, 4) > 0.8 ? 2 : 1;
      px(g, h(i, 2) * VIE_L + sin(t / 2600 + i) * 12, h(i, 3) * 200 - u * monte + sin(t / 1900 + i * 3) * 5, s, s, c, sin(u * PI) * a);
    }
  };
const lucioles =
  (n: number, c = '#d8ff8a'): Effet =>
  (g, t) => {
    for (let i = 0; i < n; i++) {
      const x = h(i, 2) * VIE_L + sin(t / 2100 + i * 2) * 26 + sin(t / 870 + i) * 7;
      const y = 70 + h(i, 3) * 110 + cos(t / 1700 + i) * 15;
      const a = max(0, sin(t / 700 + i * 1.7)) ** 1.5;
      halo(g, x, y, 9, c, a * 0.5);
      px(g, x, y, 2, 2, '#ffffff', a);
    }
  };
/** Les lanternes et les lampes respirent. */
const lueurs =
  (c = '#ffb45a', r = 26, force = 0.34, nom = 'lumiere'): Effet =>
  (g, t, p) => {
    g.globalCompositeOperation = 'lighter';
    (p[nom] ?? []).forEach(([x, y, k], i) => {
      const v = 0.78 + 0.13 * sin(t / 310 + i * 2.1) + 0.09 * sin(t / 97 + i * 5);
      halo(g, x / 2, y / 2, r * (0.55 + k) * (0.95 + v * 0.1), c, force * v);
    });
    g.globalCompositeOperation = 'source-over';
  };
/** De la vapeur ou de la fumée qui monte et se défait. */
const vapeur =
  (sources: number[][], c = '#f4fbff', a = 0.2, l = 30): Effet =>
  (g, t) => {
    sources.forEach(([sx, sy], k) => {
      for (let i = 0; i < 6; i++) {
        const u = (t / 6200 + h(i, k) * 0.3 + i / 6) % 1;
        halo(g, sx + sin(u * 4 + i + k) * 9 + u * 10, sy - u * 74, l * (0.4 + u * 0.9), c, sin(u * PI) * a);
      }
    });
  };
/** Des éclats de soleil ou de lune sur l'eau. */
const reflets =
  (y0: number, y1: number, n: number, c = '#ffffff', x0 = 0, x1 = VIE_L): Effet =>
  (g, t) => {
    for (let i = 0; i < n; i++) {
      const v = h(i, 1);
      const y = y0 + (y1 - y0) * v * v;
      const a = max(0, sin(t / (380 + h(i) * 500) + i * 4)) ** 4;
      const l = 2 + v * 7 * a;
      px(g, x0 + h(i, 2) * (x1 - x0) - l / 2 + sin(t / 1500 + i) * 3, y, l, 1, c, a * 0.8);
    }
  };
const COULEURS_FEU = ['#ff6a5a', '#ffd86a', '#7ad0ff', '#ff8ad8', '#9affa0', '#ffffff'];
const artifice: Effet = (g, t) => {
  g.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 4; k++) {
    const d = 3600 + k * 420;
    const n = floor(t / d + h(k));
    const u = (t / d + h(k)) % 1;
    const [cx, cy] = [90 + h(k, n) * 300, 16 + h(k, n + 50) * 34];
    const c = COULEURS_FEU[(n + k) % 6];
    if (u < 0.16) {
      const v = u / 0.16;
      for (let i = 0; i < 6; i++) px(g, cx + sin(i + t / 60), 108 - (108 - cy) * v + i * 4, 1, 3, '#ffe9b0', (1 - i / 6) * 0.9);
      continue;
    }
    const v = (u - 0.16) / 0.5;
    if (v > 1) continue;
    const R = (24 + h(k, n + 9) * 22) * (1 - (1 - v) ** 3);
    halo(g, cx, cy, 60, c, max(0, 0.6 - v * 1.4));
    const br = 26;
    for (let i = 0; i < br * 2; i++) {
      const b = (i / br) * PI * 2 + (i >= br ? 0.12 : 0);
      const r = R * (i >= br ? 0.58 : 1);
      for (let j = 0; j < 4; j++) {
        const q = r * (1 - j * 0.09);
        px(
          g,
          cx + cos(b) * q,
          cy + sin(b) * q + v * v * 15,
          j ? 1 : 2,
          j ? 1 : 2,
          j || v > 0.2 ? c : '#ffffff',
          (1 - v) * (1 - j * 0.22) * (v > 0.6 ? 0.4 + h(i, floor(t / 60)) : 1),
        );
      }
    }
  }
  g.globalCompositeOperation = 'source-over';
};
const filantes =
  (periode = 5200, c = '#ffffff'): Effet =>
  (g, t) => {
    for (let k = 0; k < 2; k++) {
      const n = floor(t / periode + k * 0.47);
      const u = ((t / periode + k * 0.47) % 1) * 7;
      if (u > 1) continue;
      const x = 40 + h(n, k) * 340 + u * 90;
      const y = 6 + h(n, k + 4) * 40 + u * 34;
      for (let i = 0; i < 26; i++) px(g, x - i * 1.7, y - i * 0.64, i < 3 ? 2 : 1, i < 3 ? 2 : 1, c, (1 - i / 26) * sin(u * PI));
    }
  };
const scintille =
  (n: number, y1: number): Effet =>
  (g, t) => {
    for (let i = 0; i < n; i++) {
      const a = max(0, sin(t / (600 + h(i) * 900) + i * 3)) ** 6;
      const [x, y] = [floor(h(i, 1) * VIE_L), floor(h(i, 2) * y1)];
      px(g, x, y, 1, 1, '#ffffff', a);
      if (h(i, 3) > 0.7) {
        px(g, x - 2, y, 5, 1, '#cfe0ff', a * 0.5);
        px(g, x, y - 2, 1, 5, '#cfe0ff', a * 0.5);
      }
    }
  };
const POISSON = ['..XX..X', 'XXXXXX.', 'XOXXXXX', '..XX..X'];
const banc =
  (n: number, y: number, c: string, c2: string, vitesse: number, amp = 9): Effet =>
  (g, t) => {
    const sens = vitesse > 0 ? 1 : -1;
    const base = (t * abs(vitesse)) % (VIE_L + 160);
    for (let i = 0; i < n; i++) {
      const x0 = base - 80 - (i % 6) * 13 - h(i) * 9;
      const x = sens > 0 ? x0 : VIE_L - x0;
      const yy = y + floor(i / 6) * 8 + sin(t / 640 + i * 0.7) * 2 + sin(t / 2100) * amp + h(i, 1) * 5;
      const nage = sin(t / 110 + i) > 0;
      POISSON.forEach((l, b) => {
        for (let a = 0; a < 7; a++)
          if (l[a] !== '.' && !(a === 6 && nage && b !== 1 && b !== 2))
            px(g, x + (sens > 0 ? 6 - a : a), yy + b, 1, 1, l[a] === 'O' ? '#10141c' : b < 2 ? c : c2);
      });
    }
  };
const papillons =
  (n: number, cs: string[]): Effet =>
  (g, t) => {
    for (let i = 0; i < n; i++) {
      const x = h(i, 2) * VIE_L + sin(t / 1700 + i * 2) * 60 + sin(t / 500 + i) * 8;
      const y = 80 + h(i, 3) * 60 + cos(t / 1100 + i) * 22 + sin(t / 230 + i) * 3;
      const a = 1 + floor(abs(sin(t / 80 + i)) * 3);
      px(g, x - a, y - 2, a, 3, cs[i % cs.length]);
      px(g, x + 1, y - 2, a, 3, cs[i % cs.length]);
      px(g, x - a, y + 1, max(1, a - 1), 2, '#ffffff', 0.85);
      px(g, x + 1, y + 1, max(1, a - 1), 2, '#ffffff', 0.85);
      px(g, x, y - 2, 1, 5, '#2a1a14');
    }
  };
const oiseaux =
  (n: number, y: number, c: string, vitesse = 0.012, e = 1): Effet =>
  (g, t) => {
    for (let i = 0; i < n; i++) {
      const x = ((t * vitesse * (0.8 + h(i) * 0.4) + h(i, 1) * 560) % 560) - 40;
      const yy = y + h(i, 2) * 26 + sin(t / 1600 + i) * 5;
      const f = sin(t / (190 + h(i) * 60) + i) * 2 * e;
      for (let k = 1; k <= 4 * e; k++) {
        const d = k < 2 * e ? -f * (k / (2 * e)) : -f + (k - 2 * e) * 0.6;
        px(g, x - k, yy + d, 1, 1, c);
        px(g, x + k, yy + d, 1, 1, c);
      }
      px(g, x - 1, yy, 2, 1, c);
    }
  };
/** L'aurore ondule par-dessus celle du ciel. */
const aurore: Effet = (g, t) => {
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 96; i++) {
    const x = i * 5;
    const y = 26 + sin(i / 11 + t / 3400) * 9 + sin(i / 5 - t / 2300) * 4;
    const a = max(0, 0.1 + 0.12 * sin(i / 6 + t / 1500) + 0.08 * sin(i / 2.3 - t / 900));
    px(g, x, y - 26, 5, 14, '#a05aff', a * 0.5);
    px(g, x, y - 12, 5, 14, '#3ad8c0', a * 0.8);
    px(g, x, y + 2, 5, 12, '#5affa8', a);
    px(g, x, y + 14, 5, 5, '#5affa8', a * 0.4);
  }
  g.globalCompositeOperation = 'source-over';
};
const PIECE = [6, 5, 3, 1, 3, 5];
const pieces: Effet = (g, t) => {
  // Une pièce saute d'un bloc, puis d'un autre.
  for (let k = 0; k < 2; k++) {
    const u = ((t / 2600 + k * 0.5) % 1) * 3.4;
    if (u > 1) continue;
    const l = PIECE[floor(t / 60) % 6];
    const x = k ? 375 : 105;
    const y = 2 + (1 - 4 * u * (1 - u)) * 20 - 6;
    px(g, x - l / 2, y, l, 8, '#ffd23a', 1 - max(0, u - 0.8) * 5);
    if (l > 3) px(g, x - l / 2 + 1, y + 1, 1, 6, '#fff6c0');
  }
};
/** Les enseignes grésillent : un voile de couleur qui saute. */
const enseignes: Effet = (g, t) => {
  g.globalCompositeOperation = 'lighter';
  const cs = ['#ff2a7a', '#2ae0ff', '#ffd02a', '#8a4aff'];
  for (let i = 0; i < 8; i++) {
    const v = 0.5 + 0.5 * sin(t / (420 + i * 90) + i * 2);
    const saute = h(i, floor(t / 90)) > 0.94 ? 0.25 : 1;
    halo(g, i % 2 ? 470 - h(i) * 90 : 10 + h(i) * 90, 24 + h(i, 1) * 40, 52, cs[i % 4], (0.12 + 0.12 * v) * saute);
    halo(g, 60 + h(i, 2) * 360, 188 + h(i, 3) * 40, 44, cs[i % 4], (0.06 + 0.09 * v) * saute);
  }
  g.globalCompositeOperation = 'source-over';
};
const rayons =
  (c: string, a: number, n = 4, pente = -0.5): Effet =>
  (g, t) => {
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = c;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.4) * (VIE_L / n) + sin(t / 5200 + i) * 16;
      const l = 16 + h(i) * 26;
      g.globalAlpha = max(0, a * (0.6 + 0.4 * sin(t / 1900 + i * 2)));
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + l, 0);
      g.lineTo(x + l * 1.5 + pente * 200, 200);
      g.lineTo(x + pente * 200 - l * 0.5, 200);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
  };
const brumes =
  (c: string, y: number, a: number, vitesse = 0.004): Effet =>
  (g, t) => {
    for (let i = 0; i < 8; i++) {
      const x = ((i * 90 + t * vitesse * (0.7 + h(i) * 0.6)) % 720) - 120;
      g.save();
      g.translate(x, y + h(i, 1) * 22);
      g.scale(3, 1);
      halo(g, 0, 0, 26 + h(i, 2) * 12, c, a);
      g.restore();
    }
  };

const SAKURA = ['#ffc0d4', '#ffe4ec', '#ff9fbf'];
const VIES: Record<string, Effet[]> = {
  dojo: [rayons('#ffd9a0', 0.07, 3), poussieres(34, '#fff0c8', 0.7), lueurs('#ffc070', 34, 0.22)],
  chikurin: [rayons('#eaffb0', 0.09, 4), chute(16, ['#8ac04a', '#c8e07a', '#5a9a3a'], { duree: 11000 }), poussieres(20, '#f4ffc0', 0.5)],
  torii: [lueurs('#ff9a4a', 30, 0.34), lucioles(12, '#ffb45a'), chute(12, ['#ff6a3a', '#e8382a', '#ffb040'], { duree: 12000 })],
  yozakura: [lueurs('#ff9a6a', 28, 0.34), chute(44, SAKURA, { vent: 90 })],
  fuji: [brumes('#ffe4dc', 82, 0.16), reflets(96, 122, 26, '#ffd8c8'), oiseaux(5, 30, '#4a3a5a', 0.009), chute(10, SAKURA, { duree: 12000 })],
  yukimi: [lueurs('#ffc070', 30, 0.32), neige(90)],
  kyoushitsu: [rayons('#ffdca0', 0.09, 3, 0.7), poussieres(46, '#fff4d0', 0.8)],
  konbini: [lueurs('#dff4ff', 40, 0.1), poussieres(14, '#ffffff', 0.4)],
  himawari: [papillons(4, ['#ffffff', '#ffe04a', '#8ad0ff']), oiseaux(3, 24, '#5a7a9a', 0.01), poussieres(20, '#fff6c0', 0.6)],
  hamabe: [oiseaux(4, 22, '#ffffff', 0.014, 1.5), reflets(76, 104, 34)],
  onsen: [
    lueurs('#ffb45a', 30, 0.3),
    vapeur([[150, 150], [200, 146], [250, 150], [300, 146], [350, 150]], '#e8fbff', 0.3, 40), // prettier-ignore
    neige(46, 14),
  ],
  matsuri: [artifice, lueurs('#ff8a4a', 20, 0.24), poussieres(16, '#ffb06a', 0.7, 40)],
  eki: [poussieres(20, '#ffe4c0', 0.5), oiseaux(4, 26, '#5a4a6a', 0.011), chute(12, SAKURA, { vent: -120, duree: 7000 })],
  kaitei: [
    rayons('#a8f4ff', 0.08, 5, -0.35),
    banc(14, 96, '#ffd84a', '#ff9a2a', 0.022),
    banc(8, 42, '#d8f4ff', '#7ac0e8', -0.03),
    bulles([96, 214, 372]),
  ],
  dotto: [pieces, poussieres(10, '#ffffff', 0.6)],
  neon: [enseignes, pluie(80)],
  oshiro: [oiseaux(4, 30, '#4a5a6a', 0.01), chute(30, SAKURA, { vent: 80 }), reflets(124, 142, 14)],
  kinkaku: [
    chute(18, ['#ff7a2a', '#e8481a', '#ffb83a'], { duree: 12000 }),
    reflets(118, 150, 26, '#ffe08a', 150, 330),
    poussieres(18, '#ffe8a0', 0.6),
  ],
  umidensha: [
    lueurs('#ffe0a0', 30, 0.4, 'phare'),
    lueurs('#ffb45a', 22, 0.24),
    reflets(112, 200, 40, '#fff0f4'),
    oiseaux(3, 24, '#ffffff', 0.008, 1.5),
  ],
  oorora: [aurore, scintille(26, 60), lueurs('#ffb45a', 30, 0.34), vapeur([[429, 2]], '#dfe8f4', 0.2, 18), neige(40, 10)], // prettier-ignore
  uchuu: [scintille(46, 96), filantes(), poussieres(16, '#cfe0ff', 0.4, 4)],
  tenkuu: [brumes('#ffffff', 196, 0.24, 0.007), rayons('#fff4d0', 0.07, 4), chute(38, SAKURA, { vent: 110 }), oiseaux(4, 34, '#ffffff', 0.012, 1.5)],
  ryuuguu: [
    lueurs('#ffc8f0', 24, 0.3, 'perle'),
    rayons('#c0d8ff', 0.08, 5, -0.35),
    banc(12, 40, '#ff9ac8', '#ffe0f0', 0.024),
    bulles([70, 330, 420]),
    poussieres(26, '#ffe8fa', 0.7, 60),
  ],
};
/** Devant le renard : quelques flocons ou pétales tout près, plus gros. */
const AVANT: Record<string, Effet[]> = {
  yozakura: [chute(7, SAKURA, { taille: 7, duree: 6500, vent: 160, graine: 20 })],
  yukimi: [neige(12, 60, 4)],
  onsen: [vapeur([[120, 236], [360, 236]], '#e8fbff', 0.16, 56), neige(8, 40, 4)], // prettier-ignore
  chikurin: [chute(4, ['#8ac04a', '#c8e07a'], { taille: 7, duree: 7000, graine: 20 })],
  torii: [chute(4, ['#ff6a3a', '#ffb040'], { taille: 7, duree: 7500, graine: 20 })],
  kinkaku: [chute(5, ['#ff7a2a', '#e8481a', '#ffb83a'], { taille: 7, duree: 7500, graine: 20 })],
  oshiro: [chute(5, SAKURA, { taille: 7, duree: 6500, vent: 150, graine: 20 })],
  tenkuu: [chute(7, SAKURA, { taille: 7, duree: 6500, vent: 170, graine: 20 })],
  eki: [chute(3, SAKURA, { taille: 7, duree: 5000, vent: -200, graine: 20 })],
  kaitei: [bulles([30, 452])],
  ryuuguu: [bulles([24, 458])],
  oorora: [neige(10, 40, 4)],
};
const jouer = (liste: Effet[] | undefined, g: Ctx, t: number, p: Points) => {
  for (const f of liste ?? []) f(g, t, p);
  g.globalAlpha = 1;
};
export const animer = (g: Ctx, id: string, t: number, p: Points) => jouer(VIES[id], g, t, p);
export const animerDevant = (g: Ctx, id: string, t: number, p: Points) => jouer(AVANT[id], g, t, p);
export const vit = (id: string) => !!VIES[id];
export const vitDevant = (id: string) => !!AVANT[id];
