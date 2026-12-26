// 録 Les cours de Riho enregistrés : la transcription (voix séparées, langue de chaque mot), les
// chiffres qui comptent pour l'aisance (ta part de français, tes hésitations, ton temps de
// parole) et le bilan de Claude. Gardés sur l'appareil et partagés par la synchro.

import type { BilanCoursIA, TourCours } from './ia';
import type { Kata } from './kata/catalogue';
import type { Exercice } from './kata/moteur';
import { hache } from './srs';

export interface CoursEnregistre {
  /** Date du cours (ISO), sert aussi d'identifiant. */
  le: string;
  /** Durée de l'enregistrement, en ms. */
  duree: number;
  /** La voix d'Arsène (« 1 », « 2 »…). */
  eleve: string;
  tours: TourCours[];
  bilan?: BilanCoursIA;
}

export const COURS_MAX = 30;

const HESITATIONS = /えーっと|えっと|えーと|えー|あのー|あの〜|うーん|うーむ|んー|なんか|\beuh+\b|\bheu+\b|\bhum+\b/gi;

export interface Chiffres {
  /** Part de français dans ce qu'il a dit, de 0 à 1. */
  francais: number;
  /** Hésitations pour 10 minutes de cours. */
  hesitations: number;
  /** Sa part du temps de parole, de 0 à 1. */
  parole: number;
  /** Caractères japonais dits. */
  japonais: number;
  /** Sa plus longue prise de parole en japonais (caractères). */
  plusLongue: number;
}

export function chiffres(c: Pick<CoursEnregistre, 'tours' | 'eleve' | 'duree'>): Chiffres {
  const moi = c.tours.filter((t) => t.qui === c.eleve);
  const ja = moi.reduce((n, t) => n + t.ja, 0);
  const fr = moi.reduce((n, t) => n + t.fr, 0);
  const temps = (ts: TourCours[]) => ts.reduce((n, t) => n + Math.max(0, t.fin - t.debut), 0);
  const total = temps(c.tours);
  const hes = moi.reduce((n, t) => n + (t.texte.match(HESITATIONS)?.length ?? 0), 0);
  const minutes = Math.max(1, c.duree / 60000);
  return {
    francais: ja + fr ? fr / (ja + fr) : 0,
    hesitations: Math.round((hes / minutes) * 10 * 10) / 10,
    parole: total ? temps(moi) / total : 0,
    japonais: ja,
    plusLongue: moi.reduce((m, t) => Math.max(m, t.ja), 0),
  };
}

/** Les voix, de la plus bavarde à la moins bavarde. */
export function voix(tours: TourCours[]): string[] {
  const m = new Map<string, number>();
  for (const t of tours) m.set(t.qui, (m.get(t.qui) ?? 0) + t.ja + t.fr);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([q]) => q);
}

/** Arsène, a priori : des deux voix principales, celle qui parle le plus français. */
export function eleveProbable(tours: TourCours[]): string {
  const [a, b] = voix(tours);
  if (!b) return a ?? '1';
  const part = (q: string) => {
    const ts = tours.filter((t) => t.qui === q);
    const fr = ts.reduce((n, t) => n + t.fr, 0);
    const tot = ts.reduce((n, t) => n + t.fr + t.ja, 0) || 1;
    return fr / tot;
  };
  return part(b) > part(a) ? b : a;
}

export function fusionnerCours(a: CoursEnregistre[], b: CoursEnregistre[]): CoursEnregistre[] {
  const m = new Map<string, CoursEnregistre>();
  for (const c of [...a, ...b]) {
    const x = m.get(c.le);
    if (!x || (!x.bilan && c.bilan)) m.set(c.le, c);
  }
  return [...m.values()].sort((x, y) => x.le.localeCompare(y.le)).slice(-COURS_MAX);
}

/** Le dernier cours qui a un bilan (pour la Riho virtuelle et le bilan suivant). */
export const dernierBilan = (cs: CoursEnregistre[], avant?: string) => [...cs].reverse().find((c) => c.bilan && (!avant || c.le < avant));

// ——— Ce qu'il a dit en français devient un exercice ———

/** Les phrases d'un cours entrent dans les leçons pendant trois semaines, deux neuves à la fois. */
const JOURS_COURS = 21;
export const COURS_PAR_SEANCE = 2;

export const pseudoCours: Kata = {
  id: 'cours',
  ja: '録',
  famille: 'nuancer',
  sens: 'Dit en français pendant le cours de Riho',
  jointures: [],
  exemple: ['', ''],
  cherche: [],
  p1: [],
  p2: [],
  etiquette: '録 Dit en français au cours',
};

export const exercicesDuCours = (c: CoursEnregistre): Exercice[] =>
  (c.bilan?.francais ?? [])
    .map((f, i) => ({
      id: `cours.${hache(c.le).toString(36)}.3.${i}`,
      kata: pseudoCours,
      palier: 3 as const,
      fr: f.dit.trim(),
      reponses: [f.kana.trim() ? { ja: f.ja.trim(), kana: f.kana.trim() } : { ja: f.ja.trim() }],
    }))
    .filter((e) => e.fr && e.reponses[0].ja);

/** Les phrases du dernier cours qui a un bilan, tant qu'il est récent. */
export function exercicesCours(cours: CoursEnregistre[], maintenant: Date): Exercice[] {
  const c = dernierBilan(cours);
  return c && maintenant.getTime() - new Date(c.le).getTime() <= JOURS_COURS * 86400_000 ? exercicesDuCours(c) : [];
}
