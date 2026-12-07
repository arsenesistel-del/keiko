// Le lien avec le serveur de Keiko (worker/) : phrase secrète, jugement des réponses libres
// par l'IA, sauvegarde partagée entre le téléphone et l'ordinateur.

import type { Exercice } from './kata/moteur';
import { normaliser } from './kana';

export const SERVEUR = 'https://keiko.keiko-575990.workers.dev';
const CLE_PHRASE = 'keiko.phrase';
const CLE_CACHE = 'keiko.jugements';

export const phraseSecrete = () => localStorage.getItem(CLE_PHRASE);
export const iaActive = () => !!phraseSecrete();

export function oublierPhrase() {
  localStorage.removeItem(CLE_PHRASE);
}

const entetes = (): HeadersInit => ({
  'content-type': 'application/json',
  // Encodée : un en-tête n'accepte pas les accents.
  authorization: `Bearer ${encodeURIComponent(phraseSecrete() ?? '')}`,
});

export interface EtatServeur {
  reclame: boolean;
  ok: boolean;
  depense?: number;
  plafond?: number;
}

export async function etatServeur(): Promise<EtatServeur> {
  const r = await fetch(`${SERVEUR}/etat`, { headers: entetes() });
  if (!r.ok) throw new Error(`serveur ${r.status}`);
  return r.json();
}

/** Donne la phrase secrète : la première fois, elle devient celle du serveur. */
export async function brancher(phrase: string): Promise<'ok' | 'mauvaise' | 'courte'> {
  const r = await fetch(`${SERVEUR}/reclamer`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ phrase }),
  });
  if (r.status === 400) return 'courte';
  if (!r.ok) return 'mauvaise';
  localStorage.setItem(CLE_PHRASE, phrase);
  return 'ok';
}

export type Categorie =
  | 'jointure'
  | 'particule'
  | 'conjugaison'
  | 'registre'
  | 'vocabulaire'
  | 'ordre'
  | 'sens'
  | 'structure'
  | 'aucune';

export interface Jugement {
  verdict: 'juste' | 'presque' | 'faux';
  correction: string;
  explication: string;
  structure: boolean;
  categorie?: Categorie;
}

export type Echec = 'sans-ia' | 'plafond' | 'phrase' | 'reseau';

function cache(): Record<string, Jugement> {
  try {
    return JSON.parse(localStorage.getItem(CLE_CACHE) ?? '{}');
  } catch {
    return {};
  }
}

/** Demande à l'IA de juger une réponse libre. Les jugements sont gardés sur l'appareil. */
export async function juger(ex: Exercice, reponse: string): Promise<Jugement | Echec> {
  if (!iaActive()) return 'sans-ia';
  const cle = `${ex.id}|${normaliser(reponse)}`;
  const connus = cache();
  if (connus[cle]) return connus[cle];
  try {
    const r = await fetch(`${SERVEUR}/juger`, {
      method: 'POST',
      headers: entetes(),
      body: JSON.stringify({
        id: ex.id,
        kata: { ja: ex.kata.ja, sens: ex.kata.sens, jointures: ex.kata.jointures },
        idee: ex.palier === 4 ? `Répondre à la question « ${ex.base} » (${ex.fr}) en disant : ${ex.consigne}` : ex.fr,
        attendues: ex.reponses.slice(0, 8).map((x) => x.ja),
        reponse: reponse.slice(0, 300),
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (r.status === 429) return 'plafond';
    if (r.status === 401) return 'phrase';
    if (!r.ok) return 'reseau';
    const j = (await r.json()) as Jugement;
    const cles = Object.keys(connus);
    if (cles.length > 400) for (const k of cles.slice(0, 100)) delete connus[k];
    connus[cle] = { ...j };
    delete (connus[cle] as any).cache;
    localStorage.setItem(CLE_CACHE, JSON.stringify(connus));
    return j;
  } catch {
    return 'reseau';
  }
}

export const MESSAGE_ECHEC: Record<Echec, string> = {
  'sans-ia': 'Ta réponse n’est pas dans celles que je connais. Compare toi-même.',
  plafond: 'Le plafond de dépense du mois est atteint : compare toi-même.',
  phrase: 'La phrase secrète n’est plus reconnue (Carnet, IA). Compare toi-même.',
  reseau: 'L’IA ne répond pas. Compare toi-même.',
};

/** La sauvegarde partagée, telle que le serveur la garde. */
export async function lireSauvegarde<T>(): Promise<T | null> {
  const r = await fetch(`${SERVEUR}/sauvegarde`, { headers: entetes(), signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`sauvegarde ${r.status}`);
  return r.json();
}

export async function ecrireSauvegarde(donnees: unknown): Promise<void> {
  const r = await fetch(`${SERVEUR}/sauvegarde`, {
    method: 'PUT',
    headers: entetes(),
    body: JSON.stringify(donnees),
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) throw new Error(`sauvegarde ${r.status}`);
}

export interface Replique {
  reponse: string;
  traduction: string;
  correction: string;
  remarque: string;
  mission_finie: boolean;
  structure_placee?: boolean;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

/** Une réplique du personnage dans une conversation à mission. */
export async function converser(
  role: string,
  mission: string,
  messages: Message[],
  structure?: { ja: string; sens: string },
): Promise<Replique | Echec> {
  if (!iaActive()) return 'sans-ia';
  try {
    const r = await fetch(`${SERVEUR}/converser`, {
      method: 'POST',
      headers: entetes(),
      body: JSON.stringify({ role, mission, messages, structure }),
      signal: AbortSignal.timeout(40_000),
    });
    if (r.status === 429) return 'plafond';
    if (r.status === 401) return 'phrase';
    if (!r.ok) return 'reseau';
    return (await r.json()) as Replique;
  } catch {
    return 'reseau';
  }
}

export interface CorrectionJournal {
  version_naturelle: string;
  corrections: { donne: string; correction: string; remarque: string; categorie: Categorie }[];
  commentaire: string;
}

/** Le journal parlé : le texte corrigé, sa version naturelle et un commentaire. */
export async function corrigerJournal(texte: string): Promise<CorrectionJournal | Echec> {
  if (!iaActive()) return 'sans-ia';
  try {
    const r = await fetch(`${SERVEUR}/journal`, {
      method: 'POST',
      headers: entetes(),
      body: JSON.stringify({ texte: texte.slice(0, 2000) }),
      signal: AbortSignal.timeout(60_000),
    });
    if (r.status === 429) return 'plafond';
    if (r.status === 401) return 'phrase';
    if (!r.ok) return 'reseau';
    return (await r.json()) as CorrectionJournal;
  } catch {
    return 'reseau';
  }
}
