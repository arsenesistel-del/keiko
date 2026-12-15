// Les écrans de l'espagnol : Hoy (la lección du jour, numérotée, puis du bonus), la séance
// (au micro par défaut, comme le japonais), et les estructuras avec leurs paliers.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { signaler } from '../familier/familier';
import { iaActive, MESSAGE_ECHEC, type Echec, type Jugement } from '../ia';
import { journeeVide, type Journee, type JourneeEs } from '../journal';
import { DUREES, dureeChoisie } from '../lecon';
import { micro, microDisponible, type Entendu } from '../micro';
import { modePrefere, retenirMode } from '../mode';
import { aller } from '../route';
import { dire, noterCombo, sonFaux, sonJuste } from '../sons';
import { noter, placeDuRate, type Canal, type EtatCarte } from '../srs';
import { sauverCarte, type Donnees } from '../stockage';
import { cleJour } from '../temps';
import { BoutonsMicro, LeconFinie, Onde, Pastille } from '../ecrans/keiko';
import { ChampAuto } from '../ui/champ';
import { Pinceau, Sceau } from '../ui/ornements';
import { BasculeLangue } from '../ui/langue';
import { ESTRUCTURAS, estructuraParId, type Estructura } from './catalogue';
import { jugerEsIA } from './ia';
import {
  cleEs,
  cleSautEs,
  commencee,
  composerEs,
  EJERCICIOS,
  etatEs,
  jugerEs,
  PALIERS_ES,
  type EjercicioEs,
  type EtatEs,
  type ItemEs,
} from './moteur';

const direEs = (t: string, vitesse = 0.95) => dire(t, vitesse, 'es-ES');

const journeeEs = (j: Journee | undefined): JourneeEs => j?.es ?? { cartes: 0, justes: 0, nouvelles: 0 };
export const leconEsFaite = (j: Journee | undefined) => !!j?.es?.lecon;
export const leconsEs = (journal: Record<string, Journee>) => Object.values(journal).filter((j) => j.es?.lecon).length;
export const numeroLeconEs = (journal: Record<string, Journee>, maintenant: Date) =>
  Object.entries(journal).filter(([k, j]) => k < cleJour(maintenant) && j.es?.lecon).length + 1;

