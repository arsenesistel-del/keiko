// 箱庭 Le jardin tout seul : la parole libre, où tout ce qu'il dit arrive ; la suite des scènes ;
// de petites histoires à dénouer ; et le carnet de tout ce qu'il a fait arriver.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { cleDecouverte, DECOUVERTES, decouverte, decouvrir, trouvees, type Decouverte } from '../hakoniwa/decouvertes';
import {
  chapitreEnCours,
  chapitreFini,
  chapitreOuvert,
  CHAPITRES,
  defiReussi,
  faitsDe,
  jardinFini,
  jardinPousse,
  MONDE_LIBRE,
  quiParle,
  rate,
  serieJardin,
  type Defi,
  type ResultatDefi,
} from '../hakoniwa/defis';
import { HistoireItem } from '../hakoniwa/histoire';
import { cleHistoire, histoireFinie, histoireOuverte, HISTOIRES } from '../hakoniwa/histoires';
import { JardinItem } from '../hakoniwa/jardin';
import { decrire, jouer, redire, type Monde } from '../hakoniwa/monde';
import { Parole } from '../hakoniwa/parole';
import { comprendre } from '../hakoniwa/phrase';
import { POUSSES } from '../hakoniwa/pousses';
import { Toile, useJardin } from '../hakoniwa/scene';
import { chargerLecteur, lecteur } from '../lecture';
import { modePrefere } from '../mode';
import { retour } from '../route';
import { sonFaux, sonJuste, sonSceau } from '../sons';
import type { EtatCarte } from '../srs';
import type { Donnees } from '../stockage';
import { Ja } from '../ui/ja';

type Vue = { v: 'jardin' } | { v: 'serie'; defis: Defi[]; n: number } | { v: 'histoires' } | { v: 'histoire'; i: number } | { v: 'carnet' };

