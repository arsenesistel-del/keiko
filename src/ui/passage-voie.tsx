// Une nouvelle étape de la voie : le paysage change, en plein écran, une seule fois.
import { useEffect, useRef } from 'preact/hooks';
import { ETAPES_VOIE } from '../voie';
import { Paysage } from './paysage';

const CLE = 'keiko.voie.vue';
/** L'étape à annoncer, ou null. La première (le village) ne s'annonce pas : on y naît. */
export const etapeAAnnoncer = (n: number) => (n > (Number(localStorage.getItem(CLE)) || 1) ? n : null);

export function PassageVoie({ etape, maintenant, onFin }: { etape: number; maintenant: Date; onFin: () => void }) {
  const e = ETAPES_VOIE[etape - 1];
  const premiere = !localStorage.getItem(CLE);
  const bouton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const t = setTimeout(() => bouton.current?.focus(), 1600);
    return () => clearTimeout(t);
  }, []);
  const fin = () => {
    localStorage.setItem(CLE, String(etape));
    onFin();
  };
  return (
    <div class="passage-voie" role="dialog" aria-modal="true" aria-label={`Étape ${etape} : ${e.nom}`}>
      <Paysage etape={etape} maintenant={maintenant} />
      <div class="passage-texte">
        <span class="passage-age" lang="ja">
          {e.age}
        </span>
        <p class="passage-sur">{premiere ? 'Tu es déjà ici' : `Étape ${etape} sur 5`}</p>
        <h1>{e.nom}</h1>
        <p>{e.dit}</p>
        <p class="passage-lecon">{e.lecon}</p>
        <button ref={bouton} class="lancer" onClick={fin}>
          <span lang="ja">進む</span>
          <small>Avancer</small>
        </button>
      </div>
    </div>
  );
}
