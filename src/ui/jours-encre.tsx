// Les cinq dernières semaines, un rond d'encre par jour : plus la journée a compté, plus il est grand.

import { estPratique } from '../journal';
import { cleJour } from '../temps';
import type { Donnees } from '../stockage';

const JOUR = 86400_000;

export function JoursEncre({ journal, maintenant }: { journal: Donnees['journal']; maintenant: Date }) {
  // Les colonnes vont du lundi au dimanche ; la dernière ligne est la semaine en cours.
  const base = new Date(maintenant.getTime() - 4 * 3600_000);
  const rang = (base.getDay() + 6) % 7;
  const jours = Array.from({ length: 35 }, (_, i) => {
    const d = new Date(maintenant.getTime() + (i - 28 - rang) * JOUR);
    const cle = cleJour(d);
    const j = journal[cle];
    const fait = estPratique(j);
    return { cle, d, fait, futur: i - 28 > rang, ici: i - 28 === rang, taille: fait ? Math.min(1, 0.5 + (j?.cartes ?? 0) / 44) : 0 };
  });
  const n = jours.filter((j) => j.fait).length;
  return (
    <section class="carte jours-encre">
      <h2 class="voie-titre">
        Cinq semaines <small>{n > 1 ? `${n} jours de pratique` : n === 1 ? 'un jour de pratique' : 'elles t’attendent'}</small>
      </h2>
      <ol aria-label={`${n} jours de pratique sur les cinq dernières semaines`}>
        {['月', '火', '水', '木', '金', '土', '日'].map((x) => (
          <li key={x} class="tete" lang="ja" aria-hidden="true">
            {x}
          </li>
        ))}
        {jours.map((j) => (
          <li
            key={j.cle}
            class={[j.fait && 'fait', j.ici && 'ici', j.futur && 'futur'].filter(Boolean).join(' ')}
            style={{ '--t': String(j.taille) }}
            title={j.d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
          />
        ))}
      </ol>
    </section>
  );
}
