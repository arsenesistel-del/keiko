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

const vibrer = (ms: number | number[]) => {
  if (sonActif()) navigator.vibrate?.(ms);
};

/** Réponse juste : un petit coup de bois. */
export function sonJuste() {
  const c = audio();
  if (c) {
    note(c, 880, 0, 0.12, 0.12, 'triangle');
    note(c, 1320, 0.005, 0.09, 0.05);
  }
  vibrer(12);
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
