// 物語 Une petite histoire, jouée en entier : quelqu'un dit son souci, il parle, le monde change et
// garde tout. Il n'y a pas de bonne phrase, seulement une fin à atteindre.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { chargerLecteur, lecteur } from '../lecture';
import { sonFaux, sonJuste, sonSceau, vibrer } from '../sons';
import type { EtatCarte } from '../srs';
import { Ja } from '../ui/ja';
import { parler, taire } from '../voix';
import { jardinPousse, quiParle, rate } from './defis';
import { situationDe, type Histoire } from './histoires';
import { NOM, type Id } from './lexique';
import { jouer, redire, type Monde } from './monde';
import { Parole } from './parole';
import { comprendre } from './phrase';
import { Toile, useJardin } from './scene';
import './jardin.css';

const ETRES_DE = (m: Monde) => (Object.keys(m.la) as Id[]).filter((i) => NOM.get(i)?.genre === 'etre');
const nu = (s: string) => s.replace(/\[[^\]]*\]/g, '');

export function HistoireItem({
  histoire: h,
  oral,
  cartes,
  suivante,
  onFinie,
  onSuivante,
  onSortir,
}: {
  histoire: Histoire;
  oral: boolean;
  cartes: Record<string, EtatCarte>;
  /** Le nom de l'histoire d'après, s'il y en a une. */
  suivante?: string;
  onFinie: () => void;
  onSuivante: () => void;
  onSortir: () => void;
}) {
  const toile = useRef<HTMLCanvasElement>(null);
  const couche = useRef<HTMLDivElement>(null);
  const { etat, prise } = useJardin(
    toile,
    couche,
    useMemo(() => jardinPousse(cartes), []),
  );
  const monde = useRef<Monde>(h.monde);
  const [s, setS] = useState(() => situationDe(h, h.monde));
  /** 0 rien, 1 la traduction, 2 la piste, 3 une phrase qui marche. */
  const [aide, setAide] = useState(0);
  const [note, setNote] = useState<{ ton: string; dit?: string; fr: string } | null>(null);
  const [pret, setPret] = useState(false);
  const [auto, setAuto] = useState(0);
  const [finie, setFinie] = useState(false);

  useEffect(() => {
    chargerLecteur().catch(() => {});
    return taire;
  }, []);
  useEffect(() => {
    if (etat !== 'prete') return;
    prise.current!.jardin.poser(h.monde);
    void raconter(situationDe(h, h.monde));
  }, [etat]);

  /** Il dit ce qui ne va pas, puis c'est à lui de parler. */
  async function raconter(x: Histoire['situations'][number]) {
    const p = prise.current;
    if (!p) return;
    p.bulles.demander(x.qui, nu(x.ja));
    if (oral) await parler(nu(x.ja), 'ami').catch(() => {});
    if (prise.current !== p) return;
    p.bulles.nommer(ETRES_DE(monde.current));
    setPret(true);
    setAuto((n) => n + 1);
  }

  async function dire(dit: string) {
    const p = prise.current;
    if (!p) return;
    setPret(false);
    taire();
    p.bulles.demander(null, null);
    p.bulles.nommer([]);
    const c = comprendre(dit, lecteur() ?? undefined);
    const r = c.ok ? jouer(monde.current, c.phrase) : null;
    const souci = c.ok ? r!.souci : c.souci;
    if (souci || !c.ok || !r) {
      sonFaux();
      setNote({ ton: 'souci', dit, fr: souci!.fr });
      const evs = r ? rate(r) : [];
      if (evs.length) {
        await p.jardin.jouer(evs);
        if (prise.current !== p) return;
        p.jardin.accorder(monde.current);
      }
      // Chaque essai manqué ouvre l'aide d'un cran.
      setAide((n) => Math.min(3, n + 1));
      p.bulles.demander(quiParle(evs, souci!.ja), souci!.ja);
      setPret(true);
      setAuto((n) => n + 1);
      return;
    }
    sonJuste();
    setNote({ ton: 'bien', dit, fr: `${redire(c.phrase).replace(/^./, (x) => x.toUpperCase())}.` });
    await p.jardin.jouer(r.evs);
    if (prise.current !== p) return;
    monde.current = r.monde;
    p.jardin.accorder(r.monde);
    if (h.fini(r.monde)) return finir();
    const avant = s;
    const x = situationDe(h, r.monde);
    setS(x);
    if (x !== avant) setAide(0);
    await raconter(x);
  }

  async function finir() {
    const p = prise.current!;
    setFinie(true);
    setNote(null);
    onFinie();
    sonSceau();
    vibrer(20);
    p.bulles.demander(h.merci.qui, nu(h.merci.ja));
    void p.jardin.feter();
    if (oral) await parler(nu(h.merci.ja), 'ami').catch(() => {});
  }
  function recommencer() {
    taire();
    monde.current = h.monde;
    setNote(null);
    setAide(0);
    setPret(false);
    prise.current?.jardin.poser(h.monde);
    const x = situationDe(h, h.monde);
    setS(x);
    void raconter(x);
  }

  if (etat === 'impossible') return <p class="doux">Ce navigateur ne peut pas afficher la 3D du jardin.</p>;
  const voix = finie ? h.merci : s;
  return (
    <section class="jardin jardin-histoire">
      <Toile toile={toile} couche={couche} prise={prise} charge={etat === 'charge'} />
      <div class="jardin-bas">
        <div class={`jardin-replique${note?.ton === 'souci' && !aide ? ' efface' : ''}`} key={voix.ja}>
          <small>{NOM.get(voix.qui)!.fr.replace(/^(l’)?./, (c) => c.toUpperCase())}</small>
          <p>
            <Ja>{voix.ja}</Ja>
          </p>
          {(finie || aide >= 1) && <p class="doux">{voix.fr}</p>}
        </div>
        {finie ? (
          <>
            <button class="principal plein-large" autoFocus onClick={suivante ? onSuivante : onSortir}>
              {suivante ? `La suite : ${suivante.replace(/^./, (c) => c.toLowerCase())}` : 'Revenir au jardin'}
            </button>
            {suivante && (
              <p class="petites-actions">
                <button onClick={onSortir}>Revenir au jardin</button>
              </p>
            )}
          </>
        ) : (
          <>
            {aide >= 2 && <p class="jardin-piste">{s.piste}</p>}
            {aide >= 3 && (
              <p class="jardin-modele">
                <Ja>{s.modele}</Ja>
                <small>Une façon de faire parmi d’autres.</small>
              </p>
            )}
            {note && (
              <div class={`jardin-message ton-${note.ton}`} role="status">
                {note.dit && <small lang="ja">{note.dit}</small>}
                <p>{note.fr}</p>
              </div>
            )}
            <Parole oral={oral} pret={pret} auto={auto} invite="Parle au jardin" exemple="Que faut-il dire ?" onDit={dire} />
            <p class="petites-actions">
              <button onClick={() => parler(nu(s.ja), 'ami')}>Réécouter</button>
              {aide < 3 && (
                <button
                  onClick={() => {
                    setAide(aide + 1);
                    if (aide === 2) parler(nu(s.modele), 'ami').catch(() => {});
                  }}
                >
                  {['Traduire', 'Une piste', 'Une phrase'][aide]}
                </button>
              )}
              <button onClick={recommencer}>Recommencer</button>
            </p>
          </>
        )}
      </div>
    </section>
  );
}
