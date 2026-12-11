// 進化 : quand le rang lui donne une nouvelle forme, la cérémonie plein écran, une fois la séance
// finie. L'ancienne forme en ombre, puis les deux silhouettes qui alternent de plus en plus vite,
// l'éclair blanc, et la nouvelle forme en couleur avec son nom.

import { useEffect, useRef, useState } from 'preact/hooks';
import { sonCap, sonSceau } from '../sons';
import { FORMES } from './formes';
import { choix, particuleDe, tenueDe } from './garde-robe';
import { estSoir, Vitrine } from './vitrine';

const CLE = 'keiko.familier.etapeVue';
/** La forme déjà fêtée ; la première fois, on retient la forme actuelle sans fête. */
export function etapeAFeter(etape: number): number | null {
  const vue = localStorage.getItem(CLE);
  if (vue === null) {
    localStorage.setItem(CLE, String(etape));
    return null;
  }
  return etape > Number(vue) ? Number(vue) : null;
}
export const marquerEtape = (etape: number) => localStorage.setItem(CLE, String(etape));

export function Evolution({ avant, apres, onFin }: { avant: number; apres: number; onFin: () => void }) {
  const [phase, setPhase] = useState<'ombre' | 'alterne' | 'eclair' | 'revele'>('ombre');
  const [montre, setMontre] = useState(avant);
  const bouton = useRef<HTMLButtonElement>(null);
  const c = choix();

  useEffect(() => {
    marquerEtape(apres);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setMontre(apres);
      setPhase('revele');
      return;
    }
    const minuteries: ReturnType<typeof setTimeout>[] = [];
    const plus = (ms: number, f: () => void) => minuteries.push(setTimeout(f, ms));
    plus(900, () => setPhase('alterne'));
    // Les silhouettes alternent, de plus en plus vite.
    let t = 900;
    let pas = 420;
    let k = 0;
    while (t < 3600) {
      const forme = k++ % 2 ? avant : apres;
      plus(t, () => setMontre(forme));
      t += pas;
      pas = Math.max(70, pas * 0.8);
    }
    plus(3600, () => (setPhase('eclair'), setMontre(apres), sonCap()));
    plus(4100, () => (setPhase('revele'), sonSceau(), bouton.current?.focus()));
    return () => minuteries.forEach(clearTimeout);
  }, []);

  const f = FORMES[apres];
  return (
    <div class={`promotion evolution phase-${phase}`} role="dialog" aria-label={`Il évolue : ${f.nom}`}>
      <div class="promotion-rayons" aria-hidden="true" />
      <p class="promotion-titre" lang="ja">
        進化
      </p>
      <div class="evolution-scene">
        <Vitrine
          pelage={c.pelage}
          tenue={tenueDe(c)}
          particule={phase === 'revele' ? particuleDe(c) : null}
          etape={montre}
          echelle={7}
          largeur={56}
          hauteur={34}
          soir={estSoir()}
          ombre={phase !== 'revele'}
          essai={phase === 'revele' ? 1 : 0}
        />
      </div>
      {phase === 'revele' ? (
        <>
          <p class="promotion-nom">
            <b lang="ja">{f.ja}</b> <span>{f.nom}</span>
          </p>
          <p class="promotion-texte">{f.dit}</p>
          <p class="deblocage-merite">
            {FORMES[avant].ja} → {f.ja} · {c.nom || 'Ton renard'} a grandi avec ton rang.
          </p>
          <div class="deblocage-actions">
            <button ref={bouton} class="lancer" onClick={onFin}>
              <span lang="ja">よし</span>
              <small>Continuer</small>
            </button>
          </div>
        </>
      ) : (
        <p class="evolution-attente">{c.nom || 'Ton renard'} change de forme…</p>
      )}
    </div>
  );
}
