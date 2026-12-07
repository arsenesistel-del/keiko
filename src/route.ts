// Navigation par l'ancre de l'URL (#/kata, #/kata/hazu…) : le bouton retour d'Android et
// l'historique du navigateur marchent comme dans une vraie appli.

import { useEffect, useState } from 'preact/hooks';

export type Espace = 'aujourdhui' | 'kata' | 'outils' | 'ecoute' | 'parole' | 'carnet';

export type Route =
  | { nom: Espace }
  | { nom: 'kata-detail'; id: string }
  | { nom: 'keiko'; focus?: string; encore?: boolean }
  | { nom: 'mission'; id: string }
  | { nom: 'placer'; id: string }
  | { nom: 'journal' }
  | { nom: 'dictee' }
  | { nom: 'trajet' }
  | { nom: 'video' }
  | { nom: 'saga' }
  | { nom: 'article' }
  | { nom: 'import' };

export function lire(hash: string): Route {
  const [a, b] = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  switch (a) {
    case 'kata':
      return b ? { nom: 'kata-detail', id: b } : { nom: 'kata' };
    case 'keiko':
      return b === 'encore' ? { nom: 'keiko', encore: true } : { nom: 'keiko', focus: b || undefined };
    case 'mission':
    case 'placer':
      return b ? { nom: a, id: b } : { nom: 'kata' };
    case 'journal':
    case 'article':
    case 'dictee':
    case 'trajet':
    case 'video':
    case 'saga':
      return { nom: a };
    case 'outils':
    case 'ecoute':
    case 'parole':
    case 'carnet':
    case 'import':
      return { nom: a };
    default:
      return { nom: 'aujourdhui' };
  }
}

export function ecrire(r: Route): string {
  switch (r.nom) {
    case 'aujourdhui':
      return '#/';
    case 'kata-detail':
      return `#/kata/${encodeURIComponent(r.id)}`;
    case 'mission':
    case 'placer':
      return `#/${r.nom}/${encodeURIComponent(r.id)}`;
    case 'keiko':
      return r.encore ? '#/keiko/encore' : r.focus ? `#/keiko/${encodeURIComponent(r.focus)}` : '#/keiko';
    default:
      return `#/${r.nom}`;
  }
}

/** Profondeur dans l'historique de l'appli (0 : page d'entrée) : retour() ne sort jamais de Keiko. */
const profondeur = () => (history.state as { k?: number } | null)?.k ?? 0;

export function aller(r: Route, remplacer = false) {
  const h = ecrire(r);
  if (h === location.hash || (h === '#/' && !location.hash)) return;
  if (remplacer) history.replaceState({ k: profondeur() }, '', h);
  else history.pushState({ k: profondeur() + 1 }, '', h);
  dispatchEvent(new HashChangeEvent('hashchange'));
}

/** Revient en arrière dans l'appli, sinon va à la page donnée. */
export function retour(sinon: Route = { nom: 'aujourdhui' }) {
  if (profondeur() > 0) history.back();
  else aller(sinon, true);
}

export function useRoute(): Route {
  const [r, setR] = useState(() => lire(location.hash));
  useEffect(() => {
    const f = () => {
      setR(lire(location.hash));
      window.scrollTo(0, 0);
    };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return r;
}

export const espaceDe = (r: Route): Espace | null =>
  r.nom === 'kata-detail'
    ? 'kata'
    : r.nom === 'outils'
      ? 'carnet'
      : r.nom === 'keiko' ||
          r.nom === 'import' ||
          r.nom === 'mission' ||
          r.nom === 'placer' ||
          r.nom === 'journal' ||
          r.nom === 'article' ||
          r.nom === 'dictee' ||
          r.nom === 'trajet' ||
          r.nom === 'video' ||
          r.nom === 'saga'
        ? null
        : r.nom;