const jourLong = (d: Date) => {
  const x = new Date(d.getTime() - 4 * 3600 * 1000);
  const t = x.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** Trois traits, un par palier. */
function TraitsEs({ s }: { s: EtatEs }) {
  return (
    <span class="traits traits-es" role="img" aria-label={`${s.acquis} palier${s.acquis > 1 ? 's' : ''} sur 3`}>
      {PALIERS_ES.map((p, i) => (
        <span
          key={p.n}
          class={i < s.acquis ? 'trait plein' : i === s.acquis && s.nets[p.n] > 0 ? 'trait entame' : 'trait'}
          style={i === s.acquis ? { '--part': String(Math.min(1, s.nets[p.n] / 4)) } : undefined}
        />
      ))}
    </span>
  );
}

/* ——— Hoy ——— */

export function HoyEs({ donnees, maintenant }: { donnees: Donnees; maintenant: Date }) {
  const canal = modePrefere();
  const j = donnees.journal[cleJour(maintenant)];
  const je = journeeEs(j);
  const faite = leconEsFaite(j);
  const numero = numeroLeconEs(donnees.journal, maintenant);
  const pause = useMemo(() => lireSeanceEs(maintenant), [donnees, maintenant]);
  const items = useMemo(
    () => (pause ? pause.file.slice(pause.i) : composerEs(donnees.cartes, { maintenant, canal, ...tailleDuJour(je) })),
    [donnees.cartes, maintenant, canal, pause],
  );
  const exs = items.filter((i): i is Extract<ItemEs, { type: 'ex' }> => i.type === 'ex' && i.essai === 1);
  const nouvelles = items.flatMap((i) => (i.type === 'intro' ? [i.est] : []));
  const enJeu = [...new Map(exs.map((i) => [i.ex.est.id, i.ex.est])).values()];
  const dues = exs.filter((i) => donnees.cartes[cleEs(i.ex.id, canal)]).length;
  const etats = useMemo(() => ESTRUCTURAS.map((e) => ({ e, s: etatEs(e, donnees.cartes) })), [donnees.cartes]);
  const maitrisees = etats.filter((x) => x.s.acquis >= 3).length;
  const enCours = etats.filter((x) => commencee(x.s) && x.s.acquis < 3).slice(0, 4);
  const taux = je.cartes ? Math.round((je.justes / je.cartes) * 100) : 0;

  return (
    <main class="page aujourdhui hoy" lang="fr">
      <header class="entete-app">
        <div>
          <p class="entete-sur">{jourLong(maintenant)} · español</p>
          <h1 class="grand-titre" lang="es">
            Hoy
          </h1>
        </div>
        <BasculeLangue />
      </header>
      <div class="colonne-gauche">
        <section class={`heros es${faite ? ' fait' : ''}`} data-sol>
          <p class="surtitre">La lección de hoy · {numero}</p>
          {faite ? (
            <>
              <div class="heros-fait">
                <Sceau texte="¡Ya!" taille={64} pose />
                <div>
                  <h2 class="heros-titre">Lección {numero} faite</h2>
                  <p class="heros-duree">
                    {je.cartes - (je.bonus ?? 0)} exercices · {taux} % justes
                  </p>
                </div>
              </div>
              {(je.bonus ?? 0) > 0 && <p class="heros-bonus">Bonus +{je.bonus} exercices aujourd’hui</p>}
              <button class="lancer secondaire-lancer" onClick={() => aller({ nom: 'es', encore: true })}>
                <span lang="es">Más</span>
                <small>Bonus, sans limite</small>
              </button>
            </>
          ) : exs.length ? (
            <>
              <h2 class="heros-titre">{pause ? `Lección ${numero}, en pause` : `Lección ${numero}`}</h2>
              <p class="heros-duree">
                {exs.length} exercices · environ {Math.max(3, Math.round(exs.length * 0.7))} min{canal === 'oral' ? ' · au micro' : ''}
              </p>
              <ul class="programme">
                {enJeu.slice(0, 4).map((e) => {
                  const neuf = nouvelles.includes(e);
                  return (
                    <li key={e.id}>
                      <span class={`puce-programme es${neuf ? ' neuf' : ''}`} aria-hidden="true">
                        {neuf ? 'Ñ' : 'Es'}
                      </span>
                      <span class="programme-texte">
                        <b lang="es">{e.es}</b>
                        <small>
                          {neuf ? 'nouveau · ' : ''}
                          {e.sens}
                        </small>
                      </span>
                    </li>
                  );
                })}
                {dues > 0 && (
                  <li>
                    <span class="puce-programme revoir" aria-hidden="true">
                      ↺
                    </span>
                    <span class="programme-texte">
                      <b>{dues} à revoir</b>
                      <small>ce qui revient aujourd’hui</small>
                    </span>
                  </li>
                )}
              </ul>
              <button class="lancer" onClick={() => aller({ nom: 'es' })}>
                <span lang="es">{pause ? 'Seguir' : 'Empezar'}</span>
                <small>{pause ? 'Reprendre' : 'Commencer'}</small>
              </button>
            </>
          ) : (
            <>
              <h2 class="heros-titre">Rien à faire aujourd’hui</h2>
              <button class="lancer secondaire-lancer" onClick={() => aller({ nom: 'es', encore: true })}>
                <span lang="es">Más</span>
                <small>S’entraîner quand même</small>
              </button>
            </>
          )}
        </section>

        <h2 class="titre-section titre-chemin">Ton chemin en espagnol</h2>
        <section class="chemin">
          <div class="chemin-chiffres">
            <div>
              <b>{leconsEs(donnees.journal)}</b>
              <small>lecciones</small>
            </div>
            <div>
              <b>{maitrisees}</b>
              <small>structures maîtrisées</small>
            </div>
            <div>
              <b>{ESTRUCTURAS.length - maitrisees}</b>
              <small>à reprendre</small>
            </div>
          </div>
          {enCours.length > 0 && (
            <ul class="chantier">
              {enCours.map(({ e, s }) => (
                <li key={e.id}>
                  <button class="chantier-ligne" onClick={() => aller({ nom: 'kata' })}>
                    <span class="chantier-ja es" lang="es">
                      {e.es}
                    </span>
                    <span class="chantier-corps">
                      <TraitsEs s={s} />
                      <small>
                        palier {Math.min(3, s.acquis + 1)} · {PALIERS_ES[Math.min(2, s.acquis)].nom.toLowerCase()}
                      </small>
                    </span>
                    <i aria-hidden="true">›</i>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p class="chemin-demain">
            Une reprise depuis les bases : <b lang="es">ser, estar, gustar</b>, puis les passés et le subjonctif. « Je sais déjà » saute ce que tu
            connais (onglet Structures).
          </p>
        </section>
      </div>
    </main>
  );
}

const tailleDuJour = (je: JourneeEs) => {
  const d = DUREES[dureeChoisie()];
  return { taille: d.taille, nouveaux: d.nouveaux - je.nouvelles };
};

/* ——— La séance ——— */

const CLE_SEANCE = 'keiko.es.seance';
type ItemGarde = { type: 'intro'; id: string } | { type: 'ex'; id: string; essai: 1 | 2 };
interface SeanceEsGardee {
  jour: string;
  file: ItemEs[];
  i: number;
  bonus: boolean;
  bilan: { exercices: number; justes: number };
}

function lireSeanceEs(maintenant = new Date()): SeanceEsGardee | null {
  try {
    const s = JSON.parse(localStorage.getItem(CLE_SEANCE) ?? 'null') as (Omit<SeanceEsGardee, 'file'> & { file: ItemGarde[] }) | null;
    if (!s || s.jour !== cleJour(maintenant) || s.i >= s.file.length) return null;
    const file = s.file.flatMap((g): ItemEs[] => {
      if (g.type === 'intro') {
        const est = estructuraParId.get(g.id);
        return est ? [{ type: 'intro', est }] : [];
      }
      const ex = EJERCICIOS.get(g.id);
      return ex ? [{ type: 'ex', ex, essai: g.essai }] : [];
    });
    return { ...s, file };
  } catch {
    return null;
  }
}

function garderSeanceEs(s: SeanceEsGardee) {
  if (s.i >= s.file.length) return localStorage.removeItem(CLE_SEANCE);
  const file: ItemGarde[] = s.file.map((it) =>
    it.type === 'intro' ? { type: 'intro', id: it.est.id } : { type: 'ex', id: it.ex.id, essai: it.essai },
  );
  localStorage.setItem(CLE_SEANCE, JSON.stringify({ ...s, file }));
}

interface PropsSeance {
  donnees: Donnees;
  encore: boolean;
  focus?: string;
  setDonnees: (f: (d: Donnees | null) => Donnees | null) => void;
  changerJournee: (f: (j: Journee) => Journee) => void;
  onFin: () => void;
}

export function SeanceEs({ donnees, encore, focus, setDonnees, changerJournee, onFin }: PropsSeance) {
  const [mode, setModeBrut] = useState<Canal>(modePrefere);
  const jour = cleJour(new Date());
  const [reprise] = useState(() => (focus ? null : lireSeanceEs()));
  const [bonus, setBonus] = useState(() => reprise?.bonus ?? (encore || !!focus || leconEsFaite(donnees.journal[jour])));
  const composer = (enPlus: boolean) =>
    composerEs(donnees.cartes, {
      maintenant: new Date(),
      canal: mode,
      focus,
      ...(enPlus || focus ? { taille: DUREES[dureeChoisie()].taille, nouveaux: Infinity } : tailleDuJour(journeeEs(donnees.journal[jour]))),
    });
  const [file, setFile] = useState<ItemEs[]>(() => reprise?.file ?? composer(bonus));
  const [i, setI] = useState(reprise?.i ?? 0);
  const [bilan, setBilan] = useState(reprise?.bilan ?? { exercices: 0, justes: 0 });
  const [numero] = useState(() => numeroLeconEs(donnees.journal, new Date()));
  const [ceremonie, setCeremonie] = useState(false);
  const [serie, setSerie] = useState(0);
  useEffect(() => {
    if (!focus) garderSeanceEs({ jour, file, i, bonus, bilan });
  }, [file, i]);
  useEffect(() => {
    if (mode !== 'oral') return;
    micro.arreter();
    micro.demarrer();
  }, [mode]);
  useEffect(() => () => micro.arreter(), []);
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onFin();
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [onFin]);

  const item = file[i] as ItemEs | undefined;
  const compte = (it: ItemEs) => it.type === 'ex' && it.essai === 1;
  const total = file.filter(compte).length;
  const faites = file.slice(0, i).filter(compte).length;
  const estLecon = !bonus && !focus;

  useEffect(() => {
    if (item || !estLecon || !total) return;
    changerJournee((j) => ({ ...j, es: { ...journeeEs(j), lecon: true } }));
  }, [!item]);

  if (!item && estLecon && total && !ceremonie) return <LeconFinie es n={numero} bilan={bilan} onSuite={() => setCeremonie(true)} />;

  if (!item) {
    const taux = bilan.exercices ? Math.round((bilan.justes / bilan.exercices) * 100) : 0;
    return (
      <main class="page plein fin es">
        <header class="fin-titre">
          <span class="fin-titre-ja" lang="es">
            {estLecon ? `Lección ${numero}` : '¡Bien!'}
          </span>
          <h2>{estLecon ? `Lección ${numero} terminée` : bonus ? 'Bonus fait' : 'Fini'}</h2>
        </header>
        <div class="compagnon-fin" data-sol="bas" />
        <ul class="fin-chiffres">
          <li>
            <b>{bilan.exercices}</b>
            <small>exercices</small>
          </li>
          <li class={taux >= 70 ? 'fort' : undefined}>
            <b>{taux}%</b>
            <small>du premier coup</small>
          </li>
          <li>
            <b>{ESTRUCTURAS.filter((e) => etatEs(e, donnees.cartes).acquis >= 3).length}</b>
            <small>structures maîtrisées</small>
          </li>
        </ul>
        <div class="actions colonne">
          <button
            class="lancer bonus"
            onClick={() => {
              const suite = composer(true);
              if (!suite.length) return onFin();
              if (!focus) setBonus(true);
              setFile(suite);
              setI(0);
              setBilan({ exercices: 0, justes: 0 });
            }}
          >
            <span lang="es">Más</span>
            <small>Continuer en bonus</small>
          </button>
          <button class="discret" onClick={onFin}>
            Terminer
          </button>
        </div>
      </main>
    );
  }

  return (
    <main class="page plein keiko es-seance">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Arrêter">
          ✕
        </button>
        {!focus && <span class={`puce-lecon es${bonus ? ' bonus' : ''}`}>{bonus ? 'Bonus' : `Lección ${numero}`}</span>}
        <Pinceau part={total ? faites / total : 0} feu={serie >= 3} />
        <span class="compte">
          {Math.min(faites + 1, total)} / {total}
        </span>
        {microDisponible() && (
          <button
            class="bascule-mode"
            onClick={() => {
              const m = mode === 'oral' ? 'ecrit' : 'oral';
              retenirMode(m);
              setModeBrut(m);
            }}
            aria-label={mode === 'oral' ? 'Passer au clavier' : 'Passer au micro'}
          >
            <span>{mode === 'oral' ? '🎙' : '⌨'}</span>
          </button>
        )}
      </header>
      {item.type === 'intro' ? (
        <PresentationEs
          est={item.est}
          onSuite={() => setI(i + 1)}
          onConnu={() => {
            const e: EtatCarte = { fsrs: { last_review: new Date().toISOString(), reps: 2 } as never, saut: 2 };
            sauverCarte(cleSautEs(item.est.id), e);
            setDonnees((d) => d && { ...d, cartes: { ...d.cartes, [cleSautEs(item.est.id)]: e } });
            setFile(file.filter((x, k) => k <= i || x.type !== 'ex' || x.ex.est.id !== item.est.id || x.ex.palier === 3));
            setI(i + 1);
          }}
        />
      ) : (
        <ExerciceEs
          key={`${i}-${item.ex.id}-${mode}`}
          ex={item.ex}
          oral={mode === 'oral'}
          retour={item.essai === 2}
          onValide={(resultat) => {
            if (item.essai === 1) {
              const k = cleEs(item.ex.id, mode);
              const avant = donnees.cartes[k];
              const etat = noter(avant, resultat, new Date());
              sauverCarte(k, etat);
              setDonnees((d) => d && { ...d, cartes: { ...d.cartes, [k]: etat } });
              changerJournee((j) => {
                const e = journeeEs(j);
                return {
                  ...journeeVide(),
                  ...j,
                  es: {
                    ...e,
                    cartes: e.cartes + 1,
                    justes: e.justes + (resultat === 'faux' ? 0 : 1),
                    nouvelles: e.nouvelles + (avant ? 0 : 1),
                    dites: (e.dites ?? 0) + (mode === 'oral' ? 1 : 0),
                    bonus: bonus ? (e.bonus ?? 0) + 1 : e.bonus,
                  },
                };
              });
              setBilan((b) => ({ exercices: b.exercices + 1, justes: b.justes + (resultat === 'juste' ? 1 : 0) }));
              const s2 = resultat === 'juste' ? serie + 1 : 0;
              setSerie(s2);
              noterCombo(s2);
              signaler('serie', { n: s2 });
            }
            const copie = [...file];
            if (resultat === 'faux' && item.essai === 1) copie.splice(i + 1 + placeDuRate(file.length - i - 1), 0, { ...item, essai: 2 });
            setFile(copie);
            setI(i + 1);
          }}
        />
      )}
      <div class="compagnon-sol" />
    </main>
  );
}

function PresentationEs({ est, onSuite, onConnu }: { est: Estructura; onSuite: () => void; onConnu: () => void }) {
  return (
    <section class="carte presentation es-presentation" data-sol>
      <p class="surtitre">Nouvelle structure</p>
      <h2 class="es-titre" lang="es">
        {est.es}
      </h2>
      <p class="sens">{est.sens}</p>
      <p class="regle">{est.regle}</p>
      <p class="formes" lang="es">
        {est.formes}
      </p>
      <p class="exemple" lang="es">
        {est.exemple[0]}
        <button class="voix" onClick={() => direEs(est.exemple[0])} aria-label="Écouter">
          ♪
        </button>
        <small lang="fr">{est.exemple[1]}</small>
      </p>
      <div class="actions colonne">
        <button class="lancer" onClick={onSuite}>
          <span lang="es">¡Vamos!</span>
          <small>C'est parti</small>
        </button>
        <button class="discret" onClick={onConnu}>
          Je sais déjà : passer à « Construir »
        </button>
      </div>
    </section>
  );
}

function ExerciceEs({
  ex,
  oral,
  retour,
  onValide,
}: {
  ex: EjercicioEs;
  oral: boolean;
  retour: boolean;
  onValide: (r: 'juste' | 'aide' | 'faux') => void;
}) {
  const [saisie, setSaisie] = useState('');
  const [resultat, setResultat] = useState<'juste' | 'aide' | 'faux' | null>(null);
  const [remarque, setRemarque] = useState<string | null>(null);
  const [ia, setIa] = useState<Jugement | null>(null);
  const [echec, setEchec] = useState<Echec | null>(null);
  const [attente, setAttente] = useState(false);
  const [indice, setIndice] = useState(0);
  const [parle, setParle] = useState(false);
  const [entendu, setEntendu] = useState('');
  const dernier = useRef<Entendu | null>(null);
  const champ = useRef<HTMLTextAreaElement>(null);
  useEffect(() => () => micro.couper(), [ex]);
  useEffect(() => {
    if (!oral) setTimeout(() => champ.current?.focus(), 50);
  }, []);

  const attendu = ex.palier === 1 ? ex.phrase!.replace('___', ex.reponses[0]) : ex.reponses[0];
  const indices = [
    ex.est.formes,
    `Commence par : ${ex.reponses[0]
      .split(' ')
      .slice(0, Math.max(1, Math.ceil(ex.reponses[0].split(' ').length / 3)))
      .join(' ')}…`,
  ];

  function conclure(r: 'juste' | 'aide' | 'faux') {
    setResultat(r);
    if (r === 'faux') {
      sonFaux();
      signaler('faux');
      if (oral) setTimeout(() => direEs(attendu), 400);
    } else {
      sonJuste();
      signaler('juste');
    }
  }

  async function juger(donne: string) {
    setSaisie(donne);
    const v = jugerEs(ex, donne, oral);
    if (v.resultat === 'juste') {
      setRemarque(v.remarque ?? null);
      return conclure(indice ? 'aide' : 'juste');
    }
    if (!iaActive() || ex.palier === 1) return conclure('faux');
    setAttente(true);
    const j = await jugerEsIA(ex, donne, oral);
    setAttente(false);
    if (typeof j === 'string') {
      setEchec(j);
      return conclure('faux');
    }
    setIa(j);
    conclure(j.verdict === 'juste' ? (indice ? 'aide' : 'juste') : 'faux');
  }

  function parler() {
    micro.relancer();
    dernier.current = null;
    setEntendu('');
    setParle(true);
    signaler('ecoute');
    micro.armer((e) => {
      dernier.current = e;
      setEntendu(e.fin + e.inter);
    });
  }
  function annuler() {
    micro.couper();
    setEntendu('');
    setParle(false);
  }
  function envoyerOral() {
    const e = dernier.current;
    micro.couper();
    setParle(false);
    if (!e || !(e.fin + e.inter).trim()) return;
    void juger((e.fin + e.inter).trim());
  }

  function valider(ev: Event) {
    ev.preventDefault();
    if (resultat) return onValide(resultat);
    if (oral) return parle ? envoyerOral() : parler();
    if (!saisie.trim() || attente) return;
    void juger(saisie.trim());
  }

  const montree = ia ? (ia.verdict === 'juste' ? saisie : ia.correction) : attendu;
  const autres = ex.reponses.slice(1, 3);

  return (
    <>
      <section class={`carte exercice es-exercice${resultat ? ` ${resultat}` : ''}`}>
        <p class="kata-etiquette">
          <span class="kata-nom" lang="es">
            {ex.est.es}
          </span>
          <span class="palier-pastille">{PALIERS_ES[ex.palier - 1].nom}</span>
          {retour && <span class="palier-pastille doux">retour</span>}
        </p>
        {ex.palier === 1 ? (
          <>
            <p class="consigne">Complète</p>
            <p class="phrase es-phrase" lang="es">
              {ex.phrase!.split('___')[0]}
              <span class={resultat ? `cible ${resultat}` : 'trou'}>{resultat ? ex.reponses[0] : ' '}</span>
              {ex.phrase!.split('___')[1]}
            </p>
            {!resultat && <p class="a-conjuguer">{ex.indice}</p>}
          </>
        ) : ex.palier === 2 ? (
          <>
            <p class="consigne">{ex.consigne}</p>
            <p class="phrase es-phrase" lang="es">
              {ex.phrase}
            </p>
          </>
        ) : (
          <>
            <p class="consigne">Dis-le en espagnol</p>
            <p class="idee">{ex.fr}</p>
          </>
        )}
        {resultat && ex.palier > 1 && (
          <p class={`phrase reponse cible ${resultat} es-phrase`} lang="es">
            {montree}
            <button type="button" class="voix" onClick={() => direEs(montree)} aria-label="Écouter">
              ♪
            </button>
          </p>
        )}
        {resultat && ex.palier === 1 && (
          <p class="kana es-phrase" lang="es">
            {attendu}
            <button type="button" class="voix" onClick={() => direEs(attendu)} aria-label="Écouter">
              ♪
            </button>
          </p>
        )}
        {!resultat && indice > 0 && (
          <ul class="indices-es">
            {indices.slice(0, indice).map((t, k) => (
              <li key={k} lang="es">
                {t}
              </li>
            ))}
          </ul>
        )}
        {resultat && (
          <div class="solution">
            {ia?.explication && <p class="explication">{ia.explication}</p>}
            {!ia && resultat === 'faux' && <p class="note">{ex.est.regle}</p>}
            {echec && <p class="note">{MESSAGE_ECHEC[echec]}</p>}
            {autres.length > 0 && (
              <p class="variantes">
                <span class="etiquette">Aussi juste</span>
                <span lang="es">{autres.join(' · ')}</span>
              </p>
            )}
          </div>
        )}
      </section>

      <form data-sol class={`saisie${resultat ? ` tranche ${resultat === 'faux' ? 'faux' : 'juste'}` : ''}`} onSubmit={valider}>
        {resultat && (
          <div class={`verdict ${resultat}`}>
            <Pastille juste={resultat !== 'faux'} />
            {resultat === 'faux' ? (
              <p>
                <span lang="es">{ia?.verdict === 'presque' ? '¡Casi!' : 'Todavía no'}</span> {ia?.verdict === 'presque' ? 'Presque' : 'Pas encore'}
              </p>
            ) : (
              <p>
                <span lang="es">¡Bien!</span> {resultat === 'juste' ? 'Juste' : 'Juste, avec indice'}
              </p>
            )}
            {remarque && <p class="meme-son">{remarque}</p>}
          </div>
        )}
        {attente && (
          <div class="verdict attente" aria-live="polite">
            <p>L’IA lit ta phrase…</p>
          </div>
        )}
        {resultat === 'faux' && saisie && (
          <p class="difference">
            <span class="etiquette">{oral ? 'Entendu' : 'Ta réponse'}</span>
            <span class="enTrop" lang="es">
              {saisie}
            </span>
          </p>
        )}
        {oral ? (
          !resultat && (
            <div class={`ecoute${parle ? ' parle' : ''}`} aria-live="polite">
              <Onde parle={parle} />
              <span class="ecoute-texte" lang="es">
                {parle
                  ? entendu || 'Te escucho…'
                  : ex.palier === 1
                    ? 'Touche le micro, dis la forme (ou toute la phrase).'
                    : 'Touche le micro, dis la phrase.'}
              </span>
            </div>
          )
        ) : (
          <ChampAuto
            champRef={champ}
            lang="es"
            class="champ"
            value={saisie}
            readOnly={!!resultat}
            placeholder={ex.palier === 1 ? 'La forme qui manque' : 'Ta phrase'}
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
            enterkeyhint={resultat ? 'next' : 'done'}
            onInput={(e) => setSaisie(e.currentTarget.value)}
          />
        )}
        {!resultat ? (
          <>
            {oral ? (
              <BoutonsMicro parle={parle} entendu={entendu} attente={attente} onParler={parler} onAnnuler={annuler} onEnvoyer={envoyerOral} />
            ) : (
              <button type="submit" class="principal plein-large" disabled={!saisie.trim() || attente}>
                Valider
              </button>
            )}
            <div class="petites-actions">
              <button type="button" disabled={indice >= indices.length} onClick={() => setIndice(indice + 1)}>
                Indice
              </button>
              <button
                type="button"
                onClick={() => {
                  micro.couper();
                  setParle(false);
                  conclure('faux');
                }}
              >
                Je sèche
              </button>
            </div>
          </>
        ) : (
          <>
            {resultat === 'faux' && !ia && (
              <button type="button" class="discret" onClick={() => setResultat('juste')}>
                C’était juste
              </button>
            )}
            <button type="submit" class="principal plein-large">
              Suivant
            </button>
          </>
        )}
      </form>
    </>
  );
}

/* ——— Les estructuras ——— */

export function EstructurasEs({ donnees }: { donnees: Donnees }) {
  const [ouverte, setOuverte] = useState<string | null>(null);
  return (
    <main class="page kata-page estructuras">
      <header class="entete-app">
        <div>
          <p class="entete-sur">Español</p>
          <h1 class="grand-titre">Structures</h1>
        </div>
        <BasculeLangue />
      </header>
      <p class="doux">La reprise, dans l’ordre : chaque structure a trois paliers. Tu peux sauter ce que tu sais encore.</p>
      <ul class="liste-es">
        {ESTRUCTURAS.map((e, n) => {
          const s = etatEs(e, donnees.cartes);
          const ouvert = ouverte === e.id;
          return (
            <li key={e.id} class={`carte case-es${s.acquis >= 3 ? ' maitrisee' : commencee(s) ? ' commencee' : ''}`}>
              <button class="case-es-tete" onClick={() => setOuverte(ouvert ? null : e.id)} aria-expanded={ouvert}>
                <span class="case-es-n">{n + 1}</span>
                <span class="case-es-corps">
                  <b lang="es">{e.es}</b>
                  <small>{e.sens}</small>
                </span>
                <TraitsEs s={s} />
              </button>
              {ouvert && (
                <div class="case-es-detail">
                  <p>{e.regle}</p>
                  <p class="formes" lang="es">
                    {e.formes}
                  </p>
                  <p class="exemple" lang="es">
                    {e.exemple[0]}{' '}
                    <button class="voix" onClick={() => direEs(e.exemple[0])} aria-label="Écouter">
                      ♪
                    </button>
                    <small lang="fr">{e.exemple[1]}</small>
                  </p>
                  <div class="case-es-actions">
                    <button class="principal" onClick={() => aller({ nom: 'es', focus: e.id })}>
                      S’entraîner
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
