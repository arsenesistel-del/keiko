// 解放 : la cérémonie quand un pelage ou un accessoire se débloque, en fin de séance.
// Une ombre du renard, puis l'éclat, puis lui avec sa nouvelle tenue. On peut l'équiper tout de suite.

import { useEffect, useRef, useState } from 'preact/hooks';
import { accessoireDe, changerChoix, choix, marquerVus, pelageDe } from './garde-robe';
import { estSoir, Vitrine } from './vitrine';
import { sonSceau } from '../sons';

export function Deblocage({ ids, etape, onFin }: { ids: string[]; etape: number; onFin: () => void }) {
  const [k, setK] = useState(0);
  const [revele, setRevele] = useState(false);
  const [essai, setEssai] = useState(0);
  const bouton = useRef<HTMLButtonElement>(null);
  const id = ids[k];
  const [type, nom] = id.split(':') as ['p' | 'a', string];
  const o = type === 'p' ? pelageDe(nom) : accessoireDe(nom);
  const c = choix();

  useEffect(() => {
    marquerVus([id]);
    setRevele(false);
    const immobile = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(
      () => {
        setRevele(true);
        setEssai((e) => e + 1);
        sonSceau();
        bouton.current?.focus();
      },
      immobile ? 0 : 1100,
    );
    return () => clearTimeout(t);
  }, [id]);

  const suivant = () => (k + 1 < ids.length ? setK(k + 1) : onFin());

  return (
    <div class={`promotion deblocage${revele ? ' revele' : ''}`} role="dialog" aria-label={`Débloqué : ${o.nom}`}>
      <div class="promotion-rayons" aria-hidden="true" />
      <p class="promotion-titre" lang="ja">
        解放
      </p>
      <p class="deblocage-genre">{type === 'p' ? 'Nouveau pelage' : 'Nouvel accessoire'}</p>
      <div class="deblocage-scene">
        <Vitrine
          pelage={type === 'p' ? o.id : c.pelage}
          accessoire={type === 'a' ? o.id : c.accessoire}
          etape={Math.max(type === 'a' ? 1 : 0, etape)}
          echelle={6}
          largeur={56}
          hauteur={34}
          soir={estSoir()}
          ombre={!revele}
          essai={essai}
        />
      </div>
      <p class="promotion-nom">
        <b lang="ja">{o.ja}</b> <span>{o.nom}</span>
      </p>
      <p class="promotion-texte">{o.dit}</p>
      <p class="deblocage-merite">Gagné : {o.condition.toLowerCase()}</p>
      <div class="deblocage-actions">
        <button
          ref={bouton}
          class="lancer"
          onClick={() => {
            changerChoix(type === 'p' ? { pelage: o.id } : { accessoire: o.id });
            suivant();
          }}
        >
          <span lang="ja">着る</span>
          <small>L’équiper</small>
        </button>
        <button class="discret" onClick={suivant}>
          Plus tard{ids.length > 1 ? ` (${k + 1}/${ids.length})` : ''}
        </button>
      </div>
    </div>
  );
}
