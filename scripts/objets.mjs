// Les objets de l'interface (planches, plaques, ema, lanternes), dessinés dans la même matière que
// le monde du renard : même grain de pixel, même tramage. Le résultat est gardé dans src/objets/.
// node scripts/objets.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';

const DOSSIER = new URL('../src/objets/', import.meta.url);
await mkdir(DOSSIER, { recursive: true });

// ——— PNG ———
const CRC = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc = (b) => {
  let c = 0xffffffff;
  for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function png({ w, h, d }) {
  const bloc = (type, data) => {
    const b = Buffer.concat([Buffer.from(type), data]);
    const t = Buffer.alloc(b.length + 8);
    t.writeUInt32BE(data.length, 0);
    b.copy(t, 4);
    t.writeUInt32BE(crc(b), b.length + 4);
    return t;
  };
  const tete = Buffer.alloc(13);
  tete.writeUInt32BE(w, 0);
  tete.writeUInt32BE(h, 4);
  tete.set([8, 6, 0, 0, 0], 8);
  const lignes = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) lignes.set(d.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    bloc('IHDR', tete),
    bloc('IDAT', deflateSync(lignes, { level: 9 })),
    bloc('IEND', Buffer.alloc(0)),
  ]);
}

// ——— Matière ———
let graine = 11;
const alea = () => {
  graine = (graine * 1664525 + 1013904223) >>> 0;
  return graine / 2 ** 32;
};
/** Un bruit doux qui se raccorde sur ses bords : une planche se répète sans couture. */
function bruit(w, h, sx, sy) {
  const [nx, ny] = [Math.max(1, Math.round(w / sx)), Math.max(1, Math.round(h / sy))];
  const g = Array.from({ length: nx * ny }, alea);
  const f = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const [u, v] = [(x / w) * nx, (y / h) * ny];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [f(u - i), f(v - j)];
    const p = (k, l) => g[(((l % ny) + ny) % ny) * nx + (((k % nx) + nx) % nx)];
    return (p(i, j) * (1 - a) + p(i + 1, j) * a) * (1 - b) + (p(i, j + 1) * (1 - a) + p(i + 1, j + 1) * a) * b;
  };
}
const TRAME = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((x) => x / 16 - 0.47);
const ton = (pal, v, x, y) => pal[Math.max(0, Math.min(pal.length - 1, Math.round(v * (pal.length - 1) + TRAME[(y & 3) * 4 + (x & 3)] * 0.55)))];
const image = (w, h) => ({ w, h, d: new Uint8Array(w * h * 4) });
const pose = (im, x, y, c, a = 255) => x >= 0 && y >= 0 && x < im.w && y < im.h && im.d.set([...c, a], (y * im.w + x) * 4);
const lit = (im, x, y) => im.d.subarray((y * im.w + x) * 4, (y * im.w + x) * 4 + 4);
const copie = (im) => ({ ...im, d: im.d.slice() });

const CLAIR = [
  [168, 122, 82],
  [196, 150, 104],
  [219, 178, 130],
  [234, 200, 154],
  [244, 217, 178],
  [250, 231, 200],
];
const SOMBRE = [
  [48, 32, 28],
  [66, 44, 36],
  [86, 58, 44],
  [108, 74, 54],
  [132, 93, 66],
  [156, 114, 82],
];
const ROUGE = [
  [122, 30, 24],
  [156, 40, 29],
  [186, 50, 34],
  [208, 63, 43],
  [226, 86, 60],
  [242, 124, 94],
];
const GRIS = [
  [150, 138, 128],
  [170, 158, 146],
  [188, 177, 164],
  [204, 194, 181],
  [216, 208, 196],
  [226, 219, 208],
];
const TRAIT = [52, 34, 30];

