// 箱庭 Les sons du jardin, fabriqués sur place comme ceux de sons.ts : rien à télécharger. Ils se
// taisent dès que le micro écoute, pour ne jamais se mêler à sa voix.

import { contexteAudio } from '../sons';

export type Bruit =
  | 'pas'
  | 'saut'
  | 'tombe'
  | 'plouf'
  | 'prend'
  | 'croque'
  | 'gorgee'
  | 'page'
  | 'ailes'
  | 'porte'
  | 'boite'
  | 'clic'
  | 'toc'
  | 'tambour'
  | 'danse'
  | 'chant'
  | 'rire'
  | 'appel'
  | 'triste'
  | 'magie'
  | 'doron'
  | 'fusee'
  | 'bouquet'
  | 'tonnerre'
  | 'pluie'
  | 'souffle'
  | 'neige'
  | 'reussi'
  | 'rate'
  | 'fete';

let souffleur: AudioBuffer | null = null;
/** Une seconde et demie de bruit blanc, filtré ensuite selon le besoin. */
function blanc(c: AudioContext): AudioBuffer {
  if (souffleur?.sampleRate === c.sampleRate) return souffleur;
  const b = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (souffleur = b);
}

/** Une note qui glisse d'une hauteur à l'autre. */
function ton(c: AudioContext, de: number, a: number, quand: number, duree: number, volume: number, forme: OscillatorType = 'sine') {
  const o = c.createOscillator();
  const g = c.createGain();
  const t = c.currentTime + quand;
  o.type = forme;
  o.frequency.setValueAtTime(de, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, a), t + duree);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(volume, t + Math.min(0.012, duree / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + duree + 0.03);
}
/** Un souffle, un froissement, un choc : du bruit passé dans un filtre qui bouge. */
function air(
  c: AudioContext,
  de: number,
  a: number,
  quand: number,
  duree: number,
  volume: number,
  type: BiquadFilterType = 'bandpass',
  q = 1,
  attaque = 0.008,
) {
  const s = c.createBufferSource();
  const f = c.createBiquadFilter();
  const g = c.createGain();
  const t = c.currentTime + quand;
  s.buffer = blanc(c);
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(de, t);
  f.frequency.exponentialRampToValueAtTime(a, t + duree);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(volume, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  s.connect(f).connect(g).connect(c.destination);
  s.start(t, Math.random() * 0.2);
  s.stop(t + duree + 0.03);
}
const suite = (c: AudioContext, fs: number[], pas: number, duree: number, volume: number, forme: OscillatorType = 'triangle') =>
  fs.forEach((f, i) => ton(c, f, f, i * pas, duree, volume, forme));

const SONS: Record<Bruit, (c: AudioContext, k: number) => void> = {
  pas: (c, k) => air(c, 700, 300, 0, 0.05, 0.05 * k, 'lowpass'),
  saut: (c, k) => ton(c, 300, 620, 0, 0.14, 0.05 * k, 'triangle'),
  tombe: (c, k) => (ton(c, 170, 60, 0, 0.18, 0.13 * k), air(c, 500, 150, 0, 0.12, 0.08 * k, 'lowpass')),
  plouf: (c, k) => (air(c, 1500, 380, 0, 0.42, 0.16 * k), ton(c, 260, 620, 0.05, 0.16, 0.05 * k), ton(c, 420, 900, 0.17, 0.12, 0.03 * k)),
  prend: (c) => ton(c, 520, 700, 0, 0.09, 0.04, 'triangle'),
  croque: (c) => (air(c, 2300, 1100, 0, 0.07, 0.13, 'bandpass', 2), air(c, 1700, 900, 0.05, 0.06, 0.08, 'bandpass', 2)),
  gorgee: (c) => (ton(c, 300, 480, 0, 0.09, 0.05), ton(c, 260, 420, 0.16, 0.09, 0.05)),
  page: (c) => air(c, 3200, 5200, 0, 0.17, 0.05, 'highpass', 0.7, 0.06),
  ailes: (c) => [0, 0.09, 0.18].forEach((t) => air(c, 900, 420, t, 0.08, 0.09)),
  porte: (c) => (air(c, 420, 620, 0, 0.42, 0.13, 'bandpass', 3, 0.05), ton(c, 150, 90, 0.38, 0.1, 0.12, 'triangle')),
  boite: (c) => (ton(c, 240, 150, 0, 0.1, 0.1, 'triangle'), ton(c, 420, 300, 0.05, 0.07, 0.04, 'triangle')),
  clic: (c) => (ton(c, 1900, 1500, 0, 0.04, 0.05, 'triangle'), ton(c, 988, 988, 0.05, 0.5, 0.03)),
  toc: (c) => (ton(c, 210, 140, 0, 0.1, 0.16, 'triangle'), air(c, 800, 300, 0, 0.05, 0.08)),
  tambour: (c, k) => (ton(c, 128, 58, 0, 0.42, 0.34 * k), air(c, 500, 120, 0, 0.09, 0.14 * k, 'lowpass')),
  danse: (c) => suite(c, [659, 784, 880, 784, 988, 880, 1175, 988], 0.25, 0.2, 0.05),
  chant: (c, k) =>
    [0, 0.34, 0.68, 1.1, 1.5].forEach(
      (t, i) => (ton(c, 1500 + i * 130, 2300, t, 0.12, 0.05 * k), ton(c, 2300, 1700 + i * 90, t + 0.12, 0.14, 0.05 * k)),
    ),
  rire: (c, k) => [0, 0.13, 0.26, 0.39].forEach((t, i) => ton(c, 720 - i * 40, 560 - i * 30, t, 0.09, 0.05 * k, 'triangle')),
  appel: (c) => (ton(c, 480, 720, 0, 0.18, 0.06, 'triangle'), ton(c, 720, 600, 0.2, 0.35, 0.06, 'triangle')),
  triste: (c) => suite(c, [523, 494, 440], 0.26, 0.3, 0.05),
  magie: (c) => suite(c, [1047, 1319, 1568, 2093], 0.07, 0.5, 0.032, 'sine'),
  doron: (c) => (air(c, 300, 1400, 0, 0.5, 0.2, 'lowpass', 1, 0.02), ton(c, 700, 160, 0, 0.3, 0.07, 'triangle')),
  fusee: (c) => ton(c, 500, 1700, 0, 0.55, 0.022),
  bouquet: (c) => {
    ton(c, 105, 42, 0, 0.55, 0.26);
    air(c, 900, 160, 0, 0.5, 0.17, 'lowpass');
    for (let i = 0; i < 9; i++) air(c, 4200, 2600, 0.25 + Math.random() * 0.8, 0.03, 0.035, 'bandpass', 4);
  },
  tonnerre: (c) => (air(c, 900, 70, 0, 1.4, 0.42, 'lowpass', 0.6), ton(c, 74, 34, 0.04, 1.1, 0.24), air(c, 260, 60, 0.35, 1.1, 0.22, 'lowpass')),
  pluie: (c) => air(c, 2600, 3400, 0, 1.45, 0.05, 'highpass', 0.5, 0.5),
  souffle: (c) => air(c, 300, 760, 0, 1.4, 0.15, 'bandpass', 2.2, 0.6),
  neige: (c) => suite(c, [2093, 1760, 1568, 1319], 0.16, 0.7, 0.018, 'sine'),
  reussi: (c) => suite(c, [784, 988, 1175, 1568], 0.075, 0.26, 0.055),
  rate: (c) => (ton(c, 392, 370, 0, 0.17, 0.05, 'triangle'), ton(c, 330, 262, 0.18, 0.32, 0.05, 'triangle')),
  fete: (c) => (suite(c, [784, 988, 1175, 1568, 1976], 0.06, 0.7, 0.035, 'sine'), air(c, 5000, 7000, 0.05, 0.5, 0.012, 'highpass')),
};

let muet = false;
/** Le micro écoute : silence. */
export const taireBruits = (oui: boolean) => (muet = oui);
export function bruit(b: Bruit, force = 1) {
  if (muet) return;
  const c = contexteAudio();
  if (c) SONS[b](c, force);
}
