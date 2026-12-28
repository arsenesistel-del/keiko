// Navigation par l'ancre de l'URL (#/kata, #/kata/hazu…) : le bouton retour d'Android et
// l'historique du navigateur marchent comme dans une vraie appli.

import { useEffect, useState } from 'preact/hooks';
import { ESPAGNOL_ACTIF } from './langue';

export type Espace = 'aujourdhui' | 'kata' | 'outils' | 'ecoute' | 'parole' | 'carnet' | 'reglages';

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
  | { nom: 'article'; onglet?: string }
  /** Le dossier de cours écrit à la main : ses étapes, une étape, ou la feuille de poche. */
  | { nom: 'dossier'; etape?: string }
  | { nom: 'import' }
  | { nom: 'rang' }
  | { nom: 'semaine' }
  | { nom: 'voie' }
  /** Le retour de Keiko : ce qui tient, ce qui revient, et les points à 2, 4 et 6 semaines. */
  | { nom: 'retour' }
  /** 活用 L'échauffement des formes, tout seul. */
  | { nom: 'formes' }
  /** 先生の言葉 Les phrases de Riho ; avec un paquet, celles d'un lien à ajouter. */
  | { nom: 'redites'; paquet?: string }
  /** 決まり Les douze règles, à relire ; ou une seule. */
  | { nom: 'regles'; id?: string }
  /** 覚え書き Les fiches mémo : la pile du jour, ou toutes. */
  | { nom: 'fiches'; toutes?: boolean }
  /** 箱庭 Le jardin : l'histoire, et la parole libre. */
  | { nom: 'jardin' }
  | { nom: 'capsule' }
  | { nom: 'familier' }
  /** ガチャ La machine à capsules du renard. */
  | { nom: 'gacha' }
  | { nom: 'kumite'; riho?: boolean }
  | { nom: 'cours' }
  /** 4・3・2 : raconter trois fois, de plus en plus vite. */
  | { nom: 'recit' }
  /** La lección d'espagnol (ou une structure seule, ou du bonus). */
  | { nom: 'es'; focus?: string; encore?: boolean };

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
    case 'article':
    case 'dossier':
      return a === 'article' ? { nom: a, onglet: b || undefined } : { nom: a, etape: b || undefined };
    case 'journal':
    case 'dictee':
    case 'trajet':
    case 'video':
    case 'saga':
    case 'rang':
    case 'semaine':
    case 'voie':
    case 'retour':
    case 'formes':
    case 'jardin':
    case 'capsule':
    case 'familier':
    case 'gacha':
    case 'cours':
    case 'recit':
      return { nom: a };
    case 'redites':
      return { nom: a, paquet: b || undefined };
    case 'regles':
      return { nom: a, id: b || undefined };
    case 'fiches':
      return b === 'toutes' ? { nom: 'fiches', toutes: true } : { nom: 'fiches' };
    case 'es':
      if (!ESPAGNOL_ACTIF) return { nom: 'aujourdhui' };
      return b === 'encore' ? { nom: 'es', encore: true } : { nom: 'es', focus: b || undefined };
    case 'kumite':
      return b === 'riho' ? { nom: 'kumite', riho: true } : { nom: 'kumite' };
    case 'outils':
    case 'reglages':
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
    case 'kumite':
      return r.riho ? '#/kumite/riho' : '#/kumite';
    case 'article':
      return r.onglet ? `#/article/${encodeURIComponent(r.onglet)}` : '#/article';
    case 'dossier':
      return r.etape ? `#/dossier/${encodeURIComponent(r.etape)}` : '#/dossier';
    case 'redites':
      return r.paquet ? `#/redites/${r.paquet}` : '#/redites';
    case 'regles':
      return r.id ? `#/regles/${encodeURIComponent(r.id)}` : '#/regles';
    case 'fiches':
      return r.toutes ? '#/fiches/toutes' : '#/fiches';
    case 'es':
      return r.encore ? '#/es/encore' : r.focus ? `#/es/${encodeURIComponent(r.focus)}` : '#/es';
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

