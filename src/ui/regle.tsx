// 決まり La règle du jour, en cinq minutes : les règles d'avant en deux questions chacune, la
// nouvelle expliquée, vérifiée du doigt, dite huit fois, puis deux phrases vraies sur sa vie.
// Interrompue, elle reprend au même endroit le même jour.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { IconeMicro, BoutonsMicro, Onde } from '../ecrans/keiko';
import { iaActive, juger, MESSAGE_ECHEC, type Jugement } from '../ia';
import { chargerLecteur, lecteur } from '../lecture';
import { attendreMots, micro } from '../micro';
import type { CoursRegle, PageRegle } from '../regles-cours';
import { COURS_REGLE, DELAI_REGLE, exerciceToi, jugerReponses, questionRegle, questionsNeuves, type ItemRegle, type ResultatRegle } from '../regles';
import { sonFaux, sonJuste, vibrer } from '../sons';
import type { Canal } from '../srs';
import { cleJour } from '../temps';
import { parler, taire } from '../voix';
import { ChampAuto } from './champ';
import { TexteJa } from './furigana';
import { Ja } from './ja';
import { SerieOrale, type QuestionOrale, type ResultatOral } from './serie-orale';
import '../fiches.css';
import '../katsuyo.css';
import '../regles.css';

type Phase = 'rappel' | 'comprendre' | 'trier' | 'dire' | 'toi' | 'bilan';

interface Etape {
  phase: Phase;
  resultats: ResultatRegle[];
}

const CLE = 'keiko.regle';
const signature = (it: ItemRegle) => `${cleJour(new Date())}|${it.id ?? ''}|${it.rappel.join()}`;

function lireEtape(it: ItemRegle): Etape | null {
  try {
    const s = JSON.parse(localStorage.getItem(CLE) ?? 'null') as (Etape & { de: string }) | null;
    return s?.de === signature(it) ? { phase: s.phase, resultats: s.resultats } : null;
  } catch {
    return null;
  }
}
function garderEtape(it: ItemRegle, e: Etape) {
  try {
    localStorage.setItem(CLE, JSON.stringify({ de: signature(it), ...e }));
  } catch {
    /* stockage plein : la règle repartira du début */
  }
}

/** Les règles dont le micro ne peut pas vérifier la lecture : il écrit 6日 même pour « rokunichi ». */
const NOMBRES = new Set(['compter', 'dates', 'durees']);

function questionOrale(cle: string, rappel: boolean): QuestionOrale | null {
  const q = questionRegle(cle);
  if (!q) return null;
  return {
    cle,
    haut: rappel ? `${COURS_REGLE.get(q.regleId)!.nom} · ${q.haut}` : q.haut,
    grand: q.enJaponais ? (
      <span lang="ja">
        <TexteJa texte={q.grand} mode="toucher" />
      </span>
    ) : (
      q.grand
    ),
    sous: q.sous,
    modele: q.reponses[0],
    attendre: q.reponses.slice(0, 4).map((r) => r.ja),
    juger: (dits, lire, souple) => jugerReponses(q.reponses, dits, lire, souple),
    regle: q.regle,
    confirmer: NOMBRES.has(q.regleId),
  };
}
const questions = (cles: string[], rappel: boolean) => cles.map((c) => questionOrale(c, rappel)).filter((q): q is QuestionOrale => !!q);

const ETAPES: [Phase, string][] = [
  ['comprendre', 'Comprendre'],
  ['trier', 'Vérifier'],
  ['dire', 'Dire'],
  ['toi', 'À toi'],
];

