// 活用 L'échauffement tout seul, autant de séries qu'on veut (depuis « Ton retour »).

import { useState } from 'preact/hooks';
import { serieFormes, type ResultatForme } from '../katsuyo';
import { retour } from '../route';
import type { Donnees } from '../stockage';
import { FormesItem } from '../ui/formes';
import { modePrefere } from '../mode';

export function FormesEcran({ donnees, onFait }: { donnees: Donnees; onFait: (rs: ResultatForme[]) => void }) {
  const [tour, setTour] = useState(1);
  const [tirs, setTirs] = useState(() => serieFormes(donnees, new Date(), 1));
  const [finie, setFinie] = useState(false);
  return (
    <main class="page plein keiko">
      <header class="barre">
        <button class="fermer" onClick={() => retour({ nom: 'retour' })} aria-label="Arrêter">
          ✕
        </button>
        <span class="puce-lecon" lang="ja">
          活用
        </span>
      </header>
      {finie ? (
        <section class="rafale rafale-pret" data-sol="bas">
          <h2>{tour > 1 ? `${tour} séries` : 'Série faite'}</h2>
          <p class="doux">Une forme tient quand elle sort juste et vite trois jours différents. Une série de plus, ou à demain.</p>
          <button
            class="principal plein-large"
            onClick={() => {
              setTirs(serieFormes(donnees, new Date(), tour + 1));
              setTour(tour + 1);
              setFinie(false);
            }}
          >
            Encore une série
          </button>
          <button class="oral-lien" onClick={() => retour({ nom: 'retour' })}>
            C’est bon pour aujourd’hui
          </button>
        </section>
      ) : (
        <FormesItem
          key={tour}
          tirs={tirs}
          mode={modePrefere()}
          onFait={(rs) => {
            onFait(rs);
            setFinie(true);
          }}
        />
      )}
    </main>
  );
}
