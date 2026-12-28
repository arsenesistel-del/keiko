// 音 Les vrais bruitages du renard et du gacha : quarante sons enregistrés une fois (ElevenLabs) et rangés
// dans public/bruits, que chaque technique joue comme une partition, à l'instant exact de l'image.
// Rien n'est généré pendant qu'on joue. Tant qu'un son n'est pas arrivé, l'ancien, calculé, prend sa place.

import { contexteAudio, sonActif, sonGacha, sonTechnique, vibrer } from '../sons';
import { adressePublique } from '../versions';
import { coupsEntre } from './jouer-technique';

export const BRUITS = [
  ...['tonnerre', 'tambours', 'tambour', 'brasier', 'souffle', 'ailes', 'cri', 'dragon', 'montee', 'lame'],
  ...['cloche', 'eclosion', 'petales', 'vague', 'deferle', 'horloge', 'arret', 'cortege', 'rire', 'os'],
  ...['fantomes', 'pouf', 'blink', 'feu', 'fusee', 'bulles', 'tornade', 'meteore', 'pas', 'pinceau'],
  ...['bambou', 'cran', 'tombe', 'ouvre', 'secoue', 'course', 'reveil', 'sommet3', 'sommet4', 'suzu'],
] as const;
export type Bruit = (typeof BRUITS)[number];

/** À quel instant (ms), quel son, quelle force, et sa hauteur (1 : tel quel). */
type Note = [number, Bruit, number, number?];