export function JardinEcran({
  donnees,
  onFait,
  onTrouve,
}: {
  donnees: Donnees;
  onFait: (rs: ResultatDefi[]) => void;
  /** Une histoire finie, une découverte : ses clés, à garder. */
  onTrouve: (cles: string[]) => void;
}) {
  const [vue, setVue] = useState<Vue>({ v: 'jardin' });
  const [tour, setTour] = useState(0);
  const { cartes } = donnees;
  const ici = chapitreEnCours(cartes);
  const fini = jardinFini(cartes);
  const lancer = (defis: Defi[]) => {
    setTour(tour + 1);
    setVue({ v: 'serie', defis, n: tour + 1 });
  };
  const aller = (v: Vue) => {
    setVue(v);
    scrollTo(0, 0);
  };
  const faites = HISTOIRES.filter((h) => histoireFinie(cartes, h.id)).length;
  const prochaine = HISTOIRES.find((h) => !histoireFinie(cartes, h.id));
  const titre =
    vue.v === 'serie'
      ? (CHAPITRES.find((c) => vue.defis[0].id.startsWith(`${c.id}.`))?.ja ?? '箱庭')
      : vue.v === 'histoire'
        ? HISTOIRES[vue.i].ja
        : { jardin: '箱庭', histoires: '物語[ものがたり]', carnet: '発見帳[はっけんちょう]' }[vue.v];
  return (
    <main class="page plein keiko jardin-page">
      <header class="barre">
        <button
          class="fermer"
          onClick={() => (vue.v === 'jardin' ? retour() : aller(vue.v === 'histoire' ? { v: 'histoires' } : { v: 'jardin' }))}
          aria-label={vue.v === 'jardin' ? 'Arrêter' : 'Revenir'}
        >
          ✕
        </button>
        <span class="puce-lecon">{titre.replace(/\[[^\]]*\]/g, '')}</span>
      </header>
      {vue.v === 'serie' ? (
        <JardinItem
          key={vue.n}
          defis={vue.defis}
          mode={modePrefere()}
          cartes={cartes}
          suite="Revenir au jardin"
          onFait={(rs) => {
            onFait(rs);
            aller({ v: 'jardin' });
          }}
        />
      ) : vue.v === 'histoire' ? (
        <HistoireItem
          key={vue.i}
          histoire={HISTOIRES[vue.i]}
          oral={modePrefere() === 'oral'}
          cartes={cartes}
          suivante={HISTOIRES[vue.i + 1]?.nom}
          onFinie={() => onTrouve([cleHistoire(HISTOIRES[vue.i].id)])}
          onSuivante={() => aller({ v: 'histoire', i: vue.i + 1 })}
          onSortir={() => aller({ v: 'jardin' })}
        />
      ) : vue.v === 'histoires' ? (
        <Histoires cartes={cartes} onChoisir={(i) => aller({ v: 'histoire', i })} />
      ) : vue.v === 'carnet' ? (
        <Carnet cartes={cartes} />
      ) : (
        <>
          <Libre cartes={cartes} onTrouve={(xs) => onTrouve(xs.map((x) => cleDecouverte(x.id)))} />
          <button class="principal plein-large jardin-suite" onClick={() => lancer(serieJardin(donnees, new Date(), tour + 1))}>
            {fini ? 'Cinq scènes neuves' : `Continuer : ${CHAPITRES[ici].nom.replace(/^./, (c) => c.toLowerCase())}`}
          </button>
          <div class="jardin-portes">
            <button onClick={() => aller({ v: 'histoires' })}>
              <b lang="ja">物語</b>
              <span>{prochaine ? prochaine.nom : 'Toutes les histoires'}</span>
              <small>
                {faites} histoire{faites > 1 ? 's' : ''} sur {HISTOIRES.length}
              </small>
            </button>
            <button onClick={() => aller({ v: 'carnet' })}>
              <b lang="ja">発見帳</b>
              <span>Ce que tu as fait arriver</span>
              <small>
                {trouvees(cartes).length} découverte{trouvees(cartes).length > 1 ? 's' : ''} sur {DECOUVERTES.length}
              </small>
            </button>
          </div>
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
                    <span>{chapitreFini(cartes, c.id) ? POUSSES[c.id].fr : c.nom}</span>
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

function Histoires({ cartes, onChoisir }: { cartes: Record<string, EtatCarte>; onChoisir: (i: number) => void }) {
  const ici = HISTOIRES.findIndex((h) => !histoireFinie(cartes, h.id));
  return (
    <section class="jardin-liste">
      <h2>De petites histoires</h2>
      <p class="doux">Quelqu’un a un souci. Trouve quoi dire pour l’aider : toutes les façons comptent, seule la fin importe.</p>
      <ol class="jardin-chapitres">
        {HISTOIRES.map((h, i) => {
          const finie = histoireFinie(cartes, h.id);
          return (
            <li key={h.id}>
              <button class={i === ici ? 'ici' : ''} disabled={!histoireOuverte(cartes, i)} onClick={() => onChoisir(i)}>
                <b>
                  <Ja>{h.ja}</Ja>
                </b>
                <span>{h.nom}</span>
                <i class="jardin-graines" aria-label={finie ? 'finie' : 'à jouer'}>
                  <i class={finie ? 'fleurie' : ''} />
                </i>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Carnet({ cartes }: { cartes: Record<string, EtatCarte> }) {
  const n = trouvees(cartes).length;
  return (
    <section class="jardin-liste">
      <h2>
        {n} découverte{n > 1 ? 's' : ''} sur {DECOUVERTES.length}
      </h2>
      <p class="doux">Parle librement au jardin : ce que tu fais arriver pour la première fois s’inscrit ici.</p>
      <ul class="jardin-carnet">
        {DECOUVERTES.map((x) => {
          const vue = decouverte(cartes, x.id);
          return (
            <li key={x.id} class={vue ? 'vue' : ''}>
              <b>{vue ? <Ja>{x.ja}</Ja> : '？'}</b>
              <span>{vue ? x.fr : x.piste}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const IDEES = [
  ['猫が魚を食べる', '雨が降れば、犬が踊る', 'タヌキに歌ってほしい'],
  ['ウサギ、来て', '犬に太鼓を叩いてほしい', '花火を上げて'],
  ['タヌキが猫に化ける', '月が出る', '鳥は飛べる'],
  ['猫、温泉に入って', '雪が降ったら、犬が笑う', 'お茶を入れて'],
];

/** Tout ce qu'il dit arrive. Les règles posées avec ば ou たら restent vraies jusqu'à ce qu'il efface tout. */
function Libre({ cartes, onTrouve }: { cartes: Record<string, EtatCarte>; onTrouve: (xs: Decouverte[]) => void }) {
  const oral = modePrefere() === 'oral';
  const toile = useRef<HTMLCanvasElement>(null);
  const couche = useRef<HTMLDivElement>(null);
  const { etat, prise } = useJardin(
    toile,
    couche,
    useMemo(() => jardinPousse(cartes), []),
  );
  const monde = useRef<Monde>(MONDE_LIBRE);
  const [regles, setRegles] = useState<string[]>([]);
  const [note, setNote] = useState<{ ton: string; dit?: string; fr: string } | null>(null);
  const [neuves, setNeuves] = useState<Decouverte[]>([]);
  const [libre, setLibre] = useState(true);
  const occupe = useRef(false);
  const idees = useMemo(() => IDEES[Math.floor(Date.now() / 86400_000) % IDEES.length], []);

  useEffect(() => {
    chargerLecteur().catch(() => {});
  }, []);
  useEffect(() => {
    if (etat !== 'prete') return;
    prise.current!.jardin.poser(monde.current);
  }, [etat]);

  async function faire(dit: string) {
    const p = prise.current;
    if (!p || occupe.current) return;
    occupe.current = true;
    setLibre(false);
    setNeuves([]);
    p.bulles.demander(null, null);
    const c = comprendre(dit, lecteur() ?? undefined);
    const avant = monde.current;
    const s = c.ok ? jouer(avant, c.phrase) : null;
    const souci = c.ok ? s!.souci : c.souci;
    const trouve = c.ok && s ? decouvrir(cartes, { avant, apres: souci ? avant : s.monde, evs: s.evs, p: c.phrase }) : [];
    if (souci || !c.ok || !s) {
      sonFaux();
      setNote({ ton: 'souci', dit, fr: souci!.fr });
      const evs = s ? rate(s) : [];
      if (evs.length) {
        await p.jardin.jouer(evs);
        if (prise.current === p) p.jardin.accorder(avant);
      }
      if (prise.current === p) p.bulles.demander(quiParle(evs, souci!.ja), souci!.ja);
    } else {
      sonJuste();
      setNote({ ton: 'bien', dit, fr: c.phrase.note ?? redire(c.phrase).replace(/^./, (x) => x.toUpperCase()) });
      // Pour l'épreuve, le ciel repart d'avant la condition.
      if (c.phrase.genre === 'regle') setRegles(s.monde.regles.map((r) => `${decrire(r.cond)} → ${r.actes.map(decrire).join(', ')}`));
      await p.jardin.jouer(s.evs);
      monde.current = s.monde;
      if (prise.current === p) p.jardin.accorder(s.monde);
    }
    if (trouve.length && prise.current === p) {
      setNeuves(trouve);
      sonSceau();
      onTrouve(trouve);
    }
    occupe.current = false;
    setLibre(true);
  }

  if (etat === 'impossible') return <p class="doux">Ce navigateur ne peut pas afficher la 3D du jardin.</p>;
  return (
    <section class="jardin jardin-libre">
      <Toile toile={toile} couche={couche} prise={prise} charge={etat === 'charge'} />
      <div class="jardin-bas">
        {neuves.length > 0 && (
          <p class="jardin-pousse" role="status">
            <small>Une découverte</small>
            {neuves.map((x) => (
              <b key={x.id}>
                <Ja>{x.ja}</Ja>
              </b>
            ))}
            <span>{neuves.map((x) => x.fr).join(', ')}</span>
          </p>
        )}
        {note && (
          <div class={`jardin-message ton-${note.ton}`} role="status">
            {note.dit && <small lang="ja">{note.dit}</small>}
            <p>{note.fr}</p>
          </div>
        )}
        <Parole
          oral={oral}
          pret={etat === 'prete' && libre}
          invite="Dis ce que tu veux voir arriver"
          exemple={idees[0]}
          onDebut={() => {
            prise.current?.bulles.demander(null, null);
            setNote(null);
            setNeuves([]);
          }}
          onDit={faire}
        />
        {note?.ton !== 'bien' && libre && regles.length === 0 && (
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
          <ul class="jardin-regles" aria-label="Les règles de ce monde">
            {regles.map((r) => (
              <li key={r}>{r.replace(/^./, (c) => c.toUpperCase())}</li>
            ))}
          </ul>
        )}
        {(regles.length > 0 || note?.ton === 'bien') && libre && (
          <p class="petites-actions">
            <button
              onClick={() => {
                monde.current = MONDE_LIBRE;
                setRegles([]);
                setNote(null);
                setNeuves([]);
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
