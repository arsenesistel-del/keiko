// Le rang à l'écran : la bande de l'accueil, la jauge de 力 qui se remplit en fin de séance.

import { useEffect, useRef, useState } from 'preact/hooks';
import { rangDe, versSuivant, type Rang } from '../rang';
import { aller } from '../route';
import { Sceau } from './ornements';

const nb = (n: number) => Math.round(n).toLocaleString('fr-FR');

/** Le sceau du rang : deux kanji (八級) en vermillon, ou en encre pour un rang pas encore atteint. */
export function SceauRang({ rang, taille = 56, pose = false, eteint = false }: { rang: Rang; taille?: number; pose?: boolean; eteint?: boolean }) {
  return (
    <span class={`sceau-rang${eteint ? ' eteint' : ''}`} data-rang={rang.n}>
      <Sceau texte={rang.ja} taille={taille} pose={pose} />
    </span>
  );
}

/** Sur l'accueil : le rang, la jauge vers le suivant. Un tap ouvre la page du rang. */
export function BandeRang({ force }: { force: number }) {
  const v = versSuivant(force);
  return (
    <button class="bande-rang" onClick={() => aller({ nom: 'rang' })} aria-label={`Rang ${v.rang.ja}, ${force} de force. Voir la progression`}>
      <SceauRang rang={v.rang} taille={52} />
      <span class="bande-rang-corps">
        <span class="bande-rang-ligne">
          <b lang="ja">{v.rang.ja}</b>
          <span class="bande-rang-lu">{v.rang.lu}</span>
          <span class="force" title="Force">
            <span lang="ja">力</span> {nb(force)}
          </span>
        </span>
        <span class="jauge" aria-hidden="true">
          <span class="jauge-plein" style={{ width: `${v.part * 100}%` }} />
        </span>
        <small class="bande-rang-suite">
          {v.suivant ? (
            <>
              encore <b>{nb(v.manque)}</b> pour <span lang="ja">{v.suivant.ja}</span>
            </>
          ) : (
            'Le plus haut rang.'
          )}
        </small>
      </span>
      <span class="chevron" aria-hidden="true">
        ›
      </span>
    </button>
  );
}

/** Dans l'en-tête de l'accueil : le sceau du rang et le 力, en pastille. Un tap ouvre la page du rang. */
export function PastilleRang({ force }: { force: number }) {
  const v = versSuivant(force);
  return (
    <button class="pastille-rang" onClick={() => aller({ nom: 'rang' })} aria-label={`Rang ${v.rang.ja}, ${force} de force. Voir la progression`}>
      <SceauRang rang={v.rang} taille={30} />
      <span class="pastille-rang-texte">
        <b lang="ja">{v.rang.ja}</b>
        <small>
          <span lang="ja">力</span> {nb(force)}
        </small>
      </span>
      <span class="pastille-rang-anneau" style={{ '--part': v.part } as never} aria-hidden="true" />
    </button>
  );
}

/** Un nombre qui monte de `de` à `a`. */
export function Compteur({ de, a, duree = 900, delai = 0 }: { de: number; a: number; duree?: number; delai?: number }) {
  const [v, setV] = useState(de);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || de === a) return setV(a);
    let id = 0;
    const t0 = performance.now() + delai;
    const pas = (t: number) => {
      const x = Math.max(0, Math.min(1, (t - t0) / duree));
      setV(de + (a - de) * (1 - Math.pow(1 - x, 3)));
      if (x < 1) id = requestAnimationFrame(pas);
    };
    id = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(id);
  }, [de, a]);
  return <>{nb(v)}</>;
}

/**
 * Fin de séance : le 力 gagné, la jauge qui se remplit depuis l'ancien total. Si le rang change,
 * `onMonte` est appelé quand la jauge arrive au bout (la cérémonie prend le relais).
 */
export function GainForce({ avant, apres, onMonte }: { avant: number; apres: number; onMonte?: () => void }) {
  const ra = rangDe(avant);
  const rb = rangDe(apres);
  const monte = rb.n > ra.n;
  const v0 = versSuivant(avant);
  const v1 = versSuivant(apres);
  // La jauge part de l'ancien avancement et va jusqu'au bout si le rang change, sinon jusqu'au nouveau.
  // Après la montée, elle repart de zéro sous le nouveau sceau.
  const [part, setPart] = useState(v0.part);
  const [passe, setPasse] = useState(false);
  useEffect(() => {
    const ts = [setTimeout(() => setPart(monte ? 1 : v1.part), 350)];
    if (monte)
      ts.push(
        setTimeout(() => {
          setPasse(true);
          setPart(0);
          onMonte?.();
        }, 1500),
        setTimeout(() => setPart(v1.part), 1650),
      );
    return () => ts.forEach(clearTimeout);
  }, []);
  const gain = apres - avant;
  return (
    <section class={`gain-force${gain > 0 ? ' gagne' : ''}`} aria-label={`Force : ${apres}`}>
      <SceauRang key={passe ? 'b' : 'a'} rang={passe ? rb : ra} taille={48} pose={passe} />
      <div class="gain-corps">
        <p class="gain-ligne">
          <span lang="ja">力</span>
          <b>
            <Compteur de={avant} a={apres} delai={350} />
          </b>
          {gain > 0 ? <span class="gain-plus">+{gain}</span> : <span class="gain-zero">les paliers donnent le 力</span>}
        </p>
        <span key={passe ? 'b' : 'a'} class="jauge grande" aria-hidden="true">
          <span class="jauge-plein" style={{ width: `${part * 100}%` }} />
        </span>
        <small class="doux">
          {monte ? (
            <>
              Nouveau rang : <span lang="ja">{rb.ja}</span>
              {v1.suivant && (
                <>
                  {' '}
                  · encore {nb(v1.manque)} pour <span lang="ja">{v1.suivant.ja}</span>
                </>
              )}
            </>
          ) : v1.suivant ? (
            <>
              encore {nb(v1.manque)} pour <span lang="ja">{v1.suivant.ja}</span>
            </>
          ) : (
            'Le plus haut rang.'
          )}
        </small>
      </div>
    </section>
  );
}

/** La cérémonie : plein écran, le nouveau sceau se pose. */
export function Promotion({ rang, onSuite }: { rang: Rang; onSuite: () => void }) {
  const bouton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const t = setTimeout(() => bouton.current?.focus(), 900);
    return () => clearTimeout(t);
  }, []);
  return (
    <div class="promotion" role="dialog" aria-label={`Nouveau rang : ${rang.ja}`}>
      <div class="promotion-rayons" aria-hidden="true" />
      <p class="promotion-titre" lang="ja">
        {rang.n >= 10 ? '昇段' : '昇級'}
      </p>
      <SceauRang rang={rang} taille={168} pose />
      <p class="promotion-nom">
        <b lang="ja">{rang.ja}</b> <span>{rang.lu}</span>
      </p>
      <p class="promotion-texte">
        {rang.n === 10 ? 'Premier dan. Ce que tu as construit tient debout tout seul.' : 'Nouveau rang. Rien ne redescend.'}
      </p>
      <button ref={bouton} class="lancer" onClick={onSuite}>
        <span lang="ja">押忍</span>
        <small>Continuer</small>
      </button>
    </div>
  );
}
