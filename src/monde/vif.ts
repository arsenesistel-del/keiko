// Le paysage vivant à l'écran en ce moment (celui de l'accueil) : le renard y entre par ici.

import type { Touche, Vie } from './vie';

export interface PaysageVif {
  vie: Vie;
  /** Le cadre qu'on voit, et la taille d'un pixel (px CSS). */
  cadre: HTMLElement;
  E: number;
  /** Vers où pousser doucement le regard (unités), ou null. */
  suivre: number | null;
}
let vif: PaysageVif | null = null;
export const paysageVif = () => vif;
export const poserVif = (p: PaysageVif | null, si?: PaysageVif) => {
  if (!si || vif === si) vif = p;
};

/** On a touché quelque chose dans le paysage. */
export const surTouche = (f: (t: Touche) => void) => {
  const g = (e: Event) => f((e as CustomEvent<Touche>).detail);
  addEventListener('keiko-paysage', g);
  return () => removeEventListener('keiko-paysage', g);
};
export const direTouche = (t: Touche) => dispatchEvent(new CustomEvent<Touche>('keiko-paysage', { detail: t }));
