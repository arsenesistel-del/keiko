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

/** Au fond d'un écran de travail : le même lieu, voilé. Pendant la leçon, on est `dedans`. */
export function Horizon({ etape, dedans }: { etape: number; dedans?: boolean }) {
  return (
    <div class="horizon" aria-hidden="true">
      <Paysage etape={etape} lent dedans={dedans} />
    </div>
  );
}