export function RegleItem({ item, mode, onFait }: { item: ItemRegle; mode: Canal; onFait: (rs: ResultatRegle[]) => void }) {
  const r = item.id ? COURS_REGLE.get(item.id) : undefined;
  const [etape, setEtape] = useState<Etape>(() => lireEtape(item) ?? { phase: item.rappel.length ? 'rappel' : 'comprendre', resultats: [] });
  const [pret, setPret] = useState(false);
  const { phase, resultats } = etape;
  const oral = mode === 'oral';
  const passer = (p: Phase, plus: ResultatOral[] = []) => {
    const e = { phase: p, resultats: [...resultats, ...plus] };
    garderEtape(item, e);
    setPret(false);
    setEtape(e);
    window.scrollTo(0, 0);
  };
  const rappels = useMemo(() => questions(item.rappel, true), [item]);
  const neuves = useMemo(() => (r ? questions(questionsNeuves(r), false) : []), [r]);

  if (phase === 'rappel') {
    const noms = [...new Set(item.rappel.map((c) => c.split('.')[0]))].map((id) => COURS_REGLE.get(id)).filter((x): x is CoursRegle => !!x);
    if (!pret)
      return (
        <section class="rafale rafale-pret regle-pret" data-sol="bas">
          <p class="surtitre">
            <span lang="ja">決まり</span> Les règles d’avant
          </p>
          <h2>Est-ce que ça sort tout seul ?</h2>
          <ul class="formes-cibles">
            {noms.map((x) => (
              <li key={x.id}>
                <b lang="ja">{x.ja}</b>
                <span>{x.nom}</span>
              </li>
            ))}
          </ul>
          <p class="doux">{rappels.length} questions. Une règle tient quand elle sort juste, et vite, trois jours différents.</p>
          <button class="principal plein-large" autoFocus onClick={() => setPret(true)}>
            {oral && <IconeMicro />} C’est parti
          </button>
        </section>
      );
    return <SerieOrale key="rappel" questions={rappels} oral={oral} delai={DELAI_REGLE} onFini={(rs) => passer(r ? 'comprendre' : 'bilan', rs)} />;
  }

  if (phase === 'bilan' || !r) return <Bilan r={r} resultats={resultats} onFin={() => (localStorage.removeItem(CLE), onFait(resultats))} />;

  const rang = ETAPES.findIndex(([p]) => p === phase);
  return (
    <div class="regle-jour">
      <header class="regle-tete">
        <p class="surtitre">
          <span lang="ja">決まり</span> La règle du jour
        </p>
        <ol class="regle-etapes">
          {ETAPES.map(([p, nom], n) => (
            <li key={p} class={n < rang ? 'fait' : n === rang ? 'ici' : ''} aria-current={n === rang ? 'step' : undefined}>
              {nom}
            </li>
          ))}
        </ol>
      </header>
      {phase === 'comprendre' ? (
        <Pages r={r} onFin={() => passer('trier')} />
      ) : phase === 'trier' ? (
        <Trier r={r} onFin={() => passer('dire')} />
      ) : phase === 'dire' ? (
        pret ? (
          <SerieOrale key="dire" questions={neuves} oral={oral} delai={DELAI_REGLE} onFini={(rs) => passer('toi', rs)} />
        ) : (
          <section class="rafale rafale-pret regle-pret">
            <h2>Maintenant, à voix haute</h2>
            <p class="doux">
              {neuves.length} questions. {oral ? 'Parle dès que tu sais' : 'Tape la réponse'} : quand c’est juste, la suivante arrive. Si ça ne vient
              pas, regarde, et elle reviendra à la fin.
            </p>
            {oral && NOMBRES.has(r.id) && (
              <p class="regle-note">
                Le micro écrit les nombres en chiffres, il n’entend pas si tu lis mal. Compare avec la voix qui répond après toi.
              </p>
            )}
            <button class="principal plein-large" autoFocus onClick={() => setPret(true)}>
              {oral && <IconeMicro />} C’est parti
            </button>
          </section>
        )
      ) : (
        <AToi r={r} oral={oral} onFin={() => passer('bilan')} />
      )}
    </div>
  );
}

const Voix = ({ texte }: { texte: string }) => (
  <button type="button" class="voix" onClick={() => parler(texte.replace(/\[[^\]]*\]/g, ''), 'ami')} aria-label="Écouter">
    ♪
  </button>
);

