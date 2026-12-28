// La synchro entre le téléphone et l'ordinateur : chaque appareil garde tout chez lui, et le
// serveur garde une copie commune. On fusionne : pour chaque carte, la révision la plus
// récente ; pour chaque jour, le plus grand compte ; les fautes, toutes ; les articles de Riho et les épisodes de la Saga, unis.
// Les phrases Anki ne voyagent pas : chaque appareil importe la sienne.

import { ecrireSauvegarde, iaActive, lireSauvegarde } from './ia';
import type { Journee } from './journal';
import { fusionnerRiho, type SuiviArticle } from './riho';
import { fusionnerSaga, type EpisodeSaga } from './saga';
import { fusionnerKumite, type RoundKumite } from './kumite';
import { fusionnerCours, type CoursEnregistre } from './cours';
import { fusionnerRedites, type Redite } from './redites';
import { fusionnerGacha, type Tirage } from './gacha/tirage';
import type { EtatCarte } from './srs';
import { FAUTES_MAX, type Donnees, type Faute } from './stockage';

export interface Sauvegarde {
  version: 1;
  le: string;
  cartes: Record<string, EtatCarte>;
  journal: Record<string, Journee>;
  fautes: Faute[];
  riho?: SuiviArticle[];
  saga?: EpisodeSaga[];
  kumite?: RoundKumite[];
  cours?: CoursEnregistre[];
  redites?: Redite[];
  gacha?: Tirage[];
}

const derniere = (c: EtatCarte) => c.fsrs?.last_review ?? '';

export function fusionnerCartes(a: Record<string, EtatCarte>, b: Record<string, EtatCarte>): Record<string, EtatCarte> {
  const res = { ...a };
  for (const [k, c] of Object.entries(b)) {
    const m = res[k];
    if (!m) res[k] = c;
    else {
      const recente = derniere(c) > derniere(m) || (derniere(c) === derniere(m) && (c.fsrs?.reps ?? 0) > (m.fsrs?.reps ?? 0)) ? c : m;
      const nets = [...new Set([...(m.nets ?? []), ...(c.nets ?? [])])].sort();
      res[k] = nets.length ? { ...recente, nets } : recente;
    }
  }
  return res;
}

export function fusionnerJournal(a: Record<string, Journee>, b: Record<string, Journee>): Record<string, Journee> {
  const res = { ...a };
  for (const [jour, j] of Object.entries(b)) {
    const m = res[jour];
    if (!m) {
      res[jour] = j;
      continue;
    }
    const plusLongues = (j.reactions?.length ?? 0) > (m.reactions?.length ?? 0) ? j.reactions : m.reactions;
    res[jour] = {
      ...m,
      ...j,
      anki: m.anki || j.anki,
      saga: m.saga || j.saga,
      video: m.video || j.video,
      texte: m.texte || j.texte,
      lecon: m.lecon || j.lecon || undefined,
      leconEtapes: Math.max(m.leconEtapes ?? 0, j.leconEtapes ?? 0) || undefined,
      bonus: Math.max(m.bonus ?? 0, j.bonus ?? 0) || undefined,
      cartes: Math.max(m.cartes, j.cartes),
      justes: Math.max(m.justes, j.justes),
      nouvelles: Math.max(m.nouvelles, j.nouvelles),
      caracteres: Math.max(m.caracteres, j.caracteres),
      dites: Math.max(m.dites ?? 0, j.dites ?? 0),
      kumite: Math.max(m.kumite ?? 0, j.kumite ?? 0),
      dictees: Math.max(m.dictees ?? 0, j.dictees ?? 0),
      dicteesJustes: Math.max(m.dicteesJustes ?? 0, j.dicteesJustes ?? 0),
      reactions: plusLongues,
      rafales: Math.max(m.rafales ?? 0, j.rafales ?? 0) || undefined,
      rafalesJustes: Math.max(m.rafalesJustes ?? 0, j.rafalesJustes ?? 0) || undefined,
      rafalesReflexes: Math.max(m.rafalesReflexes ?? 0, j.rafalesReflexes ?? 0) || undefined,
      rafaleTemps: (j.rafaleTemps?.length ?? 0) > (m.rafaleTemps?.length ?? 0) ? j.rafaleTemps : m.rafaleTemps,
      formes: Math.max(m.formes ?? 0, j.formes ?? 0) || undefined,
      formesJustes: Math.max(m.formesJustes ?? 0, j.formesJustes ?? 0) || undefined,
      formesReflexes: Math.max(m.formesReflexes ?? 0, j.formesReflexes ?? 0) || undefined,
      regles: Math.max(m.regles ?? 0, j.regles ?? 0) || undefined,
      reglesJustes: Math.max(m.reglesJustes ?? 0, j.reglesJustes ?? 0) || undefined,
      redites: Math.max(m.redites ?? 0, j.redites ?? 0) || undefined,
      reditesJustes: Math.max(m.reditesJustes ?? 0, j.reditesJustes ?? 0) || undefined,
      scenes: Math.max(m.scenes ?? 0, j.scenes ?? 0) || undefined,
      scenesJustes: Math.max(m.scenesJustes ?? 0, j.scenesJustes ?? 0) || undefined,
      fiches: Math.max(m.fiches ?? 0, j.fiches ?? 0) || undefined,
      fichesSues: Math.max(m.fichesSues ?? 0, j.fichesSues ?? 0) || undefined,
      recits: Math.max(m.recits ?? 0, j.recits ?? 0) || undefined,
      recitDebit: Math.max(m.recitDebit ?? 0, j.recitDebit ?? 0) || undefined,
      es:
        m.es || j.es
          ? {
              cartes: Math.max(m.es?.cartes ?? 0, j.es?.cartes ?? 0),
              justes: Math.max(m.es?.justes ?? 0, j.es?.justes ?? 0),
              nouvelles: Math.max(m.es?.nouvelles ?? 0, j.es?.nouvelles ?? 0),
              dites: Math.max(m.es?.dites ?? 0, j.es?.dites ?? 0),
              lecon: m.es?.lecon || j.es?.lecon || undefined,
              bonus: Math.max(m.es?.bonus ?? 0, j.es?.bonus ?? 0) || undefined,
            }
          : undefined,
    };
  }
  return res;
}

