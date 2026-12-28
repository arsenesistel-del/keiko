// 景 Les dix-sept décors de la machine, sur la même grille que les autres (160 × 57, le sol à la ligne 36),
// et ce qui bouge dedans : des rectangles recalculés une dizaine de fois par seconde (VIE).

import { melange } from './rendu';

export type R = [x: number, y: number, w: number, h: number, c: string, o?: number];
const [L, H, SOL] = [160, 57, 36];
const { sin, cos, PI, floor, round, abs, max, min, sqrt } = Math;

function graine(n: number) {
  return () => {
    n = (n * 9301 + 49297) % 233280;
    return n / 233280;
  };
}
/** Un dégradé en bandes, de la ligne y0 à y1. */
const bandes = (cs: string[], y0 = 0, y1 = SOL, pas = 3): R[] => {
  const r: R[] = [];
  const n = Math.ceil((y1 - y0) / pas);
  for (let i = 0; i < n; i++) {
    const u = (i / max(1, n - 1)) * (cs.length - 1);
    const k = min(cs.length - 2, floor(u));
    r.push([0, y0 + i * pas, L, min(pas, y1 - y0 - i * pas), melange(cs[k], cs[k + 1], u - k)]);
  }
  return r;
};
const rond = (cx: number, cy: number, ray: number, c: string, o?: number): R[] => {
  const r: R[] = [];
  for (let j = -floor(ray); j <= ray; j++) {
    const l = floor(sqrt(max(0, ray * ray - j * j)));
    r.push([cx - l, cy + j, l * 2 + 1, 1, c, o]);
  }
  return r;
};
/** Une crête de collines : une colonne à la fois. */
const crete = (f: (x: number) => number, bas: number, c: string, o?: number): R[] => {
  const r: R[] = [];
  let [x0, y0] = [0, round(f(0))];
  for (let x = 1; x <= L; x++) {
    const y = x < L ? round(f(x)) : NaN;
    if (y === y0) continue;
    r.push([x0, y0, x - x0, bas - y0, c, o]);
    [x0, y0] = [x, y];
  }
  return r;
};
const nuage = (x: number, y: number, l: number, c: string, o = 1): R[] => [
  [x, y, l, 2, c, o],
  [x + l * 0.15, y - 2, l * 0.55, 2, c, o],
  [x + l * 0.3, y - 4, l * 0.26, 2, c, o],
  [x - 2, y + 2, l + 5, 1, c, o * 0.7],
];

