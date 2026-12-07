// Le carnet de fautes : les dernières, et ce qui revient le plus.

import { situationDe } from '../japon/kit';
import { EXERCICES } from '../kata/moteur';
import type { Faute } from '../stockage';

export const CATEGORIES: Record<string, string> = {
  jointure: 'Jointure',
  particule: 'Particule',
  conjugaison: 'Conjugaison',
  registre: 'Registre',
  vocabulaire: 'Vocabulaire',
  ordre: 'Ordre des mots',
  sens: 'Sens',
  structure: 'Structure absente',
};

export function Fautes({ fautes }: { fautes: Faute[] }) {
  if (!fautes.length) return <p class="doux">Rien pour l’instant. Chaque réponse ratée viendra ici, avec sa correction.</p>;
  const parCategorie = new Map<string, number>();
  const parKata = new Map<string, number>();
  for (const f of fautes) {
    if (f.categorie && CATEGORIES[f.categorie]) parCategorie.set(f.categorie, (parCategorie.get(f.categorie) ?? 0) + 1);
    const k = EXERCICES.get(f.ex)?.kata.ja ?? (f.ex.startsWith('mission:') ? '会話' : undefined);
    if (k) parKata.set(k, (parKata.get(k) ?? 0) + 1);
  }
  const tri = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 4);
  return (
    <>
      <p class="fautes-resume">
        {tri(parKata).map(([k, n]) => (
          <span key={k} class="pastille">
            <span lang="ja">{k}</span> {n}
          </span>
        ))}
        {tri(parCategorie).map(([c, n]) => (
          <span key={c} class="pastille doux">
            {CATEGORIES[c]} {n}
          </span>
        ))}
      </p>
      <ul class="fautes">
        {fautes
          .slice(-12)
          .reverse()
          .map((f) => {
            const ex = EXERCICES.get(f.ex);
            return (
              <li key={`${f.ex}|${f.le}`}>
                <p class="faute-tete">
                  <span lang="ja">{ex?.kata.ja ?? (f.ex.startsWith('mission:') ? `会話 · ${situationDe(`kit-${f.ex.slice(8)}`)?.ja ?? ''}` : '')}</span>
                  {f.categorie && CATEGORIES[f.categorie] && <span class="pastille doux">{CATEGORIES[f.categorie]}</span>}
                </p>
                {ex?.palier === 3 && <p class="doux">{ex.fr}</p>}
                <p lang="ja" class="faute-donne">
                  {f.donne}
                </p>
                <p lang="ja" class="faute-correction">
                  {f.correction}
                </p>
                {f.explication && <p class="faute-explication">{f.explication}</p>}
              </li>
            );
          })}
      </ul>
    </>
  );
}
