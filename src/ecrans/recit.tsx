// 4・3・2 Raconter trois fois : la même histoire en 90, 60 puis 45 secondes. Rien n'est corrigé
// pendant ; entre deux tours, seulement les chiffres (combien, à quelle vitesse, combien de
// français). À la fin, Claude rend l'histoire naturelle et ce qui manquait.

import { useEffect, useRef, useState } from 'preact/hooks';
import type { Journee } from '../journal';
import type { Donnees } from '../stockage';
import { attendreMots, micro, microDisponible } from '../micro';
import { chargerLecteur, lecteur } from '../lecture';
import { MESSAGE_ECHEC, type Echec } from '../ia';
import { signaler } from '../familier/familier';
import { sonJuste, sonSceau, vibrer } from '../sons';
import { parler, taire } from '../voix';
import {
  demanderBilanRecit,
  DUREES_RECIT,
  garderRecit,
  lireRecits,
  mesurer,
  sujetRecitDuJour,
  SUJETS_RECIT,
  type BilanRecit,
  type SujetRecit,
  type Version,
} from '../recit';
import { IconeMicro, Onde } from './keiko';
import '../oral.css';

interface Props {
  donnees: Donnees;
  changerJournee: (f: (j: Journee) => Journee) => void;
  onFin: () => void;
}

type Phase = 'accueil' | 'tour' | 'entre' | 'bilan';

const pourcent = (x: number) => `${Math.round(x * 100)} %`;
const TOURS_JA = ['一', '二', '三'];