export function fusionnerFautes(a: Faute[], b: Faute[]): Faute[] {
  const vues = new Map<string, Faute>();
  for (const f of [...a, ...b]) vues.set(`${f.ex}|${f.le}`, f);
  return [...vues.values()].sort((x, y) => x.le.localeCompare(y.le)).slice(-FAUTES_MAX);
}

type Partage = Pick<Donnees, 'cartes' | 'journal' | 'fautes' | 'riho' | 'saga'> & {
  kumite?: RoundKumite[];
  cours?: CoursEnregistre[];
  redites?: Redite[];
  gacha?: Tirage[];
};

export function fusionner(
  local: Partage,
  distant:
    | (Omit<Partage, 'riho' | 'saga'> & {
        riho?: SuiviArticle[];
        saga?: EpisodeSaga[];
        kumite?: RoundKumite[];
        cours?: CoursEnregistre[];
        redites?: Redite[];
        gacha?: Tirage[];
      })
    | null,
): Partage {
  if (!distant) return local;
  return {
    cartes: fusionnerCartes(local.cartes, distant.cartes ?? {}),
    journal: fusionnerJournal(local.journal, distant.journal ?? {}),
    fautes: fusionnerFautes(local.fautes, distant.fautes ?? []),
    riho: fusionnerRiho(local.riho ?? [], distant.riho ?? []),
    saga: fusionnerSaga(local.saga ?? [], distant.saga ?? []),
    kumite: fusionnerKumite(local.kumite ?? [], distant.kumite ?? []),
    cours: fusionnerCours(local.cours ?? [], distant.cours ?? []),
    redites: fusionnerRedites(local.redites ?? [], distant.redites ?? []),
    gacha: fusionnerGacha(local.gacha ?? [], distant.gacha ?? []),
  };
}

const CLE_DERNIERE = 'keiko.synchro';
export const derniereSynchro = () => localStorage.getItem(CLE_DERNIERE);

/** Lit la copie commune, fusionne, et renvoie la fusion après l'avoir écrite sur le serveur. */
export async function synchroniser(local: Partage): Promise<Partage | null> {
  if (!iaActive()) return null;
  const distant = await lireSauvegarde<Sauvegarde>();
  const f = fusionner(local, distant);
  const s: Sauvegarde = { version: 1, le: new Date().toISOString(), ...f };
  await ecrireSauvegarde(s);
  localStorage.setItem(CLE_DERNIERE, s.le);
  return f;
}
