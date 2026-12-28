// 箱庭 La scène dans une page : elle charge la 3D à la demande, pose les bulles au-dessus des
// têtes et prévient quand elle est prête.

import type { RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { choix, pelageDe } from '../familier/garde-robe';
import { bruit, taireBruits } from './bruits';
import type { Id } from './lexique';
import type { Jardin } from './monde3d/scene';
import type { Pousse } from './pousses';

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
  signe(id: Id, texte: string, fort = false) {
    const e = document.createElement('span');
    e.className = `jardin-signe${fort ? ' fort' : ''}`;
    e.lang = 'ja';
    e.append(Object.assign(document.createElement('i'), { textContent: texte }));
    this.couche.append(e);
    this.vives.set(e, id);
    this.suivre();
    setTimeout(
      () => {
        this.vives.delete(e);
        e.remove();
      },
      fort ? 2600 : 1500,
    );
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

export function useJardin(toile: RefObject<HTMLCanvasElement | null>, couche: RefObject<HTMLDivElement | null>, pousses?: ReadonlySet<Pousse>) {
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
            pousses,
            onSigne: (x) => bulles.signe(x.sur, x.texte, x.fort),
            onBruit: bruit,
            onCiel: (nuit, gris) => {
              const cadre = toile.current?.parentElement;
              cadre?.style.setProperty('--nuit', nuit.toFixed(2));
              cadre?.style.setProperty('--gris', gris.toFixed(2));
            },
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
      taireBruits(false);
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
  // Un doigt fait tourner et bascule le plateau ; deux doigts, ou la molette, rapprochent.
  const doigts = useRef(new Map<number, { x: number; y: number }>());
  const geste = useRef({ tour: 0, leve: 0, loupe: 1, x: 0, y: 0, t0: 0, l0: 0, ecart: 0, z0: 1, bouge: false });
  const g = geste.current;
  const ecart = () => {
    const [a, b] = [...doigts.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const loupe = (k: number) => {
    g.loupe = Math.max(1, Math.min(2.1, k));
    prise.current?.jardin.zoomer(g.loupe);
  };
  const lacher = (id: number) => {
    doigts.current.delete(id);
    // Le doigt qui reste reprend la rotation là où elle en est.
    const [p] = doigts.current.values();
    if (p) Object.assign(g, { x: p.x, y: p.y, t0: g.tour, l0: g.leve });
  };
  return (
    <div class={`jardin-cadre ${classe}`}>
      <i class="jardin-ciel" aria-hidden="true" />
      <canvas
        ref={toile}
        aria-label="Le jardin"
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (doigts.current.size === 2) Object.assign(g, { ecart: ecart(), z0: g.loupe, bouge: true });
          else Object.assign(g, { x: e.clientX, y: e.clientY, t0: g.tour, l0: g.leve, bouge: false });
        }}
        onPointerMove={(e) => {
          const p = doigts.current.get(e.pointerId);
          if (!p) return;
          Object.assign(p, { x: e.clientX, y: e.clientY });
          if (doigts.current.size === 2) return loupe((g.z0 * ecart()) / Math.max(20, g.ecart));
          const [dx, dy] = [e.clientX - g.x, e.clientY - g.y];
          if (Math.hypot(dx, dy) > 8) g.bouge = true;
          if (!g.bouge) return;
          g.tour = Math.max(-0.9, Math.min(0.9, g.t0 - dx / 240));
          // Au doigt, glisser vers le haut ou le bas fait défiler la page ; la souris, elle, bascule.
          if (e.pointerType === 'mouse') g.leve = Math.max(-0.3, Math.min(0.32, g.l0 + dy / 320));
          prise.current?.jardin.tourner(g.tour, g.leve);
        }}
        onPointerUp={(e) => {
          const seul = doigts.current.size === 1;
          lacher(e.pointerId);
          const p = prise.current;
          if (!seul || g.bouge || !p) return;
          const r = (e.target as HTMLElement).getBoundingClientRect();
          const id = p.jardin.toucher(e.clientX - r.left, e.clientY - r.top);
          if (id) p.jardin.sursaut(id);
        }}
        onPointerCancel={(e) => lacher(e.pointerId)}
        onWheel={(e) => {
          // La molette seule fait défiler la page ; avec Ctrl (ou le pincement du pavé), elle rapproche.
          if (!e.ctrlKey) return;
          e.preventDefault();
          loupe(g.loupe * Math.exp(-e.deltaY / 300));
        }}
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
