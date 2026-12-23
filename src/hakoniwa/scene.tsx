// 箱庭 La scène dans une page : elle charge la 3D à la demande, pose les bulles au-dessus des
// têtes et prévient quand elle est prête.

import type { RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { choix, pelageDe } from '../familier/garde-robe';
import type { Id } from './lexique';
import type { Jardin } from './monde3d/scene';

export type EtatScene = 'charge' | 'prete' | 'impossible';

/** Les bulles vivent hors de Preact : elles suivent les têtes à chaque image. */
class Bulles {
  private vives = new Map<HTMLElement, Id | null>();
  private question: HTMLElement | null = null;
  constructor(
    private couche: HTMLElement,
    private ancre: (id: Id | null) => { x: number; y: number } | null,
  ) {}
  suivre() {
    const l = this.couche.clientWidth;
    for (const [e, id] of this.vives) {
      const p = this.ancre(id);
      if (!p) continue;
      const m = e.offsetWidth / 2 + 6;
      const x = Math.max(m, Math.min(l - m, p.x));
      e.style.transform = `translate(${x}px, ${Math.max(e.offsetHeight + 12, p.y)}px) translate(-50%, -100%)`;
      // La pointe reste au-dessus de la tête, même quand la bulle est repoussée du bord.
      e.style.setProperty('--pointe', `${p.x - x}px`);
    }
  }
  signe(id: Id, texte: string) {
    const e = document.createElement('span');
    e.className = 'jardin-signe';
    e.lang = 'ja';
    e.append(Object.assign(document.createElement('i'), { textContent: texte }));
    this.couche.append(e);
    this.vives.set(e, id);
    this.suivre();
    setTimeout(() => {
      this.vives.delete(e);
      e.remove();
    }, 1500);
  }
  /** Ce que le monde demande : reste là tant qu'on n'a pas répondu. */
  demander(id: Id | null, texte: string | null) {
    if (this.question) {
      this.vives.delete(this.question);
      this.question.remove();
      this.question = null;
    }
    if (!texte) return;
    const e = document.createElement('span');
    e.className = 'jardin-bulle';
    e.lang = 'ja';
    e.append(Object.assign(document.createElement('b'), { textContent: texte }));
    this.couche.append(e);
    this.question = e;
    this.vives.set(e, id);
    this.suivre();
  }
}

export interface Prise {
  jardin: Jardin;
  bulles: Bulles;
}

const soir = () => document.documentElement.dataset.ambiance === 'soir';

export function useJardin(toile: RefObject<HTMLCanvasElement | null>, couche: RefObject<HTMLDivElement | null>) {
  const [etat, setEtat] = useState<EtatScene>('charge');
  const prise = useRef<Prise | null>(null);
  useEffect(() => {
    let vivant = true;
    import('./monde3d/scene').then(
      ({ Jardin }) => {
        if (!vivant || !toile.current || !couche.current) return;
        try {
          const s = soir();
          const p = pelageDe(choix().pelage);
          const c = { ...p.c, ...(s ? p.soir : {}) } as Record<string, string>;
          const jardin = new Jardin(toile.current, {
            soir: s,
            renard: { B: c.B, D: c.D, W: c.W, M: c.M ?? c.D, E: c.E ?? '#f0c14b' },
            calme: matchMedia('(prefers-reduced-motion: reduce)').matches,
            onSigne: (x) => bulles.signe(x.sur, x.texte),
            onImage: () => prise.current?.bulles.suivre(),
          });
          const bulles = new Bulles(couche.current, (id) => jardin.ancre(id));
          prise.current = { jardin, bulles };
          // Pour les vérifications automatiques : la scène, et son horloge arrêtée si on le demande.
          const w = window as unknown as { keikoJardin?: Jardin; keikoFige?: boolean };
          w.keikoJardin = jardin;
          if (w.keikoFige) jardin.figer();
          setEtat('prete');
        } catch (e) {
          console.warn('jardin', e);
          setEtat('impossible');
        }
      },
      () => vivant && setEtat('impossible'),
    );
    return () => {
      vivant = false;
      prise.current?.jardin.detruire();
      prise.current = null;
    };
  }, []);
  return { etat, prise };
}

/** La toile, ses bulles, et le plateau qu'on fait tourner du doigt. */
export function Toile({
  toile,
  couche,
  prise,
  classe = '',
  charge,
}: {
  toile: RefObject<HTMLCanvasElement | null>;
  couche: RefObject<HTMLDivElement | null>;
  prise: RefObject<Prise | null>;
  classe?: string;
  charge?: boolean;
}) {
  const depart = useRef<{ x: number; tour: number; bouge: boolean } | null>(null);
  const tour = useRef(0);
  return (
    <div class={`jardin-cadre ${classe}`}>
      <canvas
        ref={toile}
        aria-label="Le jardin"
        onPointerDown={(e) => {
          depart.current = { x: e.clientX, tour: tour.current, bouge: false };
        }}
        onPointerMove={(e) => {
          const d = depart.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 8) d.bouge = true;
          if (!d.bouge) return;
          tour.current = Math.max(-0.7, Math.min(0.7, d.tour - dx / 260));
          prise.current?.jardin.tourner(tour.current);
        }}
        onPointerUp={(e) => {
          const d = depart.current;
          depart.current = null;
          const p = prise.current;
          if (!d || d.bouge || !p) return;
          const r = (e.target as HTMLElement).getBoundingClientRect();
          const id = p.jardin.toucher(e.clientX - r.left, e.clientY - r.top);
          if (id) p.jardin.sursaut(id);
        }}
        onPointerCancel={() => (depart.current = null)}
      />
      <div class="jardin-bulles" ref={couche} aria-live="polite" />
      <i class="jardin-voile" aria-hidden="true" />
      {charge && (
        <p class="jardin-charge">
          <span lang="ja">箱庭</span> Le jardin arrive…
        </p>
      )}
    </div>
  );
}