/** Une page de la règle : aussi sur la page du retour, pour la relire. */
export function PageDeRegle({ p }: { p: PageRegle }) {
  return (
    <article class="regle-page">
      <h2>{p.titre}</h2>
      <p class="regle-dit">
        <Ja>{p.dit}</Ja>
      </p>
      {p.lignes && (
        <ul class={`regle-lignes${p.grille ? ' grille' : ''}${p.lignes.some((x) => x.de) ? ' de-a' : ''}`}>
          {p.lignes.map((x, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => parler(x.a.replace(/\[[^\]]*\]/g, ''), 'ami')}
                aria-label={`Écouter ${x.a.replace(/\[[^\]]*\]/g, '')}`}
              >
                <small>{!p.grille && p.lignes![i - 1]?.quand === x.quand ? '' : x.quand}</small>
                <span lang="ja">
                  {x.de && (
                    <>
                      <span class="regle-de">
                        <Ja mode="oui">{x.de}</Ja>
                      </span>
                      <i aria-label="devient">→</i>
                    </>
                  )}
                  <b>
                    <Ja mode="oui">{x.a}</Ja>
                  </b>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {p.exemple && (
        <p class="regle-exemple">
          <span lang="ja">
            <Ja>{p.exemple[0]}</Ja>
            <Voix texte={p.exemple[0]} />
          </span>
          <small>{p.exemple[1]}</small>
        </p>
      )}
    </article>
  );
}

function Pages({ r, onFin }: { r: CoursRegle; onFin: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => () => taire(), []);
  const derniere = n === r.pages.length - 1;
  return (
    <section class="regle-pages">
      {n === 0 && (
        <div class="regle-titre">
          <h1>{r.nom}</h1>
          <p class="doux">{r.pourquoi}</p>
        </div>
      )}
      <PageDeRegle key={n} p={r.pages[n]} />
      {r.pages[n].lignes && <p class="regle-aide">Touche une ligne pour l’entendre, et répète-la.</p>}
      <div class="regle-nav">
        {n > 0 && (
          <button class="secondaire" onClick={() => (taire(), setN(n - 1))}>
            Avant
          </button>
        )}
        <button class="principal" onClick={() => (taire(), derniere ? onFin() : setN(n + 1))}>
          {derniere ? 'J’ai compris' : `Suite (${n + 2} / ${r.pages.length})`}
        </button>
      </div>
    </section>
  );
}

function Trier({ r, onFin }: { r: CoursRegle; onFin: () => void }) {
  const [file, setFile] = useState(() => r.tri.map((_, i) => i));
  const [k, setK] = useState(0);
  const [choisi, setChoisi] = useState<number | null>(null);
  const [vu, choix, bon, pourquoi] = r.tri[file[k]];
  function choisir(n: number) {
    if (choisi !== null) return;
    setChoisi(n);
    if (n === bon) (sonJuste(), vibrer(12));
    else {
      sonFaux();
      // Ratée, elle revient une fois.
      if (k < r.tri.length) setFile((f) => [...f, f[k]]);
    }
  }
  return (
    <section class="regle-tri" key={k}>
      <p class="formes-dis">Laquelle est juste ?</p>
      <p class="regle-vu" lang={/[ぁ-ゖ一-鿿]/.test(vu) ? 'ja' : undefined}>
        <Ja>{vu}</Ja>
      </p>
      <div class="regle-choix">
        {choix.map((c, n) => (
          <button
            key={c}
            class={choisi === null ? '' : n === bon ? 'bon' : n === choisi ? 'mauvais' : 'pale'}
            lang={/[ぁ-ゖ一-鿿]/.test(c) ? 'ja' : undefined}
            aria-pressed={choisi === n}
            onClick={() => choisir(n)}
          >
            <Ja mode="non">{c}</Ja>
          </button>
        ))}
      </div>
      {choisi !== null && (
        <div class="regle-pourquoi" role="status">
          <p>
            <Ja>{pourquoi}</Ja>
          </p>
          <button class="principal plein-large" autoFocus onClick={() => (k + 1 < file.length ? (setK(k + 1), setChoisi(null)) : onFin())}>
            {k + 1 < file.length ? 'Suivante' : 'À voix haute'}
          </button>
        </div>
      )}
    </section>
  );
}

function AToi({ r, oral, onFin }: { r: CoursRegle; oral: boolean; onFin: () => void }) {
  const [n, setN] = useState(0);
  return <MaPhrase key={n} r={r} n={n} oral={oral} onSuite={() => (n + 1 < r.toi.length ? setN(n + 1) : onFin())} />;
}

/** Une phrase vraie : il parle, relit, envoie, et l'IA juge le japonais, jamais le contenu. */
function MaPhrase({ r, n, oral: voulu, onSuite }: { r: CoursRegle; n: number; oral: boolean; onSuite: () => void }) {
  const t = r.toi[n];
  const [refuse, setRefuse] = useState(micro.refuse);
  const oral = voulu && !refuse;
  const [parle, setParle] = useState(false);
  const [texte, setTexte] = useState('');
  const [exemple, setExemple] = useState(false);
  const [attente, setAttente] = useState(false);
  const [verdict, setVerdict] = useState<Jugement | null>(null);
  const [probleme, setProbleme] = useState('');
  const base = useRef('');
  useEffect(() => micro.ecouter(() => setRefuse(micro.refuse)), []);
  useEffect(
    () => () => {
      micro.desarmer();
      taire();
    },
    [],
  );

  function ouvrir() {
    taire();
    attendreMots([]);
    micro.relancer();
    base.current = '';
    setTexte('');
    setVerdict(null);
    setProbleme('');
    setParle(true);
    micro.armer(function ecoute(e) {
      setTexte(base.current + e.fin + e.inter);
      if (e.pose) {
        base.current += e.fin;
        micro.armer(ecoute);
      }
    });
  }
  function fermer() {
    micro.couper();
    setParle(false);
  }
  async function envoyer() {
    const dit = texte.trim();
    if (parle) fermer();
    if (!dit || attente) return;
    if (!iaActive()) {
      setExemple(true);
      return setProbleme('Sans l’IA, compare avec l’exemple : la règle est-elle bien là ?');
    }
    setAttente(true);
    const lire = oral ? (lecteur() ?? (await chargerLecteur().catch(() => null))) : null;
    const j = await juger(exerciceToi(r, n), dit, oral ? { lecture: lire ? lire(dit) : dit } : undefined);
    setAttente(false);
    if (typeof j === 'string') {
      setExemple(true);
      return setProbleme(`${MESSAGE_ECHEC[j]} En attendant, compare avec l’exemple.`);
    }
    setVerdict(j);
    if (j.verdict === 'faux') sonFaux();
    else sonJuste();
  }

  const juste = verdict?.verdict === 'juste';
  return (
    <section class="regle-toi">
      <p class="formes-dis">
        Ta phrase {n + 1} / {r.toi.length}
      </p>
      <h2>
        <Ja>{t.consigne}</Ja>
      </h2>
      {exemple || verdict ? null : (
        <button class="regle-voir" onClick={() => setExemple(true)}>
          Voir un exemple
        </button>
      )}
      {exemple && (
        <p class="regle-exemple">
          <span lang="ja">
            <TexteJa texte={t.exemple[0]} mode="toucher" />
            <Voix texte={t.exemple[0]} />
          </span>
          <small>{t.exemple[1]}</small>
        </p>
      )}
      {(oral || verdict || probleme) && (
        <p class={`regle-dite${texte ? '' : ' vide'}`} lang={texte ? 'ja' : undefined}>
          {texte ||
            (parle ? (
              <>
                <Onde parle /> Je t’écoute
              </>
            ) : (
              'Court et vrai. Prends ton temps avant de parler.'
            ))}
        </p>
      )}
      {verdict && (
        <div class={`regle-verdict ${verdict.verdict}`} role="status">
          <strong>{juste ? 'C’est juste.' : verdict.verdict === 'presque' ? 'Presque.' : 'Pas encore.'}</strong>
          {!juste && verdict.correction && (
            <p class="regle-correction" lang="ja">
              <TexteJa texte={verdict.correction} mode="oui" />
              <Voix texte={verdict.correction} />
            </p>
          )}
          {verdict.explication && <p>{verdict.explication}</p>}
        </div>
      )}
      {probleme && <p class="regle-note">{probleme}</p>}
      {verdict || probleme ? (
        <div class="regle-nav">
          {!juste && (
            <button class="secondaire" onClick={() => (oral ? ouvrir() : (setVerdict(null), setProbleme('')))}>
              {verdict?.correction ? 'La redire' : 'Recommencer'}
            </button>
          )}
          <button class="principal" autoFocus onClick={onSuite}>
            Continuer
          </button>
        </div>
      ) : attente ? (
        <button class="principal plein-large" disabled>
          Je lis ta phrase…
        </button>
      ) : oral ? (
        <BoutonsMicro parle={parle} entendu={texte} onParler={ouvrir} onAnnuler={() => (fermer(), setTexte(''))} onEnvoyer={envoyer} />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            envoyer();
          }}
        >
          <ChampAuto
            class="champ"
            lang="ja"
            value={texte}
            placeholder="Ta phrase en japonais"
            autocomplete="off"
            onInput={(e) => setTexte(e.currentTarget.value)}
          />
          <button class="principal plein-large" disabled={!texte.trim()}>
            Envoyer
          </button>
        </form>
      )}
      {!verdict && !probleme && !parle && !attente && (
        <p class="petites-actions">
          <button onClick={onSuite}>Passer</button>
        </p>
      )}
    </section>
  );
}

function Bilan({ r, resultats, onFin }: { r?: CoursRegle; resultats: ResultatRegle[]; onFin: () => void }) {
  const justes = resultats.filter((x) => x.juste).length;
  const vites = resultats.filter((x) => x.juste && x.temps != null && x.temps < DELAI_REGLE).length;
  const ratees = resultats.filter((x) => !x.juste);
  return (
    <section class="rafale rafale-bilan regle-bilan">
      <header class="rafale-score">
        <span class="rafale-gros">
          {justes}
          <small>/{resultats.length}</small>
        </span>
        <span>
          <strong>{vites} sans hésiter</strong>
          <br />
          <small class="doux">{r ? r.nom : 'Les règles d’avant'}</small>
        </span>
      </header>
      {ratees.length > 0 && (
        <ul class="rafale-liste">
          {ratees.map((x) => {
            const q = questionRegle(x.cle);
            return (
              q && (
                <li key={x.cle} class="v-faux">
                  <p class="rafale-fr">
                    {q.grand}
                    {q.sous ? ` (${q.sous})` : ''}
                  </p>
                  <p class="rafale-dit" lang="ja">
                    {q.reponses[0].kana && q.reponses[0].kana !== q.reponses[0].ja
                      ? `${q.reponses[0].ja}（${q.reponses[0].kana}）`
                      : q.reponses[0].ja}
                    <Voix texte={q.reponses[0].ja} />
                  </p>
                  <p class="rafale-note">{q.regle}</p>
                </li>
              )
            );
          })}
        </ul>
      )}
      <p class="doux">
        {r ? 'Demain, deux questions pour voir si elle reste. ' : ''}
        {r ? 'Essaie de la placer une fois aujourd’hui, même tout seul.' : 'Celles qui coincent encore reviendront demain.'}
      </p>
      <button class="principal plein-large" autoFocus onClick={onFin}>
        Continuer
      </button>
    </section>
  );
}
