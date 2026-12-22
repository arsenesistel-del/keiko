// Du japonais avec ou sans furigana. Trois réglages : toujours, jamais, ou au toucher (la
// lecture apparaît sur le mot touché, la hauteur des lignes reste la même).

import { useEffect, useState } from 'preact/hooks';
import { furigana, type Segment } from '../furigana';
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

/**
 * Les segments d'un début de phrase (« 日本語を勉… ») : lus dans la phrase entière, puis coupés,
 * pour qu'un mot coupé garde sa vraie lecture. Le kanji coupé en plein mot n'a pas de lecture.
 */
function segmentsDe(texte: string, contexte?: string): Segment[] {
  const debut = texte.replace(/…$/, '');
  if (!contexte || debut === texte || !contexte.startsWith(debut)) return furigana(mots(texte) ?? []);
  const out: Segment[] = [];
  let reste = [...debut].length;
  for (const sg of furigana(mots(contexte) ?? [])) {
    if (reste <= 0) break;
    const n = [...sg.texte].length;
    if (n <= reste) out.push(sg);
    else out.push({ texte: [...sg.texte].slice(0, reste).join('') });
    reste -= n;
  }
  out.push({ texte: '…' });
  return out;
}

// Toujours dans un seul <span> : posée dans une boîte flex, la phrase ne se casse pas en morceaux.
export function TexteJa({ texte, mode, contexte }: { texte: string; mode: ModeFurigana; contexte?: string }) {
  const pret = useDico(mode !== 'non');
  const [vus, setVus] = useState<Set<number>>(new Set());
  if (mode === 'non' || !pret) return <span class="texte-ja">{texte}</span>;
  const segs = segmentsDe(texte, contexte);
  return (
    <span class="texte-ja">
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
    </span>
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
