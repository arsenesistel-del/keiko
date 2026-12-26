// 決まり Les douze règles, à relire quand on veut : où en est chacune, et ses pages.

import { COURS_REGLE, etatCours, JOURS_REGLE } from '../regles';
import { aller, retour } from '../route';
import type { Donnees } from '../stockage';
import { PageDeRegle } from '../ui/regle';
import '../fiches.css';
import '../retour.css';
import '../regles.css';

export function ReglesEcran({ id, donnees }: { id?: string; donnees: Donnees }) {
  const r = id ? COURS_REGLE.get(id) : undefined;
  return (
    <main class="page plein voie-page regles-ecran">
      <header class="barre-rang">
        <button class="fermer" onClick={() => retour(r ? { nom: 'regles' } : { nom: 'retour' })} aria-label="Retour">
          ✕
        </button>
        <p class="surtitre">
          <span lang="ja">決まり</span> Tes règles
        </p>
      </header>
      {r ? (
        <>
          <section class="retour-verdict">
            <h1>{r.nom}</h1>
            <p>{r.pourquoi}</p>
          </section>
          {r.pages.map((p) => (
            <PageDeRegle key={p.titre} p={p} />
          ))}
        </>
      ) : (
        <>
          <section class="retour-verdict">
            <h1>Une règle par jour</h1>
            <p>
              La leçon t’en apprend une, puis te la redemande jusqu’à ce qu’elle sorte juste, et vite, {JOURS_REGLE} jours différents. Relis celle que
              tu veux.
            </p>
          </section>
          <ul class="regles-liste carte">
            {etatCours(donnees.cartes).map((e) => (
              <li key={e.regle.id} class={e.etat}>
                <button onClick={() => aller({ nom: 'regles', id: e.regle.id })}>
                  <span>
                    <b>{e.regle.nom}</b>
                    <small lang="ja">{e.regle.ja}</small>
                  </span>
                  {e.etat === 'neuve' ? (
                    <small class="regles-attente">à venir</small>
                  ) : (
                    <span class="retour-jours" aria-label={`${e.jours} jours réussis sur ${JOURS_REGLE}`}>
                      {Array.from({ length: JOURS_REGLE }, (_, i) => (
                        <i key={i} class={i < e.jours ? 'fait' : ''} />
                      ))}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
