// La bascule de langue, en haut de l'accueil : 日本語 / Español.

import { changerLangue, ESPAGNOL_ACTIF, useLangue } from '../langue';

export function BasculeLangue() {
  if (!ESPAGNOL_ACTIF) return null;
  const l = useLangue();
  return (
    <div class="bascule-langue" role="radiogroup" aria-label="Langue travaillée">
      <button role="radio" aria-checked={l === 'ja'} class={l === 'ja' ? 'actif' : ''} onClick={() => changerLangue('ja')} lang="ja">
        日本語
      </button>
      <button role="radio" aria-checked={l === 'es'} class={l === 'es' ? 'actif' : ''} onClick={() => changerLangue('es')} lang="es">
        ES
      </button>
    </div>
  );
}