export const PARTITIONS: Record<string, Note[]> = {
  kemuri: [
    [400, 'pouf', 0.7],
    [430, 'fantomes', 0.2, 1.5],
    [1490, 'pouf', 0.7, 1.12],
  ],
  hanafubuki: [
    [60, 'petales', 0.6],
    [900, 'eclosion', 0.3, 1.1],
  ],
  shabondama: [
    [350, 'bulles', 0.5],
    [1700, 'bulles', 0.35, 1.2],
  ],
  koma: [
    [120, 'montee', 0.28, 1.25],
    [350, 'tornade', 0.32, 1.45],
  ],
  bunshin: [
    [430, 'pouf', 0.7, 0.9],
    [470, 'blink', 0.4],
    [2330, 'pouf', 0.6, 1.1],
  ],
  hanabi: [
    [150, 'fusee', 0.4],
    [900, 'feu', 0.62],
    [1450, 'feu', 0.45, 1.2],
    [2000, 'feu', 0.55, 0.9],
    [2550, 'feu', 0.62, 1.05],
  ],
  katon: [
    [150, 'montee', 0.25, 1.4],
    [740, 'souffle', 0.7],
    [760, 'brasier', 0.5],
  ],
  naminori: [
    [100, 'vague', 0.5, 1.1],
    [1500, 'deferle', 0.6],
  ],
  shunkan: [
    [340, 'blink', 0.6],
    [690, 'blink', 0.6, 1.12],
    [1040, 'blink', 0.6, 0.94],
    [1390, 'blink', 0.6, 1.2],
    [1740, 'blink', 0.7, 0.85],
  ],
  rakurai: [
    [250, 'montee', 0.3, 1.3],
    [1040, 'tonnerre', 0.85],
  ],
  iai: [
    [300, 'suzu', 0.16, 0.8],
    [1080, 'lame', 0.75],
    [2030, 'bambou', 0.6],
  ],
  tatsumaki: [[150, 'tornade', 0.7]],
  ryuusei: [
    [650, 'meteore', 0.45, 1.3],
    [1200, 'meteore', 0.35, 1.5],
    [1500, 'meteore', 0.5, 1.15],
    [2100, 'meteore', 0.35, 1.4],
    [2480, 'meteore', 0.75, 0.9],
  ],
  kyodaika: [
    [150, 'montee', 0.4, 0.85],
    [700, 'pas', 0.7],
    [1500, 'pas', 0.85, 0.92],
    [1950, 'pas', 0.95, 0.85],
  ],
  taisho: [
    [420, 'pinceau', 0.7],
    [1250, 'pinceau', 0.6, 0.9],
    [2150, 'tambour', 0.75],
  ],
  mankai: [
    [150, 'petales', 0.3],
    [700, 'montee', 0.34, 0.8],
    [2280, 'eclosion', 0.8],
    [2300, 'tambour', 0.3, 1.2],
    [2500, 'petales', 0.5],
    [3500, 'suzu', 0.14, 0.9],
  ],
  oonami: [
    [250, 'vague', 0.75, 0.9],
    [2640, 'lame', 0.3, 0.7],
    [2690, 'deferle', 0.85],
    [2700, 'tambour', 0.6],
    [4150, 'deferle', 0.45, 0.85],
  ],
  raijin: [
    [500, 'tambours', 0.6],
    [1490, 'tonnerre', 0.6, 1.15],
    [1500, 'tambour', 0.6],
    [2090, 'tonnerre', 0.6, 1.05],
    [2100, 'tambour', 0.65, 0.95],
    [2690, 'tonnerre', 0.65, 1.1],
    [2700, 'tambour', 0.7, 0.9],
    [3390, 'tonnerre', 0.95, 0.85],
    [3400, 'dragon', 0.4, 0.75],
  ],
  jikan: [
    [150, 'horloge', 0.7],
    [1500, 'arret', 0.7],
    [3300, 'arret', 0.35, 1.6],
    [3700, 'horloge', 0.5, 1.25],
  ],
  hinotori: [
    [150, 'montee', 0.35, 0.9],
    [860, 'brasier', 0.8],
    [1050, 'cri', 0.55],
    [1300, 'ailes', 0.6],
    [2500, 'ailes', 0.5, 1.1],
    [3450, 'cri', 0.3, 1.2],
    [3690, 'brasier', 0.85, 0.85],
    [3700, 'tambour', 0.5],
  ],
  hyakki: [
    [250, 'cloche', 0.4, 0.75],
    [500, 'cortege', 0.55],
    [1650, 'os', 0.65, 0.85],
    [2850, 'rire', 0.65, 0.85],
    [3100, 'cortege', 0.4, 0.94],
    [4680, 'tambour', 0.6],
    [4700, 'fantomes', 0.7],
  ],
  shouryuu: [
    [350, 'tonnerre', 0.25, 0.75],
    [640, 'deferle', 0.5, 1.1],
    [900, 'dragon', 0.7, 0.9],
    [1880, 'tonnerre', 0.35, 1.1],
    [2700, 'montee', 0.5],
    [3680, 'sommet3', 0.55],
    [3800, 'reveil', 0.35],
  ],
  kyuubi: [
    [150, 'montee', 0.4],
    [980, 'brasier', 0.8],
    [1000, 'tambours', 0.6],
    [1600, 'souffle', 0.3, 0.8],
    [2300, 'montee', 0.5, 0.9],
    [3480, 'brasier', 0.9, 0.75],
    [3500, 'tambour', 0.85, 0.85],
    [3560, 'cloche', 0.3, 0.8],
  ],
  getsuei: [
    [300, 'cloche', 0.45, 0.9],
    [2000, 'montee', 0.22, 1.3],
    [2480, 'lame', 0.85],
    [3340, 'lame', 0.4, 1.5],
    [3360, 'tambour', 0.6, 0.85],
    [3420, 'eclosion', 0.35, 0.8],
  ],
};

export const adresseBruit = (b: Bruit) => adressePublique(`bruits/${b}.mp3`);

const prets = new Map<Bruit, AudioBuffer>();
const enRoute = new Set<Bruit>();
async function charger(b: Bruit) {
  if (prets.has(b) || enRoute.has(b)) return;
  const c = contexteAudio();
  if (!c) return;
  enRoute.add(b);
  try {
    const r = await fetch(adresseBruit(b));
    if (!r.ok) throw new Error(`bruit ${r.status}`);
    prets.set(b, await c.decodeAudioData(await r.arrayBuffer()));
  } catch {
    // Sans réseau : l'ancien son, calculé, prend sa place.
  }
  enRoute.delete(b);
}
/** Avant la technique : au premier coup, tout est déjà là. */
export function preparerBruits(...ids: string[]) {
  if (!sonActif()) return;
  for (const b of new Set(ids.flatMap((id) => (PARTITIONS[id] ?? []).map((n) => n[1])))) void charger(b);
}
const DU_GACHA: Bruit[] = ['cran', 'tombe', 'ouvre', 'secoue', 'course', 'reveil', 'sommet3', 'sommet4', 'suzu', 'tambours', 'tambour', 'montee'];
export function preparerBruitsGacha() {
  if (sonActif()) for (const b of DU_GACHA) void charger(b);
}

