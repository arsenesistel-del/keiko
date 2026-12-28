// Le paysage vivant à l'écran en ce moment (celui de l'accueil) : le renard y entre par ici.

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

/** Combien de temps pour entrer : on le voit tous les jours, il doit rester court. */
export const DUREE_ENTREE = 900;
/** La dernière image de l'entrée : la leçon s'ouvre dessus, le temps que son paysage soit peint. */
let seuil: { c: HTMLCanvasElement; t: number } | null = null;
export const garderSeuil = (cv: HTMLCanvasElement) => {
  const c = document.createElement('canvas');
  [c.width, c.height] = [cv.width, cv.height];
  c.getContext('2d')!.drawImage(cv, 0, 0);
  seuil = { c, t: performance.now() };
};
export const prendreSeuil = () => {
  const s = seuil;
  seuil = null;
  return s && performance.now() - s.t < 2000 ? s.c : null;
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
    await Promise.race([vif.entrer(), new Promise((ok) => setTimeout(ok, DUREE_ENTREE * 2))]);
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
