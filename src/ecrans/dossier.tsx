// 準備 Le dossier du cours : ses cinq étapes, une étape à l'oral, et la feuille de poche à garder
// ouverte pendant le cours. Une seule chose à l'écran à la fois ; rien ne part sans « Envoyer ».

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { EXERCICES_SECOURS, passeAuFrancais } from '../aisance';
import {
  articleLu,
  avanceeVide,
  carteDe,
  composerEtape,
  dossierDuMoment,
  DOSSIERS,
  exerciceDe,
  joursAvant,
  lireAppui,
  modele,
  prochaineEtape,
  suiviDuDossier,
  type ADire,
  type AvanceeDossier,
  type CarteIdee,
  type CarteQuestion,
  type CarteRegle,
  type Dossier,
  type Etape,
  type Tour,
} from '../dossier';
import { signaler } from '../familier/familier';
import { corrigerJournal, iaActive, juger, MESSAGE_ECHEC, type CorrectionJournal, type Echec } from '../ia';
import { jugerDit, jugerDitSouple } from '../kata/juge';
import { speechsPasses } from '../kumite';
import { chargerLecteur, lecteur } from '../lecture';
import { attendreMots, micro, microDisponible, type Entendu } from '../micro';
import { modePrefere, retenirMode } from '../mode';
import { aller } from '../route';
import { sonFaux, sonJuste, sonSceau } from '../sons';
import type { Canal } from '../srs';
import { sauverFautes, sauverRiho, type Donnees, type Faute } from '../stockage';
import { ChampAuto } from '../ui/champ';
import { CorrectionVue, fautesDe } from '../ui/correction';
import { TexteJa, useFurigana } from '../ui/furigana';
import { Sceau } from '../ui/ornements';
import { parler, taire } from '../voix';
import { BoutonsMicro, Onde } from './keiko';

interface Props {
  etape?: string;
  donnees: Donnees;
  setDonnees: (f: (d: Donnees | null) => Donnees | null) => void;
  onFin: () => void;
}

export function DossierEcran({ etape, donnees, setDonnees, onFin }: Props) {
  // Après la semaine du cours, le dossier reste lisible tant que l'article est gardé.
  const d = dossierDuMoment(new Date()) ?? [...DOSSIERS].reverse().find((x) => suiviDuDossier(donnees.riho, x));
  const suivi = d && suiviDuDossier(donnees.riho, d);
  const avancee = suivi?.dossier ?? avanceeVide();

  const changer = (f: (a: AvanceeDossier) => AvanceeDossier) =>
    setDonnees((x) => {
      const s = x && d && suiviDuDossier(x.riho, d);
      if (!x || !s) return x;
      const riho = x.riho.map((y) => (y === s ? { ...y, dossier: f(y.dossier ?? avanceeVide()) } : y));
      sauverRiho(riho);
      return { ...x, riho };
    });
  const ajouterFautes = (fs: Faute[]) => {
    if (!fs.length) return;
    setDonnees((x) => {
      if (!x) return x;
      const fautes = [...x.fautes, ...fs];
      sauverFautes(fautes);
      return { ...x, fautes };
    });
  };

  if (!d || !suivi)
    return (
      <main class="page plein dossier">
        <Tete onFin={onFin} titre="Le dossier du cours" />
        <section class="carte">
          <p>Pas de dossier cette semaine. L’article de Riho se prépare dans « L’article de la semaine ».</p>
          <button class="secondaire" onClick={() => aller({ nom: 'article' }, true)}>
            Ouvrir l’article
          </button>
        </section>
      </main>
    );
  if (etape === 'feuille') return <Feuille d={d} avancee={avancee} donnees={donnees} onFin={onFin} />;
  const e = d.etapes.find((x) => x.id === etape);
  if (e) return <Joueur key={e.id} d={d} e={e} avancee={avancee} changer={changer} ajouterFautes={ajouterFautes} onFin={onFin} />;
  return <Sommaire d={d} avancee={avancee} onFin={onFin} />;
}

function Tete({ onFin, titre, children }: { onFin: () => void; titre: string; children?: preact.ComponentChildren }) {
  return (
    <header class="barre">
      <button class="fermer" onClick={onFin} aria-label="Fermer">
        ✕
      </button>
      <span class="mission-titre">{titre}</span>
      {children ?? <span />}
    </header>
  );
}

function Ecouter({ texte, role = 'riho' }: { texte: string; role?: 'riho' | 'ami' }) {
  return (
    <button type="button" class="voix" onClick={() => parler(texte, role)} aria-label="Écouter">
      ♪
    </button>
  );
}

