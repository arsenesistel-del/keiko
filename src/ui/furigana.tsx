// Du japonais avec ou sans furigana. Trois réglages : toujours, jamais, ou au toucher (la
// lecture apparaît sur le mot touché, la hauteur des lignes reste la même).

import { useEffect, useState } from 'preact/hooks';
import { furigana } from '../furigana';
import { chargerLecteur, mots } from '../lecture';

export type ModeFurigana = 'oui' | 'toucher' | 'non';
const CLE = 'keiko.furigana';
export const modeFurigana = (): ModeFurigana => (localStorage.getItem(CLE) as ModeFurigana | null) ?? 'toucher';
export function reglerFurigana(m: ModeFurigana) {
  localStorage.setItem(CLE, m);
  dispatchEvent(new Event('keiko-furigana'));
}

/** Le réglage, suivi en direct. */
export function useFurigana(): ModeFurigana {
  const [m, setM] = useState(modeFurigana);
  useEffect(() => {
    const f = () => setM(modeFurigana());
    addEventListener('keiko-furigana', f);
    return () => removeEventListener('keiko-furigana', f);
  }, []);
  return m;
}

/** Vrai quand le dictionnaire est là (il se charge au premier besoin). */
function useDico(besoin: boolean) {
  const [pret, setPret] = useState(() => !!mots(''));
  useEffect(() => {
    if (!besoin || pret) return;
    let vivant = true;
    chargerLecteur().then(
      () => vivant && setPret(true),
      () => {},
    );
    return () => {
      vivant = false;
    };
  }, [besoin]);
  return pret;
}

export function TexteJa({ texte, mode }: { texte: string; mode: ModeFurigana }) {
  const pret = useDico(mode !== 'non');
  const [vus, setVus] = useState<Set<number>>(new Set());
  if (mode === 'non' || !pret) return <>{texte}</>;
  const segs = furigana(mots(texte) ?? []);
  return (
    <>
      {segs.map((s, i) => {
        if (!s.ruby) return <span key={i}>{s.texte}</span>;
        const basculer = (e: MouseEvent) => {
          e.stopPropagation();
          setVus((v) => {
            const n = new Set(v);
            if (n.has(i)) n.delete(i);
            else n.add(i);
            return n;
          });
        };
        // Au toucher : le mot seul, souligné de pointillés ; touché, il prend sa lecture.
        if (mode === 'toucher' && !vus.has(i))
          return (
            <span key={i} class="a-lire" onClick={basculer}>
              {s.texte}
            </span>
          );
        return (
          <ruby key={i} class={mode === 'toucher' ? 'vu' : undefined} onClick={mode === 'toucher' ? basculer : undefined}>
            {s.texte}
            <rt>{s.ruby}</rt>
          </ruby>
        );
      })}
    </>
  );
}

export function ChoixFurigana() {
  const m = useFurigana();
  return (
    <div class="choix choix-furigana" role="radiogroup" aria-label="Furigana">
      {(
        [
          ['oui', 'ふりがな'],
          ['toucher', 'Au toucher'],
          ['non', 'Sans'],
        ] as const
      ).map(([v, l]) => (
        <button
          key={v}
          role="radio"
          aria-checked={m === v}
          class={m === v ? 'actif' : ''}
          lang={v === 'oui' ? 'ja' : undefined}
          onClick={() => reglerFurigana(v)}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
