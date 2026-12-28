// Sons doux (bois, clochette) et vibration courte sur Android. Synthétisés, rien à télécharger.

const CLE = 'keiko.son';
export const sonActif = () => localStorage.getItem(CLE) !== 'non';
export const reglerSon = (oui: boolean) => localStorage.setItem(CLE, oui ? 'oui' : 'non');

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (!sonActif() || typeof AudioContext === 'undefined') return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Pour les sons du jardin (hakoniwa/bruits.ts) : le même contexte, le même réglage. */
export const contexteAudio = audio;

function note(c: AudioContext, freq: number, debut: number, duree: number, volume: number, forme: OscillatorType = 'sine') {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = forme;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, c.currentTime + debut);
  g.gain.linearRampToValueAtTime(volume, c.currentTime + debut + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + debut + duree);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + debut);
  o.stop(c.currentTime + debut + duree + 0.05);
}

export const vibrer = (ms: number | number[]) => {
  if (sonActif()) navigator.vibrate?.(ms);
};

// La série en cours : chaque bonne réponse d'affilée sonne un cran plus haut (gamme pentatonique).
let combo = 0;
export const noterCombo = (n: number) => (combo = n);
export const comboActuel = () => combo;
const GAMME = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

/** Réponse juste : un petit coup de bois, qui monte avec la série ; une étincelle aiguë quand la série prend feu. */
export function sonJuste() {
  const c = audio();
  const n = combo + 1;
  if (c) {
    const f = 784 * 2 ** (GAMME[Math.min(GAMME.length - 1, n - 1)] / 12);
    note(c, f, 0, 0.12, 0.12, 'triangle');
    note(c, f * 1.5, 0.005, 0.09, 0.05);
    if (n >= 3) note(c, f * 2, 0.06, 0.18, 0.035);
  }
  vibrer(n >= 5 ? [10, 40, 14] : 12);
}

/** Un cap de série (5, 10, 15…) : le sceau qui frappe, puis trois notes qui montent. */
export function sonCap() {
  const c = audio();
  if (c) {
    note(c, 110, 0, 0.18, 0.16, 'triangle');
    [1318.5, 1568, 2093, 2637].forEach((f, i) => note(c, f, 0.12 + i * 0.06, 0.6 - i * 0.1, 0.05));
  }
  vibrer([25, 50, 15, 30, 15]);
}

/** Pas encore : un bois plus grave, discret. */
export function sonFaux() {
  const c = audio();
  if (c) note(c, 330, 0, 0.14, 0.07, 'triangle');
}

/** Palier acquis, anneau fermé : une clochette. */
export function sonSceau() {
  const c = audio();
  if (c) [1046.5, 1568, 2093].forEach((f, i) => note(c, f, i * 0.07, 1.4 - i * 0.3, 0.07 - i * 0.015));
  vibrer([18, 60, 28]);
}

const CLE_VOIX = 'keiko.voix';

/** Les voix du système pour une langue, les plus naturelles d'abord (voix neuronales d'Edge, Google, « Premium »). */
export function voixDisponibles(langue = 'ja'): SpeechSynthesisVoice[] {
  if (typeof speechSynthesis === 'undefined') return [];
  const note = (v: SpeechSynthesisVoice) =>
    (/natural|neural|online/i.test(v.name) ? 40 : 0) +
    (/premium|enhanced|amélior/i.test(v.name) ? 30 : 0) +
    (/google/i.test(v.name) ? 20 : 0) +
    (/nanami|keita|kyoko|otoya|o-ren/i.test(v.name) ? 5 : 0) +
    (v.localService ? 0 : 2);
  return speechSynthesis
    .getVoices()
    .filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(langue))
    .sort((a, b) => note(b) - note(a));
}

/** La voix choisie dans le Carnet, sinon la meilleure trouvée. */
export function voixDe(langue = 'ja'): SpeechSynthesisVoice | undefined {
  const toutes = voixDisponibles(langue);
  const choisie = langue === 'ja' ? localStorage.getItem(CLE_VOIX) : null;
  return toutes.find((v) => v.voiceURI === choisie) ?? toutes[0];
}
export const choisirVoix = (uri: string) => localStorage.setItem(CLE_VOIX, uri);
export const voixChoisie = () => localStorage.getItem(CLE_VOIX);

/** Lit un texte japonais ; la promesse se résout quand la voix se tait. */
export function dire(texte: string, vitesse = 0.95, langue = 'ja-JP'): Promise<void> {
  if (typeof speechSynthesis === 'undefined') return Promise.resolve();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texte);
  u.lang = langue;
  u.rate = vitesse;
  const voix = voixDe(langue.slice(0, 2));
  if (voix) u.voice = voix;
  return new Promise((ok) => {
    u.onend = () => ok();
    u.onerror = () => ok();
    speechSynthesis.speak(u);
    // Sans voix japonaise, onend peut ne jamais venir.
    setTimeout(ok, 1500 + (texte.length * (langue.startsWith('ja') ? 250 : 90)) / vitesse);
  });
}

