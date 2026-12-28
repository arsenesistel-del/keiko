// 千本鳥居 La course : il file entre les mille torii derrière la capsule qui s'envole, puis bondit
// devant la lune. Les lanternes prennent peu à peu la couleur de ce qui vient.

import { Corps } from '../familier/corps';
import { dessinerRenard } from '../familier/dessin';
import { particuleDe, pelageDe, tenueDe, type Choix } from '../familier/garde-robe';
import { dessinerGrain, grainDe, vivreGrain, type Grain } from '../familier/effets';
import { melange } from '../familier/rendu';
import { FOULEE } from '../familier/squelette';
import { bruitGacha } from '../familier/bruits';
import type { Vue } from './plein';
import { RARETES, type Rarete } from './tirage';

const { sin, cos, PI, floor, max, min, sqrt, abs, pow } = Math;
/** La course, puis le bond. */
const COURSE = 2150;
export const DUREE_COURSE = COURSE + 1350;

type Ctx = CanvasRenderingContext2D;
const px = (c: Ctx, x: number, y: number, w: number, h: number, col: string, a = 1) => {
  if (a <= 0.01 || w <= 0 || h <= 0) return;
  c.globalAlpha = min(1, a);
  c.fillStyle = col;
  c.fillRect(floor(x), floor(y), max(1, Math.ceil(w)), max(1, Math.ceil(h)));
  c.globalAlpha = 1;
};
const disque = (c: Ctx, x: number, y: number, r: number, col: string, a = 1) => {
  for (let j = -floor(r); j <= r; j++) {
    const l = sqrt(max(0, r * r - j * j));
    px(c, x - l, y + j, l * 2, 1, col, a);
  }
};
const h = (i: number, k = 0) => {
  const s = sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - floor(s);
};
const monte = (t: number, a: number, b: number) => {
  const k = max(0, min(1, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const NUIT = '#120c26';

/** `annonce` : la couleur que prennent les lanternes. */
export function course(c: Choix, etape: number, annonce: Rarete): (v: Vue) => void {
  const corps = new Corps();
  const pelage = pelageDe(c.pelage);
  const tenue = tenueDe(c);
  const particule = particuleDe(c);
  const { couleur, clair } = RARETES[annonce];
  let foulee = 0;
  let grains: Grain[] = [];
  let [sonne, bondi] = [false, false];

  const allures = (dir: 1 | -1, saut: boolean, elan: number) => ({
    mouvement: saut ? ('saut' as const) : ('galop' as const),
    allure: { foulee, elan },
    dir,
    regard: null,
    dx: 0,
    dy: 0,
    bascule: 0,
    roule: 0,
    yeux: saut ? ('malins' as const) : ('ouverts' as const),
  });

  /** Un torii de profil plein, à l'échelle `k`, son milieu en `x`, son pied en `y`. */
  const torii = (g: Ctx, x: number, y: number, k: number, brume: number, teinte: string, lueur: number) => {
    const f = (a: string) => melange(melange(a, teinte, lueur * 0.35), NUIT, brume);
    const [ro, rf, rc, noir] = [f('#d8391f'), f('#8a1f1a'), f('#ff7a4a'), f('#1a1014')];
    const [L, H, e] = [58 * k, 104 * k, 8.5 * k];
    for (const s of [-1, 1]) {
      const X = x + s * L - e / 2;
      px(g, X, y - H, e, H, ro);
      // La lumière vient du bout de l'allée : le bord intérieur s'éclaire.
      px(g, s < 0 ? X + e * 0.72 : X, y - H, e * 0.28, H, rc);
      px(g, s < 0 ? X : X + e * 0.76, y - H, e * 0.24, H, rf);
      px(g, X - e * 0.15, y - 9 * k, e * 1.3, 9 * k, noir);
    }
    px(g, x - L * 1.08, y - H * 0.84, L * 2.16, 6 * k, rf);
    px(g, x - L * 1.08, y - H * 0.84 + 4.4 * k, L * 2.16, 1.6 * k, rc);
    px(g, x - L * 1.28, y - H - 5 * k, L * 2.56, 8 * k, ro);
    px(g, x - L * 1.28, y - H + 1.4 * k, L * 2.56, 1.6 * k, rc);
    px(g, x - L * 1.34, y - H - 10 * k, L * 2.68, 5.4 * k, noir);
    for (const s of [-1, 1]) px(g, x + s * L * 1.3 - 5 * k, y - H - 13 * k, 10 * k, 4 * k, noir);
    // La plaque du milieu.
    if (k > 0.25) {
      px(g, x - 6 * k, y - H * 0.97, 12 * k, 17 * k, noir);
      px(g, x - 4.5 * k, y - H * 0.97 + 1.5 * k, 9 * k, 14 * k, f('#e8b83a'));
    }
  };

  const allee = ({ ctx: g, l, h: H, t, dt }: Vue) => {
    const u = t / COURSE;
    // Il accélère : la distance parcourue.
    const d = pow(t / 1000, 1.45) * 5.2;
    const cx = l / 2 + sin(t / 520) * 5;
    const hy = floor(H * 0.4 + abs(sin(t / 105)) * 1.6);
    const teinte = monte(t, 700, 1500);
    const lampe = melange('#ffb45a', clair, teinte);
    const lampe2 = melange('#e8622a', couleur, teinte);
    // La nuit, et le bout de l'allée qui rayonne.
    px(g, 0, 0, l, H, NUIT);
    for (let i = 0; i < 9; i++) disque(g, cx, hy - 4, 84 - i * 9 + u * 26, lampe2, 0.055 + u * 0.03);
    disque(g, cx, hy - 4, 7 + u * 13, lampe, 0.9);
    disque(g, cx, hy - 4, 4 + u * 9, '#ffffff', 0.9);
    // Le chemin de pierre, ligne à ligne, et les bas-côtés de mousse.
    for (let y = hy + 2; y < H; y++) {
      const z = 46 / (y - hy);
      const loin = min(1, z / 9);
      const demi = 44 / z;
      const bande = floor((z + d) * 1.7) % 2 === 0;
      px(g, 0, y, l, 1, melange(bande ? '#1d2a2c' : '#17211f', NUIT, loin));
      px(g, cx - demi, y, demi * 2, 1, melange(melange(bande ? '#5a5068' : '#4a4058', lampe2, 0.24 * (1 - loin)), NUIT, loin * 0.8));
      if (((z + d) * 1.7) % 1 < 0.07 * z) px(g, cx - demi, y, demi * 2, 1, '#241c34', 0.7);
      px(g, cx - demi, y, max(1, 2 / z), 1, melange('#8a7f9a', NUIT, loin));
      px(g, cx + demi - 2 / z, y, max(1, 2 / z), 1, melange('#8a7f9a', NUIT, loin));
    }
    // Du plus loin au plus près : les portes, et les lanternes de pierre entre elles.
    const pas = 0.62;
    const n0 = floor(d / pas);
    for (let i = 23; i >= 0; i--) {
      const z = (n0 + i + 1) * pas - d;
      if (z < 0.34) continue;
      const k = 1.02 / z;
      const y = hy + 46 / z;
      const brume = min(0.94, z / 13);
      const num = n0 + i;
      // La lanterne, à mi-chemin entre deux portes.
      const z2 = z + pas / 2;
      const [k2, y2] = [1.02 / z2, hy + 46 / z2];
      for (const s of num % 2 ? [-1, 1] : []) {
        const X = cx + s * 78 * k2;
        const b2 = min(0.9, z2 / 13);
        const vif = 0.85 + 0.15 * sin(t / 60 + num * 2 + s);
        px(g, X - 3 * k2, y2 - 24 * k2, 6 * k2, 24 * k2, melange('#4a4456', NUIT, b2));
        for (const [r, a] of [
          [24, 0.1],
          [16, 0.16],
          [10, 0.24],
        ])
          disque(g, X, y2 - 33 * k2, r * k2, lampe2, a * vif * (1 - b2 * 0.6));
        px(g, X - 7 * k2, y2 - 40 * k2, 14 * k2, 15 * k2, melange(lampe2, NUIT, b2 * 0.8));
        px(g, X - 4.5 * k2, y2 - 38 * k2, 9 * k2, 11 * k2, melange(lampe, NUIT, b2 * 0.7));
        px(g, X - 9.5 * k2, y2 - 44 * k2, 19 * k2, 5 * k2, melange('#5a5468', NUIT, b2));
      }
      torii(g, cx, y, k, brume, lampe, teinte);
    }
    // Les lignes de vitesse, de plus en plus serrées.
    for (let i = 0; i < 26; i++) {
      const v = (h(i) + t / (520 - u * 260)) % 1;
      const a = h(i, floor(h(i) + t / (520 - u * 260))) * PI * 2;
      const r0 = 26 + v * v * 190;
      const L = 5 + v * 34 * u;
      if (u > 0.25)
        for (let j = 0; j < L; j += 2) px(g, cx + cos(a) * (r0 + j), hy + sin(a) * (r0 + j), 1, 1, i % 3 ? lampe : '#ffffff', v * 0.5 * u);
    }
    // La capsule qui file devant, avec sa traîne.
    const fuite = monte(t, 1500, COURSE);
    const ox = cx + sin(t / 260) * 20 * (1 - fuite);
    const oy = H * 0.5 + cos(t / 190) * 9 - 16 - fuite * (H * 0.5 - 16 - hy);
    const or = 6.5 * (1 - fuite * 0.7);
    for (let i = 7; i > 0; i--)
      disque(g, cx + sin((t - i * 34) / 260) * 20 * (1 - fuite), oy + i * 3.4, or * (1 - i / 9), lampe2, 0.34 * (1 - i / 8));
    disque(g, ox, oy, or * 2.3, lampe, 0.22);
    disque(g, ox, oy, or, lampe2);
    disque(g, ox, oy - 1, or * 0.7, lampe);
    disque(g, ox - or * 0.3, oy - or * 0.35, or * 0.28, '#ffffff');
    // Lui, de dos, au grand galop.
    foulee += (dt * (0.075 + u * 0.05)) / FOULEE.galop;
    corps.tourne = -1.86 + sin(t / 520) * 0.3;
    corps.avancer(dt, allures(1, false, 0), etape);
    const [fx, fy] = [cx + sin(t / 520 + 0.7) * 11, H * 0.86 - u * 8];
    for (const g2 of grains) dessinerGrain(g, g2);
    px(g, fx - 26, fy - 1, 52, 4, '#0a0616', 0.5);
    g.save();
    g.translate(floor(fx), floor(fy));
    g.scale(2, 2);
    dessinerRenard(g, corps, 0, 0, { pelage, tenue, soir: true, fin: true, contre: { c: lampe, force: 0.85 } });
    g.restore();
    if (Math.random() < dt / 30) grains.push(...(particule ? [grainDe(particule, fx + (Math.random() - 0.5) * 40, fy - 30)] : []));
    for (const q of grains) q.y += dt * 0.09;
    grains = grains.filter((q) => vivreGrain(q, dt)).slice(-40);
    // L'entrée : l'image s'ouvre du noir ; la sortie : le bout de l'allée avale tout.
    px(g, 0, 0, l, H, '#000000', 1 - monte(t, 0, 260));
    if (u > 0.86) disque(g, cx, hy - 4, pow((u - 0.86) / 0.14, 2) * max(l, H), '#ffffff');
  };

  const bond = ({ ctx: g, l, h: H, dt }: Vue, t: number) => {
    const u = t / (DUREE_COURSE - COURSE);
    const [cx, cy] = [l / 2, H * 0.44];
    const R = min(l * 0.4, H * 0.3);
    // Une grande lune qui prend la couleur de ce qui vient.
    for (let y = 0; y < H; y += 4) px(g, 0, y, l, 4, melange(melange('#0a0820', couleur, 0.2), melange('#2a1a4a', couleur, 0.5), y / H));
    for (let i = 0; i < 70; i++) px(g, h(i) * l, h(i, 1) * H * 0.8, 1, 1, '#ffffff', 0.3 + 0.6 * abs(sin(t / 240 + i)));
    for (let i = 0; i < 6; i++) disque(g, cx, cy, R * (1.42 - i * 0.07), clair, 0.07);
    // Pour une belle prise, des rayons tournent derrière elle.
    if (annonce >= 3)
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * PI * 2 + t / 2600;
        for (let r = R; r < R * 2.6; r += 3) px(g, cx + cos(a) * r, cy + sin(a) * r, 2 + (r - R) * 0.07, 3, clair, 0.3 * (1 - (r - R) / (R * 1.6)));
      }
    disque(g, cx, cy, R, melange(melange('#fff8e4', clair, 0.45), couleur, 0.22));
    disque(g, cx + R * 0.05, cy - R * 0.05, R * 0.94, melange('#fff8e4', clair, 0.45));
    for (const [a, b, r] of [
      [-0.36, -0.3, 0.2],
      [0.34, 0.12, 0.15],
      [-0.1, 0.42, 0.13],
      [0.42, -0.42, 0.1],
      [-0.6, 0.2, 0.09],
      [0.1, -0.62, 0.08],
      [0.02, 0, 0.06],
      [0.55, 0.42, 0.07],
      [-0.42, 0.6, 0.06],
    ])
      disque(g, cx + a * R, cy + b * R, r * R, melange('#e0d6b8', couleur, 0.32), 0.6);
    // Les nuages filent, les cimes et le toit d'un torii passent en bas.
    for (let i = 0; i < 6; i++) {
      const X = (((((i * 0.37 + 0.2) * l - t * (0.03 + i * 0.012)) % (l + 120)) + l + 120) % (l + 120)) - 60;
      const Y = cy + R * (-0.5 + i * 0.32);
      px(g, X, Y, 58, 3, '#ffffff', 0.13);
      px(g, X + 10, Y - 3, 34, 3, '#ffffff', 0.13);
    }
    for (let x = -10; x < l + 10; x += 3) {
      const b = H * 0.86 + sin((x + t * 0.05) / 13) * 7 + sin((x + t * 0.05) / 5.3) * 4;
      px(g, x, b, 3, H - b, '#0a0714');
    }
    torii(g, cx - t * 0.05, H * 0.99, 0.62, 0.9, clair, 0);
    // La capsule monte, il bondit derrière : une grande courbe, au ralenti au sommet.
    const v = 0.5 + 0.5 * Math.sign(u - 0.5) * pow(abs(u - 0.5) * 2, 1.7);
    const [x, y] = [cx - R * 1.15 + v * R * 1.75, cy + R * 0.75 - sin(v * PI * 0.82) * R * 1.15];
    const [ox, oy] = [x + 58 - u * 12, y - 66 + u * 12];
    for (let i = 14; i > 0; i--) disque(g, ox - i * 3, oy + i * i * 0.22, 6 * (1 - i / 15), i % 2 ? clair : couleur, 0.4 * (1 - i / 15));
    disque(g, ox, oy, 15, '#ffffff', 0.25);
    disque(g, ox, oy, 8, couleur);
    disque(g, ox, oy - 1, 5.5, clair);
    disque(g, ox - 2, oy - 3, 2, '#ffffff');
    corps.tourne = 0;
    corps.avancer(dt, allures(1, true, 0.7 - u * 1.3), etape);
    g.save();
    g.translate(floor(x), floor(y + 22));
    g.scale(2, 2);
    dessinerRenard(g, corps, 0, 0, { pelage, tenue, soir: true, fin: true, contre: { c: clair, force: 1 } });
    g.restore();
    for (let i = 0; i < (annonce >= 3 ? 34 : 14); i++) {
      const w = (h(i) + t / 1500) % 1;
      px(g, h(i, 1) * l + sin(t / 200 + i) * 5, H - w * H, 2, 2, i % 3 ? clair : '#ffffff', sin(w * PI) * 0.9);
    }
    px(g, 0, 0, l, H, '#ffffff', 1 - monte(t, 0, 300));
    px(g, 0, 0, l, H, '#ffffff', monte(u, 0.84, 1));
  };

  return (v) => {
    if (v.t < COURSE) {
      if (!sonne && v.t > 700) {
        sonne = true;
        bruitGacha('course', annonce);
      }
      allee(v);
    } else {
      if (!bondi) {
        bondi = true;
        grains = [];
        bruitGacha('bond', annonce);
      }
      bond(v, v.t - COURSE);
    }
  };
}
