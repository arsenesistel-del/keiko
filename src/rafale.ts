// 瞬間作文 La rafale : une idée en français, quatre secondes pour commencer à la dire en japonais,
// et la suivante tout de suite. Des phrases déjà réussies : le but n'est pas d'apprendre mais de
// rendre automatique ce qu'on sait déjà faire en réfléchissant (méthode japonaise du « 瞬間英作文 »).
// Rien n'est corrigé pendant la rafale ; ce que le jugement local ne reconnaît pas part à l'IA à la fin.

import { EXERCICES_SECOURS } from './aisance';
import { CATALOGUE } from './kata/catalogue';
import { jugerDit, jugerDitSouple, type Reponse } from './kata/juge';
import { cleExercice, estCommence, etatKata, exercicesDuKata, type Exercice } from './kata/moteur';
import { KATA_KIT } from './japon/kit';
import type { EtatCarte } from './srs';
import { hache } from './srs';

/** Une phrase de la rafale : de quoi la juger sans le moteur (elle est gardée avec la séance). */
export interface PhraseRafale {
  id: string;
  fr: string;
  reponses: Reponse[];
  /** Le nom court de la structure, montré après. */
  kata: string;
  /** 基本 La règle de base que la phrase demande (kihon.ts), montrée si elle a été ratée. */
  regle?: string;
}

export const TAILLE_RAFALE = 6;
/**
 * Commencer à parler en moins de 4 secondes : c'est ce qu'on entraîne. Le temps va de l'idée
 * affichée au début de la voix (repéré au son), pas à l'arrivée du texte reconnu. Une phrase
 * entière à partir du français : une seconde de plus que pour une forme seule.
 */
export const DELAI_RAFALE = 4000;

/** Réussie au moins une fois (au clavier ou au micro) : la phrase est sue, reste à la rendre automatique. */
const reussie = (e: Exercice, cartes: Record<string, EtatCarte>) =>
  (['ecrit', 'oral'] as const).some((c) => {
    const k = cartes[cleExercice(e.id, c)];
    return !!k && (k.nets?.length || (k.dernier && k.dernier !== 'faux'));
  });

/** Une phrase entière, qu'on peut dire d'une traite à partir du français. */
function phraseDe(e: Exercice): PhraseRafale | null {
  if (e.palier === 3) return { id: e.id, fr: e.fr, reponses: e.reponses, kata: e.kata.etiquette ?? e.kata.ja };
  if (e.palier === 1 && e.avant !== undefined)
    return {
      id: e.id,
      fr: e.fr,
      reponses: e.reponses.map((r) => ({
        ja: `${e.avant ?? ''}${r.ja}${e.apres ?? ''}`,
      })),
      kata: e.kata.ja,
    };
  return null;
}

function melanger<T>(t: T[], graine: number): T[] {
  const r = [...t];
  let s = graine || 1;
  const hasard = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

const courte = (p: PhraseRafale) => {
  const n = [...p.reponses[0].ja].length;
  return n >= 4 && n <= 26 && p.fr.length <= 90;
};

/**
 * Les phrases d'une rafale : d'abord celles déjà réussies (kata commencés, kit Japon, phrases de
 * secours), sinon celles des kata commencés, sinon le kit Japon. Une seule par kata tant que possible.
 */
export function composerRafale(cartes: Record<string, EtatCarte>, graine: string, n = TAILLE_RAFALE): PhraseRafale[] {
  const commences = CATALOGUE.filter((k) => estCommence(etatKata(k, cartes)));
  const kit = KATA_KIT.flatMap(exercicesDuKata);
  const tous = [...commences.flatMap(exercicesDuKata), ...kit, ...EXERCICES_SECOURS];
  const sues = tous.filter((e) => reussie(e, cartes));
  const sources = [sues, commences.flatMap(exercicesDuKata).filter((e) => e.palier === 3), kit];
  const pris: PhraseRafale[] = [];
  const kataPris = new Set<string>();
  const g = hache(graine);
  for (const source of sources) {
    const phrases = melanger(source, g)
      .map(phraseDe)
      .filter((p): p is PhraseRafale => !!p && courte(p));
    // Deux passes : une phrase par structure, puis de quoi compléter.
    for (const unParKata of [true, false])
      for (const p of phrases) {
        if (pris.length >= n) return pris;
        if (pris.some((x) => x.id === p.id)) continue;
        const k = p.id.split('.').slice(0, -2).join('.');
        if (unParKata && kataPris.has(k)) continue;
        kataPris.add(k);
        pris.push(p);
      }
  }
  return pris;
}

export type VerdictRafale = 'juste' | 'presque' | 'faux' | 'a-voir';

export interface ReponseRafale {
  id: string;
  dit: string;
  /** Temps entre l'apparition de l'idée et le premier mot (ms), si on l'a. */
  temps: number | null;
  verdict: VerdictRafale;
  /** Un petit mot (う avalé, etc.) ou l'explication de l'IA. */
  note?: string;
  /** La phrase corrigée par l'IA, si elle diffère. */
  correction?: string;
}

/** Sur place : juste si l'une des réponses connues est dite (au son près), sinon à voir par l'IA. */
export function jugerRafale(p: PhraseRafale, dit: string[], lire?: (s: string) => string): { verdict: VerdictRafale; note?: string } {
  if (!dit.some((d) => d.trim())) return { verdict: 'faux' };
  if (jugerDit(dit, p.reponses, 3, lire)) return { verdict: 'juste' };
  const souple = lire ? jugerDitSouple(dit, p.reponses, 3, lire) : null;
  if (souple) return { verdict: 'juste', note: souple };
  return { verdict: 'a-voir' };
}

/** Le bilan d'une rafale : justes, réflexes (sous DELAI_RAFALE), temps moyen avant de parler. */
export function bilanRafale(rs: ReponseRafale[]) {
  const justes = rs.filter((r) => r.verdict === 'juste').length;
  const temps = rs.filter((r) => r.temps != null && r.verdict !== 'faux').map((r) => r.temps!);
  return {
    justes,
    reflexes: rs.filter((r) => r.verdict === 'juste' && r.temps != null && r.temps < DELAI_RAFALE).length,
    moyenne: temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : null,
  };
}
