// Le paysage vivant à l'écran en ce moment (celui de l'accueil) : le renard y entre par ici.

import type { Monde } from './monde';
import type { Touche, Vie } from './vie';

export interface PaysageVif {
  vie: Vie;
  /** Le cadre qu'on voit, et la taille d'un pixel (px CSS). */
  cadre: HTMLElement;
  E: number;
  /** Vers où pousser doucement le regard (unités), ou null. */
  suivre: number | null;
  /** On passe le portail ; la promesse tient quand on est dedans. */
  entrer(): Promise<void>;
}
let vif: PaysageVif | null = null;
export const paysageVif = () => vif;
export const poserVif = (p: PaysageVif | null, si?: PaysageVif) => {
  if (!si || vif === si) vif = p;
};

/** Combien de temps pour passer le portail, puis pour être accueilli. On le voit tous les jours : ça reste court, et une touche suffit pour abréger. */
export const DUREE_ENTREE = 1150;
export const DUREE_ACCUEIL = 650;

/** L'autre côté du portail, déjà peint sur l'accueil : la leçon le reprend tel quel, sans rien refaire. */
export interface Dedans {
  cle: string;
  monde: Monde;
  vie: Vie;
}
let garde: Dedans | null = null;
export const garderDedans = (d: Dedans) => (garde = d);
export const prendreDedans = (cle: string) => {
  const d = garde;
  garde = null;
  return d?.cle === cle ? d : null;
};

let enRoute = false;
/** Entrer dans le lieu, puis ouvrir la leçon. Sans paysage à l'écran, ou si on demande le calme : tout de suite. */
export async function entrer(ouvrir: () => void) {
  if (enRoute) return;
  const racine = document.documentElement;
  if (!vif || matchMedia('(prefers-reduced-motion: reduce)').matches) return ouvrir();
  enRoute = true;
  racine.dataset.entree = '';
  try {
    // Si l'image ne vient pas (onglet caché, appareil à la peine), la leçon s'ouvre quand même.
    await Promise.race([vif.entrer(), new Promise((ok) => setTimeout(ok, (DUREE_ENTREE + DUREE_ACCUEIL) * 2))]);
  } finally {
    ouvrir();
    enRoute = false;
    setTimeout(() => delete racine.dataset.entree, 80);
  }
}

/** On a touché quelque chose dans le paysage. */
export const surTouche = (f: (t: Touche) => void) => {
  const g = (e: Event) => f((e as CustomEvent<Touche>).detail);
  addEventListener('keiko-paysage', g);
  return () => removeEventListener('keiko-paysage', g);
};
export const direTouche = (t: Touche) => dispatchEvent(new CustomEvent<Touche>('keiko-paysage', { detail: t }));
