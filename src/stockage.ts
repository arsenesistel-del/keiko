// Tout reste sur l'appareil, dans IndexedDB : les phrases importées d'Anki,
// l'état FSRS de chaque carte, le journal et les compteurs.

import type { Phrase } from './anki/notes';
import type { Journee } from './journal';
import type { SuiviArticle } from './riho';
import type { EpisodeSaga } from './saga';
import type { RoundKumite } from './kumite';
import type { CoursEnregistre } from './cours';
import type { Redite } from './redites';
import type { Tirage } from './gacha/tirage';
import type { EtatCarte } from './srs';

const BASE = 'keiko';
const MAGASINS = ['phrases', 'cartes', 'journal', 'reglages'] as const;
type Magasin = (typeof MAGASINS)[number];

let ouverture: Promise<IDBDatabase> | null = null;

function base(): Promise<IDBDatabase> {
  ouverture ??= new Promise((ok, ko) => {
    const req = indexedDB.open(BASE, 1);
    req.onupgradeneeded = () => {
      for (const m of MAGASINS) if (!req.result.objectStoreNames.contains(m)) req.result.createObjectStore(m);
    };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => ko(req.error);
  });
  return ouverture;
}

function attendre<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((ok, ko) => {
    req.onsuccess = () => ok(req.result);
    req.onerror = () => ko(req.error);
  });
}

async function tout<T>(m: Magasin): Promise<Record<string, T>> {
  const db = await base();
  const store = db.transaction(m).objectStore(m);
  const [cles, valeurs] = await Promise.all([attendre(store.getAllKeys()), attendre(store.getAll())]);
  return Object.fromEntries(cles.map((k, i) => [String(k), valeurs[i] as T]));
}

async function ecrire(m: Magasin, entrees: [string, unknown][], viderAvant = false): Promise<void> {
  const db = await base();
  const tx = db.transaction(m, 'readwrite');
  const store = tx.objectStore(m);
  if (viderAvant) store.clear();
  for (const [k, v] of entrees) store.put(v, k);
  await new Promise<void>((ok, ko) => {
    tx.oncomplete = () => ok();
    tx.onerror = () => ko(tx.error);
  });
}

export interface Donnees {
  phrases: Phrase[];
  cartes: Record<string, EtatCarte>;
  journal: Record<string, Journee>;
  /** Phrases déjà écrites en entier, de mémoire, sans indice (compteur 書ける). */
  ecrites: string[];
  dernierImport?: string;
  /** Carnet de fautes, le plus récent en dernier. */
  fautes: Faute[];
  /** Les articles de Riho et ce qu'on en a fait. */
  riho: SuiviArticle[];
  /** Les épisodes de la Saga collés, et ce que l'IA en a tiré. */
  saga: EpisodeSaga[];
  /** Les rounds de 組手 (oral spontané), le plus récent en dernier. */
  kumite: RoundKumite[];
  /** Les cours de Riho enregistrés, transcrits et audités. */
  cours: CoursEnregistre[];
  /** 先生の言葉 Les phrases de Riho ajoutées par un lien (celles des cours enregistrés viennent de leur bilan), et celles qu'il a retirées. */
  redites?: Redite[];
  /** ガチャ : ce que la machine à capsules a donné, le plus ancien en premier. */
  gacha?: Tirage[];
}

/** Une faute au carnet : ce qui a été répondu, et ce qu'il fallait. */
export interface Faute {
  /** Exercice (« hazu.3.0 »). */
  ex: string;
  /** Date ISO. */
  le: string;
  donne: string;
  /** Réponse corrigée (par l'IA) ou réponse attendue. */
  correction: string;
  explication?: string;
  /** Classée par l'IA : particule, conjugaison, jointure… */
  categorie?: string;
}

/** Fautes gardées au plus. */
export const FAUTES_MAX = 500;

export async function charger(): Promise<Donnees> {
  const [phrases, cartes, journal, reglages] = await Promise.all([
    tout<Phrase>('phrases'),
    tout<EtatCarte>('cartes'),
    tout<Journee>('journal'),
    tout<unknown>('reglages'),
  ]);
  return {
    phrases: Object.values(phrases),
    cartes,
    journal,
    ecrites: (reglages.ecrites as string[] | undefined) ?? [],
    dernierImport: reglages.dernierImport as string | undefined,
    fautes: (reglages.fautes as Faute[] | undefined) ?? [],
    riho: (reglages.riho as SuiviArticle[] | undefined) ?? [],
    saga: (reglages.saga as EpisodeSaga[] | undefined) ?? [],
    kumite: (reglages.kumite as RoundKumite[] | undefined) ?? [],
    cours: (reglages.cours as CoursEnregistre[] | undefined) ?? [],
    redites: (reglages.redites as Redite[] | undefined) ?? [],
    gacha: (reglages.gacha as Tirage[] | undefined) ?? [],
  };
}

/** Remplace les phrases (un nouvel import). L'état FSRS des cartes est gardé. */
export const sauverPhrases = (ps: Phrase[]) =>
  ecrire(
    'phrases',
    ps.map((p) => [p.id, p]),
    true,
  ).then(() => ecrire('reglages', [['dernierImport', new Date().toISOString()]]));

export const sauverCarte = (cle: string, e: EtatCarte) => ecrire('cartes', [[cle, e]]);
export const sauverJournee = (jour: string, j: Journee) => ecrire('journal', [[jour, j]]);
export const sauverEcrites = (ids: string[]) => ecrire('reglages', [['ecrites', ids]]);
export const sauverFautes = (fs: Faute[]) => ecrire('reglages', [['fautes', fs.slice(-FAUTES_MAX)]]);
export const sauverRiho = (r: SuiviArticle[]) => ecrire('reglages', [['riho', r]]);
export const sauverSaga = (s: EpisodeSaga[]) => ecrire('reglages', [['saga', s]]);
export const sauverKumite = (k: RoundKumite[]) => ecrire('reglages', [['kumite', k]]);
export const sauverCours = (c: CoursEnregistre[]) => ecrire('reglages', [['cours', c]]);
export const sauverRedites = (r: Redite[]) => ecrire('reglages', [['redites', r]]);
export const sauverGacha = (g: Tirage[]) => ecrire('reglages', [['gacha', g]]);
/** Après une synchro : cartes, journées, fautes et articles fusionnés. */
export const sauverTout = async (
  d: Pick<Donnees, 'cartes' | 'journal' | 'fautes' | 'riho' | 'saga'> & {
    kumite?: RoundKumite[];
    cours?: CoursEnregistre[];
    redites?: Redite[];
    gacha?: Tirage[];
  },
) => {
  // Toutes les écritures sont demandées d'un coup : une carte notée juste après passe forcément derrière.
  await Promise.all([
    ecrire('cartes', Object.entries(d.cartes)),
    ecrire('journal', Object.entries(d.journal)),
    sauverFautes(d.fautes),
    sauverRiho(d.riho),
    sauverSaga(d.saga),
    d.kumite && sauverKumite(d.kumite),
    d.cours && sauverCours(d.cours),
    d.redites && sauverRedites(d.redites),
    d.gacha && sauverGacha(d.gacha),
  ]);
};
