// 着替え La penderie : une feuille qui s'ouvre par-dessus n'importe quel écran. Le renard en grand,
// ce qu'il a en dessous, et un toucher suffit : c'est porté tout de suite, partout.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { neufs, retirerNeufs, RARETES } from '../gacha/tirage';
import { etapeDe, bilanForce, rangDe } from '../rang';
import { aller } from '../route';
import type { Donnees } from '../stockage';
import { Decor, DecorDevant, rapprocherDecors } from './decor';
import { etapeForcee, formeVue } from './formes';
import { changerChoix, choix, decorDe, estDebloque, particuleDe, PELAGES, stats, tenueDe, type Choix } from './garde-robe';
import {
  auHasard,
  coordonnes,
  garderTenue,
  MAX_COORDONNES,
  memeTenue,
  mettre,
  oublierTenue,
  portee,
  RAYONS,
  type Coordonne,
  type Habit,
  type Rayon,
} from './habits';
import { Vignette } from './vignette';
import { estSoir, Vitrine } from './vitrine';

/** Montée une fois dans l'appli : elle attend qu'on l'appelle (ouvrirPenderie). */
export function Penderie({ donnees }: { donnees: Donnees }) {
  const [ouverte, setOuverte] = useState<string | null>(null);
  const la = useRef(false);
  useEffect(() => {
    const f = (e: Event) => {
      if (la.current) return;
      la.current = true;
      // Le bouton retour du téléphone ferme la feuille, il ne quitte pas l'écran.
      history.pushState({ k: ((history.state as { k?: number } | null)?.k ?? 0) + 1, penderie: true }, '', location.href);
      setOuverte((e as CustomEvent<string | undefined>).detail ?? '');
    };
    const retour = () => {
      la.current = false;
      setOuverte(null);
    };
    addEventListener('keiko-penderie', f);
    addEventListener('popstate', retour);
    addEventListener('hashchange', retour);
    return () => {
      removeEventListener('keiko-penderie', f);
      removeEventListener('popstate', retour);
      removeEventListener('hashchange', retour);
    };
  }, []);
  return ouverte === null ? null : <Feuille donnees={donnees} depart={ouverte} />;
}

const NOUVEAU = 'neuf';
const TENUES = 'tenues';

