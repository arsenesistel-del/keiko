// « Je peux parler » ou « je ne peux pas » : le canal du 稽古, retenu d'une fois sur l'autre.
// L'oral d'abord (choix d'Arsène, 7/12 : automatiser l'oral avant l'écrit) ; le clavier à un tap.

import { microDisponible } from './micro';
import type { Canal } from './srs';

const CLE = 'keiko.mode';

export function modePrefere(): Canal {
  const m = localStorage.getItem(CLE);
  if (m === 'oral' || m === 'ecrit') return m === 'oral' && !microDisponible() ? 'ecrit' : m;
  return microDisponible() ? 'oral' : 'ecrit';
}

export const retenirMode = (m: Canal) => localStorage.setItem(CLE, m);
