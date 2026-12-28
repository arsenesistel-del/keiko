// Ce qui se passe entre la capsule et l'objet quand il est rare. 特上 : une colonne de lumière et son
// ombre dedans. 極 : le noir, le kanji au pinceau, ses yeux en gros plan, l'ombre de ce qui vient sur un
// fond propre à son genre, et son nom frappé caractère par caractère pendant que l'annonceur le crie.

import { Corps } from '../familier/corps';
import { dessinerRenard, toileFine } from '../familier/dessin';
import { glyphe } from '../familier/effets';
import { pelageDe, tenueDe, type Choix } from '../familier/garde-robe';
import { melange } from '../familier/rendu';
import { DECOR_L, peindreDecor } from '../familier/decor';
import { eclair, FEU, flammeche } from '../familier/pinceaux';
import { sonGacha } from '../sons';
import type { Vue } from './plein';
import { RARETES, type Lot } from './tirage';

const { sin, cos, PI, floor, max, min, sqrt, pow, abs } = Math;
export const DUREE_SOMMET = { 3: 1500, 4: 5100 } as const;
/** Quand le nom d'un 極 se frappe et se crie. */
export const NOM_KIWAMI = 3260;

type Ctx = CanvasRenderingContext2D;
const px = (c: Ctx, x: number, y: number, w: number, h: number, col: string, a = 1) => {
  if (a <= 0.01 || w <= 0 || h <= 0) return;
  c.globalAlpha = min(1, a);
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), max(1, Math.round(w)), max(1, Math.round(h)));
  c.globalAlpha = 1;
};
const h = (i: number, k = 0) => {
  const s = sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - floor(s);
};
const monte = (t: number, a: number, b: number) => {
  const k = max(0, min(1, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** Un caractère en gros carrés, tracé au pinceau : les bords s'effilochent, l'encre arrive de gauche. */
const pinceau = (g: Ctx, ch: string, taille: number, x: number, y: number, e: number, col: string, k: number, a: number) => {
  const m = glyphe(ch, taille);
  g.fillStyle = col;
  g.globalAlpha = a;
  m.forEach((l, j) => {
    for (let i = 0; i < l.length; i++) {
      if (l[i] !== 'X') continue;
      if ((i / taille) * 0.75 + (j / taille) * 0.25 > k * 1.08 - h(j, 3) * 0.06) continue;
      const bord = l[i + 1] !== 'X' || l[i - 1] !== 'X';
      if (bord && h(i, j) > 0.84) continue;
      const [X, Y] = [floor(x + (i - taille / 2) * e), floor(y + (j - taille / 2) * e)];
      g.fillRect(X, Y, floor(x + (i + 1 - taille / 2) * e) - X, floor(y + (j + 1 - taille / 2) * e) - Y);
    }
  });
  g.globalAlpha = 1;
};
const rayons = (g: Ctx, cx: number, cy: number, l: number, H: number, n: number, t: number, col: string, a: number) => {
  const R = l + H;
  g.fillStyle = col;
  g.globalAlpha = a;
  for (let i = 0; i < n; i++) {
    const b = (i / n) * PI * 2 + t;
    const e = (PI / n) * (0.4 + h(i) * 0.5);
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + cos(b) * R, cy + sin(b) * R);
    g.lineTo(cx + cos(b + e) * R, cy + sin(b + e) * R);
    g.fill();
  }
  g.globalAlpha = 1;
};

/** Derrière l'ombre, l'air du lot : la foudre d'une technique, les flammes d'une forme, les rubans d'un pelage… */
function fond(g: Ctx, l: Lot, apres: Choix, cx: number, cy: number, L: number, H: number, w: number) {
  const sol = cy + 70;
  if (l.genre === 'd') {
    // Le décor lui-même, sur toute la largeur, qui monte du sol.
    const e = max(2, Math.ceil(L / DECOR_L) + 1);
    g.save();
    g.beginPath();
    g.rect(0, sol - 36 * e - 2, L, 57 * e);
    g.clip();
    peindreDecor(g, l.id, floor(cx - (DECOR_L * e) / 2), floor(sol - 36 * e + (1 - monte(w, 0, 420)) * 60), e, w + 2000);
    px(g, 0, floor(sol - 36 * e + (1 - monte(w, 0, 420)) * 60), L, 2, '#ffd24a');
    g.restore();
    return;
  }
  if (l.genre === 'w') {
    for (let i = 0; i < 5; i++) {
      const v = (w / 430 + h(i)) % 1;
      const n = floor(w / 430 + h(i));
      if (v < 0.5)
        eclair(g, cx + (h(n, i) - 0.5) * L, -4, cx + (h(n, i + 9) - 0.5) * L * 1.1, sol + 10, (n + i) % 11, '#ffd24a', '#ffffff', 1 - v * 2);
    }
  } else if (l.genre === 's') {
    // Un mur de flammes, et trois coups de griffes en travers.
    for (let i = 0; i < 70; i++) {
      const v = (h(i) + w / 1000) % 1;
      flammeche(g, h(i, 1) * L, sol + 20 - v * 120, 15 * (1 - v), v, FEU, (1 - v) * 0.9);
    }
    for (let i = 0; i < 3; i++) {
      const v = monte(w, 60 + i * 60, 220 + i * 60);
      const a = 1 - monte(w, 500, 1300) * 0.7;
      for (let j = 0; j < 90 * v; j++) {
        const u = j / 90;
        const e = sin(u * PI) * 7 + 1;
        px(g, cx + 70 - u * 130 + i * 26 - 26, cy - 100 + u * 150 + i * 5, e, 2, i === 1 ? '#ffffff' : '#ffe9b0', a);
      }
    }
  } else if (l.genre === 'p') {
    // Des rubans aux couleurs du pelage.
    const { c } = pelageDe(apres.pelage);
    const cs = [...new Set([c.B, c.O, c.M, c.W, c.D])];
    for (let j = 0; j < 7; j++)
      for (let x = 0; x < L; x += 2) {
        const y = cy - 90 + j * 27 + sin(x / 27 + w / 260 + j * 1.3) * 13;
        px(g, x, y, 2, 8 + sin(x / 19 - w / 300 + j) * 4, cs[j % cs.length], 0.85);
        px(g, x, y, 2, 1, '#ffffff', 0.7);
      }
  } else if (l.genre === 't') {
    for (let i = 0; i < 70; i++) {
      const v = (h(i) + w / 1500) % 1;
      const [x, y] = [h(i, 1) * (L + 120) - v * 110, v * (H + 40) - 20];
      for (let j = 0; j < 8; j++) px(g, x + j * 2, y - j * 2.2, 3 - j * 0.3, 3 - j * 0.3, i % 3 ? '#ffe27a' : '#ffffff', 1 - j / 8);
    }
  } else
    // Un objet, une aura : des anneaux d'or qui se referment sur lui.
    for (let i = 0; i < 5; i++) {
      const v = (w / 1100 + i / 5) % 1;
      const R = 125 * (1 - v) + 22;
      for (let j = 0; j < 120; j++) {
        const a = (j / 120) * PI * 2 + w / 900 + i;
        if (j % 10 < 7) px(g, cx + cos(a) * R, cy + sin(a) * R, 2, 2, i % 2 ? '#ffffff' : '#ffe27a', sin(v * PI));
      }
    }
}

/** Le nom, en grand : chaque caractère tombe et s'écrase. `w` : depuis le premier. */
function enseigne(g: Ctx, texte: string, L: number, y: number, w: number) {
  const cs = [...texte];
  const pas = min(52, (L - 14) / cs.length);
  const haut = pas + 16;
  const o = monte(w, 0, 160);
  // La bande d'encre qui le porte, aux bords déchirés.
  for (let i = 0; i < haut; i++) {
    const b = (i < 3 || i > haut - 4 ? 0.12 : 0.02) + h(i, 5) * 0.05;
    px(g, L * b * 0.6, y - haut / 2 + i, L * o * (1 - b * 1.2), 1, '#12040a', 0.9);
  }
  px(g, 0, y - haut / 2 - 3, L * o, 1, '#ffd24a');
  px(g, L * (1 - o), y + haut / 2 + 2, L * o, 1, '#ffd24a');
  cs.forEach((ch, i) => {
    const t = w - 60 - i * 85;
    if (t < 0) return;
    const u = monte(t, 0, 130);
    const e = ((pas - 3) / 32) * (1 + (1 - u) * 1.9);
    const x = L / 2 + (i - (cs.length - 1) / 2) * pas;
    pinceau(g, ch, 32, x + 1.5, y + 2, e, '#b01c22', 1, u);
    pinceau(g, ch, 32, x, y, e, melange('#fff3c8', '#ffffff', 1 - monte(t, 130, 420)), 1, u);
    if (t > 110 && t < 520)
      for (let j = 0; j < 9; j++) {
        const v = (t - 110) / 410;
        const a = h(j, i) * PI * 2;
        px(g, x + cos(a) * pas * (0.4 + v * 0.7), y + sin(a) * pas * (0.4 + v * 0.7), 2, 2, j % 2 ? '#ffd24a' : '#ffffff', 1 - v);
      }
  });
}

/** `avant` : comme il est ; `apres` : comme il sera. */
export function sommet(r: 3 | 4, avant: Choix, apres: Choix, etape: number, lot: Lot): (v: Vue) => void {
  const { couleur, clair } = RARETES[r];
  const corps = new Corps();
  const yeux = new Corps();
  const gros = document.createElement('canvas');
  const loupe = toileFine(gros, 132, 124);
  const tableau = (c: Choix) => ({ pelage: pelageDe(c.pelage), tenue: tenueDe(c), soir: true, fin: true });
  let coup = false;
  let frappe = false;
  const ombreDe = (g: Ctx, x: number, y: number, k: number, dt: number, contre: string) => {
    corps.avancer(
      dt,
      { mouvement: 'fier', allure: { foulee: 0, elan: 0 }, dir: 1, regard: null, dx: 0, dy: 0, bascule: 0, roule: 0, yeux: 'malins' },
      max(1, etape),
    );
    g.save();
    g.translate(floor(x), floor(y));
    g.scale(k, k);
    const o = tableau(apres);
    dessinerRenard(g, corps, 0, 0, { ...o, tenue: o.tenue.filter((z) => !z.startsWith('o:')), ombre: contre });
    g.restore();
  };

  if (r === 3)
    return ({ ctx: g, l, h: H, t, dt }) => {
      if (!coup) (sonGacha('bond', 3), (coup = true));
      const cx = l / 2;
      const sol = H * 0.62;
      px(g, 0, 0, l, H, '#0d0a18');
      rayons(g, cx, sol - 40, l, H, 14, t / 1900, couleur, 0.16 * monte(t, 150, 600));
      const w = 6 + monte(t, 60, 520) * min(l * 0.34, 74) + sin(t / 40) * 1.5;
      for (const [q, c, a] of [
        [1.5, couleur, 0.24],
        [1.2, couleur, 0.4],
        [1, clair, 0.75],
        [0.72, '#fffbe8', 0.9],
      ] as const)
        px(g, cx - w * q, 0, w * q * 2, sol + 4, c, a);
      for (let i = 0; i < 26; i++) {
        const v = (h(i) + t / 700) % 1;
        px(g, cx + (h(i, 1) - 0.5) * w * 3, sol - v * sol, 2, 5 + h(i, 2) * 12, i % 2 ? clair : '#ffffff', 0.9 * sin(v * PI));
      }
      for (let i = 0; i < 4; i++) {
        const v = (t / 620 + i / 4) % 1;
        for (let j = 0; j < 90; j++) {
          const a = (j / 90) * PI * 2;
          px(g, cx + cos(a) * (w + v * 60), sol + 3 + sin(a) * (4 + v * 15), 2, 1, clair, 1 - v);
        }
      }
      if (t > 330) ombreDe(g, cx, sol + 2, 2, dt, '#3a2408');
      const k = monte(t, 520, 780);
      if (k > 0) {
        const e = 2 + (1 - k) * 3;
        // Deux passes décalées : le trait s'épaissit, doré dessous, brun dessus.
        for (const [dx, dy, col] of [
          [2, 3, '#e8a93a'],
          [1, 0, '#6a2c08'],
          [0, 0, '#6a2c08'],
        ] as const) {
          pinceau(g, '特', 24, cx - 13 * e + dx, H * 0.2 + dy, e, col, 1, k);
          pinceau(g, '上', 24, cx + 13 * e + dx, H * 0.2 + dy, e, col, 1, k);
        }
      }
      px(g, 0, 0, l, H, '#ffffff', max(1 - t / 160, monte(t, 1260, 1480)));
    };

  return ({ ctx: g, l, h: H, t, dt }) => {
    if (!coup) (sonGacha('kiwami'), (coup = true));
    const [cx, cy] = [l / 2, H * 0.45];
    const tremble = (a: number) => max(0, 1 - (t - a) / 240) * (t >= a ? 1 : 0);
    const nom = [...lot.ja].slice(0, 6).reduce((n, _, i) => n + tremble(NOM_KIWAMI + 170 + i * 85) * 0.7, 0);
    if (t >= NOM_KIWAMI && !frappe) (sonGacha('bond', 4), (frappe = true));
    const q = tremble(0) + tremble(400) + tremble(800) + tremble(2350) + nom;
    if (q > 0) g.translate(floor(sin(t / 9) * q * 4), floor(cos(t / 11) * q * 4));
    px(g, -6, -6, l + 12, H + 12, '#0a0208');
    if (t < 2350) {
      // Le noir, une braise, et 極 qui se trace en deux coups de pinceau.
      rayons(g, cx, cy, l, H, 11, t / 5200, couleur, 0.1 + 0.08 * tremble(400) + 0.08 * tremble(800));
      const e = min(l / 40, H / 60);
      const k = monte(t, 60, 860);
      const a = 1 - monte(t, 1150, 1400) * 0.72;
      pinceau(g, '極', 32, cx + 3, cy + 3, e, '#4a0a10', k, a);
      pinceau(g, '極', 32, cx, cy, e, melange(couleur, '#ffffff', tremble(800) * 0.8), k, a);
      if (t > 780)
        for (let i = 0; i < 40; i++) {
          const v = min(1, (t - 780) / 620);
          const b = h(i) * PI * 2;
          const R = (40 + h(i, 1) * 100) * sqrt(v);
          const w = 1 + h(i, 2) * 4 * (1 - v);
          px(g, cx + cos(b) * R, cy + sin(b) * R + v * v * 40, w, w, i % 4 ? couleur : clair, 1 - v);
        }
      // Ses yeux, en gros plan, dans une bande qui traverse l'écran.
      const u = monte(t, 1150, 1330) * (1 - monte(t, 2180, 2340));
      if (u > 0) {
        yeux.avancer(
          dt,
          {
            mouvement: 'assis',
            allure: { foulee: 0, elan: 0 },
            dir: 1,
            regard: null,
            dx: 0,
            dy: 0,
            bascule: 0,
            roule: 0,
            yeux: t < 1620 ? 'fermes' : 'malins',
          },
          max(1, etape),
        );
        yeux.tourne = 0.75;
        loupe.clearRect(0, 0, 132, 124);
        const b = dessinerRenard(loupe, yeux, 66, 98, { ...tableau(avant), contre: { c: couleur, force: 1 } });
        yeux.tourne = 0;
        const hb = min(110, H * 0.27) * u;
        const y0 = floor(cy - hb / 2);
        g.save();
        g.beginPath();
        g.rect(0, y0, l, hb);
        g.clip();
        px(g, 0, y0, l, hb, melange(couleur, '#1a0408', 0.55));
        for (let i = 0; i < 34; i++) {
          const X = ((((h(i) * l * 1.6 - t * (0.35 + h(i, 1) * 0.6)) % (l * 1.6)) + l * 1.6) % (l * 1.6)) - l * 0.3;
          px(g, X, y0 + h(i, 2) * hb, 22 + h(i, 3) * 50, 1 + (i % 3 === 0 ? 1 : 0), i % 2 ? couleur : clair, 0.55);
        }
        const Z = max(7, min(11, Math.round(l / 26)));
        const glisse = (1 - monte(t, 1150, 1420)) * l * 0.8 - (t - 1400) * 0.006;
        g.drawImage(gros, cx - (b.tete.x + 1) * Z + glisse, cy - (b.tete.y + 1.6) * Z, 132 * Z, 124 * Z);
        // L'éclat quand il les ouvre.
        const v = (t - 1620) / 420;
        if (v > 0 && v < 1) {
          const L = 70 * sin(v * PI);
          for (const s of [-1, 1]) {
            px(g, cx + s * 5.2 * Z - L / 2, cy, L, 2, '#ffffff', 1 - v);
            px(g, cx + s * 5.2 * Z - 1, cy - L / 5, 2, L / 2.5, '#ffffff', 1 - v);
          }
        }
        px(g, 0, y0, l, 2, clair);
        px(g, 0, y0 + hb - 2, l, 2, clair);
        g.restore();
      }
    } else {
      // La lumière éclate derrière lui : on ne voit encore que son ombre.
      const w = t - 2350;
      px(g, -6, -6, l + 12, H + 12, melange(couleur, '#3a0610', 0.4));
      rayons(g, cx, cy, l, H, 18, w / 1300, '#ffd24a', 0.55);
      rayons(g, cx, cy, l, H, 9, -w / 1700, '#fff3c0', 0.4);
      fond(g, lot, apres, cx, cy, l, H, w);
      for (let i = 0; i < 5; i++) {
        g.globalAlpha = 0.2;
        g.fillStyle = '#fffbe0';
        g.beginPath();
        g.arc(cx, cy, (94 - i * 14) * (0.8 + pow(min(1, w / 300), 0.5) * 0.4) + sin(w / 60 + i) * 2, 0, PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      const k = l > 250 ? 3 : 2;
      ombreDe(g, cx, cy + 22 * k + 2, k, dt, '#1a0408');
      for (let i = 0; i < 60; i++) {
        const v = (h(i) + w / 900) % 1;
        const x = h(i, 1) * l + sin(w / 160 + i) * 6;
        px(g, x, H - v * H, 2 + (i % 2), 2 + (i % 2), ['#ffd24a', '#ffffff', clair][i % 3], abs(sin(v * PI)));
      }
      if (t > NOM_KIWAMI) enseigne(g, lot.ja, l, max(H * 0.14, cy - 118), t - NOM_KIWAMI);
    }
    px(g, -6, -6, l + 12, H + 12, '#ffffff', max(1 - t / 110, 0.9 * tremble(2350), monte(t, 4840, 5080)));
  };
}
