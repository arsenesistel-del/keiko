// 箱庭 Le jardin tout seul : l'histoire là où il en est, et le jardin libre, où tout ce qu'il dit arrive.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  chapitreEnCours,
  chapitreOuvert,
  CHAPITRES,
  defiReussi,
  faitsDe,
  jardinFini,
  MONDE_LIBRE,
  serieJardin,
  type Defi,
  type ResultatDefi,
} from '../hakoniwa/defis';
import { JardinItem } from '../hakoniwa/jardin';
import { decrire, jouer, redire, type Monde } from '../hakoniwa/monde';
import { comprendre } from '../hakoniwa/phrase';
import { Toile, useJardin } from '../hakoniwa/scene';
import { chargerLecteur, lecteur } from '../lecture';
import { attendreMots, micro } from '../micro';
import { modePrefere } from '../mode';
import { retour } from '../route';
import { sonFaux, sonJuste } from '../sons';
import type { Donnees } from '../stockage';
import { IconeMicro, Onde } from './keiko';

export function JardinEcran({ donnees, onFait }: { donnees: Donnees; onFait: (rs: ResultatDefi[]) => void }) {
  const [serie, setSerie] = useState<Defi[] | null>(null);
  const [tour, setTour] = useState(0);
  const { cartes } = donnees;
  const ici = chapitreEnCours(cartes);
  const fini = jardinFini(cartes);
  const lancer = (defis: Defi[]) => {
    setTour(tour + 1);
    setSerie(defis);
  };
  return (
    <main class="page plein keiko jardin-page">
      <header class="barre">
        <button class="fermer" onClick={() => (serie ? setSerie(null) : retour())} aria-label={serie ? 'Revenir au jardin' : 'Arrêter'}>
          ✕
        </button>
        <span class="puce-lecon" lang="ja">
          {serie ? (CHAPITRES.find((c) => serie[0].id.startsWith(`${c.id}.`))?.ja ?? '箱庭') : '箱庭'}
        </span>
      </header>
      {serie ? (
        <JardinItem
          key={tour}
          defis={serie}
          mode={modePrefere()}
          suite="Revenir au jardin"
          onFait={(rs) => {
            onFait(rs);
            setSerie(null);
          }}
        />
      ) : (
        <>
          <Libre />
          <button class="principal plein-large jardin-suite" onClick={() => lancer(serieJardin(donnees, new Date(), tour + 1))}>
            {fini ? 'Cinq scènes neuves' : `Continuer : ${CHAPITRES[ici].nom.replace(/^./, (c) => c.toLowerCase())}`}
          </button>
          <ol class="jardin-chapitres">
            {CHAPITRES.map((c, i) => {
              const ouvert = chapitreOuvert(cartes, i);
              const n = faitsDe(cartes, c);
              return (
                <li key={c.id}>
                  <button
                    class={i === ici && !fini ? 'ici' : ''}
                    disabled={!ouvert}
                    onClick={() => lancer(n < c.defis.length ? c.defis.filter((x) => !defiReussi(cartes, x.id)) : c.defis)}
                  >
                    <b lang="ja">{c.ja}</b>
                    <span>{c.nom}</span>
                    <i class="jardin-graines" aria-label={`${n} scènes sur ${c.defis.length}`}>
                      {c.defis.map((x) => (
                        <i key={x.id} class={defiReussi(cartes, x.id) ? 'fleurie' : ''} />
                      ))}
                    </i>
                  </button>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </main>
  );
}

/** Tout ce qu'il dit arrive. Les règles posées avec ば ou たら restent vraies jusqu'à ce qu'il efface tout. */
function Libre() {
  const oral = modePrefere() === 'oral';
  const toile = useRef<HTMLCanvasElement>(null);
  const couche = useRef<HTMLDivElement>(null);
  const { etat, prise } = useJardin(toile, couche);
  const monde = useRef<Monde>(MONDE_LIBRE);
  const [regles, setRegles] = useState<string[]>([]);
  const [ecoute, setEcoute] = useState(false);
  const [texte, setTexte] = useState('');
  const [note, setNote] = useState<{ ton: string; fr: string } | null>(null);
  const occupe = useRef(false);
  const minute = useRef(0);
  const idees = useMemo(() => ['猫が魚を食べる', '雨が降れば、犬が踊る', 'タヌキに歌ってほしい'], []);

  useEffect(() => {
    chargerLecteur().catch(() => {});
    return () => {
      clearTimeout(minute.current);
      micro.arreter();
    };
  }, []);
  useEffect(() => {
    if (etat === 'prete') prise.current!.jardin.poser(monde.current);
  }, [etat]);

  async function faire(dit: string) {
    const p = prise.current;
    if (!p || occupe.current || !dit.trim()) return;
    occupe.current = true;
    clearTimeout(minute.current);
    if (oral) micro.couper();
    setEcoute(false);
    setTexte(dit);
    p.bulles.demander(null, null);
    const c = comprendre(dit, lecteur() ?? undefined);
    const s = c.ok ? jouer(monde.current, c.phrase) : null;
    const souci = c.ok ? s!.souci : c.souci;
    if (souci || !c.ok || !s) {
      sonFaux();
      p.bulles.demander('kitsune', souci!.ja);
      setNote({ ton: 'souci', fr: souci!.fr });
    } else {
      sonJuste();
      setNote({ ton: 'bien', fr: redire(c.phrase).replace(/^./, (x) => x.toUpperCase()) });
      if (c.phrase.genre === 'regle') {
        // Pour l'épreuve, le ciel repart d'avant la condition.
        setRegles(s.monde.regles.map((r) => `${decrire(r.cond)} → ${r.actes.map(decrire).join(', ')}`));
      }
      await p.jardin.jouer(s.evs);
      monde.current = s.monde;
      if (prise.current === p) p.jardin.poser(s.monde);
    }
    occupe.current = false;
  }

  function parle() {
    prise.current?.bulles.demander(null, null);
    setTexte('');
    setNote(null);
    setEcoute(true);
    attendreMots(['キツネ', '猫', '犬', 'タヌキ', '鳥']);
    micro.relancer();
    let base = '';
    micro.armer(function entendre(e) {
      const dit = base + e.fin + e.inter;
      setTexte(dit);
      clearTimeout(minute.current);
      // Une phrase complète, puis un silence : elle arrive.
      if (e.pose && comprendre(dit, lecteur() ?? undefined).ok) minute.current = window.setTimeout(() => faire(dit), 900);
      if (e.pose) {
        base += e.fin;
        micro.armer(entendre);
      }
    });
  }

  if (etat === 'impossible') return <p class="doux">Ce navigateur ne peut pas afficher la 3D du jardin.</p>;
  return (
    <section class="jardin jardin-libre">
      <Toile toile={toile} couche={couche} prise={prise} charge={etat === 'charge'} />
      <div class="jardin-bas">
        {note && (
          <div class={`jardin-message ton-${note.ton}`} role="status">
            <p>{note.fr}</p>
          </div>
        )}
        {oral ? (
          ecoute ? (
            <>
              <p class={`jardin-entendu${texte ? '' : ' vide'}`} lang="ja">
                {texte || (
                  <>
                    <Onde parle /> <span lang="fr">Parle, le jardin écoute</span>
                  </>
                )}
              </p>
              <div class="jardin-boutons">
                <button class="secondaire" onClick={parle} disabled={!texte}>
                  Effacer
                </button>
                <button class="principal" onClick={() => faire(texte)} disabled={!texte}>
                  C’est dit
                </button>
              </div>
            </>
          ) : (
            <button class="secondaire plein-large" disabled={etat !== 'prete'} onClick={parle}>
              <IconeMicro /> Dis ce que tu veux voir arriver
            </button>
          )
        ) : (
          <form
            class="jardin-clavier"
            onSubmit={(e) => {
              e.preventDefault();
              void faire(texte);
            }}
          >
            <input
              class="champ"
              lang="ja"
              value={texte}
              placeholder={idees[0]}
              autocomplete="off"
              onInput={(e) => setTexte((e.target as HTMLInputElement).value)}
            />
            <button class="secondaire" disabled={!texte.trim()}>
              C’est dit
            </button>
          </form>
        )}
        {!note && !ecoute && (
          <p class="doux jardin-idees">
            Par exemple
            {idees.map((i) => (
              <b key={i} lang="ja">
                {i}
              </b>
            ))}
          </p>
        )}
        {regles.length > 0 && (
          <ul class="jardin-regles">
            {regles.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        )}
        {(regles.length > 0 || note?.ton === 'bien') && (
          <p class="petites-actions">
            <button
              onClick={() => {
                monde.current = MONDE_LIBRE;
                setRegles([]);
                setNote(null);
                setTexte('');
                prise.current?.bulles.demander(null, null);
                prise.current?.jardin.poser(MONDE_LIBRE);
              }}
            >
              Remettre le jardin comme avant
            </button>
          </p>
        )}
      </div>
    </section>
  );
}
