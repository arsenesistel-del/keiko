import { TexteJa, type ModeFurigana } from './furigana';

/** Du japonais : la lecture écrite à la main (来[こ]ない) toujours visible, sinon au toucher (ou selon `mode`). Le français passe tel quel. */
export function Ja({ children, mode = 'toucher' }: { children: string; mode?: ModeFurigana }) {
  if (!children.includes('[')) return <TexteJa texte={children} mode={mode} />;
  return (
    <span>
      {children.split(/([一-鿿々]+\[[^\]]*\])/).map((s, i) => {
        const m = /^(.+)\[(.*)\]$/.exec(s);
        return m ? (
          <ruby key={i}>
            {m[1]}
            <rt>{m[2]}</rt>
          </ruby>
        ) : (
          s
        );
      })}
    </span>
  );
}