export function Recit({ donnees, changerJournee, onFin }: Props) {
  const [sujet, setSujet] = useState<SujetRecit>(() => sujetRecitDuJour(new Date(), donnees.riho));
  const [phase, setPhase] = useState<Phase>('accueil');
  const [versions, setVersions] = useState<Version[]>([]);
  const [parle, setParle] = useState(false);
  const [texte, setTexte] = useState('');
  const [reste, setReste] = useState<number>(DUREES_RECIT[0]);
  const [bilan, setBilan] = useState<BilanRecit | Echec | 'attente' | null>(null);
  const debut = useRef(0);
  const base = useRef('');
  const fini = useRef(false);
  const dit = useRef('');
  const tour = versions.length;
  const duree = DUREES_RECIT[Math.min(tour, 2)];
  const passes = lireRecits();

  useEffect(() => {
    chargerLecteur().catch(() => {});
    micro.demarrer();
    return () => {
      micro.desarmer();
      micro.couper();
      taire();
    };
  }, []);

  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onFin();
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [onFin]);

  // Le chrono : il part avec « Parler » et coupe le micro à zéro.
  useEffect(() => {
    if (!parle) return;
    const t = setInterval(() => {
      const r = Math.max(0, duree - (performance.now() - debut.current) / 1000);
      setReste(Math.ceil(r));
      if (r <= 0) arreter();
      else if (r <= 5.05 && r > 4.95) vibrer(10);
    }, 100);
    return () => clearInterval(t);
  }, [parle, duree]);

  function partir() {
    taire();
    fini.current = false;
    base.current = '';
    setTexte('');
    attendreMots([]);
    micro.relancer();
    debut.current = performance.now();
    setReste(duree);
    setParle(true);
    dit.current = '';
    micro.armer(function suite(e) {
      dit.current = base.current + e.fin + e.inter;
      setTexte(dit.current);
      if (e.pose) {
        base.current = base.current + e.fin + ' ';
        micro.armer(suite);
      }
    });
  }

  function arreter() {
    if (fini.current) return;
    fini.current = true;
    const secondes = Math.min(duree, (performance.now() - debut.current) / 1000);
    micro.couper();
    setParle(false);
    // Le dernier mot arrive parfois juste après la coupure : on le laisse se poser.
    setTimeout(() => {
      micro.desarmer();
      const v = mesurer(dit.current, secondes, lecteur() ?? undefined);
      const suite = [...versions, v];
      setVersions(suite);
      sonJuste();
      signaler('frappe');
      if (suite.length < 3) setPhase('entre');
      else terminer(suite);
    }, 350);
  }

  async function terminer(vs: Version[]) {
    setPhase('bilan');
    sonSceau();
    signaler('palier');
    garderRecit({ le: new Date().toISOString(), sujet: sujet.id, versions: vs });
    const v3 = vs[2];
    changerJournee((j) => ({
      ...j,
      recits: (j.recits ?? 0) + 1,
      recitDebit: Math.max(j.recitDebit ?? 0, v3.debit),
      recitFrancais: v3.francais,
    }));
    setBilan('attente');
    setBilan(await demanderBilanRecit(sujet.fr, vs));
  }

  if (phase === 'accueil')
    return (
      <main class="page plein recit recit-accueil">
        <header class="barre">
          <button class="fermer" onClick={onFin} aria-label="Fermer">
            ✕
          </button>
          <span class="mission-titre">
            <span lang="ja">四・三・二</span> Raconter
          </span>
        </header>
        <section class="recit-tete" data-sol>
          <p class="recit-kanji" lang="ja" aria-hidden="true">
            <span>四</span>
            <span>三</span>
            <span>二</span>
          </p>
          <h1>Une histoire, trois fois, de plus en plus vite.</h1>
          <p class="doux">
            90 secondes, puis 60, puis 45. Tu racontes la même chose à chaque tour : les phrases sont déjà là, il reste à les sortir plus vite. Si un
            mot manque, contourne-le en japonais. On corrige seulement à la fin.
          </p>
        </section>
        <section class="carte recit-sujet">
          <span lang="ja" class="recit-sujet-ja">
            {sujet.ja}
          </span>
          <span class="recit-sujet-texte">
            <small class="surtitre">Le sujet</small>
            <strong>{sujet.fr}</strong>
          </span>
          <button class="oral-lien" onClick={() => setSujet(SUJETS_RECIT[(SUJETS_RECIT.indexOf(sujet) + 1) % SUJETS_RECIT.length])}>
            Autre
          </button>
          <ul class="recit-pistes">
            {sujet.pistes.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
        <ol class="recit-tours" aria-label="Les trois tours">
          {DUREES_RECIT.map((d, i) => (
            <li key={d}>
              <span lang="ja">{TOURS_JA[i]}</span>
              <strong>{d} s</strong>
            </li>
          ))}
        </ol>
        {passes.length > 0 && <Progres recits={passes} />}
        {!microDisponible() && <p class="carte erreur">Il faut le micro pour cet exercice.</p>}
        <div class="recit-pied" data-sol="bas">
          <button class="lancer" disabled={!microDisponible()} onClick={() => setPhase('tour')}>
            <span lang="ja">始め</span>
            <small>Hajime</small>
          </button>
        </div>
      </main>
    );

  if (phase === 'tour' || phase === 'entre') {
    const derniere = versions[versions.length - 1];
    return (
      <main class="page plein recit recit-tour">
        <header class="barre">
          <button class="fermer" onClick={onFin} aria-label="Arrêter">
            ✕
          </button>
          <span class="mission-titre">
            <strong>{sujet.fr}</strong>
          </span>
        </header>
        <ol class="recit-tours petit" aria-label={`Tour ${tour + 1} sur 3`}>
          {DUREES_RECIT.map((d, i) => (
            <li key={d} class={i < tour ? 'fait' : i === tour ? 'ici' : ''}>
              <span lang="ja">{TOURS_JA[i]}</span>
              <strong>{d} s</strong>
            </li>
          ))}
        </ol>
        {phase === 'entre' && derniere ? (
          <section class="recit-entre">
            <p class="surtitre">Tour {tour} fait</p>
            <Chiffres v={derniere} avant={versions[versions.length - 2]} />
            <p class="recit-consigne">
              La même histoire, en <strong>{duree} secondes</strong>. Garde tout ce que tu as dit, va plus vite.
            </p>
            <button
              class="principal plein-large"
              autoFocus
              onClick={() => {
                setPhase('tour');
                setTexte('');
                setReste(duree);
              }}
            >
              Tour {tour + 1}
            </button>
          </section>
        ) : (
          <section class="recit-scene" data-sol="bas">
            <Horloge reste={parle ? reste : duree} total={duree} actif={parle} />
            <p class={`recit-entendu${texte ? '' : ' vide'}`} lang="ja">
              {texte || (parle ? <Onde parle /> : tour === 0 ? 'Appuie, puis raconte.' : 'Même histoire, plus vite.')}
            </p>
            {parle ? (
              <button class="principal plein-large" onClick={arreter}>
                J’ai fini
              </button>
            ) : (
              <button class="principal plein-large parler" autoFocus onClick={partir}>
                <IconeMicro /> Parler · {duree} s
              </button>
            )}
          </section>
        )}
      </main>
    );
  }

  const b = typeof bilan === 'object' && bilan ? bilan : null;
  return (
    <main class="page plein recit recit-bilan">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Fermer">
          ✕
        </button>
        <span class="mission-titre">
          <span lang="ja">四・三・二</span> Bilan
        </span>
      </header>
      <section class="carte recit-comparaison">
        <p class="surtitre">Tes trois tours</p>
        <Barres versions={versions} />
      </section>
      {bilan === 'attente' && (
        <section class="carte">
          <p class="points" aria-label="Claude lit tes trois versions">
            <i />
            <i />
            <i />
          </p>
        </section>
      )}
      {typeof bilan === 'string' && bilan !== 'attente' && (
        <section class="carte erreur">
          <p>{MESSAGE_ECHEC[bilan as Echec]}</p>
          <button class="secondaire" onClick={() => terminer(versions)}>
            Réessayer
          </button>
        </section>
      )}
      {b && (
        <>
          {b.progres && <p class="recit-progres">{b.progres}</p>}
          <section class="carte recit-naturel">
            <p class="surtitre">
              Ton histoire, dite naturellement
              <button class="oral-lien" onClick={() => parler(b.naturel, 'ami', 0.9)} aria-label="Écouter">
                ♪ Écouter
              </button>
            </p>
            <p lang="ja" class="recit-naturel-ja">
              {b.naturel}
            </p>
          </section>
          {b.phrases.length > 0 && (
            <section class="carte recit-phrases">
              <p class="surtitre">À reprendre</p>
              <ul>
                {b.phrases.map((p) => (
                  <li key={p.dit}>
                    <p lang="ja" class="dit">
                      {p.dit}
                    </p>
                    <p lang="ja" class="naturel">
                      <button class="oral-lien" onClick={() => parler(p.naturel, 'ami')} aria-label="Écouter">
                        ♪
                      </button>{' '}
                      {p.naturel}
                    </p>
                    {p.remarque && <p class="doux">{p.remarque}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {b.mots.length > 0 && (
            <section class="carte recit-mots">
              <p class="surtitre">Les mots qui t’ont manqué</p>
              <ul>
                {b.mots.map((m) => (
                  <li key={m.ja}>
                    <span lang="ja">{m.ja}</span>
                    <small lang="ja">{m.kana}</small>
                    <span class="doux">{m.fr}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {b.conseil && (
            <p class="recit-conseil">
              <span lang="ja">次</span> {b.conseil}
            </p>
          )}
        </>
      )}
      <div class="recit-pied">
        <button class="principal plein-large" onClick={onFin}>
          Terminer
        </button>
      </div>
    </main>
  );
}

function Horloge({ reste, total, actif }: { reste: number; total: number; actif: boolean }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  return (
    <div class={`recit-horloge${actif ? ' actif' : ''}${actif && reste <= 5 ? ' fin' : ''}`} aria-live="off">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle class="fond" cx="60" cy="60" r={r} />
        <circle class="reste" cx="60" cy="60" r={r} style={{ strokeDasharray: c, strokeDashoffset: c * (1 - reste / total) }} />
      </svg>
      <span class="recit-secondes">{reste}</span>
    </div>
  );
}

function Chiffres({ v, avant }: { v: Version; avant?: Version }) {
  const fleche = (a: number, b: number | undefined, mieux: 'plus' | 'moins') =>
    b === undefined || a === b ? '' : a > b === (mieux === 'plus') ? ' mieux' : ' moins';
  return (
    <dl class="recit-chiffres">
      <div class={fleche(v.debit, avant?.debit, 'plus')}>
        <dt>Vitesse</dt>
        <dd>
          {v.debit} <small>kana/min</small>
        </dd>
      </div>
      <div class={fleche(v.kana, avant?.kana, 'plus')}>
        <dt>Dit</dt>
        <dd>
          {v.kana} <small>kana</small>
        </dd>
      </div>
      <div class={fleche(v.francais, avant?.francais, 'moins')}>
        <dt>Français</dt>
        <dd>{pourcent(v.francais)}</dd>
      </div>
    </dl>
  );
}

function Barres({ versions }: { versions: Version[] }) {
  const max = Math.max(1, ...versions.map((v) => v.debit));
  return (
    <ul class="recit-barres">
      {versions.map((v, i) => (
        <li key={i}>
          <span class="recit-barre-nom">
            <span lang="ja">{TOURS_JA[i]}</span> {DUREES_RECIT[i]} s
          </span>
          <span class="recit-barre" style={{ '--part': v.debit / max }}>
            <i />
          </span>
          <span class="recit-barre-val">
            {v.debit}
            <small> kana/min</small>
          </span>
          <span class="recit-barre-meta doux">
            {v.kana} kana · {pourcent(v.francais)} de français{v.hesitations ? ` · ${v.hesitations} えっと` : ''}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Les récits passés : la vitesse du dernier tour, jour après jour. */
function Progres({ recits }: { recits: ReturnType<typeof lireRecits> }) {
  const derniers = recits.slice(-8);
  const max = Math.max(1, ...derniers.map((r) => r.versions[2]?.debit ?? 0));
  return (
    <section class="carte recit-historique">
      <p class="surtitre">Ta vitesse au 3e tour</p>
      <ol>
        {derniers.map((r) => (
          <li key={r.le} style={{ '--part': (r.versions[2]?.debit ?? 0) / max }} title={`${r.versions[2]?.debit ?? 0} kana/min`}>
            <i />
            <small>{new Date(r.le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'numeric' })}</small>
          </li>
        ))}
      </ol>
    </section>
  );
}
