// 解放 : la cérémonie quand un pelage, un accessoire, une traînée ou un décor se débloque, en fin
// de séance. Une ombre du renard, puis l'éclat, puis lui avec sa nouveauté. On peut l'équiper tout de suite.

import { useEffect, useRef, useState } from 'preact/hooks';
import { accessoireDe, changerChoix, choix, decorDe, marquerVus, particuleDe, pelageDe, tenueDe, traineeDe } from './garde-robe';
import { Decor } from './decor';
import { estSoir, Vitrine } from './vitrine';
import { sonSceau } from '../sons';

const GENRE = { p: 'Nouveau pelage', a: 'Nouvel accessoire', t: 'Nouvelle traînée', d: 'Nouveau décor' } as const;

export function Deblocage({ ids, etape, onFin }: { ids: string[]; etape: number; onFin: () => void }) {
  const [k, setK] = useState(0);
  const [revele, setRevele] = useState(false);
  const [essai, setEssai] = useState(0);
  const bouton = useRef<HTMLButtonElement>(null);
  const id = ids[k];
  const [type, nom] = id.split(':') as ['p' | 'a' | 't' | 'd', string];
  const o = type === 'p' ? pelageDe(nom) : type === 'a' ? (accessoireDe(nom) ?? pelageDe('sumi')) : type === 't' ? traineeDe(nom) : decorDe(nom);
  const c = choix();
  const saison = type === 'a' ? accessoireDe(nom)?.saison : undefined;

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
  const tenue = type === 'a' ? tenueDe({ tenue: { ...c.tenue, [accessoireDe(nom)!.place]: nom } }) : tenueDe(c);

  return (
    <div class={`promotion deblocage${revele ? ' revele' : ''}`} role="dialog" aria-label={`Débloqué : ${o.nom}`}>
      <div class="promotion-rayons" aria-hidden="true" />
      <p class="promotion-titre" lang="ja">
        解放
      </p>
      <p class="deblocage-genre">{saison ? `Objet de saison · ${saison.fete}` : GENRE[type]}</p>
      <div class={`deblocage-scene${type === 'd' ? ' avec-decor' : ''}`}>
        {type === 'd' && revele && <Decor id={nom} zoom={0.62} pied={232} class="deblocage-decor" />}
        <Vitrine
          pelage={type === 'p' ? nom : c.pelage}
          tenue={tenue}
          particule={type === 't' ? particuleDe({ trainee: nom, pelage: c.pelage }) : type === 'p' ? undefined : particuleDe(c)}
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
            if (type === 'p') changerChoix({ pelage: nom });
            else if (type === 'a') changerChoix({ tenue: { ...choix().tenue, [accessoireDe(nom)!.place]: nom } });
            else if (type === 't') changerChoix({ trainee: nom });
            else changerChoix({ decor: nom });
            suivant();
          }}
        >
          <span lang="ja">{type === 'd' ? '飾る' : '着る'}</span>
          <small>{type === 'd' ? 'L’installer' : 'L’équiper'}</small>
        </button>
        <button class="discret" onClick={suivant}>
          Plus tard{ids.length > 1 ? ` (${k + 1}/${ids.length})` : ''}
        </button>
      </div>
    </div>
  );
}