export const quand = (j: number) =>
  j < 0 ? 'Cours passé' : j === 0 ? 'Le cours est aujourd’hui' : j === 1 ? 'Le cours est demain' : `Cours dans ${j} jours`;

/* ——— Les cinq étapes ——— */

function Sommaire({ d, avancee, onFin }: { d: Dossier; avancee: AvanceeDossier; onFin: () => void }) {
  const suivante = prochaineEtape(d, avancee);
  const lu = articleLu(avancee);
  const lire = () => aller({ nom: 'article', onglet: 'lire' });
  return (
    <main class="page plein dossier dossier-sommaire">
      <Tete onFin={onFin} titre="Le dossier du cours" />
      <header class="dossier-titre" data-sol>
        <p class="surtitre">{quand(joursAvant(d, new Date()))}</p>
        <h1 lang="ja">{d.titre}</h1>
        <p class="doux">{d.titre_fr}. L’article d’abord, puis cinq étapes, une ou deux par jour. Tout se dit à voix haute.</p>
      </header>
      <ol class="dossier-etapes">
        <li class={lu ? 'faite' : 'ici'}>
          <button onClick={lire}>
            <span class="dossier-num" lang="ja" aria-hidden="true">
              {lu ? '✓' : '読'}
            </span>
            <span class="dossier-etape-texte">
              <b>
                Lire l’article <span lang="ja">読む</span>
              </b>
              <small>Le texte de Riho, lu aussi par une voix de femme.</small>
            </span>
            <small class="dossier-minutes">{lu ? 'lu' : ''}</small>
          </button>
        </li>
        {d.etapes.map((e, i) => {
          const faite = !!avancee.faites[e.id];
          return (
            <li key={e.id} class={faite ? 'faite' : lu && e === suivante ? 'ici' : ''}>
              <button onClick={() => aller({ nom: 'dossier', etape: e.id })}>
                <span class="dossier-num" aria-hidden="true">
                  {faite ? '✓' : i + 1}
                </span>
                <span class="dossier-etape-texte">
                  <b>
                    {e.nom} <span lang="ja">{e.ja}</span>
                  </b>
                  <small>{e.dit}</small>
                </span>
                <small class="dossier-minutes">{faite ? 'faite' : `${e.minutes} min`}</small>
              </button>
            </li>
          );
        })}
      </ol>
      <button class="secondaire dossier-poche" onClick={() => aller({ nom: 'dossier', etape: 'feuille' })}>
        <span lang="ja">懐</span> Feuille de poche
      </button>
      <div class="dossier-pied">
        <button
          class="lancer"
          onClick={() => (!lu ? lire() : aller(suivante ? { nom: 'dossier', etape: suivante.id } : { nom: 'kumite', riho: true }))}
        >
          <span lang="ja">{!lu ? '読む' : suivante ? suivante.ja : '稽古前'}</span>
          <small>
            {!lu ? 'Lire l’article d’abord' : suivante ? `Étape ${d.etapes.indexOf(suivante) + 1} : ${suivante.nom}` : 'Répéter avec Riho'}
          </small>
        </button>
      </div>
    </main>
  );
}

/* ——— Une étape ——— */

const CLE_POSITION = 'keiko.dossier.position';
interface Position {
  etape: string;
  file: string[];
  i: number;
  ratees: number;
}
/** Une étape laissée en route reprend à la même carte. */
function lirePosition(cle: string): Position | null {
  try {
    const p = JSON.parse(localStorage.getItem(CLE_POSITION) ?? 'null') as Position | null;
    return p && p.etape === cle && p.i < p.file.length ? p : null;
  } catch {
    return null;
  }
}

