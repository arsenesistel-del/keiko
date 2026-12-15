// La langue travaillée : le japonais (par défaut) ou l'espagnol. Une bascule en haut de l'accueil ;
// le micro, la voix et les écrans suivent.

import { useEffect, useState } from 'preact/hooks';

export type Langue = 'ja' | 'es';
const CLE = 'keiko.langue';
const EVENEMENT = 'keiko-langue';

/** L'espagnol est débranché pour l'instant (15/12) : on fait d'abord le japonais à fond. Le code reste. */
export const ESPAGNOL_ACTIF = false;

export function langueCourante(): Langue {
  if (!ESPAGNOL_ACTIF) return 'ja';
  try {
    return localStorage.getItem(CLE) === 'es' ? 'es' : 'ja';
  } catch {
    return 'ja';
  }
}

export function changerLangue(l: Langue) {
  localStorage.setItem(CLE, l);
  document.documentElement.dataset.langue = l;
  dispatchEvent(new Event(EVENEMENT));
}

export function useLangue(): Langue {
  const [l, setL] = useState(langueCourante);
  useEffect(() => {
    document.documentElement.dataset.langue = l;
    const f = () => setL(langueCourante());
    addEventListener(EVENEMENT, f);
    addEventListener('storage', f);
    return () => {
      removeEventListener(EVENEMENT, f);
      removeEventListener('storage', f);
    };
  }, []);
  return l;
}