/** Une phrase en français (consignes du mode mains libres). */
export const direFr = (texte: string) => dire(texte, 1.05, 'fr-FR');

/** La voix du renard : un tout petit son, jamais plus fort que la leçon. */
export function sonRenard(quoi: 'kon' | 'pouik' | 'ronron' | 'pas') {
  const c = audio();
  if (quoi === 'ronron') return vibrer([12, 60, 12, 60, 12]);
  if (!c) return;
  if (quoi === 'kon') [0, 0.42].forEach((d) => (note(c, 880, d, 0.1, 0.035, 'triangle'), note(c, 1174, d + 0.05, 0.12, 0.03, 'triangle')));
  else if (quoi === 'pouik') (note(c, 1568, 0, 0.07, 0.03), note(c, 2093, 0.04, 0.08, 0.025));
  else note(c, 330, 0, 0.05, 0.03, 'triangle');
}

/** Les bruits du paysage : grelot, cloche de temple, neige, eau, feu, oiseaux. Tout bas, eux aussi. */
export function sonMonde(quoi: 'grelot' | 'cloche' | 'pouf' | 'plouf' | 'flamme' | 'envol' | 'bois' | 'fusee') {
  const c = audio();
  if (!c) return;
  if (quoi === 'grelot') [0, 0.09, 0.2, 0.34].forEach((d, i) => note(c, 2200 + (i % 2) * 420, d, 0.16, 0.018, 'triangle'));
  else if (quoi === 'cloche') [98, 196, 247, 392].forEach((f, i) => note(c, f, 0, 3.4 - i * 0.6, 0.075 / (i + 1)));
  else if (quoi === 'pouf') [180, 140, 110].forEach((f, i) => note(c, f, i * 0.02, 0.12, 0.03, 'triangle'));
  else if (quoi === 'plouf') [520, 760, 980].forEach((f, i) => note(c, f, i * 0.05, 0.09, 0.022));
  else if (quoi === 'flamme') [392, 587, 784, 1174].forEach((f, i) => note(c, f, i * 0.05, 0.3, 0.018, 'triangle'));
  else if (quoi === 'envol') [1800, 2100, 1900, 2300, 2000].forEach((f, i) => note(c, f, i * 0.06, 0.05, 0.012, 'triangle'));
  else if (quoi === 'bois') (note(c, 740, 0, 0.06, 0.035, 'triangle'), note(c, 590, 0.09, 0.08, 0.03, 'triangle'));
  else [220, 160, 120].forEach((f, i) => note(c, f, i * 0.03, 0.5, 0.03));
}

/** La machine à capsules : la manivelle, la capsule qui tombe, l'ouverture (plus riche si c'est rare). */
export function sonGacha(quoi: 'cran' | 'tombe' | 'secoue' | 'monte' | 'ouvre' | 'course' | 'bond' | 'kiwami', rarete = 1) {
  const c = audio();
  if (quoi === 'cran') vibrer(8);
  else if (quoi === 'tombe') vibrer([20, 40, 12, 30, 8]);
  else if (quoi === 'secoue') vibrer(14);
  else if (quoi === 'monte') vibrer([30, 30, 60]);
  else if (quoi === 'course') vibrer([10, 90, 10, 80, 10, 70, 10, 60, 12]);
  else if (quoi === 'bond') vibrer(30);
  else if (quoi === 'kiwami') vibrer([60, 340, 60, 340, 180]);
  else vibrer(rarete >= 4 ? [40, 50, 40, 50, 160] : rarete === 3 ? [30, 40, 90] : 24);
  if (!c) return;
  if (quoi === 'cran') (note(c, 420, 0, 0.04, 0.05, 'square'), note(c, 260, 0.02, 0.05, 0.05, 'triangle'));
  else if (quoi === 'tombe')
    [300, 240, 330, 270, 300].forEach((f, i) => note(c, f, [0, 0.13, 0.22, 0.28, 0.32][i], 0.07, 0.09 - i * 0.015, 'triangle'));
  else if (quoi === 'secoue') [520, 610].forEach((f, i) => note(c, f, i * 0.06, 0.06, 0.04, 'triangle'));
  else if (quoi === 'monte') [523, 659, 784, 1047, 1319].forEach((f, i) => note(c, f, i * 0.045, 0.4, 0.05, 'triangle'));
  else if (quoi === 'course')
    // Le galop, puis la gamme qui grimpe avec la couleur.
    (Array.from({ length: 12 }, (_, i) => note(c, i % 3 === 2 ? 98 : 73, i * 0.105, 0.09, 0.09, 'triangle')),
      [392, 440, 523, 587, 659, 784, 880].slice(0, 3 + rarete).forEach((f, i) => note(c, f, 0.2 + i * 0.16, 0.5, 0.03, 'triangle')));
  else if (quoi === 'bond')
    [523, 784, 1047, 1568].forEach((f, i) => (note(c, f, i * 0.04, 1.1, 0.04, 'triangle'), note(c, f / 2, i * 0.04, 1.1, 0.025)));
  else if (quoi === 'kiwami')
    ([0, 0.4, 0.8].forEach((d) => (note(c, 58, d, 0.6, 0.24, 'sine'), note(c, 116, d, 0.2, 0.09, 'triangle'))),
      [220, 294, 330, 440].forEach((f) => note(c, f, 1, 1.4, 0.03, 'triangle')));
  else if (rarete === 1) [784, 1175].forEach((f, i) => note(c, f, i * 0.07, 0.3, 0.06, 'triangle'));
  else if (rarete === 2) [659, 880, 1319].forEach((f, i) => note(c, f, i * 0.07, 0.5, 0.06, 'triangle'));
  else if (rarete === 3)
    [523, 659, 784, 1047, 1319, 1568].forEach(
      (f, i) => (note(c, f, i * 0.075, 0.8, 0.055, 'triangle'), note(c, f * 2, i * 0.075 + 0.02, 0.4, 0.018)),
    );
  else {
    // 極 : le tambour, puis une montée qui n'en finit pas.
    [0, 0.16, 0.3].forEach((d) => (note(c, 82, d, 0.3, 0.2, 'sine'), note(c, 164, d, 0.12, 0.07, 'triangle')));
    [392, 523, 659, 784, 1047, 1319, 1568, 2093, 2637].forEach(
      (f, i) => (note(c, f, 0.42 + i * 0.075, 1.5 - i * 0.08, 0.055, 'triangle'), note(c, f * 1.5, 0.45 + i * 0.075, 0.6, 0.015)),
    );
  }
}