let sortie: { c: AudioContext; n: DynamicsCompressorNode } | null = null;
/** Vrai s'il a pu le jouer. */
function jouer(b: Bruit, force: number, hauteur = 1, dans = 0): boolean {
  const c = contexteAudio();
  const son = prets.get(b);
  if (!c || !son) return false;
  if (sortie?.c !== c) {
    // Tous passent par la même porte : plusieurs coups ensemble ne saturent pas.
    const n = c.createDynamicsCompressor();
    n.threshold.value = -14;
    n.ratio.value = 5;
    n.connect(c.destination);
    sortie = { c, n };
  }
  const s = c.createBufferSource();
  const g = c.createGain();
  s.buffer = son;
  // Jamais deux fois tout à fait le même.
  s.playbackRate.value = hauteur * (0.97 + Math.random() * 0.06);
  g.gain.value = force * 0.8;
  s.connect(g).connect(sortie.n);
  s.start(c.currentTime + dans);
  return true;
}

/** Ce qui sonne dans une technique entre deux images. */
export function sonner(id: string, avant: number, apres: number) {
  const coup = coupsEntre(id, avant, apres) > 0;
  if (coup) vibrer(id === 'kyodaika' || id === 'raijin' ? [40, 30, 60] : 28);
  if (!sonActif()) return;
  const notes = PARTITIONS[id] ?? [];
  if (notes.every((n) => prets.has(n[1]))) {
    for (const [t, b, force, hauteur] of notes) if (t > avant && t <= apres) jouer(b, force, hauteur);
  } else {
    if (avant <= 60) preparerBruits(id);
    if (coup) sonTechnique(id);
  }
}

/** Les sons de la machine et du tirage, du simple cran à la révélation d'un 極. */
export function bruitGacha(quoi: Parameters<typeof sonGacha>[0], rarete = 1) {
  const muet = sonActif() && DU_GACHA.every((b) => prets.has(b));
  sonGacha(quoi, rarete, muet);
  if (!muet) return void preparerBruitsGacha();
  if (quoi === 'cran') jouer('cran', 0.5, 0.95 + Math.random() * 0.15);
  else if (quoi === 'tombe') jouer('tombe', 0.55);
  else if (quoi === 'secoue') jouer('secoue', 0.5);
  else if (quoi === 'monte') (jouer('montee', 0.4, 1.35), jouer('reveil', 0.55, 1.1, 0.25));
  else if (quoi === 'course') {
    // Le vent de la course ; les éclats montent avec la couleur.
    jouer('course', 0.6);
    for (let i = 0; i < rarete; i++) jouer('reveil', 0.22 + i * 0.05, 0.8 + i * 0.16, 0.4 + i * 0.5);
    if (rarete >= 4) jouer('tambours', 0.45, 0.9, 0.5);
  } else if (quoi === 'bond') {
    jouer('tambour', 0.55 + rarete * 0.06, 1.1 - rarete * 0.06);
    jouer('suzu', 0.32);
    if (rarete >= 3) jouer('sommet3', 0.45, 1.05, 0.05);
  } else if (quoi === 'kiwami') {
    [0, 0.4, 0.8].forEach((d, i) => jouer('tambour', 0.8, 1 - i * 0.06, d));
    jouer('sommet4', 0.8, 1, 2.35);
  } else {
    jouer('ouvre', 0.7);
    if (rarete === 1) jouer('suzu', 0.16, 1.3, 0.08);
    else if (rarete === 2) jouer('reveil', 0.5, 1, 0.08);
    else if (rarete === 3) jouer('sommet3', 0.7, 1, 0.08);
    else (jouer('tambour', 0.7), jouer('sommet4', 0.85, 1, 0.12));
  }
}
