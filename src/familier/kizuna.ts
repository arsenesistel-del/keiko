// 絆 : le lien avec le familier. Il grandit avec chaque jour passé ensemble (pratique, anneau
// fermé) et avec les petits moments (caresses, tours réussis, souris attrapées), plafonnés par
// jour pour que rien ne se « farme ». Il ne redescend jamais : pas de manque, pas de culpabilité.

import { anneau, estPratique, type Journee } from '../journal';

export interface Niveau {
  n: number;
  ja: string;
  lu: string;
  fr: string;
  seuil: number;
}

export const NIVEAUX: Niveau[] = [
  { n: 1, ja: '出会い', lu: 'deai', fr: 'La rencontre', seuil: 0 },
  { n: 2, ja: '顔見知り', lu: 'kaomishiri', fr: 'Il te reconnaît', seuil: 25 },
  { n: 3, ja: '仲良し', lu: 'nakayoshi', fr: 'Bons camarades', seuil: 70 },
  { n: 4, ja: '友達', lu: 'tomodachi', fr: 'Amis', seuil: 140 },
  { n: 5, ja: '相棒', lu: 'aibō', fr: 'Partenaires', seuil: 240 },
  { n: 6, ja: '親友', lu: 'shin’yū', fr: 'Meilleurs amis', seuil: 380 },
  { n: 7, ja: '家族', lu: 'kazoku', fr: 'La famille', seuil: 560 },
  { n: 8, ja: '心の友', lu: 'kokoro no tomo', fr: 'Amis de cœur', seuil: 800 },
  { n: 9, ja: '一心同体', lu: 'isshin dōtai', fr: 'Un seul cœur', seuil: 1100 },
  { n: 10, ja: '魂の絆', lu: 'tamashii no kizuna', fr: 'Le lien des âmes', seuil: 1500 },
];

/** Les petits moments, comptés par jour sur l'appareil. */
export type Moment = 'caresse' | 'tour' | 'mulot' | 'parole';
const PLAFOND: Record<Moment, number> = { caresse: 3, tour: 6, mulot: 2, parole: 3 };
const CLE = 'keiko.familier.kizuna';

type Moments = Record<string, Partial<Record<Moment, number>>>;
function lire(): Moments {
  try {
    return JSON.parse(localStorage.getItem(CLE) ?? '{}');
  } catch {
    return {};
  }
}
const aujourdhui = () => new Date().toDateString();

/** Note un petit moment ; rend vrai s'il compte encore aujourd'hui (sous le plafond). */
export function noterMoment(m: Moment): boolean {
  const tout = lire();
  const j = (tout[aujourdhui()] ??= {});
  if ((j[m] ?? 0) >= PLAFOND[m]) return false;
  j[m] = (j[m] ?? 0) + 1;
  localStorage.setItem(CLE, JSON.stringify(tout));
  dispatchEvent(new Event('keiko-kizuna'));
  return true;
}

export function kizuna(journal: Record<string, Journee>) {
  const js = Object.values(journal);
  const jours = js.filter(estPratique).length;
  const anneaux = js.filter((j) => anneau(j).complet).length;
  const moments = Object.values(lire()).reduce((n, j) => n + Object.values(j).reduce((a, b) => a + (b ?? 0), 0), 0);
  const points = jours * 8 + anneaux * 4 + moments;
  const niveau = [...NIVEAUX].reverse().find((x) => points >= x.seuil)!;
  const suivant = NIVEAUX[niveau.n] ?? null;
  return { points, niveau, suivant, jours, anneaux, moments };
}