export const SCENES: Record<string, () => R[]> = {
  kyoushitsu() {
    const r: R[] = [
      [0, 0, L, SOL, '#f3e6c8'],
      [0, 0, L, 2, '#c8b48a'],
    ];
    // Le tableau, la craie, l'horloge.
    r.push(
      [46, 5, 68, 23, '#8a5a34'],
      [48, 7, 64, 19, '#2f6a52'],
      [48, 7, 64, 1, '#24543f'],
      [48, 27, 64, 2, '#a8743e'],
      [54, 26, 5, 1, '#ffffff'],
      [62, 26, 3, 1, '#ffd36a'],
    );
    // 本日, à la craie.
    r.push(
      [53, 11, 7, 1, '#dff0e4'],
      [56, 9, 1, 10, '#dff0e4'],
      [55, 12, 1, 1, '#dff0e4'],
      [54, 13, 1, 1, '#dff0e4'],
      [53, 14, 1, 2, '#dff0e4'],
      [57, 12, 1, 1, '#dff0e4'],
      [58, 13, 1, 1, '#dff0e4'],
      [59, 14, 1, 2, '#dff0e4'],
      [55, 16, 3, 1, '#dff0e4'],
    );
    r.push([64, 10, 5, 1, '#dff0e4'], [64, 10, 1, 8, '#dff0e4'], [68, 10, 1, 8, '#dff0e4'], [64, 14, 5, 1, '#dff0e4'], [64, 18, 5, 1, '#dff0e4']);
    r.push([96, 12, 12, 1, '#ffd36a', 0.8], [96, 16, 9, 1, '#dff0e4', 0.8], [96, 20, 11, 1, '#ffb7c9', 0.8]);
    r.push(...rond(122, 10, 4, '#ffffff'), [122, 7, 1, 4, '#2b2420'], [122, 10, 3, 1, '#2b2420']);
    // Les fenêtres, le ciel et un cerisier derrière.
    for (const x of [2, 22])
      r.push(
        [x, 5, 18, 24, '#ffffff'],
        [x + 1, 6, 16, 22, '#9fd4f4'],
        [x + 1, 19, 16, 9, '#ffc4d4'],
        [x + 3, 16, 9, 5, '#ffb0c8'],
        [x + 9, 6, 1, 22, '#ffffff'],
        [x, 15, 18, 1, '#ffffff'],
      );
    r.push(
      [136, 6, 22, 30, '#c89a62'],
      [138, 8, 18, 28, '#d8ac74'],
      [140, 11, 6, 9, '#bfe4f6'],
      [148, 11, 6, 9, '#bfe4f6'],
      [153, 24, 2, 3, '#6a4a2a'],
    );
    for (let y = SOL; y < H; y += 3) r.push([0, y, L, 3, (y / 3) % 2 ? '#c8965a' : '#bd8b50'], [0, y, L, 1, '#d8a86c']);
    // Deux pupitres au premier plan, de chaque côté.
    for (const x of [8, 126])
      r.push(
        [x, 41, 26, 3, '#e0b67c'],
        [x, 44, 26, 2, '#a87a44'],
        [x + 2, 46, 2, 11, '#7d8596'],
        [x + 22, 46, 2, 11, '#7d8596'],
        [x + 5, 39, 9, 2, '#f8f4e8'],
        [x + 16, 40, 6, 1, '#4a8ad0'],
      );
    r.push([20, SOL, 30, 14, '#fff6d0', 0.22]);
    return r;
  },
  konbini() {
    const r: R[] = [...bandes(['#0e1430', '#1c2450', '#2c3468'])];
    const g = graine(5);
    for (let i = 0; i < 26; i++) r.push([floor(g() * L), floor(g() * 10), 1, 1, '#ffffff', 0.3 + g() * 0.5]);
    for (const [x, h, l] of [
      [0, 22, 16],
      [142, 26, 18],
      [126, 16, 14],
    ]) {
      r.push([x, SOL - h, l, h, '#161c3a']);
      for (let i = 0; i < 9; i++) r.push([x + 2 + floor(g() * (l - 4)), SOL - h + 3 + floor(g() * (h - 8)), 2, 2, '#ffd98a', 0.8]);
    }
    // L'enseigne aux trois bandes, la vitrine blanche, les rayons.
    r.push(
      [20, 8, 104, 28, '#e8f0f4'],
      [20, 8, 104, 2, '#ffffff'],
      [20, 10, 104, 2, '#e8502a'],
      [20, 12, 104, 2, '#2f9a5a'],
      [20, 14, 104, 2, '#2f6ad0'],
      [58, 6, 28, 9, '#ffffff'],
      [60, 8, 5, 5, '#e8502a'],
      [67, 8, 5, 5, '#2f9a5a'],
      [74, 8, 5, 5, '#2f6ad0'],
      [81, 8, 3, 5, '#e8502a'],
    );
    r.push([23, 17, 98, 19, '#f8fff4'], [23, 17, 98, 3, '#ffffff']);
    for (let x = 25; x < 62; x += 3)
      for (const y of [22, 27, 32]) r.push([x, y, 2, 3, ['#ff7a5a', '#ffd34a', '#5fc09a', '#5a9bf5', '#e88ac0'][floor(g() * 5)]]);
    for (const y of [25, 30, 35]) r.push([24, y, 38, 1, '#b8c4c8']);
    for (let x = 94; x < 119; x += 4) for (const y of [20, 26]) r.push([x, y, 3, 5, ['#8ad0f0', '#ffb84a', '#f06a7a', '#a8e07a'][floor(g() * 4)]]);
    r.push(
      [92, 19, 28, 1, '#7d8a90'],
      [92, 25, 28, 1, '#7d8a90'],
      [92, 31, 28, 1, '#7d8a90'],
      [66, 18, 12, 18, '#cfe8ee'],
      [79, 18, 12, 18, '#cfe8ee'],
      [78, 18, 1, 18, '#7d8a90'],
    );
    for (let y = SOL; y < H; y += 2) r.push([0, y, L, 2, y % 4 ? '#3a4058' : '#343a52']);
    r.push([16, SOL, 112, 5, '#d8f0ec', 0.34], [8, SOL + 5, 128, 6, '#d8f0ec', 0.16], [0, SOL, L, 1, '#6a7290']);
    r.push([130, 24, 8, 12, '#d8322a'], [131, 25, 6, 6, '#e8f4ff'], [132, 26, 1, 3, '#e8502a'], [134, 26, 1, 3, '#2f9a5a']);
    return r;
  },
  himawari() {
    const r: R[] = [
      ...bandes(['#3f9ae8', '#8fcdf6', '#dff2fa'], 0, 24),
      ...nuage(16, 13, 30, '#ffffff'),
      ...nuage(104, 9, 38, '#ffffff'),
      [96, 11, 52, 4, '#ffffff'],
      ...crete((x) => 21 - sin(x / 22) * 2.4, 30, '#5f9a5a'),
    ];
    const g = graine(9);
    r.push([0, 26, L, H - 26, '#4f8a34']);
    // Du plus loin au plus près : des points, des ronds, puis de vraies fleurs.
    for (let i = 0; i < 150; i++) r.push([floor(g() * L), 25 + floor(g() * 5), 2, 1, g() < 0.6 ? '#ffd23a' : '#e8a820']);
    for (let i = 0; i < 46; i++) {
      const [x, y] = [floor(g() * L), 29 + floor(g() * 5)];
      r.push([x - 1, y, 5, 3, '#ffc82a'], [x, y - 1, 3, 5, '#ffc82a'], [x, y, 3, 3, '#6a3a14']);
    }
    for (let y = SOL; y < H; y++) r.push([0, y, L, 1, y % 3 ? '#a8804a' : '#9a7440']);
    r.push([0, SOL, L, 1, '#c89a5a']);
    for (const [x, y] of [
      [6, 40],
      [22, 46],
      [138, 41],
      [153, 47],
      [38, 53],
      [122, 53],
      [0, 53],
      [104, 56],
    ]) {
      r.push([x, y + 3, 2, H - y, '#3f7a2a'], [x - 4, y + 9, 5, 2, '#4f9a34']);
      for (let a = 0; a < 8; a++)
        r.push([x - 1 + round(cos((a * PI) / 4) * 5), y - 1 + round(sin((a * PI) / 4) * 5), 3, 3, a % 2 ? '#ffd23a' : '#ffb81a']);
      r.push(...rond(x, y, 3, '#5a3010'), [x - 1, y - 1, 1, 1, '#8a5a24'], [x + 1, y + 1, 1, 1, '#8a5a24']);
    }
    return r;
  },
  hamabe() {
    const r: R[] = [...bandes(['#4ab0ec', '#a8e0f4'], 0, 20), ...nuage(110, 12, 34, '#ffffff'), ...rond(28, 8, 4, '#fff6c0')];
    r.push([0, 20, L, 12, '#2f8ad0'], [0, 24, L, 8, '#3fa8dc'], [0, 29, L, 3, '#6fd0e4']);
    r.push(...crete((x) => (x < 34 ? 16 + (x / 34) ** 2 * 5 : 99), 21, '#4a7a5a'));
    r.push([0, 32, L, H - 32, '#f0d8a0']);
    const g = graine(2);
    for (let i = 0; i < 90; i++) r.push([floor(g() * L), 36 + floor(g() * 21), 2, 1, g() < 0.5 ? '#e0c284' : '#fbe8b8']);
    // Le parasol, la pastèque, une bouée.
    r.push(
      [132, 14, 1, 26, '#fffaf0'],
      [118, 18, 29, 3, '#e8402a'],
      [121, 15, 23, 3, '#ffffff'],
      [125, 12, 15, 3, '#e8402a'],
      [130, 10, 5, 2, '#ffffff'],
      [118, 21, 5, 2, '#ffffff'],
      [129, 21, 6, 2, '#ffffff'],
      [141, 21, 6, 2, '#ffffff'],
    );
    r.push(
      ...rond(20, 43, 6, '#3f8a3a'),
      [17, 37, 1, 13, '#1c4a26'],
      [21, 37, 1, 13, '#1c4a26'],
      [25, 39, 1, 9, '#1c4a26'],
      [122, 40, 22, 3, '#5a9bf5'],
      [122, 43, 22, 2, '#ffffff'],
    );
    return r;
  },
  onsen() {
    const r: R[] = [...bandes(['#2a2450', '#6a4a80', '#e08a7a'], 0, 26)];
    r.push(
      ...crete((x) => 10 + abs(x - 52) * 0.42, 28, '#5a4a78'),
      ...crete((x) => 14 + abs(x - 122) * 0.36, 28, '#463a64'),
      [46, 11, 13, 2, '#f0e8ff'],
      [49, 10, 7, 1, '#f0e8ff'],
    );
    // L'auberge éclairée, la palissade de bambou.
    r.push([100, 13, 44, 3, '#2a1a24'], [104, 16, 36, 10, '#5a3a2a']);
    for (let x = 107; x < 138; x += 8) r.push([x, 18, 5, 5, '#ffd98a']);
    for (let x = 0; x < L; x += 4) r.push([x, 25, 3, 10, x % 8 ? '#b89a5a' : '#a8884a'], [x + 3, 25, 1, 10, '#6a5430']);
    r.push([0, 28, L, 1, '#6a5430']);
    r.push([0, 34, L, H - 34, '#5a5a68']);
    const g = graine(8);
    for (let i = 0; i < 60; i++) r.push([floor(g() * L), 35 + floor(g() * 22), 4, 2, g() < 0.5 ? '#6a6a7a' : '#4a4a58']);
    // Deux bassins, de chaque côté du chemin où il se tient.
    for (const [x, l] of [
      [0, 52],
      [108, 52],
    ] as const) {
      r.push([x, 41, l, 14, '#8a8694'], [x + 2, 42, l - 4, 12, '#5fb8c0'], [x + 2, 42, l - 4, 2, '#a8e4e4']);
      for (let i = 0; i < l; i += 7)
        r.push([x + i, 39 + (i % 3), 6, 4, i % 2 ? '#9a96a6' : '#787484'], [x + i + 2, 53, 6, 4, i % 2 ? '#8a8694' : '#6e6a7a']);
    }
    r.push([140, 45, 8, 3, '#ffffff'], [141, 44, 6, 1, '#ffffff'], [20, 47, 7, 5, '#d8a85c'], [20, 47, 7, 1, '#f0c880']);
    return r;
  },
  matsuri() {
    const r: R[] = [...bandes(['#0c1030', '#1c1c4c', '#40305c'])];
    const g = graine(4);
    for (let i = 0; i < 24; i++) r.push([floor(g() * L), floor(g() * 16), 1, 1, '#ffffff', 0.35 + g() * 0.5]);
    for (const [x, c, d] of [
      [2, '#e0402a', '#ffffff'],
      [118, '#2f7ad0', '#ffffff'],
    ] as const) {
      r.push([x + 2, 20, 36, 16, '#5a3a24'], [x + 4, 21, 32, 9, '#ffdf9a'], [x, 30, 40, 6, '#8a5a30'], [x, 30, 40, 1, '#c8945a']);
      for (let i = 0; i < 10; i++) r.push([x + i * 4, 14, 4, 6, i % 2 ? c : d], [x + i * 4, 20, 4, 2, i % 2 ? c : d, 0.85]);
    }
    // 金魚 à gauche, りんご飴 à droite.
    r.push([8, 26, 28, 4, '#8fd4f0'], [12, 27, 3, 1, '#ff5a3a'], [20, 28, 3, 1, '#ff5a3a'], [29, 27, 3, 1, '#ff5a3a']);
    for (let i = 0; i < 7; i++) r.push([124 + i * 4, 25, 3, 3, '#e0202a'], [125 + i * 4, 28, 1, 2, '#f0d8a0'], [124 + i * 4, 25, 1, 1, '#ffb0a0']);
    for (let x = 0; x < L; x++) r.push([x, 10 + round(sin((x / L) * PI * 4) * 1.4 + 1), 1, 1, '#1a1020']);
    for (let y = SOL; y < H; y += 2) r.push([0, y, L, 2, y % 4 ? '#4a3a40' : '#43343a']);
    r.push([0, SOL, L, 1, '#6a545a'], [0, SOL, 46, 8, '#ffcf7a', 0.14], [114, SOL, 46, 8, '#ffcf7a', 0.14]);
    return r;
  },
  eki() {
    const r: R[] = [...bandes(['#8fc8ee', '#d8eef8'], 0, 22)];
    for (const [x, h, l, c] of [
      [4, 16, 18, '#a8bccc'],
      [24, 11, 14, '#98aebf'],
      [120, 14, 16, '#a8bccc'],
      [138, 19, 18, '#98aebf'],
      [90, 9, 22, '#b4c6d4'],
    ] as const) {
      r.push([x, 24 - h, l, h, c]);
      for (let i = 2; i < h - 2; i += 3) r.push([x + 2, 24 - h + i, l - 4, 1, '#dceaf2']);
    }
    r.push([0, 24, L, 7, '#8a8478'], [0, 25, L, 1, '#c8c4ba'], [0, 29, L, 1, '#c8c4ba']);
    // L'auvent, le panneau de la gare, l'horloge.
    r.push([0, 0, L, 3, '#5a6470'], [0, 3, L, 1, '#3a424c'], [30, 3, 2, 33, '#6a7480'], [128, 3, 2, 33, '#6a7480']);
    r.push(
      [58, 5, 44, 11, '#ffffff'],
      [58, 12, 44, 2, '#2f9a5a'],
      [72, 7, 3, 4, '#2b2420'],
      [77, 7, 3, 4, '#2b2420'],
      [82, 7, 3, 4, '#2b2420'],
      [62, 15, 10, 1, '#9aa4ae'],
      [88, 15, 10, 1, '#9aa4ae'],
    );
    for (let y = 31; y < H; y += 2) r.push([0, y, L, 2, '#c8c4bc']);
    r.push([0, 31, L, 1, '#ffffff'], [0, 33, L, 2, '#f0c020']);
    for (let x = 0; x < L; x += 3) r.push([x, 33, 1, 2, '#c89a10']);
    for (let x = 0; x < L; x += 16) r.push([x, 36, 1, 21, '#b4b0a6']);
    for (let y = 42; y < H; y += 7) r.push([0, y, L, 1, '#b4b0a6']);
    // Le distributeur et le banc.
    r.push(
      [136, 22, 14, 20, '#d8322a'],
      [138, 24, 10, 8, '#f4f8ff'],
      [139, 25, 2, 3, '#5a9bf5'],
      [142, 25, 2, 3, '#ffb84a'],
      [145, 25, 2, 3, '#5fc09a'],
      [139, 29, 2, 2, '#e8502a'],
      [142, 29, 2, 2, '#2f6ad0'],
      [138, 36, 10, 3, '#5a1414'],
    );
    r.push([6, 36, 22, 2, '#3f7ac0'], [6, 31, 22, 2, '#3f7ac0'], [8, 38, 1, 5, '#4a5460'], [25, 38, 1, 5, '#4a5460']);
    return r;
  },
  kaitei() {
    const r: R[] = [...bandes(['#5ad0e4', '#2f94c8', '#1c5a9a', '#143a70'], 0, 40, 4)];
    for (let i = 0; i < 5; i++) for (let y = 0; y < 34; y += 2) r.push([18 + i * 32 - y * 0.5, y, 7 + y * 0.12, 2, '#e0ffff', 0.1]);
    // 竜宮城, au loin.
    r.push(
      [98, 26, 34, 10, '#2f6a9a'],
      [94, 24, 42, 2, '#3f8ab4'],
      [104, 18, 22, 6, '#2f6a9a'],
      [100, 16, 30, 2, '#3f8ab4'],
      [110, 11, 10, 5, '#2f6a9a'],
      [107, 9, 16, 2, '#3f8ab4'],
      [113, 28, 5, 8, '#ffe08a', 0.55],
      [108, 20, 3, 3, '#ffe08a', 0.5],
      [118, 20, 3, 3, '#ffe08a', 0.5],
    );
    r.push(...crete((x) => 34 + sin(x / 17) * 1.4, H, '#e0cfa0'), ...crete((x) => 42 + sin(x / 11 + 2) * 1.6, H, '#d0ba86'));
    const corail = (x: number, y: number, c: string, d: string) =>
      r.push(
        [x, y - 12, 3, 12, c],
        [x - 5, y - 9, 2, 5, c],
        [x - 5, y - 5, 5, 2, c],
        [x + 3, y - 7, 4, 2, c],
        [x + 6, y - 13, 2, 7, c],
        [x, y - 12, 1, 12, d],
        [x + 6, y - 13, 1, 7, d],
      );
    corail(12, 42, '#ff6a7a', '#ffb0b8');
    corail(30, 40, '#ffa03a', '#ffd090');
    corail(146, 43, '#c86ae0', '#ecc0fa');
    corail(58, 38, '#ff8ab0', '#ffd0e0');
    r.push(...rond(134, 46, 4, '#8a7a94'), ...rond(140, 47, 3, '#746580'), ...rond(22, 48, 3, '#8a7a94'));
    return r;
  },
  dotto() {
    const r: R[] = [[0, 0, L, SOL, '#6a9aff']];
    for (const [x, y] of [
      [14, 10],
      [96, 6],
      [134, 14],
    ])
      r.push([x + 3, y, 10, 3, '#ffffff'], [x, y + 3, 16, 4, '#ffffff'], [x + 2, y + 7, 12, 1, '#bcd4ff']);
    // La colline, le buisson, le château du bout du monde.
    r.push([24, 30, 28, 6, '#3fb84a'], [28, 26, 20, 4, '#3fb84a'], [33, 23, 10, 3, '#3fb84a'], [36, 27, 2, 3, '#1c7a2a'], [41, 30, 2, 3, '#1c7a2a']);
    r.push([116, 20, 26, 16, '#c8643a'], [112, 26, 34, 10, '#c8643a'], [124, 28, 9, 8, '#1a0c08'], [126, 26, 5, 2, '#1a0c08']);
    for (let x = 112; x < 146; x += 6) r.push([x, 23, 4, 3, '#c8643a']);
    for (let x = 116; x < 142; x += 6) r.push([x, 17, 4, 3, '#c8643a']);
    for (let y = 21; y < 36; y += 3)
      for (let x = 112 + (y % 2) * 3; x < 146; x += 6) if (y > 26 || (x > 116 && x < 140)) r.push([x, y, 1, 2, '#7a2f14']);
    // Les blocs, le tuyau.
    for (const [x, q] of [
      [62, 0],
      [70, 1],
      [78, 0],
      [86, 1],
      [94, 0],
    ]) {
      r.push([x, 9, 8, 8, q ? '#ffb43a' : '#c8643a'], [x, 9, 8, 1, q ? '#fff0b0' : '#f0a47a'], [x, 16, 8, 1, '#5a2410'], [x + 7, 9, 1, 8, '#5a2410']);
      if (q) r.push([x + 1, 11, 1, 3, '#7a3a08'], [x + 5, 11, 1, 3, '#7a3a08'], [x + 2, 12, 3, 3, '#7a3a08'], [x + 3, 15, 1, 1, '#7a3a08']);
      else r.push([x, 12, 7, 1, '#5a2410'], [x + 3, 9, 1, 3, '#5a2410']);
    }
    r.push([4, 24, 14, 12, '#2fa83a'], [2, 20, 18, 4, '#2fa83a'], [4, 20, 2, 16, '#a8f08a'], [15, 24, 2, 12, '#1c6a24'], [2, 23, 18, 1, '#1c6a24']);
    for (let y = SOL; y < H; y += 8)
      for (let x = 0; x < L; x += 8)
        r.push(
          [x, y, 8, 8, '#c8743a'],
          [x, y, 7, 1, '#ffc8a0'],
          [x, y, 1, 7, '#ffc8a0'],
          [x + 7, y, 1, 8, '#5a2410'],
          [x, y + 7, 8, 1, '#5a2410'],
          [x + 4, y + 3, 1, 4, '#5a2410'],
        );
    return r;
  },
  neon() {
    const r: R[] = [...bandes(['#0a0a20', '#1a1238', '#3a1c50'])];
    const g = graine(6);
    const tours: [number, number, number, string][] = [
      [0, 30, 22, '#141230'],
      [20, 24, 16, '#1c1840'],
      [40, 32, 16, '#100e28'],
      [104, 32, 16, '#100e28'],
      [122, 26, 18, '#1c1840'],
      [138, 34, 22, '#141230'],
    ];
    for (const [x, h, l, c] of tours) {
      r.push([x, SOL - h, l, h, c]);
      for (let i = 0; i < h * 0.7; i++)
        r.push([x + 1 + floor(g() * (l - 2)), SOL - h + 2 + floor(g() * (h - 4)), 1, 1, g() < 0.6 ? '#ffd98a' : '#8fd8ff', 0.75]);
    }
    // Au fond de la rue, la tour.
    r.push(
      [79, 8, 2, 28, '#e8502a'],
      [77, 18, 6, 1, '#ff8a5a'],
      [76, 24, 8, 12, '#e8502a', 0.75],
      [78, 28, 4, 8, '#1a1238'],
      [78, 14, 4, 2, '#ffd0b0'],
    );
    for (let y = SOL; y < H; y += 2) r.push([0, y, L, 2, y % 4 ? '#1c1a34' : '#18162e']);
    for (let i = 0; i < 7; i++) r.push([64 + i * 5, 40, 3, 14, '#d8d8f0', 0.12]);
    return r;
  },
  oshiro() {
    const r: R[] = [...bandes(['#5aa8ea', '#bfe2f6', '#fbe8d8'], 0, 30), ...nuage(8, 12, 34, '#ffffff', 0.95), ...nuage(122, 18, 30, '#ffffff', 0.9)];
    r.push(...crete((x) => 24 - sin(x / 26 + 1) * 3, 34, '#7fa8a0'));
    // Les murs de pierre en pente, puis trois étages blancs aux toits relevés.
    for (let y = 26; y < SOL; y++) r.push([54 - (y - 26) * 0.8, y, 52 + (y - 26) * 1.6, 1, y % 3 ? '#8f8a80' : '#7a756c']);
    const etage = (y: number, l: number, h: number) => {
      const x = 80 - l / 2;
      r.push([x, y, l, h, '#fbf8f0'], [x, y + h - 1, l, 1, '#d8d2c4']);
      for (let i = 3; i < l - 3; i += 6) r.push([x + i, y + 2, 2, 3, '#4a5058']);
      r.push(
        [x - 4, y - 2, l + 8, 2, '#4a5868'],
        [x - 5, y - 3, 3, 1, '#4a5868'],
        [x + l + 2, y - 3, 3, 1, '#4a5868'],
        [x - 2, y - 3, l + 4, 1, '#5f7084'],
      );
    };
    etage(19, 44, 7);
    etage(11, 32, 6);
    etage(4, 20, 5);
    r.push([74, 0, 12, 1, '#5f7084'], [72, -1, 2, 2, '#ffcf4a'], [86, -1, 2, 2, '#ffcf4a'], [77, 14, 6, 3, '#4a5868']);
    for (let y = SOL; y < H; y += 2) r.push([0, y, L, 2, y % 4 ? '#c8b890' : '#bcac84']);
    r.push([0, 33, L, 3, '#5f8a4a'], [0, SOL, L, 1, '#8aaa5a']);
    // Les pins, de chaque côté.
    for (const [x, s] of [
      [14, 1],
      [146, -1],
    ])
      r.push(
        [x, 20, 3, 18, '#5a3a24'],
        [x + s * 3, 26, 4, 2, '#5a3a24'],
        [x - 9, 16, 20, 4, '#2f6a3a'],
        [x - 6, 13, 13, 3, '#3f7f48'],
        [x - 12, 22, 14, 3, '#2f6a3a'],
        [x + 2, 24, 14, 3, '#2f6a3a'],
        [x - 8, 16, 16, 1, '#5a9a58'],
      );
    return r;
  },
  kinkaku() {
    const r: R[] = [
      ...bandes(['#8fd0f0', '#e8f6fa'], 0, 20),
      ...crete((x) => 14 - sin(x / 31) * 3 - sin(x / 9) * 1.2, 30, '#3f7a4a'),
      ...crete((x) => 19 - sin(x / 19 + 2) * 2.4 - sin(x / 5) * 0.8, 30, '#2f6238'),
    ];
    r.push([0, 28, L, 8, '#3a7a86']);
    const g = graine(3);
    const pavillon: R[] = [
      [66, 22, 30, 6, '#6a4a2a'],
      [68, 23, 26, 4, '#fff6e0'],
      [72, 22, 1, 6, '#6a4a2a'],
      [80, 22, 1, 6, '#6a4a2a'],
      [88, 22, 1, 6, '#6a4a2a'],
      [61, 20, 40, 2, '#8a5a24'],
      [66, 14, 30, 6, '#ffcf3a'],
      [66, 17, 30, 1, '#c8901a'],
      [70, 14, 5, 5, '#e0a820'],
      [87, 14, 5, 5, '#e0a820'],
      [61, 12, 40, 2, '#a8701a'],
      [59, 11, 4, 1, '#a8701a'],
      [99, 11, 4, 1, '#a8701a'],
      [72, 7, 18, 5, '#ffd95a'],
      [77, 8, 8, 4, '#c8901a'],
      [68, 5, 26, 2, '#a8701a'],
      [73, 3, 16, 2, '#8a5a24'],
      [80, -1, 2, 4, '#ffe88a'],
    ];
    r.push(...pavillon, [58, 28, 46, 1, '#a89a84']);
    // Son double, dans l'eau.
    for (const [x, y, w, h, c] of pavillon) if (y > 12) r.push([x, 28 + (28 - y - h) * 0.6 + 1, w, h * 0.6, c, 0.42]);
    for (let i = 0; i < 34; i++) r.push([floor(g() * L), 29 + floor(g() * 7), 5, 1, '#a8dce0', 0.4]);
    r.push(
      [18, 28, 16, 2, '#5a7a4a'],
      [22, 24, 2, 4, '#5a3a24'],
      [16, 21, 14, 3, '#2f6a3a'],
      [128, 29, 18, 2, '#5a7a4a'],
      [136, 24, 2, 5, '#5a3a24'],
      [130, 21, 15, 3, '#2f6a3a'],
    );
    for (let y = SOL; y < H; y += 2) r.push([0, y, L, 2, y % 4 ? '#6a8a4a' : '#5f7f42']);
    r.push([0, SOL, L, 1, '#a8a08a']);
    for (let i = 0; i < 40; i++) r.push([floor(g() * L), 38 + floor(g() * 19), 2, 1, '#8aaa5a']);
    return r;
  },
  umidensha() {
    const r: R[] = [
      ...bandes(['#4a6ac0', '#a88ad0', '#ffb4a8', '#ffe0b8'], 0, 26, 2),
      ...rond(116, 20, 6, '#fff2d0'),
      ...rond(116, 20, 8, '#fff2d0', 0.25),
    ];
    r.push(...nuage(18, 12, 36, '#ffd8d8', 0.8), ...nuage(66, 7, 26, '#ffe8e0', 0.6));
    r.push(...bandes(['#f0b8b8', '#9a94d0', '#5a72b8', '#3f5aa0'], 26, H, 3));
    r.push([0, 26, L, 1, '#fff2e0', 0.7]);
    for (let y = 27; y < H; y += 2) r.push([116 - 4 - (y % 5), y, 9 + (y % 4), 1, '#fff2d0', 0.5]);
    // Les poteaux, et les rails juste sous l'eau.
    for (const x of [10, 50, 98, 138]) r.push([x, 8, 1, 20, '#3a3a5a'], [x - 3, 10, 7, 1, '#3a3a5a']);
    for (let x = 0; x < L; x++) if (x % 40 < 39) r.push([x, 10 + round(sin(((x % 44) / 44) * PI) * 2), 1, 1, '#3a3a5a', 0.7]);
    r.push([0, 29, L, 1, '#6a5a7a', 0.7], [0, 32, L, 1, '#6a5a7a', 0.8]);
    for (let x = 0; x < L; x += 5) r.push([x, 29, 2, 4, '#5a4a6a', 0.45]);
    // Le quai de bois où il attend.
    r.push([34, SOL, 92, 9, '#8a6a4a']);
    for (let x = 34; x < 126; x += 7) r.push([x, SOL, 1, 9, '#5a4230']);
    r.push(
      [34, SOL, 92, 1, '#c8a070'],
      [34, 45, 92, 1, '#4a3424'],
      [40, 46, 3, 11, '#5a4230'],
      [117, 46, 3, 11, '#5a4230'],
      [120, 24, 2, 12, '#5a4230'],
      [114, 21, 14, 5, '#fff6e6'],
      [116, 23, 10, 1, '#4a4a6a'],
    );
    return r;
  },
  oorora() {
    const r: R[] = [...bandes(['#060a20', '#0c1838', '#163050'])];
    const g = graine(13);
    for (let i = 0; i < 60; i++) r.push([floor(g() * L), floor(g() * 26), 1, 1, '#ffffff', 0.3 + g() * 0.6]);
    r.push(...crete((x) => 27 - sin(x / 24) * 3 - sin(x / 9 + 1), SOL, '#1c3450'));
    const sapin = (x: number, y: number, h: number) => {
      for (let j = 0; j < h; j++) {
        const l = 1 + floor(((j % 5) + j * 0.32) * 0.9);
        r.push([x - l, y - h + j, l * 2 + 1, 1, j % 5 === 0 ? '#dcecf8' : '#12283a']);
      }
      r.push([x, y, 1, 2, '#0c1820']);
    };
    for (const [x, y, h] of [
      [8, 35, 20],
      [22, 36, 15],
      [36, 35, 11],
      [126, 35, 13],
      [140, 36, 18],
      [153, 35, 22],
    ])
      sapin(x, y, h);
    // La cabane rouge, une fenêtre allumée.
    r.push(
      [52, 28, 16, 8, '#a8322a'],
      [50, 25, 20, 3, '#f4f8ff'],
      [53, 23, 14, 2, '#f4f8ff'],
      [55, 30, 4, 4, '#ffd98a'],
      [62, 30, 4, 6, '#5a1c18'],
      [64, 20, 2, 4, '#5a5a6a'],
    );
    for (let y = SOL; y < H; y++) r.push([0, y, L, 1, y % 3 ? '#cfe0f4' : '#c0d4ec']);
    r.push([0, SOL, L, 1, '#ffffff'], [54, SOL, 8, 3, '#ffd98a', 0.4]);
    return r;
  },
  uchuu() {
    const r: R[] = [[0, 0, L, H, '#05040f']];
    const g = graine(21);
    for (let i = 0; i < 120; i++) r.push([floor(g() * L), floor(g() * 36), 1, 1, ['#ffffff', '#b8c8ff', '#ffe8c0'][floor(g() * 3)], 0.3 + g() * 0.7]);
    for (let i = 0; i < 60; i++) r.push([floor(g() * 70), floor(8 + g() * 16 - i * 0.02), 5, 2, ['#5a2a8a', '#2a4a9a', '#8a2a7a'][i % 3], 0.13]);
    // La Terre qui se lève.
    r.push(...rond(118, 15, 12, '#2f7ae0'), ...rond(118, 15, 13, '#8fd0ff', 0.2));
    for (const [x, y, w, h] of [
      [111, 7, 9, 4],
      [109, 11, 6, 5],
      [119, 13, 8, 5],
      [122, 18, 5, 4],
      [113, 21, 6, 3],
    ])
      r.push([x, y, w, h, '#4fb06a']);
    r.push([108, 10, 12, 1, '#ffffff', 0.85], [114, 17, 14, 1, '#ffffff', 0.85], [112, 24, 9, 1, '#ffffff', 0.8]);
    for (let j = -12; j <= 12; j++) {
      const l = floor(sqrt(144 - j * j));
      r.push([118 - l, 15 + j, max(1, floor(l * 0.55)), 1, '#05102a', 0.5]);
    }
    r.push(...rond(20, 10, 5, '#e0a85a'), [11, 10, 19, 1, '#f4dcaa'], [13, 11, 15, 1, '#a87438']);
    // Le sol de la Lune, ses cratères, un drapeau.
    r.push(...crete((x) => 33 + sin(x / 19) * 1.3, H, '#a8a8b4'), ...crete((x) => 40 + sin(x / 13 + 2) * 1.4, H, '#9494a2'));
    for (const [x, y, l] of [
      [14, 40, 18],
      [122, 44, 22],
      [48, 51, 16],
      [98, 38, 10],
      [146, 37, 9],
    ])
      r.push([x, y, l, 3, '#74747f'], [x + 1, y + 3, l - 2, 1, '#c8c8d4'], [x + 2, y - 1, l - 4, 1, '#666672']);
    r.push([40, 20, 1, 16, '#e8e8f0'], [41, 20, 11, 7, '#ffffff'], ...rond(46, 23, 2, '#d8202a'));
    return r;
  },
  tenkuu() {
    const r: R[] = [...bandes(['#3f8ae0', '#9fd4fa', '#ffe8d0'], 0, H, 4)];
    r.push(...nuage(4, 30, 44, '#ffffff'), ...nuage(112, 26, 46, '#ffffff'));
    const ile = (x: number, y: number, l: number) => {
      r.push([x, y, l, 2, '#7fc45a'], [x + 1, y + 2, l - 2, 1, '#4f9a3a']);
      for (let j = 0; j < l * 0.42; j++) r.push([x + 1 + j * 1.05, y + 3 + j, l - 2 - j * 2.1, 1, j % 3 ? '#9a7a5a' : '#7a5c42']);
    };
    ile(10, 16, 26);
    ile(122, 13, 30);
    ile(64, 9, 15);
    // Un torii sur la première, le sanctuaire sur l'autre, un pin sur la troisième.
    r.push([15, 5, 16, 2, '#1d1410'], [16, 7, 14, 1, '#e0461f'], [18, 6, 2, 10, '#e0461f'], [26, 6, 2, 10, '#e0461f'], [17, 10, 12, 1, '#e0461f']);
    r.push([126, 4, 22, 2, '#4a5868'], [124, 6, 26, 1, '#5f7084'], [129, 7, 16, 6, '#d8402a'], [134, 8, 6, 5, '#ffe0a0'], [136, 1, 2, 3, '#ffcf4a']);
    r.push([71, 3, 1, 6, '#5a3a24'], [67, 1, 9, 3, '#2f7a42']);
    // La sienne : un grand rocher d'herbe, les nuages dessous.
    r.push([24, SOL, 112, 3, '#8ad060'], [24, SOL, 112, 1, '#c4f08a'], [26, 39, 108, 2, '#5aa840']);
    for (let j = 0; j < 16; j++) r.push([28 + j * 2.6, 41 + j, 104 - j * 5.2, 1, j % 3 ? '#a8845e' : '#8a6848']);
    const g = graine(17);
    for (let i = 0; i < 16; i++) r.push([28 + floor(g() * 102), 37 + floor(g() * 2), 1, 1, ['#ffffff', '#ffb7c9', '#ffd36a'][i % 3]]);
    r.push(...nuage(0, 52, 50, '#ffffff'), ...nuage(108, 53, 56, '#ffffff'), [0, 55, L, 2, '#ffffff', 0.7]);
    return r;
  },
  ryuuguu() {
    const r: R[] = [...bandes(['#0a2a6a', '#1460a0', '#2aa0c0', '#6ad8d0'], 0, H, 3)];
    // La lumière qui descend de la surface.
    for (let i = 0; i < 6; i++) for (let j = 0; j < 34; j++) r.push([6 + i * 28 + j * 0.42, j, 5 + (i % 3) * 2, 1, '#d8fff8', 0.11 * (1 - j / 34)]);
    r.push(...crete((x) => 27 + sin(x / 13) * 4 + sin(x / 5) * 1.4, SOL + 2, '#1c6a94'));
    // Le palais : trois toits retroussés, des murs vermillon, l'or des faîtes, la lumière aux fenêtres.
    const toit = (x: number, y: number, l: number) => {
      r.push([x + 3, y - 1, l - 6, 1, '#ffd86a'], [x + 2, y, l - 4, 1, '#1fa890'], [x, y + 1, l, 2, '#148070'], [x - 2, y + 2, 3, 1, '#ffd86a']);
      r.push([x + l - 1, y + 2, 3, 1, '#ffd86a'], [x - 2, y + 1, 1, 1, '#ffd86a'], [x + l + 1, y + 1, 1, 1, '#ffd86a']);
    };
    const mur = (x: number, y: number, l: number, h: number) => {
      r.push([x, y, l, h, '#d8382a'], [x, y, l, 1, '#8a1c1c']);
      for (let i = 2; i < l - 2; i += 5) r.push([x + i, y + 2, 3, h - 3, '#ffe8a0'], [x + i + 1, y + 2, 1, h - 3, '#ffb84a']);
    };
    mur(59, 24, 42, 11);
    mur(66, 14, 28, 7);
    mur(73, 6, 14, 5);
    toit(54, 21, 52);
    toit(62, 11, 36);
    toit(70, 3, 20);
    r.push([79, 0, 2, 3, '#ffd86a']);
    for (const x of [30, 118]) {
      mur(x, 27, 13, 8);
      toit(x - 3, 24, 19);
    }
    // L'escalier de nacre, et le corail tout autour.
    for (let i = 0; i < 4; i++) r.push([70 - i * 2, 33 + i, 20 + i * 4, 1, i % 2 ? '#ffe8f0' : '#e8c8dc']);
    const corail = (x: number, y: number, h: number, c: string, d: string) => {
      r.push(
        [x, y - h, 2, h, c],
        [x - 3, y - h * 0.7, 2, h * 0.4, c],
        [x - 3, y - h * 0.36, 4, 1, c],
        [x + 4, y - h * 0.9, 2, h * 0.5, d],
        [x + 1, y - h * 0.44, 4, 1, d],
      );
      r.push([x, y - h - 1, 1, 1, '#ffffff', 0.7]);
    };
    r.push([0, SOL, L, H - SOL, '#f0dca8'], [0, SOL, L, 1, '#fff4d0']);
    for (const [x, h, c, d] of [
      [8, 14, '#ff6a8a', '#ff9ab0'],
      [18, 9, '#ffa04a', '#ffc88a'],
      [50, 7, '#c86aff', '#e0a8ff'],
      [110, 8, '#ff6a8a', '#ff9ab0'],
      [140, 12, '#c86aff', '#e0a8ff'],
      [151, 16, '#ffa04a', '#ffc88a'],
    ] as const)
      corail(x, SOL + 1, h, c, d);
    const g = graine(23);
    for (let i = 0; i < 26; i++) r.push([floor(g() * L), SOL + 2 + floor(g() * 18), 2 + floor(g() * 3), 1, i % 2 ? '#d8bc84' : '#fff0c4']);
    // Un coquillage et sa perle, une étoile de mer, la boîte qu'il ne faut pas ouvrir.
    r.push([22, 45, 9, 3, '#ffc8dc'], [23, 43, 7, 2, '#ff9ac0'], [26, 44, 2, 2, '#ffffff'], [128, 47, 5, 1, '#ff7a4a'], [130, 45, 1, 5, '#ff7a4a']);
    r.push([104, 43, 9, 6, '#1c1424'], [104, 45, 9, 1, '#ffd86a'], [108, 43, 1, 6, '#d8382a'], [107, 42, 3, 1, '#d8382a']);
    return r;
  },
};

