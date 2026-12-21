// Les espaces : barre du bas sur téléphone, colonne à gauche sur PC.

import type { ComponentChildren } from 'preact';
import { signaler } from '../familier/familier';
import { aller, type Espace } from '../route';
import { Bande } from './scene';
import { useLangue } from '../langue';

/** En espagnol, les onglets changent de nom (les kanji restent la marque de l'appli). */
const ES: Partial<Record<Espace, [string, string]>> = { aujourdhui: ['Hoy', 'Hoy'], kata: ['Ñ', 'Structures'] };

export const ESPACES: { id: Espace; ja: string; fr: string }[] = [
  { id: 'aujourdhui', ja: '今日', fr: "Aujourd'hui" },
  { id: 'kata', ja: '型', fr: 'Kata' },
  { id: 'carnet', ja: '記', fr: 'Carnet' },
];

export function Coquille({ actif, etape, children }: { actif: Espace; etape: number; children: ComponentChildren }) {
  const langue = useLangue();
  return (
    <div class="coquille">
      <nav class="navigation" aria-label="Espaces" data-sol-nav style={{ '--i': String(ESPACES.findIndex((e) => e.id === actif)) }}>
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
              const r = ev.currentTarget.getBoundingClientRect();
              signaler('onglet', { x: r.left + r.width / 2 });
              aller({ nom: e.id }, true);
            }}
          >
            <span class="onglet-ja" lang={langue === 'es' && ES[e.id] ? 'es' : 'ja'}>
              {e.id === 'aujourdhui' ? '今' : langue === 'es' && ES[e.id] ? ES[e.id]![0] : e.ja}
            </span>
            <span class="onglet-fr">{langue === 'es' && ES[e.id] ? ES[e.id]![1] : e.fr}</span>
          </a>
        ))}
        <p class="astuce-clavier" data-sol-pc>
          <kbd>?</kbd> raccourcis
        </p>
      </nav>
      <div class="contenu">
        {actif !== 'aujourdhui' && <Bande etape={etape} />}
        {children}
      </div>
    </div>
  );
}
