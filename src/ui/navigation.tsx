// Les cinq espaces : barre du bas sur téléphone, colonne à gauche sur PC.

import type { ComponentChildren } from 'preact';
import { aller, type Espace } from '../route';

export const ESPACES: { id: Espace; ja: string; fr: string }[] = [
  { id: 'aujourdhui', ja: '今日', fr: "Aujourd'hui" },
  { id: 'kata', ja: '型', fr: 'Kata' },
  // 聞 Écoute et 話 Parole apparaîtront quand ils auront du contenu (séances 6 à 11).
  { id: 'carnet', ja: '記', fr: 'Carnet' },
];

export function Coquille({ actif, children }: { actif: Espace; children: ComponentChildren }) {
  return (
    <div class="coquille">
      <nav class="navigation" aria-label="Espaces">
        <p class="marque" lang="ja" aria-hidden="true">
          稽古
        </p>
        {ESPACES.map((e) => (
          <a
            key={e.id}
            href={e.id === 'aujourdhui' ? '#/' : `#/${e.id}`}
            class={e.id === actif ? 'onglet actif' : 'onglet'}
            aria-current={e.id === actif ? 'page' : undefined}
            onClick={(ev) => {
              ev.preventDefault();
              aller({ nom: e.id }, true);
            }}
          >
            <span class="onglet-ja" lang="ja">
              {e.id === 'aujourdhui' ? '今' : e.ja}
            </span>
            <span class="onglet-fr">{e.fr}</span>
          </a>
        ))}
        <p class="astuce-clavier">
          <kbd>?</kbd> raccourcis
        </p>
      </nav>
      <div class="contenu">{children}</div>
    </div>
  );
}
