// Le paysage de la voie, partagé par toute l'appli : une bande derrière le titre des espaces,
// et un horizon lointain au bas des écrans de travail. On ne quitte jamais le lieu où on en est.

import { Paysage } from './paysage';

/** Derrière le titre d'un espace (Kata, Carnet). */
export function Bande({ etape }: { etape: number }) {
  return (
    <div class="bande-paysage" aria-hidden="true">
      <Paysage etape={etape} />
    </div>
  );
}

/** Au fond d'une leçon : le même lieu, très pâle, posé au bas de l'écran. */
export function Horizon({ etape }: { etape: number }) {
  return (
    <div class="horizon" aria-hidden="true">
      <Paysage etape={etape} lent />
    </div>
  );
}