/** Le fil du bois, dans le sens de la longueur. */
function fil(w, h, debout) {
  const [L, E] = debout ? [h, w] : [w, h];
  const [a, b, c] = [bruit(L, E, 34, 2.2), bruit(L, E, 11, 1.3), bruit(L, E, 60, 9)];
  const noeuds = Array.from({ length: Math.max(1, Math.round((L * E) / 5200)) }, () => [14 + alea() * (L - 28), 5 + alea() * Math.max(1, E - 10)]);
  return (x, y) => {
    const [l, e] = debout ? [y, x] : [x, y];
    let v = 0.47 + 0.55 * (a(l, e) - 0.5) + 0.32 * (b(l, e) - 0.5) + 0.14 * (c(l, e) - 0.5);
    for (const [nl, ne] of noeuds) {
      const r = Math.hypot((l - nl) * 0.6, (e - ne) * 1.7);
      v += -0.34 * Math.exp(-((r / 2.5) ** 2)) + 0.1 * Math.sin(r * 1.5) * Math.exp(-((r / 8) ** 2));
    }
    return v;
  };
}
/** Une planche : arêtes éclairées en haut, épaisseur sombre en bas, coins entamés. `suite` : le côté ('x' ou 'y') où elle se répète, sans trait. */
function planche(w, h, pal, { debout = false, lames = 1, coin = 2, epais = 3, suite = '' } = {}) {
  const im = image(w, h);
  const f = fil(w, h, debout);
  const nuance = Array.from({ length: lames }, () => (alea() - 0.5) * 0.16);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [bx, by] = [suite === 'x' ? 9 : Math.min(x, w - 1 - x), suite === 'y' ? 9 : Math.min(y, h - 1 - y)];
      if (bx + by < coin) continue;
      if (!bx || !by || bx + by === coin) {
        pose(im, x, y, TRAIT);
        continue;
      }
      const lame = ((h - epais) / lames) | 0 || h;
      let v = f(x, y) + nuance[Math.min(lames - 1, Math.floor(y / lame))];
      if (suite === 'y') v += 0;
      else if (y === 1) v += 0.42;
      else if (y === 2) v += 0.16;
      if (lames > 1 && y > 2 && y < h - epais - 2) v += y % lame === 0 ? -0.55 : y % lame === 1 ? 0.24 : 0;
      if (suite !== 'y' && y >= h - 1 - epais) v = 0.02 + 0.12 * (f(x, y) - 0.4);
      if (suite !== 'x' && x === 1) v += 0.14;
      if (suite !== 'x' && x === w - 2) v -= 0.18;
      pose(im, x, y, ton(pal, v, x, y));
    }
  return im;
}
/** De la neige posée sur le bord du haut : `haut` pixels de plus au-dessus. */
function neige(im, haut = 5, boucle = true) {
  const n = image(im.w, im.h + haut);
  n.d.set(im.d, haut * im.w * 4);
  const [a, b] = [bruit(im.w, 1, 9, 1), bruit(im.w, 1, 6, 1)];
  for (let x = 0; x < im.w; x++) {
    if (!boucle && (x < 2 || x > im.w - 3)) continue;
    const [t, c] = [Math.round(2 + a(x, 0) * 3), Math.round(1 + b(x, 0) * 4)];
    for (let y = haut + 1 - t; y < haut + c; y++) pose(n, x, y, y === haut + c - 1 ? [198, 208, 230] : [245, 248, 253]);
    pose(n, x, haut - t, [138, 144, 168]);
  }
  return n;
}
/** L'ema : une plaquette de bois au toit pointu, avec son trou et le nœud de la cordelette. */
function ema(w, h, pal) {
  const bois = planche(w, h, pal, { coin: 0, epais: 2 });
  const im = image(w, h + 4);
  const toit = (x) => Math.ceil(17 - (Math.min(x, w - 1 - x) * 17) / (w / 2 - 6));
  for (let x = 0; x < w; x++) {
    const t = Math.max(0, toit(x));
    for (let y = t; y < h; y++) im.d.set(lit(bois, x, y), (y * w + x) * 4);
    for (const [k, c] of [
      [0, TRAIT],
      [1, TRAIT],
      [2, SOMBRE[4]],
      [3, SOMBRE[2]],
      [4, pal[5]],
    ])
      pose(im, x, t + k, c);
    // Son ombre, tramée, sur ce qu'il y a derrière.
    if (x > 2) for (let y = h; y < h + 4; y++) if ((x + y) % 2 || y === h) pose(im, x, y, [30, 18, 26], 120 - (y - h) * 26);
  }
  const m = w >> 1;
  for (let y = 0; y < 13; y++) for (const x of [m - 1, m]) pose(im, x, y, y % 3 ? [196, 48, 34] : [150, 34, 26]);
  for (const [x, y] of [
    [m - 3, 11],
    [m - 2, 12],
    [m + 1, 12],
    [m + 2, 11],
    [m - 3, 13],
    [m + 2, 13],
  ])
    pose(im, x, y, [214, 66, 48]);
  return im;
}
function lanterne(w, h, allumee) {
  const im = image(w, h);
  const [haut, bas] = [4, h - 5];
  const [cx, cy] = [(w - 1) / 2, (haut + bas) / 2];
  const pal = allumee
    ? [
        [196, 72, 30],
        [228, 104, 38],
        [248, 150, 58],
        [255, 196, 96],
        [255, 232, 160],
        [255, 248, 214],
      ]
    : [
        [136, 128, 122],
        [166, 158, 148],
        [196, 188, 174],
        [216, 209, 194],
        [232, 226, 212],
        [244, 240, 230],
      ];
  const dedans = (x, y) => Math.abs((x - cx) / (w / 2 - 0.5)) ** 2.3 + Math.abs((y - cy) / ((bas - haut) / 2 + 0.6)) ** 2.6 < 1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!dedans(x, y)) continue;
      if (!dedans(x - 1, y) || !dedans(x + 1, y) || !dedans(x, y - 1) || !dedans(x, y + 1)) {
        pose(im, x, y, allumee ? [110, 40, 24] : [84, 74, 72]);
        continue;
      }
      const [nx, ny] = [(x - cx) / (w / 2), (y - cy) / ((bas - haut) / 2)];
      let v = allumee ? (1 - nx * nx * 0.75 - ny * ny * 0.45) * 0.95 : 0.72 - 0.35 * nx - 0.3 * ny * ny;
      if ((y - haut) % 4 === 0) v -= 0.16;
      pose(im, x, y, ton(pal, v, x, y));
    }
  const q = w >> 2;
  for (const y of [2, 3, 4, h - 5, h - 4, h - 3]) for (let x = q; x < w - q; x++) pose(im, x, y, y === 2 ? [98, 76, 68] : [52, 38, 38]);
  for (const y of [0, 1]) pose(im, Math.round(cx), y, [60, 44, 40]);
  for (let y = h - 2; y < h; y++) for (const x of [-1, 0, 1]) pose(im, Math.round(cx) + x, y, [190, 50, 34]);
  return im;
}
/** Une lanterne de pierre 石灯籠, éteinte ou allumée, sous la neige ou non. */
function pierre(allumee, sousNeige) {
  const [w, h] = [38, 60];
  const im = image(w, h);
  const T = [70, 68, 80];
  const pal = [
    [104, 102, 116],
    [128, 127, 140],
    [152, 152, 162],
    [176, 177, 184],
    [200, 201, 206],
  ];
  const n = bruit(w, h, 3, 3);
  const bord = (y) => {
    if (y >= 1 && y <= 6) return [16 + (y === 1 || y === 6 ? 1 : 0), 21 - (y === 1 || y === 6 ? 1 : 0)];
    if (y >= 7 && y <= 16) {
      const t = (y - 7) / 9;
      return [Math.round(14 - 12 * t ** 1.7), Math.round(23 + 12 * t ** 1.7)];
    }
    if (y >= 17 && y <= 29) return [11, 26];
    if (y >= 30 && y <= 33) return [8, 29];
    if (y >= 34 && y <= 52) return [14, 23];
    return y >= 53 ? [8 - (y > 55 ? 2 : 0), 29 + (y > 55 ? 2 : 0)] : null;
  };
  const plein = (x, y) => {
    const b = y >= 0 && y < h && bord(y);
    return !!b && x >= b[0] && x <= b[1];
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!plein(x, y)) continue;
      const arete = !plein(x - 1, y) || !plein(x + 1, y) || !plein(x, y - 1) || !plein(x, y + 1) || [30, 34, 53].includes(y);
      pose(im, x, y, arete ? T : ton(pal, 0.82 - (x / w) * 0.65 + 0.4 * (n(x, y) - 0.5), x, y));
    }
  for (let y = 19; y < 28; y++)
    for (let x = 14; x < 24; x++) pose(im, x, y, allumee ? (y > 21 && x > 15 && x < 22 ? [255, 246, 206] : [255, 206, 110]) : [58, 54, 66]);
  for (let y = 19; y < 28; y++) pose(im, 19, y, T);
  for (let x = 14; x < 24; x++) pose(im, x, 23, T);
  for (let x = 2; sousNeige && x < 36; x++)
    for (let y = 0; y < 18; y++)
      if (lit(im, x, y)[3]) {
        const e = 2 + (x % 5 === 0 ? 1 : 0);
        for (let k = 0; k < e; k++) pose(im, x, y + k, k === e - 1 ? [206, 214, 232] : [245, 248, 253]);
        break;
      }
  return im;
}
/** Le papier washi : des fibres et un grain très légers, qui se répètent sans couture. */
function washi(base, fibre, force) {
  const c = 192;
  const im = image(c, c);
  const [a, b] = [bruit(c, c, 3, 3), bruit(c, c, 48, 48)];
  for (let y = 0; y < c; y++)
    for (let x = 0; x < c; x++) {
      const v = (a(x, y) - 0.5) * force + (b(x, y) - 0.5) * force * 1.4 + (alea() - 0.5) * force * 0.5;
      pose(
        im,
        x,
        y,
        base.map((k) => Math.round(Math.max(0, Math.min(255, k + v)))),
      );
    }
  for (let i = 0; i < 46; i++) {
    let [x, y, t] = [alea() * c, alea() * c, alea() * 6.28];
    const k = 0.1 + alea() * 0.22;
    for (let p = 0; p < 26 + alea() * 40; p++) {
      t += (alea() - 0.5) * 0.35;
      x = (x + Math.cos(t) + c) % c;
      y = (y + Math.sin(t) + c) % c;
      const o = (Math.floor(y) * c + Math.floor(x)) * 4;
      for (let q = 0; q < 3; q++) im.d[o + q] = Math.round(im.d[o + q] * (1 - k) + fibre[q] * k);
    }
  }
  return im;
}

