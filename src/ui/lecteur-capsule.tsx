// Une capsule gardée : la date, la lecture, ce que la minute contenait.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Capsule } from '../capsule';

export const moisDe = (iso: string) => {
  const t = new Date(iso).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const s = (n: number) => `${Math.round(n)} s`;

export function LecteurCapsule({ c, premiere, onJeter }: { c: Capsule; premiere?: boolean; onJeter?: () => void }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [joue, setJoue] = useState(false);
  const [part, setPart] = useState(0);
  const [sur, setSur] = useState(false);
  useEffect(() => {
    const url = URL.createObjectURL(c.son);
    const a = new Audio(url);
    audio.current = a;
    a.ontimeupdate = () => setPart(Math.min(1, a.currentTime / c.duree));
    a.onplay = () => setJoue(true);
    a.onpause = () => setJoue(false);
    a.onended = () => setPart(0);
    return () => {
      a.pause();
      URL.revokeObjectURL(url);
    };
  }, [c.id]);
  return (
    <div class="capsule-ligne">
      <button
        class="capsule-jouer"
        aria-label={joue ? 'Pause' : `Écouter ta voix de ${moisDe(c.le)}`}
        onClick={() => (joue ? audio.current?.pause() : audio.current?.play().catch(() => {}))}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
          {joue ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.2v13.6c0 .8.9 1.3 1.5.8l10-6.8a1 1 0 0 0 0-1.6l-10-6.8c-.6-.5-1.5 0-1.5.8z" />}
        </svg>
      </button>
      <div class="capsule-corps">
        <p>
          <b>{moisDe(c.le)}</b>
          {premiere && <em>la première</em>}
        </p>
        <span class="jauge" aria-hidden="true">
          <span class="jauge-plein" style={{ width: `${part * 100}%` }} />
        </span>
        <small>
          {s(c.parole)} de parole · {c.blancs} blanc{c.blancs > 1 ? 's' : ''} · {s(c.elan)} d’une traite
        </small>
      </div>
      {onJeter && (
        <button class={`capsule-jeter${sur ? ' sur' : ''}`} onClick={() => (sur ? onJeter() : setSur(true))} onBlur={() => setSur(false)}>
          {sur ? 'Effacer ?' : '✕'}
          <span class="sr">Effacer cette capsule</span>
        </button>
      )}
    </div>
  );
}
