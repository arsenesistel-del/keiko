// 声 La capsule de voix : une minute par mois, toujours la même question. On ne corrige rien et on
// ne note rien : elle sert à s'entendre progresser, en réécoutant la première des mois plus tard.
// Le son reste sur l'appareil (sa propre base, jamais chargée au lancement, jamais synchronisée).

import { cleJour } from './temps';

export const QUESTION = {
  ja: '自己紹介をして、最近のことを話してください。',
  kana: 'じこしょうかいをして、さいきんのことをはなしてください。',
  fr: 'Présente-toi, puis raconte ce qui t’occupe en ce moment.',
};
/** Durée visée, et le minimum pour que la comparaison ait un sens (secondes). */
export const DUREE = 60;
export const DUREE_MIN = 15;

export interface Capsule {
  id: string;
  /** Date ISO. */
  le: string;
  duree: number;
  /** Secondes où il parle vraiment, et nombre de blancs de plus d'une seconde et demie. */
  parole: number;
  blancs: number;
  /** Le plus long moment sans blanc (secondes). */
  elan: number;
  son: Blob;
}

let ouverture: Promise<IDBDatabase> | null = null;
function base() {
  ouverture ??= new Promise<IDBDatabase>((ok, ko) => {
    const r = indexedDB.open('keiko-voix', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('capsules', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => {
      ouverture = null;
      ko(r.error);
    };
  });
  return ouverture;
}

const DERNIERE = 'keiko.capsule';

export async function lireCapsules(): Promise<Capsule[]> {
  const db = await base();
  return new Promise((ok, ko) => {
    const r = db.transaction('capsules').objectStore('capsules').getAll();
    r.onsuccess = () => ok((r.result as Capsule[]).sort((a, b) => a.le.localeCompare(b.le)));
    r.onerror = () => ko(r.error);
  });
}

async function changer(f: (s: IDBObjectStore) => void) {
  const db = await base();
  await new Promise<void>((ok, ko) => {
    const tx = db.transaction('capsules', 'readwrite');
    f(tx.objectStore('capsules'));
    tx.oncomplete = () => ok();
    tx.onerror = tx.onabort = () => ko(tx.error);
  });
}

export async function garderCapsule(c: Capsule) {
  await changer((s) => s.put(c));
  localStorage.setItem(DERNIERE, c.le);
  // Que le navigateur n'efface pas ces voix pour faire de la place.
  navigator.storage?.persist?.().catch(() => {});
}
export async function jeterCapsule(id: string) {
  await changer((s) => s.delete(id));
  const reste = await lireCapsules();
  if (reste.length) localStorage.setItem(DERNIERE, reste[reste.length - 1].le);
  else localStorage.removeItem(DERNIERE);
}

/** C'est le moment d'une capsule : aucune encore sur cet appareil, ou aucune ce mois-ci. */
export function capsuleDue(maintenant: Date, derniere = localStorage.getItem(DERNIERE)): boolean {
  return !derniere || cleJour(new Date(derniere)).slice(0, 7) < cleJour(maintenant).slice(0, 7);
}

/** Un blanc : une seconde et demie sans voix. */
const BLANC_MS = 1500;

/** Mesure la parole à partir du volume relevé à intervalles réguliers (0 à 1). */
export function mesurerParole(volumes: number[], pasMs: number): Pick<Capsule, 'parole' | 'blancs' | 'elan'> {
  if (!volumes.length) return { parole: 0, blancs: 0, elan: 0 };
  // Le seuil se règle sur la pièce : au-dessus du bruit de fond, sous la voix habituelle.
  const tri = [...volumes].sort((a, b) => a - b);
  const bruit = tri[Math.floor(tri.length * 0.1)];
  const voix = tri[Math.floor(tri.length * 0.9)];
  const seuil = Math.max(0.008, bruit + (voix - bruit) * 0.25);
  const max = Math.round(BLANC_MS / pasMs);
  let parole = 0;
  let blancs = 0;
  let silence = 0;
  let debut = -1;
  let elan = 0;
  volumes.forEach((v, i) => {
    if (v > seuil) {
      // Les petites pauses entre deux mots font partie de la parole.
      if (debut >= 0 && silence < max) parole += silence;
      else {
        if (debut >= 0) blancs++;
        debut = i;
      }
      parole++;
      silence = 0;
      elan = Math.max(elan, i - debut + 1);
    } else silence++;
  });
  const s = (n: number) => Math.round((n * pasMs) / 100) / 10;
  return { parole: s(parole), blancs, elan: s(elan) };
}

export interface Prise {
  /** Volume du moment, de 0 à 1. */
  volume: () => number;
  finir: () => Promise<Omit<Capsule, 'id' | 'le'>>;
  annuler: () => void;
}

const PAS = 50;

export async function enregistrerVoix(): Promise<Prise> {
  const flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
  const ctx = new AudioContext();
  const analyse = ctx.createAnalyser();
  analyse.fftSize = 1024;
  ctx.createMediaStreamSource(flux).connect(analyse);
  const tampon = new Float32Array(analyse.fftSize);
  const volumes: number[] = [];
  let courant = 0;
  const debut = performance.now();
  const horloge = setInterval(() => {
    analyse.getFloatTimeDomainData(tampon);
    courant = Math.sqrt(tampon.reduce((s, x) => s + x * x, 0) / tampon.length);
    // Un minuteur ralenti ne doit pas raccourcir la mesure : on remplit le temps passé.
    while (volumes.length < (performance.now() - debut) / PAS) volumes.push(courant);
  }, PAS);
  const morceaux: Blob[] = [];
  const rec = new MediaRecorder(flux, { audioBitsPerSecond: 48_000 });
  rec.ondataavailable = (e) => e.data.size && morceaux.push(e.data);
  rec.start(1000);
  const fermer = () => {
    clearInterval(horloge);
    flux.getTracks().forEach((t) => t.stop());
    ctx.close().catch(() => {});
  };
  return {
    volume: () => Math.min(1, courant * 6),
    finir: () =>
      new Promise((ok) => {
        const duree = Math.round((performance.now() - debut) / 100) / 10;
        rec.onstop = () => {
          fermer();
          ok({ duree, ...mesurerParole(volumes, PAS), son: new Blob(morceaux, { type: rec.mimeType || 'audio/webm' }) });
        };
        rec.stop();
      }),
    annuler: () => {
      if (rec.state !== 'inactive') rec.stop();
      fermer();
    },
  };
}
