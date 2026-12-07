// La correction d'un texte libre par l'IA (journal, réponse à une question, récit) :
// version naturelle, corrections une à une, mot de la fin.

import { CATEGORIES } from '../ecrans/fautes';
import type { CorrectionJournal } from '../ia';
import { dire } from '../sons';
import type { Faute } from '../stockage';

export function CorrectionVue({ r }: { r: CorrectionJournal }) {
  return (
    <div class="correction-vue">
      <p class="surtitre">Version naturelle</p>
      <p lang="ja" class="journal-naturel">
        {r.version_naturelle}
        <button type="button" class="voix" onClick={() => dire(r.version_naturelle)} aria-label="Écouter">
          ♪
        </button>
      </p>
      {r.corrections.length > 0 && (
        <ul class="fautes">
          {r.corrections.map((c, i) => (
            <li key={i}>
              {CATEGORIES[c.categorie] && (
                <p class="faute-tete">
                  <span class="pastille doux">{CATEGORIES[c.categorie]}</span>
                </p>
              )}
              <p lang="ja" class="faute-donne">
                {c.donne}
              </p>
              <p lang="ja" class="faute-correction">
                {c.correction}
              </p>
              {c.remarque && <p class="faute-explication">{c.remarque}</p>}
            </li>
          ))}
        </ul>
      )}
      <p class="commentaire">{r.commentaire}</p>
    </div>
  );
}

/** Les corrections, prêtes pour le carnet de fautes. */
export const fautesDe = (r: CorrectionJournal, ex: string): Faute[] => {
  // Une milliseconde d'écart : la synchro reconnaît une faute à son exercice et à sa date.
  const t = Date.now();
  return r.corrections
    .filter((c) => c.donne && c.correction && c.donne !== c.correction)
    .map((c, i) => ({ ex, le: new Date(t + i).toISOString(), donne: c.donne, correction: c.correction, explication: c.remarque || undefined, categorie: c.categorie }));
};