function Feuille({ donnees, depart }: { donnees: Donnees; depart: string }) {
  const s = useMemo(() => stats(donnees), [donnees]);
  const etape = etapeForcee() ?? formeVue(etapeDe(rangDe(bilanForce(donnees.cartes).force)));
  const [c, setC] = useState(choix);
  const [avant, setAvant] = useState<Choix[]>([]);
  const [essai, setEssai] = useState(0);
  /** Le dernier rayon touché : sa technique se montre quand on vient de la choisir. */
  const [montre, setMontre] = useState('');
  const [tenues, setTenues] = useState(coordonnes);
  /** Ce qu'il n'avait pas encore regardé en ouvrant : le premier rayon, avec une pastille. */
  const [recents] = useState(() => {
    const n = neufs();
    return RAYONS.flatMap((r) => r.liste.filter((o) => o.lot && n.includes(o.lot)).map((o) => ({ r, o }))).sort(
      (a, b) => (b.o.rarete ?? 0) - (a.o.rarete ?? 0),
    );
  });
  const [rayon, setRayon] = useState(depart || (recents.length ? NOUVEAU : 'p'));
  const soir = estSoir();
  const fermer = () => history.back();
  /** La feuille cède sa place dans l'historique à l'écran où l'on va ; si on y est déjà, elle se ferme. */
  const partir = (nom: 'gacha' | 'familier') => (location.hash === `#/${nom}` ? fermer() : aller({ nom }, true));
  const feuille = useRef<HTMLDivElement>(null);

  useEffect(() => {
    retirerNeufs(recents.map((x) => x.o.lot!));
    feuille.current?.focus();
    const f = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), fermer());
    addEventListener('keydown', f, true);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      removeEventListener('keydown', f, true);
      document.body.style.overflow = overflow;
    };
  }, []);
  // Le rayon choisi reste en vue dans la barre.
  const barre = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const b = barre.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (b) barre.current!.scrollTo({ left: b.offsetLeft - barre.current!.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' });
  }, [rayon]);

  const possedes = useMemo(() => new Map(RAYONS.map((r) => [r.id, r.liste.filter((o) => estDebloque(o, s))])), [s]);
  // Au rayon des décors, les siens se rapprochent : il n'y aura rien à attendre.
  useEffect(() => {
    if (rayon === 'd') void rapprocherDecors((possedes.get('d') ?? []).map((o) => o.id));
  }, [rayon]);

  const poser = (n: Choix, saute = true) => {
    setAvant((xs) => [...xs.slice(-19), c]);
    changerChoix(n);
    setC(n);
    if (saute) setEssai((k) => k + 1);
  };
  const toucher = (r: Rayon, id: string | null) => {
    setAvant((xs) => [...xs.slice(-19), c]);
    const n = mettre(r.genre, id, r.place);
    setMontre(r.genre);
    setC(n);
    setEssai((k) => k + 1);
  };
  const annuler = () => {
    const p = avant[avant.length - 1];
    if (!p) return;
    changerChoix(p);
    setC(p);
    setAvant(avant.slice(0, -1));
  };
  const actuel = RAYONS.find((r) => r.id === rayon);
  const decor = decorDe(c.decor).id;
  const p = PELAGES.find((x) => x.id === c.pelage) ?? PELAGES[0];
  const gardee = tenues.some((t) => memeTenue(t.c, c));

  const tuile = (r: Rayon, o: Habit | null, neuf = false) => {
    const mis = portee(c, r.genre, r.place) === (o?.id ?? null);
    return (
      <li key={`${r.id}${o?.id ?? ''}`}>
        <button
          class={`habit${mis ? ' mis' : ''}${neuf ? ' neuf' : ''}`}
          style={o?.rarete ? { '--rar': RARETES[o.rarete].couleur } : undefined}
          onClick={() => toucher(r, o?.id ?? null)}
          aria-pressed={mis}
          aria-label={o ? o.nom : r.rien}
        >
          <Vignette genre={r.genre} id={o?.id ?? null} c={c} etape={etape} soir={soir} />
          <span>{o ? o.nom : r.rien}</span>
        </button>
      </li>
    );
  };

  return (
    <div class="penderie-voile" onClick={(e) => e.target === e.currentTarget && fermer()}>
      <div class="penderie" role="dialog" aria-modal="true" aria-label="Habiller le renard" ref={feuille} tabIndex={-1}>
        <section class="penderie-scene" style={{ '--aura-1': p.aura[0] }}>
          <Decor id={decor} zoom={0.64} pied={236} />
          <Vitrine
            pelage={c.pelage}
            tenue={tenueDe(c)}
            particule={particuleDe(c)}
            etape={etape}
            echelle={6}
            largeur={64}
            hauteur={40}
            soir={decor === 'yoru' || soir}
            essai={essai}
            technique={montre === 'w' ? c.technique : null}
            tournable
            class="penderie-renard"
          />
          <DecorDevant id={decor} zoom={0.64} pied={236} />
          <button class="fermer penderie-fermer" onClick={fermer} aria-label="Fermer">
            ✕
          </button>
          <div class="penderie-gestes">
            <button onClick={() => poser(auHasard(c, s))}>
              <span lang="ja">お任せ</span> Au hasard
            </button>
            <button onClick={() => setTenues(garderTenue(c))} disabled={gardee}>
              {gardee ? 'Tenue gardée ✓' : 'Garder la tenue'}
            </button>
            <button onClick={annuler} disabled={!avant.length} aria-label="Annuler le dernier changement">
              ↶
            </button>
          </div>
        </section>

        <div class="penderie-rayons" role="tablist" ref={barre}>
          {recents.length > 0 && (
            <button role="tab" aria-selected={rayon === NOUVEAU} onClick={() => setRayon(NOUVEAU)}>
              <span lang="ja">新</span>
              <small>Nouveau</small>
            </button>
          )}
          {RAYONS.map((r) => (
            <button key={r.id} role="tab" data-rayon={r.id} aria-selected={rayon === r.id} onClick={() => setRayon(r.id)}>
              <span lang="ja">{r.ja}</span>
              <small>{r.nom}</small>
            </button>
          ))}
          <button role="tab" aria-selected={rayon === TENUES} onClick={() => setRayon(TENUES)}>
            <span lang="ja">衣装</span>
            <small>Mes tenues</small>
          </button>
        </div>

        <div class="penderie-choix" key={rayon}>
          {rayon === NOUVEAU ? (
            <ul class="habits">{recents.map(({ r, o }) => tuile(r, o, true))}</ul>
          ) : rayon === TENUES ? (
            tenues.length ? (
              <ul class="habits">
                {tenues.map((t: Coordonne) => (
                  <li key={t.id} class="tenue-gardee">
                    <button
                      class={`habit${memeTenue(t.c, c) ? ' mis' : ''}`}
                      onClick={() => poser({ ...c, ...t.c })}
                      aria-label="Remettre cette tenue"
                    >
                      <Vignette genre="d" id={decorDe(t.c.decor).id} c={{ ...c, ...t.c }} etape={etape} soir={soir} />
                    </button>
                    <button class="tenue-oublier" onClick={() => setTenues(oublierTenue(t.id))} aria-label="Oublier cette tenue">
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p class="penderie-vide">
                Compose une tenue, puis touche « Garder la tenue » : tu la remettras d’ici en un geste. Il y a de la place pour {MAX_COORDONNES}.
              </p>
            )
          ) : (
            actuel && (
              <>
                {possedes.get(actuel.id)!.length === 0 && (
                  <p class="penderie-vide">
                    Rien dans ce rayon pour l’instant. La machine en a {actuel.liste.filter((o) => o.lot).length} à faire tomber.
                  </p>
                )}
                <ul class="habits">
                  {actuel.rien && possedes.get(actuel.id)!.length > 0 && tuile(actuel, null)}
                  {possedes.get(actuel.id)!.map((o) => tuile(actuel, o))}
                </ul>
              </>
            )
          )}
        </div>

        <footer class="penderie-pied">
          <button onClick={() => partir('gacha')}>
            <span lang="ja">ガチャ</span> La machine
          </button>
          <button onClick={() => partir('familier')}>
            <span lang="ja">狐の間</span> Tout voir
          </button>
        </footer>
      </div>
    </div>
  );
}
