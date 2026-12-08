// 聞 Les vidéos : retrouver l'identifiant YouTube, lire une transcription collée, regrouper les
// lignes de sous-titres en passages de quelques secondes, et garder les vidéos suivies.

export interface Passage {
  debut: number;
  fin: number;
  /** Vide si la vidéo n'a pas de texte : on écoute quand même, tranche par tranche. */
  texte: string;
}

export interface VideoSuivie {
  id: string;
  titre: string;
  passages: Passage[];
  /** Passages marqués compris (indices). */
  compris: number[];
  /** Où on en était. */
  position: number;
  ajoute: string;
}

const CLE = 'keiko.videos';
export const VIDEOS_MAX = 8;

/** youtu.be/ID, youtube.com/watch?v=ID, /shorts/ID, /embed/ID, /live/ID, ou l'identifiant seul. */
export function idVideo(texte: string): string | null {
  const t = texte.trim();
  if (/^[\w-]{11}$/.test(t)) return t;
  const m = t.match(/(?:youtu\.be\/|[?&]v=|\/(?:shorts|embed|live)\/)([\w-]{11})/);
  return m ? m[1] : null;
}

const enSecondes = (h: string) => h.split(':').reduce((n, x) => n * 60 + Number(x), 0);

/**
 * Une transcription copiée depuis YouTube (« Afficher la transcription ») : un horodatage
 * « 1:05 » seul sur sa ligne ou en tête de ligne, puis le texte.
 */
export function lireTranscription(texte: string): Passage[] {
  const res: Passage[] = [];
  let courant: Passage | null = null;
  for (const brute of texte.split(/\r?\n/)) {
    const l = brute.trim();
    if (!l) continue;
    const m = l.match(/^(\d{1,2}(?::\d{2}){1,2})\s*(.*)$/);
    if (m) {
      courant = { debut: enSecondes(m[1]), fin: 0, texte: m[2].trim() };
      res.push(courant);
    } else if (courant) courant.texte = `${courant.texte}${l}`;
  }
  const lignes = res.filter((p) => p.texte);
  lignes.forEach((p, i) => (p.fin = lignes[i + 1]?.debut ?? p.debut + 5));
  return lignes;
}

/** Regroupe les lignes en passages d'au moins 4 secondes, coupés de préférence en fin de phrase. */
export function regrouper(lignes: Passage[], min = 4, max = 14): Passage[] {
  const res: Passage[] = [];
  let p: Passage | null = null;
  for (const l of lignes) {
    if (!p) p = { ...l };
    else {
      p.texte += l.texte;
      p.fin = l.fin;
    }
    const duree = p.fin - p.debut;
    if ((duree >= min && /[。？！?!]$/.test(p.texte)) || duree >= max) {
      res.push(p);
      p = null;
    }
  }
  if (p) res.push(p);
  return res;
}

/** Sans texte : des tranches régulières. */
export const tranches = (duree: number, pas = 10): Passage[] =>
  Array.from({ length: Math.ceil(duree / pas) }, (_, i) => ({ debut: i * pas, fin: Math.min(duree, (i + 1) * pas), texte: '' }));

export function videosSuivies(): VideoSuivie[] {
  try {
    return JSON.parse(localStorage.getItem(CLE) ?? '[]');
  } catch {
    return [];
  }
}

export function garderVideo(v: VideoSuivie) {
  const autres = videosSuivies().filter((x) => x.id !== v.id);
  localStorage.setItem(CLE, JSON.stringify([v, ...autres].slice(0, VIDEOS_MAX)));
}

/** Le passage glissé dans la séance du jour : celui où il en est dans sa dernière vidéo, s'il a du texte. */
export function passageDuJour(videos: VideoSuivie[]): { video: VideoSuivie; n: number } | null {
  for (const v of videos) {
    const ok = (k: number) => {
      const t = v.passages[k]?.texte.trim() ?? '';
      return !v.compris.includes(k) && [...t].length >= 4 && [...t].length <= 60;
    };
    for (let k = Math.max(0, v.position); k < v.passages.length; k++) if (ok(k)) return { video: v, n: k };
    for (let k = 0; k < Math.min(v.position, v.passages.length); k++) if (ok(k)) return { video: v, n: k };
  }
  return null;
}
