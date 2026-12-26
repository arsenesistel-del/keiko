// Le lien avec le serveur de Keiko (worker/) : phrase secrète, jugement des réponses libres
// par l'IA, sauvegarde partagée entre le téléphone et l'ordinateur.

import type { Phrase3 } from './redites';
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

export const entetes = (): HeadersInit => ({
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
  | 'prononciation'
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

/** Aucune structure annoncée (phrase de l'article, de la Saga sans tournure, kit Japon) : toute phrase juste compte. */
export const estLibre = (ex: Exercice) =>
  !!ex.kata.kit ||
  ex.kata.ja === '読' ||
  ex.kata.ja === 'サガ' ||
  ex.kata.id === 'secours' ||
  ex.kata.id === 'iikae' ||
  ex.kata.id === 'randori' ||
  ex.kata.id === 'cours';

/** Demande à l'IA de juger une réponse libre. Les jugements sont gardés sur l'appareil. */
export async function juger(ex: Exercice, reponse: string, oral?: { lecture: string }): Promise<Jugement | Echec> {
  if (!iaActive()) return 'sans-ia';
  // Article de Riho, Saga, kit Japon : aucune structure imposée, toute phrase juste compte.
  const libre = estLibre(ex);
  const cle = `v2|${ex.id}|${normaliser(reponse)}${oral ? '|oral' : ''}`;
  const connus = cache();
  if (connus[cle]) return connus[cle];
  try {
    const r = await fetch(`${SERVEUR}/juger`, {
      method: 'POST',
      headers: entetes(),
      body: JSON.stringify({
        id: ex.id,
        kata: { ja: ex.kata.ja, sens: ex.kata.sens, jointures: ex.kata.jointures },
        idee:
          ex.palier === 4
            ? `Répondre à la question « ${ex.base} » (${ex.fr}) en disant : ${ex.consigne}`
            : /…$/.test(ex.fr)
              ? `${ex.fr} (seulement cette amorce : la suite n'est pas demandée, ne la réclame pas)`
              : ex.fr,
        attendues: ex.reponses.slice(0, 8).map((x) => x.ja),
        reponse: reponse.slice(0, 300),
        ...(oral ? { oral } : {}),
        ...(libre ? { libre } : {}),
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
export async function corrigerJournal(texte: string, contexte?: string): Promise<CorrectionJournal | Echec> {
  if (!iaActive()) return 'sans-ia';
  try {
    const r = await fetch(`${SERVEUR}/journal`, {
      method: 'POST',
      headers: entetes(),
      body: JSON.stringify({ texte: texte.slice(0, 3000), contexte: contexte?.slice(0, 1500) }),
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

/** Un article de Riho préparé par le serveur (worker/src/article.ts). */
export interface Article {
  titre: string;
  url?: string;
  paragraphes: string[];
  resume_fr: string;
  vocabulaire: { mot: string; lecture: string; sens: string }[];
  phrases_cles: { ja: string; fr: string; note: string }[];
  structures: { forme: string; sens: string; exemple: string }[];
  /** Béquilles (articles préparés depuis le 8/12) : pour commencer à répondre. */
  questions: { ja: string; fr: string; amorce?: string; mots?: string[]; exemple?: string; exemple_fr?: string }[];
  /** Le fil pour raconter l'article, étape par étape. */
  trame?: { ja: string; fr: string; mots: string[] }[];
}

export interface ArticleListe {
  titre: string;
  url: string;
  date: string;
}

async function demander<T>(chemin: string, init: RequestInit, delai: number): Promise<T | Echec> {
  if (!iaActive()) return 'sans-ia';
  try {
    const r = await fetch(`${SERVEUR}${chemin}`, { ...init, headers: entetes(), signal: AbortSignal.timeout(delai) });
    if (r.status === 429) return 'plafond';
    if (r.status === 401) return 'phrase';
    if (!r.ok) return 'reseau';
    return (await r.json()) as T;
  } catch {
    return 'reseau';
  }
}

export interface SousTitres {
  id: string;
  titre: string;
  auto: boolean;
  lignes: { debut: number; fin: number; texte: string }[];
}

/** Les sous-titres japonais d'une vidéo YouTube (le serveur les cherche et les garde). */
export const sousTitresVideo = (id: string) => demander<SousTitres>(`/sous-titres?v=${encodeURIComponent(id)}`, {}, 30_000);

/** Les derniers articles « intermediate » de meikasensei.com. */
export const listeArticles = () => demander<ArticleListe[]>('/articles', {}, 20_000);

/** Prépare un article (lien, ou texte collé) : la première fois, l'IA l'analyse (une minute environ). */
export const preparerArticle = (source: { url: string } | { texte: string }) =>
  demander<Article>('/article', { method: 'POST', body: JSON.stringify(source) }, 180_000);

/** La Saga : tournures, phrases à construire, questions et mots de l'épisode collé. */
export const preparerSaga = (texte: string) =>
  demander<import('./saga').AnalyseSaga>('/saga', { method: 'POST', body: JSON.stringify({ texte: texte.slice(0, 30000) }) }, 120_000);

/** 組手 : la réplique de l'ami, un coup de main, ou le bilan du round (worker/src/kumite.ts). */
export interface DemandeKumite {
  sujet: string;
  cibles: { id: string; ja: string; sens: string }[];
  reperees?: { id: string; ja: string; sens: string }[];
  messages: Message[];
  dernier?: boolean;
  /** Riho virtuelle : la professeure, l'étape du cours, et l'article de la semaine. */
  role?: 'riho';
  etape?: string;
  article?: string;
}
export interface BilanKumite {
  phrases: { dit: string; naturel: string; juste: boolean; remarque: string; categorie: Categorie }[];
  employes: { id: string; phrase: string }[];
  occasions: { id: string; dit: string; avec: string; remarque: string }[];
  point_fort: string;
  a_travailler: string;
}
const kumite = <T>(corps: object, delai: number) => demander<T>('/kumite', { method: 'POST', body: JSON.stringify(corps) }, delai);
export const tourKumite = (d: DemandeKumite) => kumite<{ reponse: string; traduction: string }>({ action: 'tour', ...d }, 30_000);
export const aideKumite = (d: DemandeKumite, idee: string) =>
  kumite<{ ja: string; kana: string; note: string }>({ action: 'aide', ...d, idee: idee.slice(0, 300) }, 30_000);
/** Le speech de départ du cours de Riho : ses idées, en français, rendues en phrases à apprendre. */
export const speechRiho = (idee: string) =>
  kumite<{ phrases: PhraseSpeech[] }>({ action: 'speech', sujet: 'speech', cibles: [], messages: [], idee: idee.slice(0, 2000) }, 90_000);
export interface PhraseSpeech {
  ja: string;
  kana: string;
  fr: string;
}
export const bilanKumite = (d: DemandeKumite) => kumite<BilanKumite>({ action: 'bilan', ...d }, 90_000);

/* ——— 録 Le cours enregistré (worker/src/cours.ts) ——— */

export interface TourCours {
  qui: string;
  texte: string;
  debut: number;
  fin: number;
  ja: number;
  fr: number;
}
export interface BilanCoursIA {
  resume: string;
  francais: { dit: string; ja: string; kana: string }[];
  fautes: { dit: string; naturel: string; remarque: string; categorie: Categorie }[];
  reussites: string[];
  a_travailler: string;
  vocabulaire: { mot: string; lecture: string; sens: string }[];
  a_preparer: string[];
  /** 先生の言葉 Les phrases que Riho lui a données, à redire dans les leçons (absent des bilans d'avant le 26/12). */
  riho?: { question: { ja: string; fr: string }; ja: string; kana: string; fr: string; aussi: string[]; variantes: Phrase3[] }[];
}
export type EchecCours = Echec | 'sans-transcription' | 'trop-gros' | 'transcription';
export const MESSAGE_COURS: Record<EchecCours, string> = {
  ...MESSAGE_ECHEC,
  'sans-ia': 'Il faut l’IA : branche-la dans le Carnet (phrase secrète).',
  'sans-transcription': 'La transcription n’est pas encore branchée : il manque la clé Soniox dans les secrets du dépôt.',
  'trop-gros': 'Le fichier dépasse 95 Mo. Enregistre en qualité normale (m4a), ou coupe-le en deux.',
  transcription: 'Le service de transcription a refusé le fichier ou n’a pas répondu. Réessaie dans un moment.',
};

async function appelCours<T>(chemin: string, init: RequestInit, delai: number): Promise<T | EchecCours> {
  if (!iaActive()) return 'sans-ia';
  try {
    const r = await fetch(`${SERVEUR}${chemin}`, { ...init, headers: { ...entetes(), ...(init.headers ?? {}) }, signal: AbortSignal.timeout(delai) });
    if (r.status === 429) return 'plafond';
    if (r.status === 401) return 'phrase';
    if (r.status === 503) return 'sans-transcription';
    if (r.status === 413) return 'trop-gros';
    if (r.status === 502) return 'transcription';
    if (!r.ok) return 'reseau';
    return (await r.json()) as T;
  } catch {
    return 'reseau';
  }
}

/** Envoie l'enregistrement : la transcription démarre chez Soniox. */
export const envoyerCours = (f: File) =>
  appelCours<{ id: string; fichier: string }>(
    `/cours/audio?nom=${encodeURIComponent(f.name || 'cours.m4a')}`,
    { method: 'POST', body: f, headers: { 'content-type': f.type || 'application/octet-stream' } },
    15 * 60_000,
  );
export const suivreCours = (id: string, fichier: string) =>
  appelCours<{ statut: 'attente' } | { statut: 'erreur'; message: string } | { statut: 'pret'; duree: number; tours: TourCours[] }>(
    `/cours/suivre?id=${encodeURIComponent(id)}&fichier=${encodeURIComponent(fichier)}`,
    { method: 'GET' },
    60_000,
  );
export const bilanDuCours = (tours: TourCours[], eleve: string, precedent?: string) =>
  appelCours<BilanCoursIA>(
    '/cours/bilan',
    { method: 'POST', body: JSON.stringify({ tours, eleve, precedent: precedent?.slice(0, 600) || undefined }) },
    180_000,
  );
