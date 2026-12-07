// 行 Mains libres : la voix demande, on répond à voix haute (chez soi) ou dans sa tête (dehors).
// Rien à toucher pendant la série : tout s'enchaîne, Pause et Passer restent sous le pouce.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Journee } from '../journal';
import { jugerDit } from '../kata/juge';
import type { Exercice } from '../kata/moteur';
import { chargerLecteur, lecteur } from '../lecture';
import { micro, microDisponible } from '../micro';
import { dire, sonFaux, sonJuste, sonSceau } from '../sons';
import type { Donnees } from '../stockage';
import { composerTrajet, consigneDite, DELAI_REPONSE, type ModeTrajet } from '../trajet';
import { Sceau } from '../ui/ornements';

interface Props {
  donnees: Donnees;
  changerJournee: (f: (j: Journee) => Journee) => void;
  onFin: () => void;
}

type Phase = 'question' | 'ecoute' | 'reponse' | 'repeter';
type Verdict = 'juste' | 'faux' | 'silence' | null;
const CLE_MODE = 'keiko.trajet';

const attendre = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

export function Trajet({ donnees, changerJournee, onFin }: Props) {
  const [tour, setTour] = useState(0);
  const items = useMemo(() => composerTrajet(donnees.cartes), [tour]);
  const [mode, setMode] = useState<ModeTrajet>(() => (localStorage.getItem(CLE_MODE) === 'discret' || !microDisponible() ? 'discret' : 'voix'));
  const [i, setI] = useState(-1);
  const [phase, setPhase] = useState<Phase>('question');
  const [verdict, setVerdict] = useState<Verdict>(null);
  const [entendu, setEntendu] = useState('');
  const [enPause, setEnPause] = useState(false);
  const [reste, setReste] = useState(0);
  const [justes, setJustes] = useState(0);
  const generation = useRef(0);

  useEffect(
    () => () => {
      generation.current++;
      globalThis.speechSynthesis?.cancel();
      micro.arreter();
    },
    [],
  );

  /** Attend une réponse dite : vrai si juste, faux si autre chose, null si rien avant la fin du temps. */
  function attendreVoix(e: Exercice, secondes: number, g: number, juger = true): Promise<boolean | null> {
    return new Promise((ok) => {
      let fini = false;
      const finir = (v: boolean | null) => {
        if (fini) return;
        fini = true;
        clearInterval(compte);
        micro.desarmer();
        ok(v);
      };
      let s = secondes;
      setReste(s);
      const compte = setInterval(() => {
        if (generation.current !== g) return finir(null);
        setReste(--s);
        if (s <= 0) finir(null);
      }, 1000);
      setEntendu('');
      micro.armer((r) => {
        setEntendu(r.fin + r.inter);
        if (!r.pose) return;
        if (!juger) return finir(true);
        finir(jugerDit(r.cands, e.reponses, e.palier, lecteur() ?? undefined));
      });
    });
  }

  async function attendreSilence(secondes: number, g: number) {
    for (let s = secondes; s > 0; s--) {
      if (generation.current !== g) return;
      setReste(s);
      await attendre(1000);
    }
    setReste(0);
  }

  async function serie(depuis: number, m: ModeTrajet) {
    const g = ++generation.current;
    const vivant = () => generation.current === g;
    for (let n = depuis; n < items.length; n++) {
      const e = items[n];
      setI(n);
      setVerdict(null);
      setEntendu('');
      setPhase('question');
      for (const [t, langue] of consigneDite(e)) {
        if (!vivant()) return;
        await dire(t, langue === 'ja-JP' ? 0.9 : 1.05, langue);
      }
      if (!vivant()) return;
      setPhase('ecoute');
      let v: Verdict = 'silence';
      if (m === 'voix') {
        const r = await attendreVoix(e, DELAI_REPONSE.voix, g);
        v = r === true ? 'juste' : r === false ? 'faux' : 'silence';
      } else await attendreSilence(DELAI_REPONSE.discret, g);
      if (!vivant()) return;
      setVerdict(m === 'voix' ? v : null);
      if (v === 'juste') {
        sonJuste();
        setJustes((x) => x + 1);
        changerJournee((j) => ({ ...j, dites: (j.dites ?? 0) + 1 }));
      } else if (m === 'voix') sonFaux();
      setPhase('reponse');
      await attendre(350);
      await dire(e.reponses[0].ja, v === 'juste' ? 0.95 : 0.8);
      if (!vivant()) return;
      // Après une faute, on répète une fois la bonne phrase, sans être jugé.
      if (m === 'voix' && v !== 'juste') {
        setPhase('repeter');
        await attendreVoix(e, 8, g, false);
        if (!vivant()) return;
      } else await attendre(m === 'discret' ? 1500 : 700);
    }
    if (!vivant()) return;
    setI(items.length);
    sonSceau();
  }

  function lancer(m: ModeTrajet) {
    setMode(m);
    localStorage.setItem(CLE_MODE, m);
    if (m === 'voix') {
      micro.demarrer();
      chargerLecteur().catch(() => null);
    }
    setJustes(0);
    setEnPause(false);
    serie(0, m);
  }

  function pause() {
    generation.current++;
    globalThis.speechSynthesis?.cancel();
    micro.desarmer();
    setEnPause(true);
  }

  function reprendre(saut = 0) {
    setEnPause(false);
    serie(Math.min(i + saut, items.length), mode);
  }

  const e = items[i] as Exercice | undefined;

  if (i < 0)
    return (
      <main class="page plein trajet">
        <header class="barre">
          <button class="fermer" onClick={onFin} aria-label="Fermer">
            ✕
          </button>
          <span class="mission-titre">
            <span lang="ja">行</span> Mains libres
          </span>
          <span />
        </header>
        <section class="carte mission-consigne">
          <p class="surtitre">Sans regarder l’écran</p>
          <p>Une voix te donne une idée en français ou te pose une question en japonais. Tu réponds en japonais, puis elle te dit la bonne phrase. Dix phrases de tes kata, tout s’enchaîne.</p>
        </section>
        <div class="choix-trajet">
          <button class="carte trajet-mode" onClick={() => lancer('voix')} disabled={!microDisponible()}>
            <span lang="ja" class="trajet-kanji">
              話
            </span>
            <strong>À voix haute</strong>
            <small>Chez toi : le micro écoute et juge.{!microDisponible() && ' (Micro indisponible ici : essaie Chrome.)'}</small>
          </button>
          <button class="carte trajet-mode" onClick={() => lancer('discret')}>
            <span lang="ja" class="trajet-kanji">
              黙
            </span>
            <strong>Discret</strong>
            <small>Dehors : tu réponds dans ta tête ou en chuchotant, la voix donne la réponse après {DELAI_REPONSE.discret} secondes.</small>
          </button>
        </div>
      </main>
    );

  if (!e)
    return (
      <main class="page plein fin trajet">
        <Sceau texte="行" taille={72} pose />
        <h2 lang="ja">お疲れさま</h2>
        <p>{mode === 'voix' ? <><strong>{justes}</strong> juste{justes > 1 ? 's' : ''} sur {items.length}, à voix haute.</> : `${items.length} phrases en tête.`}</p>
        <div class="actions colonne">
          <button
            class="lancer"
            onClick={() => {
              setTour((t) => t + 1);
              setI(-1);
            }}
          >
            <span lang="ja">もう一度</span>
            <small>Encore</small>
          </button>
          <button class="discret" onClick={onFin}>
            Terminer
          </button>
        </div>
      </main>
    );

  const montrerReponse = phase === 'reponse' || phase === 'repeter';
  return (
    <main class={`page plein trajet en-cours mode-${mode}`}>
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Fermer">
          ✕
        </button>
        <div class="pinceau" aria-hidden="true">
          <div style={{ width: `${((i + (montrerReponse ? 1 : 0)) / items.length) * 100}%` }} />
        </div>
        <span class="compte">
          {i + 1} / {items.length}
        </span>
      </header>

      <section class={`trajet-scene${verdict ? ` ${verdict}` : ''}`} data-famille={e.kata.famille}>
        <p class="kata-nom" lang="ja">
          {e.kata.ja}
        </p>
        {e.palier === 4 ? (
          <>
            <p lang="ja" class="trajet-question">
              {e.base}
            </p>
            <p class="trajet-consigne">{e.consigne}</p>
          </>
        ) : (
          <p class="trajet-question fr">{e.fr}</p>
        )}

        <div class="trajet-etat" aria-live="polite">
          {phase === 'question' && <p class="doux">La voix parle…</p>}
          {phase === 'ecoute' && (
            <>
              <p class="trajet-reste">{reste}</p>
              <p class="doux">{mode === 'voix' ? 'À toi, à voix haute.' : 'Réponds dans ta tête.'}</p>
            </>
          )}
          {montrerReponse && (
            <>
              {verdict && <p class={`verdict-mot ${verdict === 'juste' ? 'juste' : 'faux'}`}>{verdict === 'juste' ? 'Juste' : verdict === 'faux' ? 'Pas tout à fait' : 'Rien entendu'}</p>}
              <p lang="ja" class="trajet-reponse">
                {e.reponses[0].ja}
              </p>
              {phase === 'repeter' && <p class="doux">Répète-la une fois.</p>}
            </>
          )}
          {entendu && mode === 'voix' && (
            <p lang="ja" class="entendu">
              {entendu}
            </p>
          )}
        </div>
      </section>

      <div class="trajet-commandes">
        {enPause ? (
          <button class="lancer" onClick={() => reprendre()}>
            <small>Reprendre</small>
          </button>
        ) : (
          <button class="principal" onClick={pause}>
            Pause
          </button>
        )}
        <button
          class="secondaire"
          onClick={() => {
            pause();
            reprendre(1);
          }}
        >
          Passer
        </button>
      </div>
    </main>
  );
}