/** Les coups d'une technique : un choc sourd, et la couleur de chacune. */
export function sonTechnique(id: string) {
  const c = audio();
  vibrer(id === 'kyodaika' ? [40, 30, 60] : 28);
  if (!c) return;
  if (id === 'rakurai') [90, 61, 140].forEach((f, i) => note(c, f, i * 0.03, 0.5, 0.12, 'sawtooth'));
  else if (id === 'iai') (note(c, 3200, 0, 0.5, 0.035, 'triangle'), note(c, 4800, 0.01, 0.7, 0.02, 'sine'));
  else if (id === 'shunkan') (note(c, 1200, 0, 0.07, 0.04, 'triangle'), note(c, 1900, 0.04, 0.09, 0.035, 'triangle'));
  else if (id === 'hanabi')
    (note(c, 70, 0, 0.5, 0.16, 'sine'), [1568, 2093, 2637, 3136].forEach((f, i) => note(c, f, 0.08 + i * 0.05, 0.4, 0.014, 'triangle')));
  else if (id === 'raijin' || id === 'hyakki')
    // Les tambours, puis la foudre ou le gong.
    ([0, 0.09, 0.18].forEach((d) => note(c, 62, d, 0.4, 0.17, 'sine')), note(c, id === 'raijin' ? 104 : 147, 0.05, 0.8, 0.07, 'sawtooth'));
  else if (id === 'oonami') [55, 82, 124, 73].forEach((f, i) => note(c, f, i * 0.07, 1.1 - i * 0.15, 0.1, i % 2 ? 'sawtooth' : 'sine'));
  else if (id === 'jikan') [2093, 1568, 2093, 1568].forEach((f, i) => note(c, f, i * 0.14, 0.09, 0.05, 'triangle'));
  else if (id === 'mankai') [1047, 1319, 1568, 2093, 2637].forEach((f, i) => note(c, f, i * 0.06, 1, 0.03, 'triangle'));
  else if (id === 'hinotori')
    (note(c, 82, 0, 0.7, 0.15, 'sine'), [880, 1320, 1760, 1480].forEach((f, i) => note(c, f, 0.04 + i * 0.08, 0.6, 0.035, 'triangle')));
  else if (id === 'katon') [110, 147, 98].forEach((f, i) => note(c, f, i * 0.09, 0.6, 0.07, 'sawtooth'));
  else if (id === 'getsuei' || id === 'taisho') [523, 784, 1175].forEach((f, i) => note(c, f, i * 0.05, 0.9, 0.04, 'triangle'));
  else if (id === 'shouryuu' || id === 'kyuubi')
    (note(c, 65, 0, 0.8, 0.18, 'sine'), [196, 294, 392, 587].forEach((f, i) => note(c, f, 0.05 + i * 0.07, 1, 0.04, 'triangle')));
  else if (id === 'bunshin' || id === 'kemuri') (note(c, 210, 0, 0.12, 0.08, 'triangle'), note(c, 140, 0.05, 0.16, 0.08, 'triangle'));
  else (note(c, 78, 0, 0.35, 0.18, 'sine'), note(c, 156, 0, 0.12, 0.06, 'triangle'));
}