function Joueur({
  d,
  e,
  avancee,
  changer,
  ajouterFautes,
  onFin,
}: {
  d: Dossier;
  e: Etape;
  avancee: AvanceeDossier;
  changer: (f: (a: AvanceeDossier) => AvanceeDossier) => void;
  ajouterFautes: (f: Faute[]) => void;
  onFin: () => void;
}) {
  const cle = `${d.id}.${e.id}`;
  const [{ file, i, ratees }, setPos] = useState<Position>(
    () => lirePosition(cle) ?? { etape: cle, file: composerEtape(d, e, avancee), i: 0, ratees: 0 },
  );
  const [mode, setMode] = useState<Canal>(modePrefere);
  const premieres = new Set(e.cartes.map((c) => c.id));

  useEffect(() => {
    chargerLecteur().catch(() => {});
    if (mode === 'oral') micro.demarrer();
    return () => {
      micro.desarmer();
      micro.couper();
      taire();
    };
  }, []);

  function suivante(ok: boolean) {
    const id = file[i];
    const c = carteDe(d, id)!;
    const dejaVue = file.slice(0, i).includes(id);
    if (c.t === 'dire') changer((a) => ({ ...a, cartes: { ...a.cartes, [id]: { le: new Date().toISOString(), su: ok } } }));
    // Une phrase ratée revient une fois à la fin de l'étape.
    const suite = c.t === 'dire' && !ok && !dejaVue ? [...file, id] : file;
    const p = { etape: cle, file: suite, i: i + 1, ratees: ratees + (c.t === 'dire' && !ok && !dejaVue ? 1 : 0) };
    if (p.i >= suite.length) {
      localStorage.removeItem(CLE_POSITION);
      changer((a) => ({ ...a, faites: { ...a.faites, [e.id]: new Date().toISOString() } }));
      sonSceau();
      signaler('palier');
    } else localStorage.setItem(CLE_POSITION, JSON.stringify(p));
    setPos(p);
    window.scrollTo(0, 0);
  }

  if (i >= file.length) return <FinEtape d={d} e={e} avancee={avancee} ratees={ratees} onFin={onFin} />;

  const id = file[i];
  const c = carteDe(d, id)!;
  const revient = file.slice(0, i).includes(id);
  return (
    <main class="page plein dossier dossier-joueur">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Quitter l’étape">
          ✕
        </button>
        <span class="dossier-avance" role="progressbar" aria-valuemin={0} aria-valuemax={file.length} aria-valuenow={i}>
          <i style={{ width: `${(i / file.length) * 100}%` }} />
        </span>
        <button
          class="bascule-mode"
          disabled={!microDisponible()}
          onClick={() => {
            const m = mode === 'oral' ? 'ecrit' : 'oral';
            micro.couper();
            retenirMode(m);
            setMode(m);
          }}
          aria-label={mode === 'oral' ? 'Passer au clavier' : 'Passer au micro'}
        >
          <span lang="ja">{mode === 'oral' ? '書' : '話'}</span>
        </button>
      </header>
      {c.t === 'dire' && (
        <Dire
          key={`${id}.${i}`}
          titre={revient || !premieres.has(id) ? 'On la reprend' : 'Dis-le en japonais'}
          d={d}
          id={id}
          p={c}
          note={c.note}
          mode={mode}
          ajouterFautes={ajouterFautes}
          onSuite={suivante}
        />
      )}
      {c.t === 'regle' && <Regle key={id} c={c} onSuite={() => suivante(true)} />}
      {c.t === 'idee' && <Idee key={id} d={d} c={c} mode={mode} ajouterFautes={ajouterFautes} onSuite={() => suivante(true)} />}
      {c.t === 'question' && (
        <Question
          key={id}
          c={c}
          mode={mode}
          onSuite={() => suivante(true)}
          onCorrige={(r) => {
            ajouterFautes(fautesDe(r, 'riho'));
            changer((a) => ({ ...a, reponses: { ...a.reponses, [id]: { le: new Date().toISOString(), ja: r.version_naturelle } } }));
          }}
        />
      )}
    </main>
  );
}

/* ——— Parler ——— */

/** L'écoute d'une carte : Parler, puis Annuler ou Envoyer. */
function useParole(attendus: string[]) {
  const [parle, setParle] = useState(false);
  const [entendu, setEntendu] = useState('');
  const dernier = useRef<Entendu | null>(null);
  useEffect(() => () => micro.couper(), []);
  const couper = () => {
    micro.couper();
    setParle(false);
    signaler('ecoute-fin');
  };
  return {
    parle,
    entendu,
    commencer() {
      taire();
      attendreMots(attendus);
      micro.relancer();
      dernier.current = null;
      setEntendu('');
      setParle(true);
      signaler('ecoute');
      micro.armer((e) => {
        dernier.current = e;
        setEntendu(e.fin + e.inter);
      });
    },
    annuler() {
      couper();
      dernier.current = null;
      setEntendu('');
    },
    /** Ce qui a été dit, et ses variantes. */
    envoyer(): string[] {
      const e = dernier.current;
      couper();
      return e && (e.fin + e.inter).trim() ? e.cands : [];
    },
  };
}

function Appuis({ appui }: { appui: string[] }) {
  return (
    <ul class="dossier-appuis">
      {appui.map((s) => {
        const a = lireAppui(s);
        return (
          <li key={s}>
            <span lang="ja">
              {a.ja}
              {a.kana && <small>{a.kana}</small>}
            </span>
            {a.fr && <small>{a.fr}</small>}
          </li>
        );
      })}
    </ul>
  );
}

type Verdict = 'juste' | 'presque' | 'faux' | 'a-voir';
interface Resultat {
  v: Verdict;
  dit: string;
  note?: string;
  correction?: string;
  /** L'IA n'a pas pu juger : pourquoi. */
  echec?: Echec;
}

