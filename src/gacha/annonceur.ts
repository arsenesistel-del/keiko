// 声 L'annonceur du gacha : une voix grave qui crie l'invocation, la rareté et le nom de ce qui sort.
// Chaque réplique a été enregistrée une fois (ElevenLabs) et dort dans public/voix : rien n'est généré
// pendant qu'on joue. Sans son fichier (hors ligne la première fois), la voix du téléphone dit le nom.

import { adresseBruit, BRUITS } from '../familier/bruits';
import { adressesDecors } from '../familier/decor';
import { adressePlanche, PLANCHES, type NomPlanche } from '../familier/planches';
import { contexteAudio, dire, sonActif } from '../sons';
import { LOTS, type Lot } from './tirage';

/** Ses annonces, et ce qu'il y dit. Le fichier porte le même nom, précédé d'un tiret bas. */
export const APPELS = {
  shoukan: '召喚',
  juuren: '十連召喚',
  jou: '上',
  tokujou: '特上',
  kiwami: '極',
  shoukaku: '昇格',
  masaka: 'これは…まさか',
  unmei: '運命の扉が、開く',
  kuruzo: '来るぞ',
  migoto: '見事なり',
  mata: 'またお前か',
  kekka: '十連の結果',
  ougi: '奥義',
  iza: 'いざ、参る',
  mouichido: 'もう一度だ',
  kourin: '新たなる力、ここに降臨',
} as const;
export type Appel = keyof typeof APPELS;

/** Deux lots qui se lisent pareil partagent un enregistrement : celui du premier de la liste. */
const PAR_LECTURE = new Map<string, string>();
for (const l of LOTS) if (!PAR_LECTURE.has(l.lu)) PAR_LECTURE.set(l.lu, l.lot.replace(':', '-'));
export const fichierDe = (l: Lot) => PAR_LECTURE.get(l.lu)!;
const adresse = (f: string) => `${import.meta.env.BASE_URL}voix/${f}.mp3`;

const prets = new Map<string, Promise<AudioBuffer | null>>();
function charger(f: string): Promise<AudioBuffer | null> {
  const deja = prets.get(f);
  if (deja) return deja;
  const p = (async () => {
    const c = contexteAudio();
    if (!c) return null;
    const r = await fetch(adresse(f));
    if (!r.ok) throw new Error(`voix ${r.status}`);
    return c.decodeAudioData(await r.arrayBuffer());
  })().catch(() => null);
  // Un échec ne se garde pas : le réseau reviendra.
  void p.then((b) => b ?? prets.delete(f));
  prets.set(f, p);
  return p;
}

let enCours: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
let tour = 0;
/** Il se tait, sans claquement. */
export function taire() {
  tour++;
  const v = enCours;
  enCours = null;
  const c = v && contexteAudio();
  if (!v || !c) return;
  v.gain.gain.setTargetAtTime(0, c.currentTime, 0.04);
  v.source.stop(c.currentTime + 0.25);
}

/** Dit un enregistrement ; vrai s'il a pu. Une réplique chasse la précédente : il n'a qu'une bouche. */
async function crier(f: string, volume = 0.82): Promise<boolean> {
  if (!sonActif()) return true;
  taire();
  const moi = tour;
  const b = await charger(f);
  const c = contexteAudio();
  if (moi !== tour) return true;
  if (!b || !c) return false;
  const source = c.createBufferSource();
  const gain = c.createGain();
  source.buffer = b;
  gain.gain.value = volume;
  source.connect(gain).connect(c.destination);
  source.start();
  const v = { source, gain };
  enCours = v;
  source.onended = () => {
    if (enCours === v) enCours = null;
  };
  return true;
}

export const annoncer = (a: Appel) => void crier(`_${a}`);
/** Le nom d'un lot ; à défaut d'enregistrement, la voix du téléphone. */
export async function nommer(l: Lot) {
  if (!(await crier(fichierDe(l)))) await dire(l.lu, 0.9);
}
/** Avant qu'on en ait besoin : au moment de crier, tout est déjà là. */
export function prechauffer(lots: Lot[], appels: Appel[] = []) {
  if (!sonActif()) return;
  for (const f of [...appels.map((a) => `_${a}`), ...lots.map(fichierDe)]) void charger(f);
}

/** Toutes ses répliques dans la réserve de l'appli (moins de 3 Mo), une à une, pour qu'il parle aussi hors ligne. */
let reserve = false;
export async function mettreEnReserve() {
  const economie = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  if (reserve || economie || !sonActif() || !navigator.serviceWorker?.controller) return;
  reserve = true;
  const tous = [...Object.keys(APPELS).map((a) => `_${a}`), ...new Set(PAR_LECTURE.values())];
  try {
    const gardees = new Set((await (await caches.open('annonceur')).keys()).map((r) => new URL(r.url).pathname.split('/').pop()));
    // Le service worker range chaque réponse au passage (vite.config.ts, « annonceur »).
    for (const f of tous) if (!gardees.has(`${f}.mp3`)) await fetch(adresse(f));
    // Puis les bruitages et les planches des techniques et les décors (environ 7 Mo).
    const la = async (c: string) => new Set((await (await caches.open(c)).keys()).map((r) => new URL(r.url).pathname));
    const deja = new Set([...(await la('bruits')), ...(await la('decors'))]);
    const suite = [...BRUITS.map(adresseBruit), ...(Object.keys(PLANCHES) as NomPlanche[]).map(adressePlanche), ...adressesDecors()];
    for (const u of suite) if (!deja.has(new URL(u, location.href).pathname)) await fetch(u);
  } catch {
    reserve = false;
  }
}
