// Un champ de saisie qui grandit avec la phrase : ce que dit le micro reste visible en entier,
// même long. Entrée valide le formulaire (sauf pendant la conversion en kanji) ; avec
// `multiligne`, c'est Ctrl+Entrée qui valide et Entrée va à la ligne.

import type { Ref, TextareaHTMLAttributes } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'ref' | 'value'> & {
  value: string;
  champRef?: Ref<HTMLTextAreaElement>;
  multiligne?: boolean;
  lignesMin?: number;
};

export function ChampAuto({ value, champRef, multiligne, lignesMin = 1, class: classe, onKeyDown, ...reste }: Props) {
  const interne = useRef<HTMLTextAreaElement>(null);
  const el = () => interne.current;
  useLayoutEffect(() => {
    const t = el();
    if (!t) return;
    t.style.height = 'auto';
    t.style.height = `${t.scrollHeight + 2}px`;
  }, [value]);
  return (
    <textarea
      {...reste}
      ref={(t) => {
        interne.current = t;
        if (typeof champRef === 'function') champRef(t);
        else if (champRef) (champRef as { current: HTMLTextAreaElement | null }).current = t;
      }}
      rows={lignesMin}
      value={value}
      class={`${classe ?? 'champ'} champ-auto`}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          if (e.isComposing || e.keyCode === 229) return;
          if (!multiligne || e.ctrlKey || e.metaKey) {
            if (!e.shiftKey || !multiligne) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }
        }
        (onKeyDown as ((e: KeyboardEvent) => void) | undefined)?.(e as unknown as KeyboardEvent);
      }}
    />
  );
}