async function jugerPhrase(d: Dossier, id: string, p: ADire & { forme?: string }, cands: string[], oral: boolean): Promise<Resultat> {
  const ex = exerciceDe(d, id, p);
  const lire = lecteur() ?? (await chargerLecteur().catch(() => null));
  const dit = cands[0];
  if (jugerDit(cands, ex.reponses, 3, lire ?? undefined)) return { v: 'juste', dit };
  const souple = oral && lire ? jugerDitSouple(cands, ex.reponses, 3, lire) : null;
  if (souple) return { v: 'juste', dit, note: souple };
  const j = await juger(ex, dit, oral && lire ? { lecture: lire(dit) } : undefined);
  if (typeof j === 'string') return { v: 'a-voir', dit, echec: j };
  return { v: j.verdict, dit, note: j.explication || undefined, correction: j.correction && j.correction !== dit ? j.correction : undefined };
}

const TITRE_VERDICT: Record<Verdict, string> = { juste: 'Juste', presque: 'Presque', faux: 'Pas encore', 'a-voir': 'À toi de voir' };

function Dire({
  d,
  id,
  p,
  titre,
  note,
  mode,
  appuiOuvert = false,
  bouton = 'Suivant',
  ajouterFautes,
  onSuite,
}: {
  d: Dossier;
  id: string;
  p: ADire & { forme?: string };
  titre: string;
  note?: string;
  mode: Canal;
  appuiOuvert?: boolean;
  bouton?: string;
  ajouterFautes: (f: Faute[]) => void;
  onSuite: (ok: boolean) => void;
}) {
  const oral = mode === 'oral';
  const ja = modele(p);
  const parole = useParole([ja]);
  const redite = useParole([ja]);
  const [appui, setAppui] = useState(appuiOuvert);
  const [saisie, setSaisie] = useState('');
  const [attente, setAttente] = useState(false);
  const [r, setR] = useState<Resultat | null>(null);
  const [redit, setRedit] = useState<boolean | null>(null);
  const furi = useFurigana();
  const vivant = useRef(true);
  useEffect(() => () => void (vivant.current = false), []);

  async function envoyer(cands: string[]) {
    if (!cands[0]?.trim() || attente) return;
    setAttente(true);
    const x = await jugerPhrase(d, id, p, cands, oral);
    if (!vivant.current) return;
    setAttente(false);
    montrer(x);
  }
  function montrer(x: Resultat) {
    setR(x);
    if (x.v === 'juste') {
      sonJuste();
      signaler('juste');
    } else if (x.v !== 'a-voir') sonFaux();
    if (x.dit && (x.v === 'faux' || x.v === 'presque'))
      ajouterFautes([{ ex: 'riho', le: new Date().toISOString(), donne: x.dit, correction: x.correction ?? ja, explication: x.note }]);
    setTimeout(() => vivant.current && parler(x.correction ?? ja, 'riho'), 450);
  }
  async function verifierRedite() {
    const cands = redite.envoyer();
    if (!cands.length) return;
    const lire = lecteur() ?? undefined;
    const attendues = [...exerciceDe(d, id, p).reponses, ...(r?.correction ? [{ ja: r.correction }] : [])];
    const ok = jugerDit(cands, attendues, 3, lire) || !!(lire && jugerDitSouple(cands, attendues, 3, lire));
    setRedit(ok);
    if (ok) sonJuste();
  }

  return (
    <section class="dossier-carte dossier-dire">
      <p class="surtitre">{titre}</p>
      <p class="dossier-fr">{p.fr}</p>
      {!r && p.appui && appui && <Appuis appui={p.appui} />}

      {r ? (
        <div class={`dossier-verdict v-${r.v}`} aria-live="polite">
          <p class="dossier-verdict-titre">{TITRE_VERDICT[r.v]}</p>
          {r.dit && r.v !== 'juste' && (
            <p lang="ja" class="dossier-dit">
              {r.dit}
            </p>
          )}
          <p lang="ja" class="dossier-modele">
            <TexteJa texte={r.correction ?? ja} mode={furi} /> <Ecouter texte={r.correction ?? ja} />
          </p>
          {r.note && <p class="doux">{r.note}</p>}
          {r.echec && (
            <p class="doux">
              {r.echec === 'sans-ia' ? 'Ta phrase n’est pas dans celles que je connais.' : MESSAGE_ECHEC[r.echec].split(/[:.]/)[0] + '.'}
            </p>
          )}
          {note && <p class="dossier-note">{note}</p>}
          {r.v === 'a-voir' ? (
            <div class="dossier-deux">
              <button class="secondaire" onClick={() => onSuite(false)}>
                Pas encore
              </button>
              <button class="principal" onClick={() => onSuite(true)}>
                C’était juste
              </button>
            </div>
          ) : (
            <>
              {oral && r.v !== 'juste' && (
                <div class="dossier-redire">
                  {redite.parle && (
                    <p lang="ja" class="dossier-entendu">
                      {redite.entendu || <Onde parle />}
                    </p>
                  )}
                  {redit !== null && !redite.parle && (
                    <p class="doux">{redit ? 'Voilà, c’est dit.' : `Entendu : ${redite.entendu}. Écoute, puis redis.`}</p>
                  )}
                  <BoutonsMicro
                    parle={redite.parle}
                    entendu={redite.entendu}
                    secondaire
                    onParler={redite.commencer}
                    onAnnuler={redite.annuler}
                    onEnvoyer={verifierRedite}
                  />
                </div>
              )}
              <button class="principal plein-large dossier-suite" onClick={() => onSuite(r.v === 'juste')}>
                {bouton}
              </button>
            </>
          )}
        </div>
      ) : (
        <form
          class="saisie"
          onSubmit={(e) => {
            e.preventDefault();
            if (!oral) envoyer([saisie]);
          }}
        >
          {oral ? (
            <>
              {(parole.parle || attente) && (
                <p lang="ja" class="dossier-entendu">
                  {parole.entendu || <Onde parle />}
                </p>
              )}
              {attente ? (
                <Attente />
              ) : (
                <BoutonsMicro
                  parle={parole.parle}
                  entendu={parole.entendu}
                  onParler={parole.commencer}
                  onAnnuler={parole.annuler}
                  onEnvoyer={() => envoyer(parole.envoyer())}
                />
              )}
            </>
          ) : (
            <>
              <ChampAuto
                lang="ja"
                value={saisie}
                placeholder="En japonais"
                autocomplete="off"
                spellcheck={false}
                onInput={(e) => setSaisie(e.currentTarget.value)}
              />
              {attente ? (
                <Attente />
              ) : (
                <button type="submit" class="principal plein-large" disabled={!saisie.trim()}>
                  Vérifier
                </button>
              )}
            </>
          )}
          {!attente && !parole.parle && (
            <div class="petites-actions">
              <button type="button" disabled={appui || !p.appui?.length} onClick={() => setAppui(true)}>
                Un appui
              </button>
              <button type="button" onClick={() => montrer({ v: 'faux', dit: '' })}>
                Je sèche
              </button>
            </div>
          )}
        </form>
      )}
    </section>
  );
}

