// Raccourcis clavier sur PC, depuis les trois espaces (jamais pendant une saisie).
// « ? » montre la liste.

import { useEffect, useState } from 'preact/hooks';
import { aller, type Route } from '../route';

export const RACCOURCIS: [string, string, Route][] = [
  ['1', 'Aujourd’hui', { nom: 'aujourdhui' }],
  ['2', 'Kata', { nom: 'kata' }],
  ['3', 'Carnet', { nom: 'carnet' }],
  ['Entrée', 'Commencer le 稽古', { nom: 'keiko' }],
  ['D', 'Dictée', { nom: 'dictee' }],
  ['M', 'Mains libres', { nom: 'trajet' }],
  ['V', 'Une vidéo', { nom: 'video' }],
  ['A', 'L’article de Riho', { nom: 'article' }],
  ['J', 'Ta journée (journal)', { nom: 'journal' }],
  ['S', 'Ta semaine (défi, courbe)', { nom: 'semaine' }],
  ['F', 'Le familier (garde-robe)', { nom: 'familier' }],
  ['G', 'Ton rang (段位)', { nom: 'rang' }],
];

const ESPACES = new Set(['aujourdhui', 'kata', 'carnet']);
const saisie = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export function Raccourcis() {
  const [aide, setAide] = useState(false);
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || saisie(e.target)) return;
      if (e.key === '?') return setAide((a) => !a);
      if (e.key === 'Escape') return setAide(false);
      const cle = e.key === 'Enter' ? 'Entrée' : e.key.toUpperCase();
      // Entrée sur un bouton garde son sens habituel.
      if (cle === 'Entrée' && e.target instanceof HTMLButtonElement) return;
      const r = RACCOURCIS.find(([k]) => k === cle);
      if (!r) return;
      e.preventDefault();
      setAide(false);
      aller(r[2], ESPACES.has(r[2].nom));
    };
    addEventListener('keydown', touche);
    return () => removeEventListener('keydown', touche);
  }, []);

  if (!aide) return null;
  return (
    <div class="aide-raccourcis" role="dialog" aria-label="Raccourcis clavier" onClick={() => setAide(false)}>
      <div class="carte" onClick={(e) => e.stopPropagation()}>
        <p class="surtitre">Raccourcis clavier</p>
        <ul>
          {RACCOURCIS.map(([k, l]) => (
            <li key={k}>
              <kbd>{k}</kbd> {l}
            </li>
          ))}
          <li>
            <kbd>?</kbd> Afficher ou cacher cette liste
          </li>
        </ul>
        <p class="doux petit">
          Dans un exercice : Entrée valide, Alt+H indice, Alt+S je sèche, Alt+1 à 9 les morceaux en vrac, Alt+L réécoute la question. R réécoute dans
          la dictée et les vidéos.
        </p>
      </div>
    </div>
  );
}
