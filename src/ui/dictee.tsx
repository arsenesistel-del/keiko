// Dicter au micro dans un champ libre (conversations, journal parlé) : chaque phrase dite
// s'ajoute au texte ; on relit et on envoie soi-même.

import { useEffect, useRef, useState } from 'preact/hooks';
import { micro, microDisponible } from '../micro';

export function Dictee({ texte, setTexte }: { texte: string; setTexte: (t: string) => void }) {
  const [actif, setActif] = useState(false);
  const [refuse, setRefuse] = useState(micro.refuse);
  const base = useRef(texte);
  const courant = useRef(texte);
  courant.current = texte;

  useEffect(() => micro.ecouter(() => setRefuse(micro.refuse)), []);
  useEffect(() => () => micro.desarmer(), []);
  useEffect(() => {
    if (!actif) return micro.desarmer();
    micro.demarrer();
    base.current = courant.current;
    micro.armer(function suite(e) {
      setTexte(base.current + e.fin + e.inter);
      if (e.pose) {
        base.current = base.current + e.fin;
        micro.armer(suite);
      }
    });
  }, [actif]);

  if (!microDisponible()) return null;
  return (
    <button
      type="button"
      class={`dictee${actif ? ' actif' : ''}`}
      onClick={() => setActif(!actif)}
      aria-pressed={actif}
      title={refuse ? 'Micro refusé par le navigateur' : actif ? 'Arrêter la dictée' : 'Dicter au micro'}
      disabled={refuse}
    >
      <span lang="ja">話</span>
    </button>
  );
}