function Attente() {
  return (
    <p class="doux attente-ia">
      Keiko relit{' '}
      <span class="points">
        <i />
        <i />
        <i />
      </span>
    </p>
  );
}

/* ——— Une tournure ——— */

/** Pas de « : » seul en début de ligne. */
const insecable = (s: string) => s.replace(/ ([:;!?»])/g, '\u00a0$1');

function Regle({ c, onSuite }: { c: CarteRegle; onSuite: () => void }) {
  return (
    <section class="dossier-carte dossier-regle">
      <p class="surtitre">Une tournure de l’article</p>
      <p class="dossier-forme" lang="ja">
        {c.forme}
      </p>
      <h2>{c.nom}</h2>
      <p>{insecable(c.dit)}</p>
      <div class={`dossier-piege${c.deuxSens ? ' deux' : ''}`}>
        <p lang="ja">{c.piege[0]}</p>
        <p lang="ja">{c.piege[1]}</p>
      </div>
      <button class="principal plein-large dossier-suite" onClick={onSuite}>
        À moi
      </button>
    </section>
  );
}

/* ——— Une idée trop longue, coupée en morceaux ——— */

function Idee({
  d,
  c,
  mode,
  ajouterFautes,
  onSuite,
}: {
  d: Dossier;
  c: CarteIdee;
  mode: Canal;
  ajouterFautes: (f: Faute[]) => void;
  onSuite: () => void;
}) {
  // -1 : l'idée entière ; 0 à n-1 : les morceaux ; n : tout d'une traite.
  const [k, setK] = useState(-1);
  const n = c.morceaux.length;
  const suite = () => {
    setK(k + 1);
    window.scrollTo(0, 0);
  };
  if (k < 0)
    return (
      <section class="dossier-carte dossier-idee">
        <p class="surtitre">
          <span lang="ja">噛み砕く</span> Une idée comme elle te vient
        </p>
        <p class="dossier-longue">« {c.fr} »</p>
        <p class="doux">Ne la traduis pas. On garde trois petites phrases, et le reste tombe.</p>
        <ol class="dossier-morceaux">
          {c.morceaux.map((m, i) => (
            <li key={m.fr} style={{ '--k': i }}>
              {m.fr}
            </li>
          ))}
        </ol>
        <button class="principal plein-large dossier-suite" onClick={suite}>
          Morceau par morceau
        </button>
      </section>
    );
  if (k < n)
    return (
      <>
        <ol class="dossier-pile" aria-label={`Morceau ${k + 1} sur ${n}`}>
          {c.morceaux.map((m, i) => (
            <li key={m.fr} class={i < k ? 'fait' : i === k ? 'ici' : ''}>
              {i < k ? <span lang="ja">{modele(m)}</span> : <span>{i === k ? 'À dire' : '…'}</span>}
            </li>
          ))}
        </ol>
        <Dire
          key={k}
          titre={`Morceau ${k + 1} sur ${n}`}
          d={d}
          id={`${c.id}.${k}`}
          p={c.morceaux[k]}
          mode={mode}
          appuiOuvert
          bouton={k + 1 < n ? 'Morceau suivant' : 'Tout d’une traite'}
          ajouterFautes={ajouterFautes}
          onSuite={suite}
        />
      </>
    );
  return (
    <Dire
      key="tout"
      titre="Maintenant, d’une traite"
      d={d}
      id={`${c.id}.tout`}
      p={{ fr: c.morceaux.map((m) => m.fr).join(' '), rep: c.tout, appui: c.morceaux.map(modele) }}
      note={c.lien}
      mode={mode}
      ajouterFautes={ajouterFautes}
      onSuite={onSuite}
    />
  );
}