/** La même chose le soir : bleuie par la nuit, réchauffée par les lampes (`chaud`). */
function soir(im, chaud = 0.2, garde = () => false) {
  const n = copie(im);
  const k = [0.5 + chaud, 0.45 + chaud * 0.6, 0.62 - chaud * 0.42];
  for (let y = 0; y < im.h; y++)
    for (let x = 0; x < im.w; x++)
      if (!garde(x, y)) for (let c = 0; c < 3; c++) n.d[(y * im.w + x) * 4 + c] = Math.min(255, im.d[(y * im.w + x) * 4 + c] * k[c]);
  return n;
}

const ecrire = (nom, im) => writeFile(new URL(`${nom}.png`, DOSSIER), png(im));
const deux = (nom, im, chaud, garde) => Promise.all([ecrire(`${nom}-jour`, im), ecrire(`${nom}-soir`, soir(im, chaud, garde))]);

await deux('planche-rouge', planche(140, 40, ROUGE, { coin: 3 }), 0.44);
await deux('planche-claire', planche(140, 40, CLAIR, { coin: 3 }), 0.3);
await deux('planche-sombre', planche(140, 40, SOMBRE, { coin: 2 }), 0.12);
await deux('plaque-claire', planche(40, 110, CLAIR, { debout: true }), 0.32);
await deux('plaque-rouge', planche(40, 110, ROUGE, { debout: true }), 0.4);
{
  // La poutre nue garde la même hauteur que sous la neige : rien ne bouge d'une saison à l'autre.
  const nue = planche(256, 12, SOMBRE, { coin: 0, epais: 2, suite: 'x' });
  const im = image(256, 17);
  im.d.set(nue.d, 5 * 256 * 4);
  await deux('poutre', im, 0.12);
  await deux('poutre-neige', neige(nue), 0.12);
}
await deux('plancher', planche(256, 64, SOMBRE.slice(1).concat([[176, 130, 94]]), { coin: 0, lames: 3, suite: 'x' }), 0.02);
await deux('pilier', planche(64, 256, SOMBRE.slice(1).concat([[176, 130, 94]]), { debout: true, coin: 0, epais: 0, suite: 'y' }), 0.02);
await deux('baguette', planche(200, 7, SOMBRE, { coin: 0, epais: 1, suite: 'x' }), 0.14);
await deux('ema', ema(112, 100, CLAIR), 0.32);
await deux('ema-vide', ema(112, 100, GRIS), 0.06);
for (const [nom, l, h] of [
  ['lanterne', 27, 34],
  ['micro', 66, 70],
]) {
  await ecrire(`${nom}-allumee`, lanterne(l, h, true));
  if (nom === 'lanterne') await deux('lanterne-eteinte', lanterne(l, h, false), 0.06);
}
const flamme = (x, y) => y > 18 && y < 28 && x > 13 && x < 24;
for (const [suite, n] of [
  ['', false],
  ['-neige', true],
]) {
  await deux(`pierre-eteinte${suite}`, pierre(false, n), 0.05);
  await deux(`pierre-allumee${suite}`, pierre(true, n), 0.05, flamme);
}
await ecrire('washi-jour', washi([253, 249, 239], [214, 196, 160], 7));
await ecrire('washi-soir', washi([33, 26, 27], [84, 64, 56], 5));
console.log('src/objets prêts');
