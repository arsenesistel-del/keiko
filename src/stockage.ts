// Tout reste sur l'appareil, dans IndexedDB : les phrases importées d'Anki,
// l'état FSRS de chaque carte, le journal et les compteurs.

import type { Phrase } from './anki/notes';
import type { Journee } from './journal';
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
}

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
  };
}

/** Remplace les phrases (un nouvel import). L'état FSRS des cartes est gardé. */
export const sauverPhrases = (ps: Phrase[]) =>
  ecrire('phrases', ps.map((p) => [p.id, p]), true).then(() =>
    ecrire('reglages', [['dernierImport', new Date().toISOString()]]),
  );

export const sauverCarte = (cle: string, e: EtatCarte) => ecrire('cartes', [[cle, e]]);
export const sauverJournee = (jour: string, j: Journee) => ecrire('journal', [[jour, j]]);
export const sauverEcrites = (ids: string[]) => ecrire('reglages', [['ecrites', ids]]);