/* ——— Une question de Riho et ses relances ——— */

/** Les appuis d'une question, du plus léger au plus fort : le début, des mots, un exemple. */
function AppuisQuestion({ t, partir }: { t: Tour; partir?: (s: string) => void }) {
  const [n, setN] = useState(0);
  const furi = useFurigana();
  const noms = ['Un début', 'Des mots', 'Un exemple'];
  return (
    <div class="dossier-aides">
      {n >= 1 && (
        <p lang="ja" class="dossier-amorce">
          {t.amorce}
          {partir ? (
            <button type="button" class="discret" onClick={() => partir(t.amorce.split('～')[0])}>
              Partir de là
            </button>
          ) : null}
        </p>
      )}
      {n >= 2 && <Appuis appui={t.mots} />}
      {n >= 3 && (
        <p class="dossier-exemple">
          <span lang="ja">
            <TexteJa texte={t.exemple} mode={furi} /> <Ecouter texte={t.exemple} />
          </span>
          <small class="doux">{t.exemple_fr}</small>
        </p>
      )}
      {n < 3 && (
        <button type="button" class="dossier-aide" onClick={() => setN(n + 1)}>
          {noms[n]}
        </button>
      )}
    </div>
  );
}

function Question({
  c,
  mode,
  onSuite,
  onCorrige,
}: {
  c: CarteQuestion;
  mode: Canal;
  onSuite: () => void;
  onCorrige: (r: CorrectionJournal) => void;
}) {
  const oral = mode === 'oral';
  const [k, setK] = useState(0);
  const [reponses, setReponses] = useState<string[]>([]);
  const [saisie, setSaisie] = useState('');
  const [vue, setVue] = useState(false);
  const [francais, setFrancais] = useState(false);
  const [attente, setAttente] = useState(false);
  const [r, setR] = useState<CorrectionJournal | Echec | null>(null);
  const furi = useFurigana();
  const t = c.tours[k];
  const parole = useParole(t ? [t.exemple] : []);
  const fini = k >= c.tours.length;
  const vivant = useRef(true);
  useEffect(() => () => void (vivant.current = false), []);

  // Elle pose la question à voix haute ; le texte ne vient que si on le demande.
  useEffect(() => {
    if (t) parler(t.ja, 'riho');
  }, [k]);

  async function corriger(rs: string[]) {
    const dites = rs.filter(Boolean);
    if (!dites.length || !iaActive()) return;
    setAttente(true);
    const contexte = `Cours de conversation, à l'oral et poli. La professeure demande, dans l'ordre : ${c.tours.map((x) => x.ja).join(' ')} Il répond, une ligne par question. Corrige en changeant le moins possible, garde ses idées et des phrases courtes de niveau N3. La version naturelle ne contient que ses réponses.`;
    const x = await corrigerJournal(dites.join('\n'), contexte);
    if (!vivant.current) return;
    setAttente(false);
    setR(x);
    if (typeof x !== 'string') onCorrige(x);
  }
  function repondre(texte: string) {
    if (texte && passeAuFrancais(texte)) {
      // Comme avec la vraie Riho : on ne corrige pas, on redemande en japonais.
      setFrancais(true);
      return;
    }
    const rs = [...reponses, texte.trim()];
    setReponses(rs);
    setSaisie('');
    setVue(false);
    setFrancais(false);
    setK(k + 1);
    window.scrollTo(0, 0);
    if (k + 1 >= c.tours.length) corriger(rs);
  }

  if (fini)
    return (
      <section class="dossier-carte dossier-echange">
        <p class="surtitre">Votre échange</p>
        <ul class="dossier-fil">
          {c.tours.map((x, i) => (
            <li key={x.ja}>
              <p lang="ja" class="elle">
                <TexteJa texte={x.ja} mode={furi} />
              </p>
              {reponses[i] ? (
                <p lang="ja" class="toi">
                  {reponses[i]}
                </p>
              ) : (
                <p class="toi passee">Passée</p>
              )}
              {(!reponses[i] || !iaActive() || typeof r === 'string') && (
                <p lang="ja" class="exemple">
                  <small>Un exemple</small> {x.exemple} <Ecouter texte={x.exemple} />
                </p>
              )}
            </li>
          ))}
        </ul>
        {attente && <Attente />}
        {typeof r === 'string' && <p class="note">{MESSAGE_ECHEC[r]}</p>}
        {r && typeof r !== 'string' && <CorrectionVue r={r} />}
        <button class="principal plein-large dossier-suite" disabled={attente} onClick={onSuite}>
          Continuer
        </button>
      </section>
    );

  return (
    <section class="dossier-carte dossier-question" key={k}>
      <p class="surtitre">
        {k === 0 ? 'Riho te demande' : 'Riho rebondit'}
        {c.tours.length > 1 ? ` · ${k + 1} sur ${c.tours.length}` : ''}
      </p>
      <div class="dossier-riho">
        <span class="dossier-avatar" lang="ja" aria-hidden="true">
          り
        </span>
        <div>
          {vue ? (
            <>
              <p lang="ja" class="dossier-demande">
                <TexteJa texte={t.ja} mode={furi} />
              </p>
              <small class="doux">{t.fr}</small>
            </>
          ) : (
            <p class="doux">Écoute d’abord, sans lire.</p>
          )}
          <p class="dossier-reecoute">
            <button type="button" onClick={() => parler(t.ja, 'riho')}>
              ♪ Réécouter
            </button>
            {!vue && (
              <button type="button" onClick={() => setVue(true)}>
                Voir la question
              </button>
            )}
          </p>
        </div>
      </div>
      {francais && (
        <p class="dossier-ja" role="alert">
          <b lang="ja">日本語で！</b> Dis moins, mais en japonais : trois mots suffisent.
        </p>
      )}
      <AppuisQuestion key={k} t={t} partir={oral ? undefined : (s) => setSaisie((x) => s + x)} />
      <form
        class="saisie"
        onSubmit={(e) => {
          e.preventDefault();
          if (!oral && saisie.trim()) repondre(saisie);
        }}
      >
        {oral ? (
          <>
            {parole.parle && (
              <p lang="ja" class="dossier-entendu">
                {parole.entendu || <Onde parle />}
              </p>
            )}
            <BoutonsMicro
              parle={parole.parle}
              entendu={parole.entendu}
              onParler={() => {
                setFrancais(false);
                parole.commencer();
              }}
              onAnnuler={parole.annuler}
              onEnvoyer={() => {
                const x = parole.envoyer()[0];
                if (x) repondre(x);
              }}
            />
          </>
        ) : (
          <>
            <ChampAuto
              lang="ja"
              class="champ zone courte"
              multiligne
              lignesMin={2}
              value={saisie}
              placeholder="Ta réponse"
              spellcheck={false}
              onInput={(e) => setSaisie(e.currentTarget.value)}
            />
            <button type="submit" class="principal plein-large" disabled={!saisie.trim()}>
              Répondre
            </button>
          </>
        )}
      </form>
      {!parole.parle && (
        <button type="button" class="discret dossier-passer" onClick={() => repondre('')}>
          Passer
        </button>
      )}
    </section>
  );
}

