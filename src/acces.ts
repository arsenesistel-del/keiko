// L'accès en lecture donné à Claude : la clé naît ici, s'affiche une fois, et le serveur n'en
// reçoit que l'empreinte. Ce qui part est l'export filtré de retour.ts, rien d'autre.

import { entetes, iaActive, SERVEUR } from './ia';
import { exporter } from './retour';
import type { Donnees } from './stockage';

export interface EtatAcces {
  ouvert: boolean;
  /** Dernière lecture par Claude (date ISO). */
  vu: string | null;
}

type Resultats = Pick<Donnees, 'cartes' | 'journal' | 'fautes' | 'kumite'>;

const appeler = (chemin: string, corps?: unknown) =>
  fetch(`${SERVEUR}${chemin}`, {
    headers: entetes(),
    signal: AbortSignal.timeout(20_000),
    ...(corps === undefined ? {} : { method: 'PUT', body: JSON.stringify(corps) }),
  });

async function lecture(corps?: unknown): Promise<EtatAcces> {
  const r = await appeler('/lecture', corps);
  if (!r.ok) throw new Error(`lecture ${r.status}`);
  return r.json();
}

/** Ouvert ou non ; null si le serveur ne répond pas. */
export const etatAcces = () => lecture().catch(() => null);

export function nouvelleCle(): string {
  const o = crypto.getRandomValues(new Uint8Array(32));
  return `keiko_${[...o].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export async function empreinte(texte: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Ouvre l'accès (une ancienne clé ne marche plus) et dépose les résultats. Rend la clé, à montrer une fois. */
export async function ouvrirAcces(d: Resultats): Promise<string> {
  const cle = nouvelleCle();
  await lecture({ empreinte: await empreinte(cle) });
  await appeler('/resultats', exporter(d, new Date()));
  return cle;
}

/** Ferme l'accès : la clé et la copie sont effacées du serveur. */
export const fermerAcces = () => lecture({ empreinte: null });

/** Après une synchro : la copie de Claude suit, seulement si l'accès est ouvert. */
export async function deposerResultats(d: Resultats): Promise<void> {
  if (!iaActive()) return;
  try {
    if ((await etatAcces())?.ouvert) await appeler('/resultats', exporter(d, new Date()));
  } catch (e) {
    console.warn('resultats', e);
  }
}
