// 景 Le paysage de la voie : un lavis d'encre qui vit. L'étape donne le lieu, l'heure donne le ciel
// (le soleil avance, la lune a sa vraie phase), la saison donne la neige, les pétales, les
// lucioles ou les feuilles, et chaque jour a sa brume. Tout est dessiné ici, sans image.
//
// Le fond est peint une fois ; seuls la brume et ce qui tombe bougent, à petite cadence, et
// seulement quand c'est à l'écran. Avec « réduire les animations », le paysage est fixe.

import { useEffect, useRef } from 'preact/hooks';
import { hache } from '../srs';
import { ambianceA, cleJour, type Ambiance } from '../temps';

type Rvb = [number, number, number];
const hex = (h: string): Rvb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rvb;
const mix = (a: Rvb, b: Rvb, k: number): Rvb => a.map((v, i) => Math.round(v + (b[i] - v) * k)) as Rvb;
const css = (c: Rvb, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

interface Lumiere {
  haut: Rvb;
  milieu: Rvb;
  horizon: Rvb;
  /** L'encre, du plus loin au plus près. */
  loin: Rvb;
  pres: Rvb;
  brume: Rvb;
  astre: Rvb;
  nuit: boolean;
}
const L = (haut: string, milieu: string, horizon: string, loin: string, pres: string, brume: string, astre: string, nuit = false): Lumiere => ({
  haut: hex(haut),
  milieu: hex(milieu),
  horizon: hex(horizon),
  loin: hex(loin),
  pres: hex(pres),
  brume: hex(brume),
  astre: hex(astre),
  nuit,
});
const LUMIERES = {
  aube: L('#dfe3e2', '#f3e2d2', '#f6cdb4', '#b9aeb0', '#4a4248', '#fbeee2', '#dd5a3c'),
  jour: L('#cfdcdd', '#e9ebe2', '#f6efdf', '#a9b8b8', '#33403f', '#f8f3e8', '#d1432a'),
  dore: L('#e3dccb', '#f4dcb4', '#f3b98a', '#c0a594', '#4b3a34', '#fbe7cb', '#d9482a'),
  crepuscule: L('#191a2c', '#40273a', '#a8452e', '#4b3444', '#0d0a0d', '#5c3138', '#f0a070', true),
  nuit: L('#0b0d18', '#141527', '#33202a', '#2c2c40', '#07070b', '#2a2433', '#f4ead2', true),
};

/** La lumière du moment, dans les limites de l'ambiance choisie : claire le jour, sombre le soir. */
function lumiere(ambiance: Ambiance, h: number): Lumiere {
  if (ambiance === 'soir') return (h >= 18 && h < 20.5) || (h >= 5.5 && h < 8) ? LUMIERES.crepuscule : LUMIERES.nuit;
  if (h < 9) return LUMIERES.aube;
  return h >= 15.5 ? LUMIERES.dore : LUMIERES.jour;
}

export type Saison = 'hiver' | 'printemps' | 'ete' | 'automne';
export const saisonDu = (d: Date): Saison => (['hiver', 'hiver', 'printemps', 'printemps', 'printemps', 'ete', 'ete', 'ete', 'automne', 'automne', 'automne', 'hiver'] as const)[d.getMonth()];

/** Phase de la lune, de 0 (nouvelle) à 1, 0,5 étant la pleine lune. */
export const phaseLune = (d: Date) => ((((+d - Date.UTC(2000, 0, 6, 18, 14)) / 86400_000) % 29.530588) + 29.530588) % 29.530588 / 29.530588;

function graine(n: number) {
  let s = n >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Ctx = CanvasRenderingContext2D;
interface Scene {
  c: Ctx;
  w: number;
  h: number;
  /** Unité : les objets gardent leur taille d'un écran à l'autre. */
  u: number;
  l: Lumiere;
  s: Saison;
  r: () => number;
}

/** Une ligne de crête par milieux déplacés : irrégulière comme un trait de pinceau. */
function crete(r: () => number, n: number, rudesse: number): number[] {
  const pts = new Array(n + 1).fill(0);
  let pas = n;
  let amp = 1;
  pts[0] = r() * 0.6;
  pts[n] = r() * 0.6;
  while (pas > 1) {
    const m = pas / 2;
    for (let i = m; i < n; i += pas) pts[i] = (pts[i - m] + pts[i + m]) / 2 + (r() - 0.5) * amp;
    amp *= rudesse;
    pas = m;
  }
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  return pts.map((p) => (p - min) / (max - min || 1));
}

/** Un lavis : l'encre est dense sur la crête et se perd dans la brume plus bas. */
function lavis(sc: Scene, trace: (c: Ctx) => void, haut: number, bas: number, coul: Rvb, force: number, fin = 0) {
  const { c } = sc;
  const g = c.createLinearGradient(0, haut, 0, bas);
  g.addColorStop(0, css(coul, force));
  g.addColorStop(0.45, css(coul, force * 0.72));
  g.addColorStop(1, css(coul, fin));
  c.fillStyle = g;
  c.beginPath();
  trace(c);
  c.fill();
}

function montagnes(sc: Scene, base: number, haut: number, prof: number, rudesse = 0.5, neige = false) {
  const { w, r, l } = sc;
  const pts = crete(r, 128, rudesse);
  const y = (k: number) => base - pts[k] * haut;
  const coul = mix(l.loin, l.pres, prof);
  const trace = (c: Ctx) => {
    c.moveTo(0, base + haut * 0.6);
    for (let k = 0; k <= 128; k++) c.lineTo((k / 128) * w, y(k));
    c.lineTo(w, base + haut * 0.6);
    c.closePath();
  };
  lavis(sc, trace, base - haut, base + haut * 0.55, coul, 0.35 + prof * 0.5);
  if (neige) {
    // La neige tient sur les sommets et se perd en descendant.
    const { c } = sc;
    c.save();
    c.beginPath();
    trace(c);
    c.clip();
    const g = c.createLinearGradient(0, base - haut, 0, base - haut * 0.25);
    const blanc = l.nuit ? hex('#8d93ad') : hex('#ffffff');
    g.addColorStop(0, css(blanc, l.nuit ? 0.42 : 0.9));
    g.addColorStop(1, css(blanc, 0));
    c.fillStyle = g;
    // Des coulées en dents, sous chaque sommet.
    c.beginPath();
    c.moveTo(0, base - haut * 1.1);
    for (let k = 0; k <= 128; k += 2) c.lineTo((k / 128) * w, y(k) + haut * (k % 4 ? 0.12 : 0.34) * pts[k]);
    c.lineTo(w, base - haut * 1.1);
    c.fill();
    c.restore();
  }
}

function fuji(sc: Scene, x: number, base: number, haut: number, large: number) {
  const { c, l, r } = sc;
  const cime = large * 0.075;
  const trace = (k: Ctx) => {
    k.moveTo(x - large, base);
    k.bezierCurveTo(x - large * 0.5, base - haut * 0.2, x - large * 0.22, base - haut * 0.72, x - cime, base - haut);
    k.lineTo(x - cime * 0.4, base - haut * 0.975);
    k.lineTo(x + cime * 0.2, base - haut * 1.004);
    k.lineTo(x + cime, base - haut * 0.985);
    k.bezierCurveTo(x + large * 0.24, base - haut * 0.7, x + large * 0.52, base - haut * 0.18, x + large, base);
    k.closePath();
  };
  lavis(sc, trace, base - haut, base, mix(l.loin, l.pres, l.nuit ? 0.12 : 0.42), l.nuit ? 0.95 : 0.8);
  // Le manteau de neige, avec ses coulées.
  c.save();
  c.beginPath();
  trace(c);
  c.clip();
  const bas = base - haut * (sc.s === 'ete' ? 0.86 : sc.s === 'hiver' ? 0.52 : 0.66);
  const g = c.createLinearGradient(0, base - haut, 0, bas + haut * 0.12);
  const blanc = l.nuit ? hex('#a9adc6') : hex('#fffdf8');
  g.addColorStop(0, css(blanc, l.nuit ? 0.75 : 0.98));
  g.addColorStop(1, css(blanc, l.nuit ? 0.2 : 0.6));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - large, base - haut * 1.1);
  c.lineTo(x + large, base - haut * 1.1);
  const n = 22;
  for (let k = n; k >= 0; k--) {
    const px = x - large * 0.5 + (k / n) * large;
    c.lineTo(px, bas + (k % 2 ? -1 : 1) * haut * (0.03 + r() * 0.09));
  }
  c.closePath();
  c.fill();
  c.restore();
}

/** Un cèdre : un tronc fin, des étages de branches qui tombent. */
function cedre(sc: Scene, x: number, y: number, t: number, coul: Rvb, a = 1) {
  const { c, r, s, l } = sc;
  c.fillStyle = css(coul, a);
  c.fillRect(x - t * 0.018, y - t * 0.95, t * 0.036, t * 0.95);
  const etages = 9;
  for (let i = 0; i < etages; i++) {
    const k = i / (etages - 1);
    const yy = y - t + k * t * 0.8;
    const larg = t * (0.035 + k * 0.17) * (0.85 + r() * 0.3);
    c.beginPath();
    c.moveTo(x, yy - t * 0.07);
    c.quadraticCurveTo(x + larg * 0.5, yy + t * 0.01, x + larg, yy + t * 0.07);
    c.quadraticCurveTo(x, yy + t * 0.035, x - larg, yy + t * 0.065);
    c.quadraticCurveTo(x - larg * 0.5, yy, x, yy - t * 0.07);
    c.fill();
    if (s === 'hiver' && !(i % 2)) {
      c.fillStyle = css(l.nuit ? hex('#8d93ad') : hex('#ffffff'), a * (l.nuit ? 0.35 : 0.8));
      c.beginPath();
      c.moveTo(x, yy - t * 0.07);
      c.quadraticCurveTo(x + larg * 0.4, yy - t * 0.01, x + larg * 0.75, yy + t * 0.04);
      c.quadraticCurveTo(x + larg * 0.3, yy + t * 0.012, x - larg * 0.1, yy - t * 0.03);
      c.fill();
      c.fillStyle = css(coul, a);
    }
  }
}

/** Un pin penché de rivage ou de col : un tronc tordu et des nuages d'aiguilles. */
function pin(sc: Scene, x: number, y: number, t: number, sens: 1 | -1, coul: Rvb) {
  const { c, r, s, l } = sc;
  c.strokeStyle = css(coul);
  c.lineCap = 'round';
  const P = (a: number, b: number): [number, number] => [x + sens * a * t, y - b * t];
  c.lineWidth = t * 0.065;
  c.beginPath();
  c.moveTo(...P(0, -0.05));
  c.bezierCurveTo(...P(0.02, 0.3), ...P(0.3, 0.32), ...P(0.26, 0.62));
  c.stroke();
  c.lineWidth = t * 0.035;
  for (const [a, b, d, e] of [
    [0.24, 0.45, 0.62, 0.52],
    [0.27, 0.55, -0.12, 0.7],
    [0.26, 0.6, 0.42, 0.86],
  ]) {
    c.beginPath();
    c.moveTo(...P(a, b));
    c.quadraticCurveTo(...P((a + d) / 2, b + 0.02), ...P(d, e));
    c.stroke();
  }
  for (const [a, b, rx] of [
    [0.66, 0.54, 0.27],
    [0.44, 0.6, 0.18],
    [-0.16, 0.72, 0.24],
    [0.06, 0.78, 0.17],
    [0.44, 0.9, 0.27],
    [0.2, 0.98, 0.16],
  ]) {
    const [px, py] = P(a, b);
    // Un nuage d'aiguilles : plat dessous, bosselé dessus.
    c.fillStyle = css(coul, 0.96);
    c.beginPath();
    for (let k = 0; k < 5; k++) c.ellipse(px + (k - 2) * rx * t * 0.36, py - t * 0.02 - (2 - Math.abs(k - 2)) * t * 0.022, rx * t * 0.36, t * (0.055 + r() * 0.02), 0, 0, Math.PI * 2);
    c.fill();
    if (s === 'hiver') {
      c.fillStyle = css(l.nuit ? hex('#8d93ad') : hex('#ffffff'), l.nuit ? 0.4 : 0.9);
      c.beginPath();
      c.ellipse(px, py - t * 0.075, rx * t * 0.62, t * 0.022, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
}

/** Un arbre à fleurs ou à feuilles, selon la saison (nu et blanc l'hiver). */
function arbre(sc: Scene, x: number, y: number, t: number, coul: Rvb) {
  const { c, r, s, l } = sc;
  c.strokeStyle = css(coul);
  c.lineCap = 'round';
  const bouts: [number, number][] = [];
  const branche = (bx: number, by: number, ang: number, lon: number, ep: number, n: number) => {
    const ex = bx + Math.cos(ang) * lon;
    const ey = by + Math.sin(ang) * lon;
    c.lineWidth = ep;
    c.beginPath();
    c.moveTo(bx, by);
    c.quadraticCurveTo(bx + Math.cos(ang + 0.3) * lon * 0.5, by + Math.sin(ang + 0.3) * lon * 0.5, ex, ey);
    c.stroke();
    if (n <= 2) bouts.push([ex, ey]);
    if (!n) return;
    branche(ex, ey, ang - 0.35 - r() * 0.35, lon * 0.72, ep * 0.62, n - 1);
    branche(ex, ey, ang + 0.3 + r() * 0.35, lon * 0.7, ep * 0.6, n - 1);
  };
  branche(x, y, -Math.PI / 2 + 0.08, t * 0.32, t * 0.055, 4);
  const teinte = { hiver: l.nuit ? hex('#8d93ad') : hex('#ffffff'), printemps: hex('#eda9b4'), ete: hex('#5f7f56'), automne: hex('#c8492c') }[s];
  const col = l.nuit ? mix(teinte, l.haut, 0.45) : teinte;
  for (const [px, py] of bouts)
    for (let k = 0; k < (s === 'hiver' ? 1 : 5); k++) {
      c.fillStyle = css(col, s === 'hiver' ? 0.7 : 0.35 + r() * 0.4);
      c.beginPath();
      c.arc(px + (r() - 0.5) * t * 0.16, py + (r() - 0.5) * t * 0.12, t * (s === 'hiver' ? 0.012 : 0.02 + r() * 0.035), 0, 7);
      c.fill();
    }
}

/** Un toit japonais : la pente creuse, les bords relevés. Renvoie l'encre du mur dessous. */
function toit(sc: Scene, x: number, y: number, larg: number, haut: number, coul: Rvb) {
  const { c, s, l } = sc;
  const forme = (dy: number) => {
    c.beginPath();
    c.moveTo(x - larg * 0.62, y - haut * 0.1 + dy);
    c.quadraticCurveTo(x - larg * 0.34, y - haut * 0.18 + dy, x - larg * 0.2, y - haut + dy);
    c.lineTo(x + larg * 0.2, y - haut + dy);
    c.quadraticCurveTo(x + larg * 0.34, y - haut * 0.18 + dy, x + larg * 0.62, y - haut * 0.1 + dy);
    c.quadraticCurveTo(x + larg * 0.3, y + haut * 0.08 + dy, x, y + haut * 0.08 + dy);
    c.quadraticCurveTo(x - larg * 0.3, y + haut * 0.08 + dy, x - larg * 0.62, y - haut * 0.1 + dy);
    c.fill();
  };
  c.fillStyle = css(coul);
  forme(0);
  if (s === 'hiver') {
    c.fillStyle = css(l.nuit ? hex('#8d93ad') : hex('#ffffff'), l.nuit ? 0.5 : 0.93);
    c.save();
    c.beginPath();
    c.rect(x - larg, y - haut * 1.4, larg * 2, haut * 1.18);
    c.clip();
    forme(-haut * 0.09);
    c.restore();
  }
}

function lueur(sc: Scene, x: number, y: number, ray: number, coul = '#ffb45e', a = 0.8) {
  const { c } = sc;
  const g = c.createRadialGradient(x, y, 0, x, y, ray);
  const k = hex(coul);
  g.addColorStop(0, css(k, a));
  g.addColorStop(0.3, css(k, a * 0.35));
  g.addColorStop(1, css(k, 0));
  c.save();
  c.globalCompositeOperation = 'screen';
  c.fillStyle = g;
  c.fillRect(x - ray, y - ray, ray * 2, ray * 2);
  c.restore();
}

function maison(sc: Scene, x: number, y: number, t: number, coul: Rvb) {
  const { c, l } = sc;
  const larg = t * 1.25;
  c.fillStyle = css(mix(coul, l.brume, l.nuit ? 0.08 : 0.2));
  c.fillRect(x - larg * 0.4, y - t * 0.42, larg * 0.8, t * 0.42);
  // Les shōji : éclairés le soir.
  const n = 4;
  for (let i = 0; i < n; i++) {
    c.fillStyle = l.nuit ? css(hex('#ffc070'), 0.92) : css(hex('#fbf3e2'), 0.9);
    c.fillRect(x - larg * 0.33 + (i * larg * 0.66) / n + 1, y - t * 0.33, (larg * 0.66) / n - 2, t * 0.25);
  }
  if (l.nuit) lueur(sc, x, y - t * 0.2, t * 1.1, '#ff9a4a', 0.45);
  toit(sc, x, y - t * 0.4, larg, t * 0.42, coul);
}

function torii(sc: Scene, x: number, y: number, t: number) {
  const { c, l } = sc;
  const rouge = l.nuit ? hex('#b5371f') : hex('#cc4027');
  const noir = mix(l.pres, rouge, 0.15);
  c.fillStyle = css(rouge);
  for (const k of [-1, 1]) {
    c.beginPath();
    c.moveTo(x + k * t * 0.36, y - t * 0.86);
    c.lineTo(x + k * t * 0.29, y - t * 0.86);
    c.lineTo(x + k * t * 0.32, y);
    c.lineTo(x + k * t * 0.41, y);
    c.fill();
  }
  c.fillRect(x - t * 0.44, y - t * 0.68, t * 0.88, t * 0.065);
  c.fillRect(x - t * 0.035, y - t * 0.86, t * 0.07, t * 0.2);
  const lint = (yy: number, ep: number, lg: number, col: Rvb) => {
    c.fillStyle = css(col);
    c.beginPath();
    c.moveTo(x - lg, yy - t * 0.05);
    c.quadraticCurveTo(x, yy + t * 0.03, x + lg, yy - t * 0.05);
    c.lineTo(x + lg * 0.97, yy + ep - t * 0.04);
    c.quadraticCurveTo(x, yy + ep + t * 0.03, x - lg * 0.97, yy + ep - t * 0.04);
    c.fill();
  };
  lint(y - t * 0.92, t * 0.07, t * 0.56, rouge);
  lint(y - t * 0.975, t * 0.05, t * 0.6, noir);
  if (sc.s === 'hiver') lint(y - t * 1.0, t * 0.03, t * 0.57, l.nuit ? hex('#8d93ad') : hex('#ffffff'));
}

function pagode(sc: Scene, x: number, y: number, t: number, coul: Rvb) {
  const { c, l } = sc;
  const etages = 5;
  for (let i = 0; i < etages; i++) {
    const larg = t * (0.36 - i * 0.038);
    const yy = y - (i * t * 0.72) / etages;
    c.fillStyle = css(mix(coul, l.nuit ? hex('#ff9a4a') : hex('#cc4027'), l.nuit ? 0.25 : 0.3));
    c.fillRect(x - larg * 0.3, yy - t * 0.15, larg * 0.6, t * 0.15);
    if (l.nuit) {
      c.fillStyle = css(hex('#ffc070'), 0.85);
      for (const k of [-0.18, 0, 0.18]) c.fillRect(x + larg * k - larg * 0.04, yy - t * 0.085, larg * 0.08, t * 0.05);
    }
  }
  for (let i = 0; i < etages; i++) toit(sc, x, y - (i * t * 0.72) / etages - t * 0.09, t * (0.46 - i * 0.045), t * 0.075, coul);
  c.strokeStyle = css(coul);
  c.lineWidth = Math.max(1, t * 0.014);
  c.beginPath();
  c.moveTo(x, y - t * 0.74);
  c.lineTo(x, y - t * 1.0);
  c.stroke();
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.moveTo(x - t * 0.022, y - t * (0.8 + i * 0.026));
    c.lineTo(x + t * 0.022, y - t * (0.8 + i * 0.026));
    c.stroke();
  }
  if (l.nuit) lueur(sc, x, y - t * 0.3, t * 0.75, '#ff8a3a', 0.32);
}

function sol(sc: Scene, y0: number, bosse: number, coul: Rvb, a = 1) {
  const { w, h, r } = sc;
  const ph = r() * 6;
  lavis(
    sc,
    (c) => {
      c.moveTo(0, h);
      for (let i = 0; i <= 40; i++) c.lineTo((i / 40) * w, y0 + Math.sin(i * 0.17 + ph) * bosse + Math.sin(i * 0.41 + ph * 2) * bosse * 0.4);
      c.lineTo(w, h);
      c.closePath();
    },
    y0 - bosse,
    h,
    coul,
    a,
    a * 0.75,
  );
}

function bandeBrume(sc: Scene, y: number, ep: number, a: number) {
  const { c, w, l } = sc;
  const g = c.createLinearGradient(0, y - ep, 0, y + ep);
  g.addColorStop(0, css(l.brume, 0));
  g.addColorStop(0.5, css(l.brume, a));
  g.addColorStop(1, css(l.brume, 0));
  c.fillStyle = g;
  c.fillRect(0, y - ep, w, ep * 2);
}

function astre(sc: Scene, m: Date, h: number) {
  const { c, w, h: H, u, l } = sc;
  if (l.nuit) {
    for (let i = 0; i < Math.round((w * H) / 2600); i++) {
      c.fillStyle = css(hex('#fff4de'), 0.15 + sc.r() * 0.6);
      c.beginPath();
      c.arc(sc.r() * w, sc.r() * H * 0.55, (0.4 + sc.r() * 0.7) * Math.max(1, u * 0.8), 0, 7);
      c.fill();
    }
    const p = phaseLune(m);
    const R = 17 * u;
    const x = w * 0.6;
    const y = H * 0.27;
    lueur(sc, x, y, R * 5, '#ffe2b0', 0.12 + 0.3 * (1 - Math.abs(p - 0.5) * 2));
    c.fillStyle = css(mix(l.haut, l.astre, 0.1));
    c.beginPath();
    c.arc(x, y, R, 0, 7);
    c.fill();
    // La part éclairée : un demi-disque et le terminateur, une ellipse.
    const croit = p < 0.5;
    const k = Math.cos(p * Math.PI * 2);
    c.fillStyle = css(l.astre, 0.96);
    c.beginPath();
    c.arc(x, y, R, -Math.PI / 2, Math.PI / 2, !croit);
    c.ellipse(x, y, Math.abs(k) * R, R, 0, Math.PI / 2, -Math.PI / 2, croit ? k > 0 : k < 0);
    c.fill();
    return;
  }
  // Le soleil d'estampe, un disque plein : il se lève à gauche, se couche à droite.
  const k = Math.max(0, Math.min(1, (h - 7) / 12));
  const R = 25 * u;
  const x = w * (0.3 + k * 0.42);
  const y = H * (0.44 - Math.sin(k * Math.PI) * 0.13);
  const g = c.createRadialGradient(x, y, R * 0.6, x, y, R * 3.4);
  g.addColorStop(0, css(l.astre, 0.22));
  g.addColorStop(1, css(l.astre, 0));
  c.fillStyle = g;
  c.fillRect(x - R * 4, y - R * 4, R * 8, R * 8);
  const d = c.createLinearGradient(0, y - R, 0, y + R);
  d.addColorStop(0, css(l.astre, 0.95));
  d.addColorStop(1, css(l.astre, 0.62));
  c.fillStyle = d;
  c.beginPath();
  c.arc(x, y, R, 0, 7);
  c.fill();
}

const LIEUX: ((sc: Scene) => void)[] = [
  // 里 Le village : des toits au pied des collines, un torii.
  (sc) => {
    const { w, h, u, l, s } = sc;
    const hiver = s === 'hiver';
    montagnes(sc, h * 0.62, h * 0.26, 0.08, 0.5, hiver);
    montagnes(sc, h * 0.72, h * 0.17, 0.35, 0.55, hiver);
    bandeBrume(sc, h * 0.72, h * 0.09, 0.75);
    sol(sc, h * 0.82, 5 * u, mix(l.loin, l.pres, 0.5), 0.8);
    const n = mix(l.loin, l.pres, 0.82);
    for (let x = w * 0.04; x < w; x += (26 + sc.r() * 34) * u) if (x > w * 0.62 || x < w * 0.12) cedre(sc, x, h * 0.84, (34 + sc.r() * 26) * u, mix(l.loin, l.pres, 0.55), 0.8);
    maison(sc, w * 0.18, h * 0.86, 40 * u, n);
    maison(sc, w * 0.33, h * 0.845, 30 * u, mix(n, l.loin, 0.25));
    maison(sc, w * 0.82, h * 0.87, 44 * u, n);
    torii(sc, w * 0.585, h * 0.885, 52 * u);
    arbre(sc, w * 0.965, h * 0.9, 96 * u, n);
  },
  // 杉道 Le chemin des cèdres : des troncs dans la brume, des lanternes de pierre.
  (sc) => {
    const { c, w, h, u, l, r } = sc;
    montagnes(sc, h * 0.6, h * 0.24, 0.1, 0.5, sc.s === 'hiver');
    for (const [prof, y, t, pas, a] of [
      [0.22, 0.74, 74, 24, 0.55],
      [0.5, 0.82, 104, 42, 0.78],
    ]) {
      for (let x = -10 * u; x < w + 20 * u; x += (pas + r() * pas) * u) cedre(sc, x, h * y, (t + r() * t * 0.35) * u, mix(l.loin, l.pres, prof), a);
      bandeBrume(sc, h * (y - 0.02), h * 0.1, l.nuit ? 0.6 : 0.82);
    }
    sol(sc, h * 0.87, 4 * u, mix(l.loin, l.pres, 0.7), 0.85);
    // Le sentier clair qui monte entre les arbres.
    c.fillStyle = css(sc.l.nuit ? hex('#4a4258') : hex('#fffaf0'), l.nuit ? 0.5 : 0.75);
    c.beginPath();
    c.moveTo(w * 0.36, h);
    c.bezierCurveTo(w * 0.5, h * 0.94, w * 0.62, h * 0.92, w * 0.53, h * 0.855);
    c.lineTo(w * 0.555, h * 0.855);
    c.bezierCurveTo(w * 0.69, h * 0.92, w * 0.64, h * 0.95, w * 0.62, h);
    c.fill();
    const lanterne = (x: number, y: number, t: number) => {
      const p = mix(l.pres, l.loin, 0.22);
      c.fillStyle = css(p);
      c.fillRect(x - t * 0.07, y - t * 0.5, t * 0.14, t * 0.5);
      c.fillRect(x - t * 0.2, y - t * 0.06, t * 0.4, t * 0.06);
      c.fillRect(x - t * 0.19, y - t * 0.55, t * 0.38, t * 0.06);
      c.fillRect(x - t * 0.15, y - t * 0.78, t * 0.3, t * 0.24);
      c.fillStyle = css(l.nuit ? hex('#ffc070') : hex('#fbf3e2'), 0.95);
      c.fillRect(x - t * 0.08, y - t * 0.74, t * 0.16, t * 0.16);
      toit(sc, x, y - t * 0.76, t * 0.5, t * 0.2, p);
      if (l.nuit) lueur(sc, x, y - t * 0.66, t * 1.5, '#ff9a4a', 0.6);
    };
    lanterne(w * 0.68, h * 0.93, 44 * u);
    lanterne(w * 0.445, h * 0.885, 26 * u);
    lanterne(w * 0.61, h * 0.875, 20 * u);
    cedre(sc, w * 0.05, h * 0.99, 205 * u, l.pres);
    cedre(sc, w * 0.93, h * 1.0, 235 * u, l.pres);
    cedre(sc, w * 0.2, h * 0.93, 135 * u, mix(l.loin, l.pres, 0.86), 0.95);
  },
  // 峠 Le col : le Fuji se découvre, un pin s'accroche.
  (sc) => {
    const { w, h, u, l } = sc;
    fuji(sc, w * 0.4, h * 0.8, h * 0.45, Math.min(w * 0.62, 330 * u));
    bandeBrume(sc, h * 0.74, h * 0.1, 0.85);
    montagnes(sc, h * 0.84, h * 0.13, 0.4, 0.55, false);
    bandeBrume(sc, h * 0.85, h * 0.06, 0.6);
    const { r } = sc;
    const f = r() * 0.02;
    lavis(
      sc,
      (c) => {
        c.moveTo(w, h);
        c.lineTo(w, h * 0.66);
        for (const [a, b] of [
          [0.93, 0.665],
          [0.885, 0.7],
          [0.84, 0.705],
          [0.8, 0.77],
          [0.74, 0.79],
          [0.71, 0.86],
          [0.62, 0.89],
          [0.55, 0.95],
          [0.4, 1],
        ])
          c.lineTo(w * (a + f), h * b);
        c.closePath();
      },
      h * 0.66,
      h,
      l.pres,
      0.97,
      0.8,
    );
    pin(sc, w * 0.86, h * 0.71, 92 * u, -1, l.pres);
    cedre(sc, w * 0.965, h * 0.7, 60 * u, l.pres);
  },
  // 海 La côte : la baie, un torii dans l'eau, des voiles.
  (sc) => {
    const { c, w, h, u, l, r } = sc;
    fuji(sc, w * 0.24, h * 0.71, h * 0.2, 150 * u);
    montagnes(sc, h * 0.715, h * 0.055, 0.25, 0.55);
    const mer = c.createLinearGradient(0, h * 0.7, 0, h);
    const eau = l.nuit ? hex('#131a30') : hex('#7f9fa6');
    mer.addColorStop(0, css(mix(eau, l.horizon, 0.55)));
    mer.addColorStop(1, css(eau));
    c.fillStyle = mer;
    c.fillRect(0, h * 0.705, w, h);
    bandeBrume(sc, h * 0.7, h * 0.035, 0.8);
    // La traînée de l'astre et les traits de vague.
    for (let i = 0; i < 70; i++) {
      const k = r();
      const y = h * (0.715 + k * k * 0.28);
      const lg = (8 + k * 46) * u * (0.5 + r());
      const x = r() * w;
      c.strokeStyle = css(l.nuit ? hex('#e8c89a') : hex('#ffffff'), (l.nuit ? 0.1 : 0.32) + r() * 0.2);
      c.lineWidth = (0.6 + k * 1.1) * u;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + lg / 2, y - 2.4 * u * (1 + k), x + lg, y);
      c.stroke();
    }
    const voile = (x: number, y: number, t: number) => {
      c.fillStyle = css(l.pres, 0.9);
      c.beginPath();
      c.moveTo(x - t * 0.5, y - t * 0.1);
      c.quadraticCurveTo(x, y + t * 0.16, x + t * 0.55, y - t * 0.13);
      c.lineTo(x + t * 0.4, y + t * 0.07);
      c.lineTo(x - t * 0.35, y + t * 0.07);
      c.fill();
      c.fillStyle = css(l.nuit ? hex('#b9a68c') : hex('#fffaf0'), 0.96);
      c.fillRect(x - t * 0.24, y - t * 0.85, t * 0.46, t * 0.74);
      c.strokeStyle = css(l.pres, 0.35);
      c.lineWidth = 0.7 * u;
      for (let i = 1; i < 4; i++) {
        c.beginPath();
        c.moveTo(x - t * 0.24 + i * t * 0.115, y - t * 0.85);
        c.lineTo(x - t * 0.24 + i * t * 0.115, y - t * 0.11);
        c.stroke();
      }
    };
    voile(w * 0.43, h * 0.775, 20 * u);
    voile(w * 0.53, h * 0.75, 12 * u);
    // Le torii les pieds dans l'eau, et son reflet.
    c.save();
    c.globalAlpha = 0.25;
    c.translate(0, h * 0.862 * 2);
    c.scale(1, -1);
    torii(sc, w * 0.7, h * 0.862, 58 * u);
    c.restore();
    torii(sc, w * 0.7, h * 0.862, 58 * u);
    lavis(
      sc,
      (k) => {
        k.moveTo(0, h);
        k.lineTo(0, h * 0.74);
        k.quadraticCurveTo(w * 0.09, h * 0.75, w * 0.13, h * 0.84);
        k.quadraticCurveTo(w * 0.24, h * 0.88, w * 0.3, h);
        k.closePath();
      },
      h * 0.74,
      h,
      l.pres,
      0.97,
      0.85,
    );
    pin(sc, w * 0.06, h * 0.77, 84 * u, 1, l.pres);
  },
  // 都 La capitale : la pagode au-dessus des toits, les lanternes.
  (sc) => {
    const { c, w, h, u, l, r } = sc;
    montagnes(sc, h * 0.64, h * 0.2, 0.08, 0.48, sc.s === 'hiver');
    montagnes(sc, h * 0.73, h * 0.12, 0.28, 0.5);
    bandeBrume(sc, h * 0.72, h * 0.08, 0.75);
    for (let x = 0; x < w + 20 * u; x += (30 + r() * 16) * u) {
      const y = h * (0.79 + r() * 0.02);
      const t = (22 + r() * 8) * u;
      const col = mix(l.loin, l.pres, 0.45);
      c.fillStyle = css(mix(col, l.brume, 0.15));
      c.fillRect(x - t * 0.6, y - t * 0.1, t * 1.2, t);
      if (l.nuit && r() > 0.35) {
        c.fillStyle = css(hex('#ffb860'), 0.75);
        c.fillRect(x - t * 0.3, y + t * 0.05, t * 0.6, t * 0.22);
      }
      toit(sc, x, y, t * 1.35, t * 0.4, col);
    }
    bandeBrume(sc, h * 0.83, h * 0.035, 0.4);
    pagode(sc, w * 0.7, h * 0.9, 152 * u, mix(l.loin, l.pres, 0.86));
    for (let x = -8 * u; x < w + 30 * u; x += (58 + r() * 14) * u) {
      if (Math.abs(x - w * 0.7) < 26 * u) continue;
      maison(sc, x, h * (0.93 + r() * 0.02), (40 + r() * 8) * u, mix(l.loin, l.pres, 0.9));
    }
    arbre(sc, w * 0.03, h * 0.95, 118 * u, l.pres);
    // Une guirlande de lanternes rouges.
    c.strokeStyle = css(l.pres, 0.7);
    c.lineWidth = u;
    const ya = h * 0.72;
    c.beginPath();
    c.moveTo(w * 0.1, ya);
    c.quadraticCurveTo(w * 0.32, ya + 34 * u, w * 0.6, ya + 2 * u);
    c.stroke();
    for (let i = 1; i < 7; i++) {
      const k = i / 7;
      const x = (1 - k) * (1 - k) * w * 0.1 + 2 * k * (1 - k) * w * 0.32 + k * k * w * 0.6;
      const y = (1 - k) * (1 - k) * ya + 2 * k * (1 - k) * (ya + 34 * u) + k * k * (ya + 2 * u) + 8 * u;
      if (l.nuit) lueur(sc, x, y, 26 * u, '#ff6a3a', 0.6);
      c.fillStyle = css(l.nuit ? hex('#ff7a48') : hex('#cc4027'));
      c.beginPath();
      c.ellipse(x, y, 4.6 * u, 6 * u, 0, 0, 7);
      c.fill();
      c.fillStyle = css(l.pres);
      c.fillRect(x - 2.4 * u, y - 7 * u, 4.8 * u, 1.6 * u);
      c.fillRect(x - 2.4 * u, y + 5.4 * u, 4.8 * u, 1.6 * u);
    }
  },
];

function peindre(c: Ctx, w: number, h: number, etape: number, m: Date, l: Lumiere) {
  const u = Math.max(0.55, Math.min(1.5, h / 330));
  const sc: Scene = { c, w, h, u, l, s: saisonDu(m), r: graine(etape * 7919 + 11) };
  const g = c.createLinearGradient(0, 0, 0, h * 0.8);
  g.addColorStop(0, css(l.haut));
  g.addColorStop(0.55, css(l.milieu));
  g.addColorStop(1, css(l.horizon));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  astre(sc, m, m.getHours() + m.getMinutes() / 60);
  // Les bandes de nuage des estampes, différentes chaque jour.
  const jour = graine(hache(cleJour(m)));
  for (let i = 0; i < 3; i++) {
    const y = h * (0.3 + jour() * 0.28);
    const x = w * (jour() * 0.9 - 0.1);
    const lg = w * (0.25 + jour() * 0.35);
    const ep = (5 + jour() * 7) * u;
    const k = c.createLinearGradient(x, 0, x + lg, 0);
    k.addColorStop(0, css(l.brume, 0));
    k.addColorStop(0.5, css(l.brume, l.nuit ? 0.35 : 0.8));
    k.addColorStop(1, css(l.brume, 0));
    c.fillStyle = k;
    c.beginPath();
    c.roundRect(x, y, lg, ep, ep / 2);
    c.roundRect(x + lg * 0.2, y + ep * 0.8, lg * 0.6, ep * 0.8, ep / 2);
    c.fill();
  }
  LIEUX[etape - 1](sc);
}

/** Une nappe de brume, floue une fois pour toutes. */
function nappe(l: Lumiere): HTMLCanvasElement {
  const n = document.createElement('canvas');
  n.width = 256;
  n.height = 48;
  const c = n.getContext('2d')!;
  const r = graine(5);
  for (let i = 0; i < 26; i++) {
    const x = 30 + r() * 196;
    const ray = 14 + r() * 20;
    const g = c.createRadialGradient(x, 24, 0, x, 24, ray);
    g.addColorStop(0, css(l.brume, 0.16));
    g.addColorStop(1, css(l.brume, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 48);
  }
  return n;
}

interface Grain {
  x: number;
  y: number;
  v: number;
  t: number;
  p: number;
}

export interface PropsPaysage {
  /** 1 à 5, une étape de la voie. */
  etape: number;
  maintenant?: Date;
  ambiance?: Ambiance;
  /** Fixe : peint une fois, sans rien qui bouge (les vignettes). */
  fixe?: boolean;
  /** Au loin, derrière une leçon : moins d'images et moins de points, pour ménager la batterie. */
  lent?: boolean;
  class?: string;
}

/** ?heure=17.5 et ?saison=printemps, pour les captures. */
function momentForce(m: Date): Date {
  const p = new URLSearchParams(location.search);
  const h = p.get('heure');
  const mois = { hiver: 0, printemps: 3, ete: 6, automne: 10 }[p.get('saison') ?? ''];
  if (h == null && mois == null) return m;
  const d = new Date(m);
  if (mois != null) d.setMonth(mois, 14);
  if (h != null) d.setHours(Math.floor(Number(h)), (Number(h) % 1) * 60);
  return d;
}

export function Paysage({ etape, maintenant = new Date(), ambiance, fixe, lent, class: classe = '' }: PropsPaysage) {
  const ref = useRef<HTMLCanvasElement>(null);
  const m = momentForce(maintenant);
  const amb = ambiance ?? (document.documentElement.dataset.ambiance as Ambiance | undefined) ?? ambianceA(m);
  const heure = `${cleJour(m)}|${m.getHours()}|${m.getMinutes() >= 30}`;

  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext('2d');
    if (!cv || !c) return;
    const l = lumiere(amb, m.getHours() + m.getMinutes() / 60);
    const s = saisonDu(m);
    const calme = fixe || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fond = document.createElement('canvas');
    let brume: HTMLCanvasElement | null = null;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let grains: Grain[] = [];
    let rafId = 0;
    let vu = true;
    let avant = 0;

    const lucioles = s === 'ete' && l.nuit;
    const tombe = s !== 'ete';

    const dessiner = (t: number) => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(fond, 0, 0);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (brume)
        for (const [y, v, k] of [
          [0.62, 5, 1.5],
          [0.74, -7, 1.2],
          [0.84, 4, 1.8],
        ]) {
          const lg = w * k;
          const x = ((((t * v) / 1000 + (k * w) / 3) % (w + lg)) + w + lg) % (w + lg);
          c.drawImage(brume, x - lg, h * y - 26, lg, 56);
        }
      for (const g of grains) {
        const a = Math.sin(t / 900 + g.p);
        if (lucioles) {
          c.fillStyle = `rgba(214,255,140,${0.25 + 0.65 * Math.max(0, Math.sin(t / 700 + g.p * 3))})`;
          c.beginPath();
          c.arc(g.x * w + a * 12, (0.62 + g.y * 0.33) * h + Math.cos(t / 1300 + g.p) * 9, 1.5, 0, 7);
          c.fill();
        } else if (s === 'hiver') {
          c.fillStyle = l.nuit ? `rgba(226,228,244,${0.3 + g.t * 0.5})` : `rgba(255,255,255,${0.55 + g.t * 0.45})`;
          c.beginPath();
          c.arc(g.x * w + a * 7, g.y * h, 0.8 + g.t * 1.7, 0, 7);
          c.fill();
        } else {
          c.save();
          c.translate(g.x * w + a * 16, g.y * h);
          c.rotate(t / 1100 + g.p + a);
          c.fillStyle = s === 'printemps' ? `rgba(240,164,178,${l.nuit ? 0.6 : 0.9})` : g.t > 0.5 ? 'rgba(200,73,44,.85)' : 'rgba(217,142,44,.85)';
          c.beginPath();
          c.ellipse(0, 0, 2.2 + g.t * 1.8, 1.2 + g.t, 0, 0, 7);
          c.fill();
          c.restore();
        }
      }
    };

    /** De loin en loin, quelque chose passe : un vol de grues le jour, une étoile filante la nuit. */
    let passe: { debut: number; duree: number; y: number; sens: 1 | -1; n: number } | null = null;
    let prochain = performance.now() + 2500 + Math.random() * 6000;
    const dessinerPassage = (t: number) => {
      if (calme) return;
      if (!passe) {
        if (t < prochain) return;
        passe = {
          debut: t,
          duree: l.nuit ? 900 : 15000 + Math.random() * 5000,
          y: 0.12 + Math.random() * 0.2,
          sens: Math.random() < 0.5 ? 1 : -1,
          n: 4 + Math.floor(Math.random() * 4),
        };
      }
      const k = (t - passe.debut) / passe.duree;
      if (k >= 1) {
        passe = null;
        prochain = t + 14000 + Math.random() * 20000;
        return;
      }
      const { sens } = passe;
      if (l.nuit) {
        const x = (sens > 0 ? 0.15 + k * 0.45 : 0.85 - k * 0.45) * w;
        const y = (passe.y * 0.6 + k * 0.2) * h;
        const g = c.createLinearGradient(x, y, x - sens * 70, y - 28);
        const a = Math.sin(k * Math.PI);
        g.addColorStop(0, `rgba(255,248,224,${a})`);
        g.addColorStop(1, 'rgba(255,248,224,0)');
        c.strokeStyle = g;
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - sens * 70, y - 28);
        c.stroke();
        return;
      }
      c.strokeStyle = css(l.pres, 0.62);
      c.lineWidth = 1.5;
      c.lineCap = 'round';
      const x0 = sens > 0 ? -40 + k * (w + 160) : w + 40 - k * (w + 160);
      for (let i = 0; i < passe.n; i++) {
        // En V, chacune un peu en retard sur la précédente.
        const rang = Math.ceil(i / 2);
        const x = x0 - sens * rang * 15;
        const y = passe.y * h + (i % 2 ? -1 : 0.8) * rang * 8 + Math.sin(t / 1400 + i) * 3;
        const aile = Math.sin(t / 170 - i * 0.7) * 4;
        c.beginPath();
        c.moveTo(x - 7, y - aile);
        c.quadraticCurveTo(x - 3, y - aile * 0.2 - 2, x, y);
        c.quadraticCurveTo(x + 3, y - aile * 0.2 - 2, x + 7, y - aile);
        c.moveTo(x - sens * 2, y);
        c.lineTo(x + sens * 4.5, y - 0.8);
        c.stroke();
      }
    };

    const mesurer = () => {
      const r = cv.getBoundingClientRect();
      const nw = Math.round(cv.clientWidth || r.width);
      const nh = Math.round(cv.clientHeight || r.height);
      if (!nw || !nh || (nw === w && nh === h)) return;
      w = nw;
      h = nh;
      dpr = Math.min(lent ? 1.25 : 2, devicePixelRatio || 1);
      cv.width = fond.width = Math.round(w * dpr);
      cv.height = fond.height = Math.round(h * dpr);
      const f = fond.getContext('2d')!;
      f.setTransform(dpr, 0, 0, dpr, 0, 0);
      peindre(f, w, h, etape, m, l);
      brume = fixe ? null : nappe(l);
      const r2 = graine(hache(heure));
      const n = fixe ? 0 : lucioles ? 16 : tombe ? Math.round(Math.min(70, w / (s === 'hiver' ? 9 : 26))) : 0;
      grains = Array.from({ length: n }, () => ({ x: r2(), y: r2(), v: 0.03 + r2() * 0.05, t: r2(), p: r2() * 6.3 }));
      dessiner(0);
    };

    const boucle = (t: number) => {
      rafId = vu && !document.hidden ? requestAnimationFrame(boucle) : 0;
      // Vingt-cinq images par seconde suffisent à la brume, et ménagent la batterie.
      if (t - avant < (lent ? 80 : 40)) return;
      const dt = Math.min(0.1, (t - avant) / 1000);
      avant = t;
      if (!lucioles)
        for (const g of grains) {
          g.y += g.v * dt * (s === 'hiver' ? 1 : 0.8);
          g.x += dt * 0.008;
          if (g.y > 1) g.y -= 1;
          if (g.x > 1.03) g.x -= 1.06;
        }
      dessiner(t);
      dessinerPassage(t);
    };
    const relancer = () => {
      if (!calme && !rafId && vu && !document.hidden) rafId = requestAnimationFrame(boucle);
    };

    mesurer();
    const ro = new ResizeObserver(mesurer);
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => {
      vu = e.isIntersecting;
      relancer();
    });
    io.observe(cv);
    document.addEventListener('visibilitychange', relancer);
    relancer();
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', relancer);
    };
  }, [etape, amb, heure, fixe]);

  return <canvas ref={ref} class={`paysage ${classe}`} aria-hidden="true" />;
}