/* ——— Fin d'une étape ——— */

function FinEtape({ d, e, avancee, ratees, onFin }: { d: Dossier; e: Etape; avancee: AvanceeDossier; ratees: number; onFin: () => void }) {
  const autre = prochaineEtape(d, avancee);
  const suites = {
    lire: {
      titre: 'Lire l’article à voix haute',
      dit: 'Le texte est à toi : lis-le comme tu le liras avec Riho.',
      aller: () => aller({ nom: 'article', onglet: 'lire' }, true),
    },
    raconter: {
      titre: 'Raconter l’article',
      dit: 'De mémoire, trois fois, de plus en plus vite. C’est souvent ce que Riho demande en premier.',
      aller: () => aller({ nom: 'article', onglet: 'raconter' }, true),
    },
    riho: { titre: 'Répéter avec Riho', dit: 'Tout le cours, du bonjour aux vœux.', aller: () => aller({ nom: 'kumite', riho: true }, true) },
  };
  const s = e.suite && suites[e.suite];
  return (
    <main class="page plein dossier dossier-fin">
      <Tete onFin={onFin} titre={e.nom} />
      <section class="dossier-fin-tete" data-sol>
        <Sceau texte="完" taille={92} pose />
        <h1>Étape finie</h1>
        <p class="doux">
          {ratees
            ? `${ratees} phrase${ratees > 1 ? 's' : ''} à reprendre : ${ratees > 1 ? 'elles reviennent' : 'elle revient'} au début de la prochaine étape si ${ratees > 1 ? 'elles résistent' : 'elle résiste'} encore.`
            : 'Tout est sorti du premier coup.'}
        </p>
      </section>
      {s && (
        <section class="carte dossier-prolonge">
          <b>{s.titre}</b>
          <p class="doux">{s.dit}</p>
        </section>
      )}
      <div class="dossier-pied">
        {s && (
          <button class="lancer" onClick={s.aller}>
            <small>{s.titre}</small>
          </button>
        )}
        <button class={s ? 'secondaire plein-large' : 'lancer'} onClick={onFin}>
          {s ? autre ? 'Plus tard' : 'Terminer' : <small>{autre ? 'Revenir au dossier' : 'Terminer'}</small>}
        </button>
      </div>
    </main>
  );
}

