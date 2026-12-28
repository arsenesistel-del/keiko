// Le programme de la leçon : des plaquettes de bois 木札 suspendues à une poutre, au-dessus du village.
// Une touche, et la plaquette se balance en disant ce qu'elle est.

import { useState } from 'preact/hooks';

export interface Plaquette {
  cle: string;
  /** Écrit debout sur le bois. */
  ja: string;
  /** Ce que c'est, en français : lu par les lecteurs d'écran, et montré quand on la touche. */
  nom: string;
  /** Le petit mot dessous. */
  mot?: string;
  neuf?: boolean;
}

/** « 〜てしまう・〜ちゃう » : une seule forme, sans tilde, tient debout sur une plaquette. */
export const debout = (ja: string) => ja.split(/[・/／]/)[0].replace(/[～〜~（(].*?[）)]|[～〜~\s]/g, '') || ja;

/** Au plus autant de plaquettes que la poutre peut en porter en restant lisible. */
const MAX = 8;

export function Plaques({ plaques, legende }: { plaques: Plaquette[]; legende: string }) {
  const [vue, setVue] = useState<string | null>(null);
  const montrees = plaques.length > MAX ? plaques.slice(0, MAX) : plaques;
  const choisie = montrees.find((p) => p.cle === vue);
  return (
    <>
      <p class="heros-dit" aria-live="polite">
        {choisie ? choisie.nom : legende}
      </p>
      <div class="poutre" data-perchoir aria-hidden="true" />
      <ul class="menu-lecon" style={{ '--n': montrees.length }}>
        {montrees.map((p, i) => {
          const texte = debout(p.ja);
          return (
            <li
              key={p.cle}
              class={`${p.neuf ? 'neuf' : ''}${p.cle === vue ? ' touchee' : ''}`}
              style={{ '--i': i, '--long': Math.max(4, [...texte].length) }}
            >
              <button type="button" onClick={() => setVue(p.cle === vue ? null : p.cle)}>
                <span class="plaquette" lang="ja" aria-hidden="true">
                  {texte}
                </span>
                <span class="lu">{p.nom}</span>
              </button>
              {p.mot && <small aria-hidden="true">{p.mot}</small>}
            </li>
          );
        })}
      </ul>
    </>
  );
}
