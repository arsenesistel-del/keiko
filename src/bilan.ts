// 週 Le bilan de la semaine : ce qu'il a fait cette semaine face à la précédente, huit semaines
// en courbe, et un seul défi, choisi sur ce qui manque le plus (la constance d'abord, puis la
// production orale, où il bloque). Rien ne redescend : un défi raté ne coûte rien.

import { estPratique, OBJECTIF_SEMAINE, type Journee } from './journal';
import { cleJour } from './temps';

export interface Semaine {
  /** Lundi de la semaine (clé AAAA-MM-JJ). */
  debut: string;
  jours: number;
  exercices: number;
  justes: number;
  dites: number;
  caracteres: number;
  dictees: number;
  /** Réaction médiane des réponses justes (ms), si on en a. */
  reaction: number | null;
  anki: number;
  ecoute: number;
  /** Oral libre : rounds de 組手 et récits 四三二. */
  libre: number;
}

const midi = (k: string) => {
  const [a, m, j] = k.split('-').map(Number);
  return new Date(a, m - 1, j, 12);
};

/** Le lundi (clé) de la semaine qui contient ce moment. */
export function lundiDe(maintenant: Date): string {
  const d = midi(cleJour(maintenant));
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return cleJour(d);
}

const mediane = (t: number[]) => {
  if (!t.length) return null;
  const s = [...t].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

/** Une semaine, ou ses `n` premiers jours (pour comparer à la même période). */
export function semaineDu(journal: Record<string, Journee>, lundi: string, n = 7): Semaine {
  const d0 = midi(lundi);
  const jours: Journee[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(d0);
    d.setDate(d0.getDate() + i);
    const j = journal[cleJour(d)];
    if (j) jours.push(j);
  }
  const somme = (f: (j: Journee) => number) => jours.reduce((n, j) => n + f(j), 0);
  return {
    debut: lundi,
    jours: jours.filter(estPratique).length,
    exercices: somme((j) => j.cartes),
    justes: somme((j) => j.justes),
    dites: somme((j) => j.dites ?? 0),
    caracteres: somme((j) => j.caracteres),
    dictees: somme((j) => j.dictees ?? 0),
    reaction: mediane(jours.flatMap((j) => j.reactions ?? [])),
    anki: jours.filter((j) => j.anki).length,
    ecoute: jours.filter((j) => j.video).length,
    libre: somme((j) => (j.kumite ?? 0) + (j.recits ?? 0)),
  };
}

/** Jours écoulés de la semaine en cours, aujourd'hui compris (1 le lundi, 7 le dimanche). */
export const joursEcoules = (maintenant: Date) => ((midi(cleJour(maintenant)).getDay() + 6) % 7) + 1;

/** La semaine d'avant, arrêtée au même jour : pour une comparaison juste en cours de semaine. */
export function memePeriode(journal: Record<string, Journee>, maintenant: Date): Semaine {
  const l = midi(lundiDe(maintenant));
  l.setDate(l.getDate() - 7);
  return semaineDu(journal, cleJour(l), joursEcoules(maintenant));
}

/** Les n dernières semaines, de la plus ancienne à celle en cours. */
export function semaines(journal: Record<string, Journee>, maintenant: Date, n = 8): Semaine[] {
  const l = midi(lundiDe(maintenant));
  return Array.from({ length: n }, (_, k) => {
    const d = new Date(l);
    d.setDate(l.getDate() - 7 * (n - 1 - k));
    return semaineDu(journal, cleJour(d));
  });
}

export type IdDefi = 'constance' | 'oral' | 'ecrit' | 'reflexe' | 'libre' | 'oreille' | 'anki';

export interface Defi {
  id: IdDefi;
  ja: string;
  titre: string;
  dit: string;
  but: number;
  /** Où il en est cette semaine. */
  fait: number;
  unite: string;
}

const DEFIS: Record<
  IdDefi,
  { ja: string; titre: string; dit: string; unite: string; mesure: (s: Semaine) => number; but: (p: Semaine | null) => number }
> = {
  constance: {
    ja: '続',
    titre: `${OBJECTIF_SEMAINE} jours sur 7`,
    dit: 'Un peu chaque jour vaut mieux qu’une grosse séance.',
    unite: 'jours',
    mesure: (s) => s.jours,
    but: () => OBJECTIF_SEMAINE,
  },
  oral: {
    ja: '話',
    titre: 'Parler plus',
    dit: 'Au micro : c’est là que la phrase devient réflexe.',
    unite: 'phrases dites',
    mesure: (s) => s.dites,
    but: (p) => arrondir(Math.max(30, (p?.dites ?? 0) * 1.25)),
  },
  ecrit: {
    ja: '書',
    titre: 'Écrire plus',
    dit: 'Des caractères tapés, de ta main.',
    unite: 'caractères',
    mesure: (s) => s.caracteres,
    but: (p) => arrondir(Math.max(400, (p?.caracteres ?? 0) * 1.2), 50),
  },
  reflexe: {
    ja: '反',
    titre: 'Plus vite',
    dit: 'Commencer à répondre en moins de trois secondes.',
    unite: 's de réaction',
    mesure: (s) => (s.reaction == null ? 0 : Math.round(s.reaction / 100) / 10),
    but: () => 3,
  },
  libre: {
    ja: '組手',
    titre: 'Parler librement',
    dit: 'Un 組手 ou un récit 四三二 : c’est là que les structures sortent toutes seules.',
    unite: 'fois',
    mesure: (s) => s.libre,
    but: () => 3,
  },
  oreille: {
    ja: '聞',
    titre: 'L’oreille',
    dit: 'Phrases et passages de vidéo répétés.',
    unite: 'répétitions',
    mesure: (s) => s.dictees,
    but: (p) => arrondir(Math.max(15, (p?.dictees ?? 0) * 1.25)),
  },
  anki: {
    ja: '暗',
    titre: 'Anki chaque jour',
    dit: 'Le pilier : coché dans l’anneau.',
    unite: 'jours',
    mesure: (s) => s.anki,
    but: () => 6,
  },
};

function arrondir(n: number, pas = 5) {
  return Math.ceil(n / pas) * pas;
}

/**
 * Le défi de la semaine, choisi sur la semaine d'avant : la constance si elle manquait, sinon
 * l'oral s'il a peu parlé, sinon la vitesse de réaction, sinon l'oral libre (ou l'oreille, s'il
 * répète des phrases), et un tour d'écriture de temps en temps. Toujours le même toute la semaine.
 */
export function defiDeLaSemaine(journal: Record<string, Journee>, maintenant: Date): Defi {
  const [avant, cette] = semaines(journal, maintenant, 2);
  const premiere = avant.jours === 0;
  let id: IdDefi;
  if (premiere || avant.jours < OBJECTIF_SEMAINE) id = 'constance';
  else if (avant.dites < Math.max(20, avant.exercices * 0.4)) id = 'oral';
  else if (avant.reaction != null && avant.reaction > 3500) id = 'reflexe';
  // La leçon n'a plus de phrases à répéter : l'oreille ne se propose qu'à qui en fait déjà.
  else if (avant.dictees > 0 && avant.dictees < 10) id = 'oreille';
  else if (!avant.dictees && avant.libre < 3) id = 'libre';
  else if (avant.anki < 5) id = 'anki';
  else id = midi(cette.debut).getDate() % 2 ? 'ecrit' : 'oral';
  const d = DEFIS[id];
  return { id, ja: d.ja, titre: d.titre, dit: d.dit, unite: d.unite, but: d.but(premiere ? null : avant), fait: d.mesure(cette) };
}

/** Le défi est relevé (pour le réflexe, plus bas est mieux, et il faut des réponses). */
export const defiReleve = (d: Defi) => (d.id === 'reflexe' ? d.fait > 0 && d.fait <= d.but : d.fait >= d.but);
export const avancementDefi = (d: Defi) => (d.id === 'reflexe' ? (d.fait > 0 ? Math.min(1, d.but / d.fait) : 0) : Math.min(1, d.fait / d.but));

/** Écart avec la semaine d'avant, en mots courts : « +12 », « = », « −3 ». */
export function ecart(maintenant: number, avant: number): string {
  const d = Math.round(maintenant - avant);
  return d === 0 ? '=' : d > 0 ? `+${d}` : `−${-d}`;
}

/** Les défis relevés depuis le début (semaine en cours comprise) : pour la garde-robe du familier. */
export function defisReleves(journal: Record<string, Journee>, maintenant: Date): number {
  const cles = Object.keys(journal).sort();
  if (!cles.length) return 0;
  const fin = midi(lundiDe(maintenant));
  const d = midi(lundiDe(midi(cles[0])));
  let n = 0;
  for (let garde = 0; d <= fin && garde < 520; garde++) {
    const dimanche = new Date(d);
    dimanche.setDate(d.getDate() + 6);
    dimanche.setHours(20);
    if (defiReleve(defiDeLaSemaine(journal, d.getTime() === fin.getTime() ? maintenant : dimanche))) n++;
    d.setDate(d.getDate() + 7);
  }
  return n;
}