/* ——— La feuille de poche ——— */

/** Gagner du temps, chercher ses mots, faire répéter, prévenir, simplifier (rangs dans SECOURS). */
const SECOURS_FEUILLE = [0, 1, 5, 8, 4];

function Feuille({ d, avancee, donnees, onFin }: { d: Dossier; avancee: AvanceeDossier; donnees: Donnees; onFin: () => void }) {
  const furi = useFurigana();
  const speech = useMemo(() => {
    const s = speechsPasses(donnees.kumite)[0];
    return s && Date.now() - new Date(s.le).getTime() < 7 * 86400_000 ? s : undefined;
  }, []);
  const cartes = d.etapes.flatMap((e) => e.cartes);
  const jour = d.etapes[d.etapes.length - 1].cartes.flatMap((c) => (c.t === 'dire' ? [{ ja: modele(c), fr: c.fr }] : []));
  const questions = jour.filter((p) => p.fr.trim().endsWith('?') || /てほしい/.test(p.ja));
  const siennes = cartes.flatMap((c) => (c.t === 'question' && avancee.reponses[c.id] ? [{ ja: avancee.reponses[c.id].ja, fr: c.tours[0].fr }] : []));
  const blocs: { titre: string; phrases: { ja: string; fr: string }[] }[] = [
    ...(speech ? [{ titre: 'Pour ouvrir', phrases: speech.phrases.map((p) => ({ ja: p.ja, fr: p.fr })) }] : []),
    { titre: 'L’article en cinq phrases', phrases: d.trame },
    {
      titre: 'Ce que j’en pense',
      phrases: cartes.flatMap((c) => (c.t === 'idee' ? [{ ja: c.tout, fr: c.morceaux.map((m) => m.fr).join(' ') }] : [])),
    },
    ...(siennes.length ? [{ titre: 'Mes réponses', phrases: siennes }] : []),
    { titre: 'Mes questions pour elle', phrases: questions },
    { titre: 'Quand ça coince', phrases: SECOURS_FEUILLE.map((n) => EXERCICES_SECOURS[n]).map((e) => ({ ja: e.reponses[0].ja, fr: e.fr })) },
    { titre: 'Pour finir', phrases: jour.filter((p) => !questions.includes(p)) },
  ];
  return (
    <main class="page plein dossier dossier-feuille">
      <Tete onFin={onFin} titre="Feuille de poche" />
      <p class="doux">À garder ouverte pendant le cours. Un coup d’œil, puis tu relèves la tête.</p>
      {blocs.map((b) => (
        <section class="carte" key={b.titre}>
          <h2>{b.titre}</h2>
          <ul>
            {b.phrases.map((p) => (
              <li key={p.ja}>
                <p lang="ja">
                  <TexteJa texte={p.ja} mode={furi} />
                </p>
                <Ecouter texte={p.ja} />
                <small class="doux">{p.fr}</small>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
