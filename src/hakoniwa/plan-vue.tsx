// 箱庭 La phrase bloc par bloc, sous la scène. Les cases se remplissent à mesure qu'il les dit.

import { Ja } from '../ui/ja';
import type { Bloc } from './plan';

/** 読む → 読める → 読めない */
export function Etapes({ pas }: { pas: string[] }) {
  return (
    <span class="jardin-etapes" lang="ja">
      {pas.map((e, i) => (
        <span key={i}>
          {i > 0 && <i aria-hidden="true">→</i>}
          <Ja mode="oui">{e}</Ja>
        </span>
      ))}
    </span>
  );
}

/**
 * `aide` : 1, les mots et la place de ce qui manque ; 2, les particules et la règle, avec un verbe
 * jumeau ; 3, tout est montré. `ecart` : au bilan, seulement les règles de ce qui manquait. `regle` : non quand la correction vient de la donner.
 */
export function Plan({
  blocs,
  etats,
  aide,
  regle = true,
  ecart = false,
}: {
  blocs: Bloc[];
  etats: (0 | 1 | 2)[];
  aide: number;
  regle?: boolean;
  ecart?: boolean;
}) {
  const devine = blocs.some((b) => b.genre === 'hazu');
  return (
    <div class="jardin-plan">
      <ol class="jardin-blocs">
        {blocs.map((b, i) => {
          const fini = etats[i] === 2 || aide >= 3;
          // はず : qui se cache, c'est la question.
          if (devine && b.genre !== 'hazu' && !fini && !etats[i])
            return (
              <li key={i}>
                <b>？</b>
                <small>qui, ou quoi</small>
              </li>
            );
          const trou = b.genre === 'verbe' ? b.etapes.length > 1 : !!b.p;
          return (
            <li key={i} class={etats[i] === 2 ? 'juste' : etats[i] === 1 ? 'entame' : ''}>
              <b lang="ja">
                {b.genre === 'verbe' && fini ? <Ja mode="oui">{b.etapes[b.etapes.length - 1]}</Ja> : <Ja mode="oui">{b.mot}</Ja>}
                {b.genre !== 'verbe' && trou && <em class={fini || aide >= 2 ? '' : 'vide'}>{fini || aide >= 2 ? b.p : '？'}</em>}
                {b.genre === 'verbe' && trou && !fini && <em class="vide">…？</em>}
              </b>
              <small>{b.fr}</small>
            </li>
          );
        })}
      </ol>
      {aide >= 2 && regle && blocs.some((b, i) => b.regle && ((aide >= 3 && !ecart) || etats[i] < 2)) && (
        <ul class="jardin-regle">
          {blocs.map(
            (b, i) =>
              b.regle &&
              ((aide >= 3 && !ecart) || etats[i] < 2) && (
                <li key={i}>
                  <span>{b.regle}</span>
                  {b.genre === 'verbe' && b.etapes.length > 1 && (aide >= 3 || !b.jumeau ? <Etapes pas={b.etapes} /> : <Etapes pas={b.jumeau} />)}
                </li>
              ),
          )}
        </ul>
      )}
    </div>
  );
}