const mod = (a: number, n: number) => ((a % n) + n) % n;
/** Une gerbe de feu d'artifice, à son âge (0 à 1). */
const gerbe = (x: number, y: number, u: number, c: string, d: string): R[] => {
  const r: R[] = [];
  if (u < 0.16) return [[x, SOL - (SOL - y) * (u / 0.16), 1, 3, '#ffe8b0', 0.9]];
  const v = (u - 0.16) / 0.84;
  for (let i = 0; i < 18; i++)
    for (const k of [1, 0.62]) {
      const a = (i / 18) * PI * 2 + k;
      const q = sqrt(v) * 13 * k;
      r.push([x + cos(a) * q, y + sin(a) * q + v * v * 5, v < 0.5 ? 2 : 1, 1, k === 1 ? c : d, max(0, 1 - v * v)]);
    }
  return r;
};

/** Ce qui bouge, par-dessus : `t` en millisecondes. */
export const VIE: Record<string, (t: number) => R[]> = {
  yozakura: (t) =>
    Array.from({ length: 16 }, (_, i): R => {
      const y = mod(t / 190 + i * 13.7, H + 6);
      return [mod(i * 31 + sin(t / 900 + i) * 5 - t / 260, L), y, i % 3 ? 2 : 1, 1, i % 2 ? '#ffb7c9' : '#ffe0ea', 0.95];
    }),
  yukimi: (t) =>
    Array.from({ length: 34 }, (_, i): R => [
      mod(i * 37.3 + sin(t / 1100 + i) * 3, L),
      mod(t / (130 + (i % 5) * 34) + i * 17.1, H),
      i % 6 ? 1 : 2,
      i % 6 ? 1 : 2,
      '#ffffff',
      0.9,
    ]),
  chikurin: (t) =>
    Array.from({ length: 6 }, (_, i): R => [mod(i * 41 - t / 210, L), mod(t / 230 + i * 21, SOL + 12), 3, 1, i % 2 ? '#9cc77a' : '#5f9a3a', 0.9]),
  kyoushitsu: (t) => [
    [122 + round(sin(t / 9000) * 2), 8 + round(abs(cos(t / 9000))), 1, 1, '#c4391f'],
    ...Array.from({ length: 5 }, (_, i): R => [3 + mod(i * 9 + t / 420, 34), 8 + mod(t / 300 + i * 7, 19), 1, 1, '#ffb7c9']),
  ],
  konbini: (t) => {
    const ouvre = max(0, min(1, sin(t / 2600) * 3 - 1.6)) * 9;
    const r: R[] = [[66, 18, 25, 18, '#fffdf0', ouvre > 1 ? 1 : 0]];
    if (ouvre > 1) r.push([66 - ouvre, 18, 12, 18, '#cfe8ee'], [79 + ouvre, 18, 12, 18, '#cfe8ee']);
    // Le néon a un faux contact, un papillon de nuit tourne autour.
    if (mod(t, 5200) < 90 || (mod(t, 5200) > 180 && mod(t, 5200) < 240)) r.push([58, 6, 28, 9, '#1a2040', 0.5]);
    r.push([54 + sin(t / 200) * 4, 5 + cos(t / 160) * 3, 1, 1, '#ffffff']);
    return r;
  },
  himawari: (t) => [
    ...nuage(mod(t / 500, 200) - 36, 17, 20, '#ffffff', 0.8),
    [60 + sin(t / 700) * 22, 24 + cos(t / 430) * 4, 2, 1, '#ffffff'],
    [104 + sin(t / 900) * 16, 28 + cos(t / 520) * 3, 2, 1, '#ffe070'],
  ],
  hamabe: (t) => {
    const r: R[] = [];
    for (let i = 0; i < 9; i++) r.push([mod(i * 23 + t / 300, L), 22 + (i % 4) * 2, 6, 1, '#bfeaf6', 0.6]);
    // La vague vient, laisse son écume, repart.
    const v = 2.4 + sin(t / 1300) * 2.2;
    for (let x = 0; x < L; x += 4)
      r.push([x, 31, 4, v + sin(x / 9 + t / 900) * 1.1, '#7fdce8', 0.9], [x, 31 + v + sin(x / 9 + t / 900) * 1.1, 4, 1, '#ffffff']);
    const x = mod(t / 90, 220) - 30;
    r.push(
      [x, 9 + sin(t / 400) * 1.4, 3, 1, '#ffffff'],
      [x + 4, 9 + sin(t / 400) * 1.4, 3, 1, '#ffffff'],
      [x + 3, 10 + sin(t / 400) * 1.4, 1, 1, '#5a6470'],
    );
    return r;
  },
  onsen: (t) => {
    const r: R[] = [];
    for (let i = 0; i < 14; i++) {
      const u = mod(t / 3600 + i * 0.173, 1);
      const x = (i % 2 ? 6 : 114) + mod(i * 17, 40) + sin(u * 7 + i) * 3;
      r.push([x, 44 - u * 30, 6 + u * 7, 3, '#ffffff', 0.34 * sin(u * PI)], [x + 2, 42 - u * 30, 4 + u * 4, 2, '#ffffff', 0.3 * sin(u * PI)]);
    }
    for (let i = 0; i < 6; i++) r.push([(i % 2 ? 6 : 114) + mod(i * 15 + t / 260, 38), 46 + (i % 3) * 2, 6, 1, '#d8f6f4', 0.7]);
    return r;
  },
  matsuri: (t) => {
    const r: R[] = [];
    for (const [x, y, c, d, p] of [
      [62, 9, '#ffd23e', '#ff6a5a', 0],
      [98, 7, '#8fe0ff', '#c88aff', 0.42],
      [80, 13, '#ff8ab0', '#fff6c8', 0.74],
    ] as const)
      r.push(...gerbe(x, y, mod(t / 3400 + p, 1), c, d));
    for (let i = 0; i < 9; i++) {
      const x = 6 + i * 18;
      const y = 12 + sin((x / L) * PI * 4) * 1.4 + sin(t / 600 + i) * 0.6;
      r.push(
        [x - 3, y - 2, 9, 9, '#ff9a4a', 0.12 + 0.06 * sin(t / 300 + i * 2)],
        [x, y, 4, 5, i % 2 ? '#e0402a' : '#fff0d0'],
        [x + 1, y + 1, 2, 3, i % 2 ? '#ffc46a' : '#ffd98a'],
        [x, y + 5, 4, 1, '#1d1410'],
      );
    }
    return r;
  },
  eki: (t) => {
    // Il arrive, s'arrête, repart : 14 secondes.
    const u = mod(t / 14000, 1);
    const x = u < 0.24 ? 170 - (1 - (1 - u / 0.24) ** 2.4) * 190 : u < 0.62 ? -20 : u < 0.86 ? -20 - ((u - 0.62) / 0.24) ** 2.2 * 230 : 400;
    if (x > L) return [];
    const r: R[] = [
      [x + 16, 14, 196, 12, '#f8fbff'],
      [x + 16, 14, 196, 1, '#ffffff'],
      [x + 10, 17, 8, 9, '#f8fbff'],
      [x + 4, 20, 8, 6, '#f8fbff'],
      [x, 23, 6, 3, '#f8fbff'],
      [x + 2, 23, 210, 2, '#2f6ad0'],
      [x + 12, 17, 6, 3, '#1c2840'],
      [x + 4, 26, 208, 2, '#8a94a0'],
      [x + 3, 22, 2, 1, '#fff2a0'],
    ];
    for (let i = 0; i < 26; i++) r.push([x + 26 + i * 7, 17, 4, 4, i % 9 === 8 ? '#dce6ee' : '#2a3850']);
    // L'auvent et les piliers passent devant.
    r.push([30, 3, 2, 33, '#6a7480'], [128, 3, 2, 33, '#6a7480']);
    return r;
  },
  kaitei: (t) => {
    const r: R[] = [];
    for (let i = 0; i < 9; i++) {
      const s = i < 6 ? 1 : -1;
      const x = s > 0 ? mod(t / 85 + (i % 3) * 7 + 20, 200) - 20 : 190 - mod(t / 120 + i * 9, 220);
      const y = (i < 6 ? 12 + (i % 3) * 3 + floor(i / 3) * 2 : 25 + (i % 3) * 3) + sin(t / 500 + i);
      const c = i < 6 ? '#ffd23e' : '#ff8a6a';
      r.push([x, y, 4, 2, c], [x - s * 2 + (s > 0 ? 0 : 3), y - (floor(t / 200 + i) % 2), 2, 3, c], [x + (s > 0 ? 3 : 0), y, 1, 1, '#1c1430']);
    }
    for (let i = 0; i < 10; i++)
      r.push([mod(i * 29 + sin(t / 400 + i) * 2, L), 50 - mod(t / 70 + i * 13, 56), i % 3 ? 1 : 2, i % 3 ? 1 : 2, '#e0ffff', 0.75]);
    for (const [x, y] of [
      [44, 38],
      [104, 40],
      [150, 38],
      [5, 40],
    ])
      for (let j = 0; j < 14; j++) r.push([x + sin(t / 520 + j * 0.45 + x) * j * 0.2, y - j, 2, 1, j % 3 ? '#2f9a6a' : '#4fc08a']);
    return r;
  },
  dotto: (t) => {
    const k = floor(t / 140) % 6;
    const r: R[] = [];
    // Des pièces qui tournent, un daruma qui fait les cent pas.
    for (const c of [64, 80, 96]) r.push([c + (k === 3 ? 1 : 0), 2, k === 3 ? 1 : k % 3 === 1 ? 2 : 3, 5, '#ffd23e'], [c + 1, 3, 1, 3, '#a8701a']);
    const m = 100 + abs(mod(t / 110, 24) - 12) * 0.9;
    const p = floor(t / 160) % 2;
    r.push(
      [m, 28, 8, 6, '#d8322a'],
      [m + 1, 27, 6, 8, '#d8322a'],
      [m + 1, 29, 6, 3, '#ffe8d0'],
      [m + 2, 30, 1, 1, '#1a0c08'],
      [m + 5, 30, 1, 1, '#1a0c08'],
      [m + 2, 33, 4, 1, '#ffcf4a'],
      [m + (p ? 0 : 1), 35, 3, 1, '#1a0c08'],
      [m + (p ? 5 : 4), 35, 3, 1, '#1a0c08'],
    );
    return r;
  },
  neon: (t) => {
    const r: R[] = [];
    const E: [number, number, number, number, string, number][] = [
      [3, 9, 6, 20, '#ff4fa8', 0],
      [13, 14, 7, 9, '#4fe0ff', 1],
      [24, 16, 9, 5, '#ffe14d', 2],
      [42, 7, 5, 18, '#7aff8a', 3],
      [50, 18, 5, 8, '#ff7a3a', 4],
      [106, 8, 5, 20, '#4f8aff', 5],
      [113, 17, 6, 7, '#ff4fa8', 6],
      [124, 13, 12, 5, '#7affea', 7],
      [142, 6, 6, 21, '#ffb03a', 8],
      [151, 12, 7, 10, '#d86aff', 9],
    ];
    for (const [x, y, w, h, c, i] of E) {
      const on = sin(t / (300 + i * 60) + i * 2) > -0.8 && !(i === 4 && mod(t, 2400) < 160);
      const o = on ? 1 : 0.25;
      r.push(
        [x - 2, y - 2, w + 4, h + 4, c, 0.16 * o],
        [x, y, w, h, melange(c, '#140c24', 0.62)],
        [x, y, w, 1, c, o],
        [x, y + h - 1, w, 1, c, o],
        [x, y, 1, h, c, o],
        [x + w - 1, y, 1, h, c, o],
      );
      // Des traits de caractères au milieu, et le reflet sur le sol mouillé.
      if (h > w) for (let j = 3; j < h - 3; j += 5) r.push([x + 2, y + j, w - 4, 1, '#ffffff', o], [x + w / 2, y + j - 1, 1, 4, '#ffffff', o]);
      else for (let j = 2; j < w - 2; j += 4) r.push([x + j, y + 2, 2, 1, '#ffffff', o], [x + j, y + 2, 1, h - 4, '#ffffff', o]);
      for (let j = 0; j < 7; j++) r.push([x + sin(t / 260 + j + i) * 1.2, SOL + 1 + j * 2.6, w, 1, c, 0.42 * o * (1 - j / 8)]);
    }
    for (let i = 0; i < 26; i++) r.push([mod(i * 23.7 - t / 60, L), mod(t / 9 + i * 19, H), 1, 4, '#b8c8ff', 0.26]);
    return r;
  },
  oshiro: (t) => {
    const x = 170 - mod(t / 85, 220);
    const a = floor(t / 260) % 2;
    const r: R[] = [...nuage(mod(t / 420, 210) - 40, 7, 26, '#ffffff', 0.75)];
    for (let i = 0; i < 3; i++)
      r.push(
        [x + i * 9, 10 + i * 3 + (a ? 0 : 1), 3, 1, '#4a5058'],
        [x + i * 9 + 3, 11 + i * 3, 2, 1, '#4a5058'],
        [x + i * 9 + 5, 10 + i * 3 + (a ? 0 : 1), 3, 1, '#4a5058'],
      );
    return r;
  },
  kinkaku: (t) => {
    const r: R[] = [];
    for (let i = 0; i < 12; i++)
      r.push([mod(i * 27 + sin(t / 800 + i) * 4, L), 29 + (i % 4) * 1.8, 7, 1, i % 3 ? '#c8ecf0' : '#ffe08a', 0.35 + 0.25 * sin(t / 500 + i)]);
    // Un éclat court sur l'or ; une carpe fait des ronds.
    const e = mod(t / 26, 190);
    if (e < 34) for (let j = 0; j < 12; j++) r.push([64 + e - j * 0.5, 8 + j, 2, 1, '#fffbe0', 0.8]);
    const u = mod(t / 2600, 1);
    r.push([36 - u * 7, 32, 2 + u * 14, 1, '#e0f8fa', 1 - u], [42, 32, 3, 1, '#ff7a4a', 0.8 * (1 - u)]);
    return r;
  },
  umidensha: (t) => {
    const r: R[] = [];
    const x = mod(t / 62, 330) - 110;
    // Deux voitures, les fenêtres éclairées, leur reflet.
    for (const k of [0, 46]) {
      r.push(
        [x + k, 18, 44, 10, '#d8642a'],
        [x + k, 18, 44, 2, '#f0e2c8'],
        [x + k, 24, 44, 1, '#f0e2c8'],
        [x + k + 2, 28, 40, 1, '#3a2a3a'],
        [x + k, 30, 44, 6, '#d8642a', 0.24],
      );
      for (let i = 0; i < 6; i++) r.push([x + k + 3 + i * 7, 20, 5, 4, '#ffe9a8'], [x + k + 3 + i * 7, 32, 5, 2, '#ffe9a8', 0.3]);
    }
    for (let i = 0; i < 14; i++) r.push([mod(i * 23 + sin(t / 900 + i) * 5, L), 28 + i * 2, 8, 1, '#ffe8e0', 0.3 + 0.2 * sin(t / 600 + i)]);
    r.push([34, SOL, 92, 1, '#c8a070']);
    return r;
  },
  oorora: (t) => {
    const r: R[] = [];
    for (let x = 0; x < L; x += 2) {
      // Trois rideaux de lumière, nets en bas, qui se perdent vers le haut.
      for (const [c, d, y, a, p, v] of [
        ['#5affb0', '#1fae90', 16, 5, 27, 1500],
        ['#7af0ff', '#2f7ad0', 11, 4, 19, 2100],
        ['#d08aff', '#7a3ac0', 8, 3.4, 34, 1800],
      ] as const) {
        const b = y + sin(x / p + t / v) * a + sin(x / 9 - t / 1300) * 1.4;
        const f = 0.5 + 0.5 * sin(x / 13 + t / 700 + y);
        const h = 6 + f * 7;
        r.push([x, b - h, 2, h * 0.5, d, 0.16 + f * 0.14], [x, b - h * 0.5, 2, h * 0.5, c, 0.2 + f * 0.26], [x, b, 2, 1, '#eafff4', 0.2 + f * 0.4]);
      }
    }
    for (let i = 0; i < 9; i++) r.push([mod(i * 19 + sin(t / 900 + i) * 3, L), SOL + 2 + (i % 5) * 3.6, 9, 1, i % 2 ? '#9affd0' : '#d0b8ff', 0.3]);
    for (let i = 0; i < 4; i++) {
      const u = mod(t / 2600 + i / 4, 1);
      r.push([64 + sin(u * 5) * 2 + u * 5, 19 - u * 13, 2 + u * 3, 2, '#c8d4e4', 0.5 * (1 - u)]);
    }
    return r;
  },
  uchuu: (t) => {
    const r: R[] = [];
    for (let i = 0; i < 14; i++) r.push([mod(i * 53, L), mod(i * 17, 30), 1, 1, '#ffffff', 0.5 + 0.5 * sin(t / 300 + i * 2)]);
    const x = mod(t / 70, 260) - 20;
    r.push([x, 24 - x * 0.09, 4, 3, '#e8ecf4'], [x - 5, 24.6 - x * 0.09, 4, 2, '#4a7ad0'], [x + 5, 24.6 - x * 0.09, 4, 2, '#4a7ad0']);
    if (mod(t, 1200) < 160) r.push([x + 1, 23 - x * 0.09, 1, 1, '#ff4a4a']);
    const f = mod(t, 6200) / 520;
    if (f < 1) for (let j = 0; j < 9; j++) r.push([70 - f * 40 + j * 2, 3 + f * 14 - j, 2, 1, '#ffffff', (1 - f) * (1 - j / 9)]);
    r.push([41, 20 + (floor(t / 400) % 2), 11, 1, '#e0e0ea']);
    return r;
  },
  tenkuu: (t) => {
    const r: R[] = [...nuage(mod(t / 260, 230) - 50, 23, 34, '#ffffff', 0.85), ...nuage(190 - mod(t / 190, 250), 49, 44, '#ffffff', 0.92)];
    // Une cascade tombe de l'île, des oiseaux passent.
    for (let j = 0; j < 22; j++) r.push([147 + sin(j / 3) * 0.6, 15 + j, 3, 1, (j + floor(t / 80)) % 4 ? '#d8f4ff' : '#8fd0f8', 0.95 - j / 26]);
    const x = mod(t / 75, 220) - 20;
    const a = floor(t / 200) % 2;
    for (let i = 0; i < 3; i++)
      r.push(
        [x - i * 8, 6 + i * 2 + (a ? 0 : 1), 2, 1, '#ffffff'],
        [x - i * 8 + 2, 7 + i * 2, 1, 1, '#ffffff'],
        [x - i * 8 + 3, 6 + i * 2 + (a ? 0 : 1), 2, 1, '#ffffff'],
      );
    return r;
  },
  ryuuguu: (t) => {
    const r: R[] = [];
    // Un banc de poissons, la tortue d'Urashima, des bulles, et le palais qui scintille.
    for (let i = 0; i < 9; i++) {
      const x = mod(t / 60 + i * 9 + (i % 3) * 4, 230) - 34;
      const y = 14 + (i % 4) * 3 + sin(t / 500 + i) * 1.6;
      r.push([x, y, 3, 1, i % 2 ? '#ffd84a' : '#ff8a5a'], [x - 1, y - (floor(t / 160 + i) % 2), 1, 2, '#ffffff', 0.8]);
    }
    const [X, Y] = [190 - mod(t / 90, 250), 11 + sin(t / 900) * 3];
    const n = sin(t / 260);
    r.push([X + 2, Y - 2, 7, 1, '#3a8a4a'], [X + 1, Y - 1, 9, 2, '#5ab060'], [X + 3, Y - 1, 1, 2, '#2a6a3a'], [X + 6, Y - 1, 1, 2, '#2a6a3a']);
    r.push(
      [X - 2, Y - 1, 3, 2, '#c8d880'],
      [X - 1, Y - 1, 1, 1, '#1a2a1a'],
      [X + 2, Y + 1 + round(n), 2, 2, '#c8d880'],
      [X + 8, Y + 1 - round(n), 2, 1, '#c8d880'],
    );
    for (let i = 0; i < 16; i++) {
      const v = mod(t / (2600 + i * 130) + i * 0.27, 1);
      r.push([mod(i * 37, L) + sin(v * 14 + i) * 2, SOL + 10 - v * 48, i % 4 ? 1 : 2, i % 4 ? 1 : 2, '#e8ffff', 0.75 * (1 - v)]);
    }
    for (let i = 0; i < 7; i++) {
      const v = max(0, sin(t / 420 + i * 2.1));
      r.push([[58, 101, 66, 93, 73, 86, 80][i], [21, 21, 11, 11, 3, 3, 0][i], 1, 1, '#ffffff', v]);
    }
    return r;
  },
};