/** Les écrans pleins (séance, conversation…) montent du bas ; les autres glissent de côté. */
const plein = (r: Route) => espaceDe(r) === null;

/**
 * Ce qui se transforme d'un écran à l'autre (un élément partagé, nommé dans le CSS) : la carte
 * du 稽古 devient la séance, le nom d'un kata devient le titre de sa fiche, le sceau du rang
 * grandit jusqu'à la page du 段位.
 */
function morphe(avant: Route, apres: Route): string {
  const paire = (a: Route['nom'], b: Route['nom']) => (avant.nom === a && apres.nom === b) || (avant.nom === b && apres.nom === a);
  if (paire('aujourdhui', 'keiko') || paire('aujourdhui', 'es')) return 'seance';
  if (paire('kata', 'kata-detail')) return 'kata';
  if (paire('aujourdhui', 'rang') || paire('carnet', 'rang')) return 'sceau';
  if (paire('rang', 'familier')) return 'renard';
  if (paire('aujourdhui', 'voie')) return 'paysage';
  return '';
}

/**
 * Le passage d'un écran à l'autre, par l'API View Transitions quand le navigateur la connaît
 * (Chrome sur Android et PC) : on glisse vers la droite en avançant, vers la gauche en
 * revenant, et les écrans pleins montent du bas. Sinon, rien : l'écran change d'un coup.
 */
function transition(avant: Route, apres: Route, recule: boolean, changer: () => void) {
  const doc = document as Document & { startViewTransition?: (f: () => Promise<void>) => unknown };
  if (!doc.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return changer();
  const sens =
    'entree' in document.documentElement.dataset
      ? 'entre'
      : plein(apres) && !plein(avant)
        ? 'monte'
        : plein(avant) && !plein(apres)
          ? 'descend'
          : recule
            ? 'arriere'
            : 'avant';
  document.documentElement.dataset.passage = sens;
  document.documentElement.dataset.morph = morphe(avant, apres);
  try {
    doc.startViewTransition(
      () =>
        new Promise<void>((ok) => {
          changer();
          setTimeout(ok, 0);
        }),
    );
  } catch {
    changer();
  }
}

export function useRoute(): Route {
  const [r, setR] = useState(() => lire(location.hash));
  useEffect(() => {
    let actuelle = lire(location.hash);
    let k = profondeur();
    const f = () => {
      const suivante = lire(location.hash);
      const recule = profondeur() < k;
      k = profondeur();
      const avant = actuelle;
      actuelle = suivante;
      transition(avant, suivante, recule, () => {
        setR(suivante);
        window.scrollTo(0, 0);
      });
    };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return r;
}

export const espaceDe = (r: Route): Espace | null =>
  r.nom === 'kata-detail'
    ? 'kata'
    : r.nom === 'outils' || r.nom === 'reglages'
      ? 'carnet'
      : r.nom === 'keiko' ||
          r.nom === 'es' ||
          r.nom === 'import' ||
          r.nom === 'mission' ||
          r.nom === 'placer' ||
          r.nom === 'journal' ||
          r.nom === 'article' ||
          r.nom === 'dossier' ||
          r.nom === 'dictee' ||
          r.nom === 'trajet' ||
          r.nom === 'video' ||
          r.nom === 'saga' ||
          r.nom === 'rang' ||
          r.nom === 'semaine' ||
          r.nom === 'voie' ||
          r.nom === 'retour' ||
          r.nom === 'formes' ||
          r.nom === 'fiches' ||
          r.nom === 'redites' ||
          r.nom === 'regles' ||
          r.nom === 'jardin' ||
          r.nom === 'capsule' ||
          r.nom === 'familier' ||
          r.nom === 'gacha' ||
          r.nom === 'kumite' ||
          r.nom === 'cours' ||
          r.nom === 'recit'
        ? null
        : r.nom;
