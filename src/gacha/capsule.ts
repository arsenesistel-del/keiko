// Une capsule en pixels : une moitié de couleur, une moitié de verre, à n'importe quel angle.

import { melange } from '../familier/rendu';

const { cos, sin, hypot, round, max, PI } = Math;
const memo = new Map<string, HTMLCanvasElement>();
export type Part = 'tout' | 'bas' | 'haut';

/** Dessine (une fois par angle) une capsule de rayon `r`. L'angle est arrondi au seizième de tour. */
export function capsule(r: number, angle: number, couleur: string, clair: string, part: Part = 'tout'): HTMLCanvasElement {
  const pas = ((round((angle / (PI * 2)) * 16) % 16) + 16) % 16;
  const cle = `${r}|${pas}|${couleur}|${part}`;
  const deja = memo.get(cle);
  if (deja) return deja;
  const a = (pas / 16) * PI * 2;
  const e = document.createElement('canvas');
  const T = r * 2 + 3;
  e.width = e.height = T;
  const x = e.getContext('2d')!;
  const px = (i: number, j: number, c: string, o = 1) => ((x.globalAlpha = o), (x.fillStyle = c), x.fillRect(i, j, 1, 1));
  const bord = melange(couleur, '#140a10', 0.62);
  for (let j = 0; j < T; j++)
    for (let i = 0; i < T; i++) {
      const [dx, dy] = [i - r - 1, j - r - 1];
      const d = hypot(dx, dy);
      if (d > r + 0.35) continue;
      // Dans le repère de la capsule : au-dessus de la couture, le verre.
      const h = -dx * sin(a) + dy * cos(a);
      const bas = h > 0;
      if ((part === 'bas' && !bas) || (part === 'haut' && bas)) continue;
      const couture = Math.abs(h) < (r > 12 ? 1.4 : 0.6);
      if (d > r - 0.65) px(i, j, bord);
      else if (couture) px(i, j, melange(couleur, '#140a10', 0.34));
      else {
        // La lumière vient d'en haut à gauche.
        const l = (-dx * 0.5 - dy * 0.62 + Math.sqrt(max(0, r * r - d * d)) * 0.6) / r;
        const base = bas ? couleur : clair;
        const c =
          l > 0.93
            ? melange(base, '#ffffff', 0.55)
            : l > 0.7
              ? melange(base, '#ffffff', 0.2)
              : l > 0.26
                ? base
                : melange(base, '#1a0c18', l > -0.05 ? 0.16 : 0.32);
        px(i, j, c, bas ? 1 : r > 12 ? 0.86 : 0.94);
      }
    }
  // Le reflet : une petite virgule blanche.
  const q = max(1, round(r / 6));
  if (part !== 'bas' || r > 12) {
    x.globalAlpha = 0.95;
    x.fillStyle = '#ffffff';
    const [rx, ry] = [r + 1 - round(r * 0.5), r + 1 - round(r * 0.56)];
    if (part === 'tout') (x.fillRect(rx, ry, q, q), r > 4 && x.fillRect(rx + q, ry - (q > 1 ? 1 : 0), q, Math.max(1, q - 1)));
  }
  x.globalAlpha = 1;
  memo.set(cle, e);
  return e;
}
