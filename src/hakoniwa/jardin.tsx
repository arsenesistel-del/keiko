// 箱庭 Une série de scènes : le monde rêve quelque chose, il le dit, ça arrive. S'il dit autre
// chose, c'est cette autre chose qui arrive ; puis tout se rembobine et il réessaie.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { IconeMicro, Onde } from '../ecrans/keiko';
import { signaler } from '../familier/familier';
import { chargerLecteur, lecteur } from '../lecture';
import { attendreMots, micro } from '../micro';
import { sonFaux, sonJuste, vibrer } from '../sons';
import { NOM, type Id } from './lexique';
import type { Canal, EtatCarte } from '../srs';
import { Ja } from '../ui/ja';
import { TexteJa } from '../ui/furigana';
import { parler, taire } from '../voix';
import {
  atteint,
  betise,
  chapitreDe,
  DEFIS,
  chapitreFini,
  consigne,
  jardinPousse,
  juger,
  noterJardin,
  quiParle,
  motsUtiles,
  regleDuSouci,
  rever,
  sens,
  vraieFaute,
  type Defi,
  type ResultatDefi,
} from './defis';
import { taireBruits } from './bruits';
import { redire } from './monde';
import { acquis, planDe, tropLong } from './plan';
import { Etapes, Plan } from './plan-vue';
import { POUSSES } from './pousses';
import { Toile, useJardin } from './scene';
import './jardin.css';

type Phase = 'pret' | 'reve' | 'dis' | 'joue' | 'gagne' | 'montre' | 'bilan';

interface Message {
  ton: 'autre' | 'presque' | 'souci' | 'bien';
  fr: string;
  /** Ce qu'on a entendu. */
  dit?: string;
  /** Vers quoi aller. */
  piste?: string;
  juste?: string;
}

/** Une phrase juste ne part pas au milieu d'un mot : on attend qu'elle ne bouge plus. */
const STABLE = 480;
/** Sans un mot pendant ce temps, le plan de la phrase vient de lui-même. */
const MURET = 12000;

export function JardinItem({
  defis,
  mode,
  onFait,
  suite = 'Continuer',
  cartes,
}: {
  defis: Defi[];
  mode: Canal;
  onFait: (rs: ResultatDefi[]) => void;
  suite?: string;
  /** Où il en est : le jardin montre ce qui a déjà poussé. */
  cartes?: Record<string, EtatCarte>;
}) {
  const oral = mode === 'oral';
  const toile = useRef<HTMLCanvasElement>(null);
  const couche = useRef<HTMLDivElement>(null);
  const { etat, prise } = useJardin(
    toile,
    couche,
    useMemo(() => cartes && jardinPousse(cartes), []),
  );
  const [phase, setPhase] = useState<Phase>('pret');
  const [k, setK] = useState(0);
  const [texte, setTexte] = useState('');
  const [message, setMessage] = useState<Message | null>(null);
  /** 0 rien, 1 le plan de la phrase, 2 la règle, 3 la phrase a été montrée. */
  const [aide, setAide] = useState(0);
  const [resultats, setResultats] = useState<ResultatDefi[]>([]);
  const [tour, setTour] = useState(0);
  const essais = useRef(0);
  // L'écoute garde sa fonction pendant qu'il demande de l'aide : elle lit l'aide d'ici.
  const aidee = useRef(0);
  aidee.current = aide;
  const rate = useRef<Pick<ResultatDefi, 'dit' | 'regle' | 'pourquoi' | 'essai'>>({});
  const occupe = useRef(false);
  const attente = useRef(0);
  const actuel = useRef('');
  const champ = useRef<HTMLInputElement>(null);
  const x = defis[k];
  const hazu = x.exige === 'hazu';
  const plan = useMemo(() => planDe(x), [x]);
  /** Les blocs déjà dits juste, au mieux depuis le début de la scène. */
  const [blocs, setBlocs] = useState<(0 | 1 | 2)[]>([]);
  const chapitre = chapitreDe(x.id);
  const forme = chapitre?.forme ?? FORMES_LIBRES[x.id.split('.')[1]] ?? '';

  useEffect(() => {
    chargerLecteur().catch(() => {});
    return () => {
      clearTimeout(attente.current);
      micro.desarmer();
      taire();
    };
  }, []);

  // Le décor de la scène suivante est déjà là pendant qu'on lit la consigne.
  useEffect(() => {
    if (etat === 'prete') prise.current!.jardin.poser(x.monde, hazu);
  }, [etat, k]);

  /** Le rêve : la scène voulue se joue une fois, puis tout revient au départ. */
  async function reve() {
    const p = prise.current;
    if (!p) return;
    micro.couper();
    p.bulles.demander(null, null);
    setPhase('reve');
    setMessage(null);
    p.jardin.poser(x.monde, hazu);
    if (hazu) {
      p.bulles.demander(null, x.question!);
      if (oral) await parler(x.question!, 'ami').catch(() => {});
      if (prise.current === p) ecouter();
      return;
    }
    const s = betise(x) ?? rever(x).suite;
    const fini = await p.jardin.jouer(s.evs);
    if (!fini || prise.current !== p) return;
    p.jardin.poser(x.monde);
    ecouter();
  }

  function ecouter() {
    occupe.current = false;
    setTexte('');
    actuel.current = '';
    setPhase('dis');
    setTour((n) => n + 1);
  }

  // Il cherche ses mots : on n'attend pas qu'il demande.
  useEffect(() => {
    if (phase !== 'dis' || aide > 0 || texte) return;
    const id = setTimeout(() => setAide((n) => Math.max(1, n)), MURET);
    return () => clearTimeout(id);
  }, [phase, tour, texte, aide]);

  // Le nom de chacun, tant que c'est à lui de parler.
  useEffect(() => {
    const b = prise.current?.bulles;
    if (!b) return;
    const ids = Object.keys(x.monde.la) as Id[];
    const ceux = phase === 'pret' || phase === 'dis' || phase === 'montre' ? ids.filter((i) => aide > 0 || NOM.get(i)?.genre === 'etre') : [];
    // Dans はず, ce qui est caché ne se nomme pas.
    b.nommer(hazu ? ceux.filter((i) => !cache(x, i)) : ceux);
  }, [phase, k, etat, aide > 0]);

  // Pendant que le micro écoute, le jardin se tait.
  useEffect(() => {
    taireBruits(oral && phase === 'dis');
  }, [phase, tour]);

  useEffect(() => {
    if (phase !== 'dis') return;
    if (!oral) {
      const id = setTimeout(() => champ.current?.focus({ preventScroll: true }), 0);
      return () => clearTimeout(id);
    }
    attendreMots(motsUtiles(x).map((m) => m.ja));
    micro.relancer();
    let base = '';
    micro.armer(function ecoute(e) {
      const dit = base + e.fin + e.inter;
      setTexte(dit);
      actuel.current = dit;
      clearTimeout(attente.current);
      if (atteint(x, dit, lecteur() ?? undefined)) {
        if (e.pose) return void envoyer(dit);
        attente.current = window.setTimeout(() => envoyer(dit), STABLE);
      }
      if (e.pose && !occupe.current) {
        base += e.fin;
        micro.armer(ecoute);
      }
    });
    return () => {
      clearTimeout(attente.current);
      micro.desarmer();
    };
  }, [phase, tour, k]);

  async function envoyer(dit: string) {
    const p = prise.current;
    if (!p || occupe.current) return;
    occupe.current = true;
    clearTimeout(attente.current);
    if (oral) micro.couper();
    setTexte(dit);
    const lire = lecteur() ?? undefined;
    const v = juger(x, dit, lire);
    const a = acquis(plan, dit, lire);
    setBlocs(a);
    const piste = tropLong(x, dit, lire) ? 'Tu en dis plus que la scène. Décris juste ce que tu vois, en une seule idée.' : undefined;
    p.bulles.demander(null, null);
    if (v.issue === 'gagne') {
      const juste = aidee.current < 3;
      setResultats((r) => [...r, { id: x.id, juste, essais: essais.current + 1, modele: x.modele, ...rate.current }]);
      setMessage(v.note ? { ton: 'bien', fr: v.note } : null);
      setPhase('gagne');
      sonJuste();
      vibrer(14);
      signaler('frappe');
      parler(x.modele, 'ami').catch(() => {});
      if ((await p.jardin.jouer(v.suite.evs)) && prise.current === p) void p.jardin.feter();
      return;
    }
    essais.current++;
    const dire = v.issue === 'souci' ? (['inconnu', 'vide'].includes(v.souci.type) ? '' : v.souci.fr) : v.fr;
    if (dire) rate.current.essai ??= { dit, fr: dire };
    // Chaque essai manqué ouvre l'aide d'un cran ; la réponse, elle, ne vient que s'il la demande.
    setAide((n) => Math.max(n, Math.min(2, essais.current)));
    if (v.issue === 'souci') {
      sonFaux();
      if (vraieFaute(v.souci) && !rate.current.dit) rate.current = { ...rate.current, dit, regle: regleDuSouci(v.souci), pourquoi: v.souci.fr };
      // La question d'abord ; la forme juste seulement s'il bute encore.
      setMessage({ ton: 'souci', dit, piste, fr: v.souci.fr, juste: essais.current > 1 ? v.souci.juste : undefined });
      if (v.evs?.length) {
        // Il a essayé pour de vrai : on le voit ne pas y arriver, puis tout revient.
        setPhase('joue');
        const fini = await p.jardin.jouer(v.evs);
        if (!fini || prise.current !== p) return;
        p.jardin.poser(x.monde, hazu);
      }
      p.bulles.demander(quiParle(v.evs ?? [], v.souci.ja), v.souci.ja);
      return ecouter();
    }
    if (v.issue === 'presque') {
      if (v.regle && !rate.current.dit) rate.current = { ...rate.current, dit, regle: v.regle, pourquoi: v.fr };
      p.bulles.demander('kitsune', v.ja);
      setMessage({ ton: 'presque', dit, fr: v.fr });
      return ecouter();
    }
    // Une autre scène : elle arrive pour de bon, puis on rembobine.
    if (!rate.current.dit) rate.current = { ...rate.current, dit, pourquoi: `Ce que ça raconte : ${redire(v.phrase)}.` };
    setPhase('joue');
    setMessage({ ton: 'autre', dit, piste: piste ?? consigne(x).vers, fr: v.fr });
    const fini = await p.jardin.jouer(v.suite.evs);
    if (!fini || prise.current !== p) return;
    p.jardin.poser(x.monde, hazu);
    ecouter();
  }

  const aider = () => setAide(Math.min(2, aide + 1));

  /** Il donne sa langue au chat : la phrase, comment elle se fabrique, et la scène en vrai. */
  async function montrer() {
    const p = prise.current;
    if (!p) return;
    micro.couper();
    occupe.current = true;
    clearTimeout(attente.current);
    p.bulles.demander(null, null);
    setMessage(null);
    setTexte('');
    setAide(3);
    setPhase('montre');
    p.jardin.poser(x.monde, hazu);
    parler(x.modele, 'ami').catch(() => {});
    const r = hazu ? null : rever(x);
    if (r && (await p.jardin.jouer(r.suite.evs)) && prise.current === p) p.jardin.poser(x.monde);
  }
  /** Il la redit, la phrase sous les yeux. */
  function redireLa() {
    const p = prise.current;
    taire();
    p?.jardin.couper();
    p?.jardin.poser(x.monde, hazu);
    ecouter();
  }

  function suivante(rs = resultats) {
    const p = prise.current;
    p?.jardin.couper();
    p?.bulles.demander(null, null);
    taire();
    setMessage(null);
    setTexte('');
    // Un chapitre qui commence au milieu de la série arrive avec son plan.
    setAide(defis[k + 1] && chapitreDe(defis[k + 1].id) !== chapitre ? 1 : 0);
    setBlocs([]);
    essais.current = 0;
    rate.current = {};
    occupe.current = false;
    if (k + 1 >= defis.length) {
      micro.couper();
      setResultats(rs);
      setPhase('bilan');
      return;
    }
    setK(k + 1);
    setPhase('reve');
  }
  function passer() {
    micro.couper();
    const rs = [...resultats, { id: x.id, juste: false, essais: essais.current, modele: x.modele, ...rate.current }];
    setResultats(rs);
    suivante(rs);
  }

  // Après la première scène, chaque nouvelle scène se rêve toute seule.
  useEffect(() => {
    if (k > 0 && phase === 'reve') void reve();
  }, [k]);

  useEffect(() => {
    if (phase !== 'gagne') return;
    const f = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      suivante();
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  });

  if (etat === 'impossible')
    return (
      <section class="rafale rafale-pret" data-sol="bas">
        <h2>Le jardin ne s’ouvre pas ici</h2>
        <p class="doux">Ce navigateur ne peut pas afficher la 3D. La suite de la leçon n’en a pas besoin.</p>
        <button class="principal plein-large" onClick={() => onFait([])}>
          Continuer
        </button>
      </section>
    );

  if (phase === 'bilan') return <Bilan resultats={resultats} cartes={cartes} suite={suite} onFin={() => onFait(resultats)} />;

  const dernier = k + 1 >= defis.length;
  // Pendant qu'il parle, les cases s'allument ; entre deux essais, elles gardent ce qui était juste.
  const allumes = texte ? acquis(plan, texte, lecteur() ?? undefined) : plan.map((_, i) => blocs[i] ?? 0);
  return (
    <section class={`jardin est-${phase}${(phase === 'dis' && aide > 0) || phase === 'montre' ? ' avec-aide' : ''}`}>
      <ol class="rafale-points" aria-label={`Scène ${k + 1} sur ${defis.length}`}>
        {defis.map((d, n) => (
          <li key={d.id + n} class={n < k ? `fait${resultats[n]?.juste === false ? ' rate' : ''}` : n === k ? 'ici' : ''} />
        ))}
      </ol>
      <Toile toile={toile} couche={couche} prise={prise} classe={phase === 'reve' && !hazu ? 'en-reve' : ''} charge={etat === 'charge'} />
      <div class="jardin-bas">
        {phase === 'pret' ? (
          <div class="jardin-pret">
            <h2>{chapitre?.nom ?? 'Ton jardin'}</h2>
            <p>
              {k === 0 && chapitre?.id === 'te'
                ? 'Regarde la scène, puis dis-la en japonais : le jardin fait ce que tu dis, au mot près. Si tu cherches, l’aide vient d’elle-même.'
                : (chapitre?.dit ?? 'Regarde la scène, puis décris-la en japonais.')}
            </p>
            {plan.map(
              (b, i) =>
                b.jumeau && (
                  <p key={i} class="jardin-exemple">
                    <span>{b.regle}</span>
                    <Etapes pas={b.jumeau} />
                  </p>
                ),
            )}
            <button class="principal plein-large" autoFocus disabled={etat !== 'prete'} onClick={reve}>
              {oral && <IconeMicro />} C’est parti
            </button>
          </div>
        ) : (
          <>
            <p class="jardin-forme">
              <b lang="ja">{forme}</b>
              <span>
                {phase === 'reve'
                  ? hazu
                    ? 'Écoute la question'
                    : x.exige === 'interdit'
                      ? 'Voilà ce qu’il s’apprête à faire'
                      : 'Le jardin rêve cette scène'
                  : phase === 'joue'
                    ? 'Voilà ce que tu as dit'
                    : phase === 'gagne' || phase === 'montre'
                      ? ''
                      : ''}
              </span>
            </p>
            {phase === 'dis' && (
              <p class="jardin-sens">
                <b>{consigne(x).fais}</b>
                {hazu
                  ? x.indice
                  : x.exige === 'interdit'
                    ? `${maj(sens(x).replace(/^tu empêches ça : /, ''))} : empêche ça.`
                    : `${intro(x)}${maj(sens(x), !intro(x))}.`}
              </p>
            )}
            {phase === 'montre' ? (
              <div class="jardin-gagne jardin-montre" role="status">
                <p class="jardin-phrase">
                  <TexteJa texte={x.modele} mode="oui" />
                </p>
                <p class="doux">{maj(sens(x))}.</p>
                <Plan blocs={plan} etats={plan.map(() => 0)} aide={3} />
                <button class="principal plein-large" autoFocus onClick={redireLa}>
                  {oral && <IconeMicro />} À moi de la dire
                </button>
                <p class="petites-actions">
                  <button onClick={() => parler(x.modele, 'ami')}>♪ Réécouter</button>
                  <button onClick={passer}>{dernier ? 'Voir le bilan' : 'Scène suivante'}</button>
                </p>
              </div>
            ) : phase === 'gagne' ? (
              <div class="jardin-gagne" role="status">
                <p class="jardin-phrase">
                  <TexteJa texte={x.modele} mode="oui" />
                </p>
                {message && <p class="doux">{message.fr}</p>}
                <button class="principal plein-large" autoFocus onClick={() => suivante()}>
                  {dernier ? 'Voir le bilan' : 'Scène suivante'}
                </button>
                <p class="petites-actions">
                  <button onClick={() => parler(x.modele, 'ami')}>♪ Réécouter</button>
                </p>
              </div>
            ) : (
              <>
                {message && (
                  <div class={`jardin-message ton-${message.ton}`} role="status">
                    {message.dit && <small lang="ja">{message.dit}</small>}
                    <p>{message.ton === 'autre' ? maj(message.fr) : message.fr}</p>
                    {message.piste && <small class="jardin-vers">{message.piste}</small>}
                    {/* La phrase entière est déjà juste en dessous quand elle est dévoilée. */}
                    {message.juste && aide < 3 && (
                      <p class="jardin-juste">
                        <TexteJa texte={message.juste} mode="oui" />
                      </p>
                    )}
                  </div>
                )}
                {phase === 'dis' &&
                  (aide >= 3 ? (
                    <p class="jardin-modele">
                      <TexteJa texte={x.modele} mode="oui" />
                      <small>Dis-la sans la lire, si tu peux.</small>
                    </p>
                  ) : (
                    aide > 0 && <Plan blocs={plan} etats={allumes} aide={aide} regle={!message?.juste} />
                  ))}
                {phase === 'dis' &&
                  (oral ? (
                    <>
                      <p class={`jardin-entendu${texte ? '' : ' vide'}`} lang="ja">
                        {texte || (
                          <>
                            <Onde parle /> <span lang="fr">Parle</span>
                          </>
                        )}
                      </p>
                      <div class="jardin-boutons">
                        <button class="secondaire" disabled={!texte} onClick={ecouter}>
                          Effacer
                        </button>
                        <button class="principal" disabled={!texte} onClick={() => envoyer(actuel.current)}>
                          C’est dit
                        </button>
                      </div>
                    </>
                  ) : (
                    <form
                      class="jardin-clavier"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (texte.trim()) void envoyer(texte.trim());
                      }}
                    >
                      <input
                        ref={champ}
                        class="champ"
                        lang="ja"
                        value={texte}
                        placeholder="En japonais"
                        autocomplete="off"
                        onInput={(e) => setTexte((e.target as HTMLInputElement).value)}
                      />
                      <button class="principal" disabled={!texte.trim()}>
                        C’est dit
                      </button>
                    </form>
                  ))}
                {phase === 'dis' && (
                  <p class="petites-actions">
                    <button onClick={reve}>{hazu ? 'Réécouter' : 'Revoir'}</button>
                    {aide < 2 && <button onClick={aider}>{['Aide-moi', 'La règle'][aide]}</button>}
                    {aide < 3 ? <button onClick={montrer}>Montre-moi</button> : <button onClick={passer}>Scène suivante</button>}
                  </p>
                )}
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}

const maj = (s: string, oui = true) => (oui ? s.replace(/^./, (c) => c.toUpperCase()) : s);
/** « Il fait trop sombre : », quand la scène a une raison qui ne se voit pas bien. */
const intro = (x: Defi) => {
  const i = x.exige === 'hazu' ? undefined : (DEFIS.get(x.id)?.indice ?? x.indice);
  return i ? `${i} : ` : '';
};
const cache = (x: Defi, id: Id) => x.monde.la[id] === 'ie' || x.monde.la[id] === 'hako' || x.monde.cache?.includes(id);

const FORMES_LIBRES: Record<string, string> = {
  hoshii: '～に～てほしい',
  ba: '～ば',
  tara: '～たら',
  donner: '～が～に～をあげる',
  nai: '～ないで',
  suite: '～て、～て',
  pot: '～える・～られる',
};

function Bilan({
  resultats,
  cartes,
  suite,
  onFin,
}: {
  resultats: ResultatDefi[];
  cartes?: Record<string, EtatCarte>;
  suite: string;
  onFin: () => void;
}) {
  // Un chapitre qui vient de se finir fait pousser quelque chose.
  const pousse = useMemo(() => {
    if (!cartes) return null;
    const apres = { ...cartes, ...noterJardin(cartes, resultats, new Date()) };
    const c = Object.keys(POUSSES).find((id) => chapitreFini(apres, id) && !chapitreFini(cartes, id));
    return c ? POUSSES[c] : null;
  }, []);
  const justes = resultats.filter((r) => r.juste).length;
  return (
    <section class="rafale rafale-bilan jardin-bilan">
      <header class="rafale-score">
        <span class="rafale-gros">
          {justes}
          <small>/{resultats.length}</small>
        </span>
        <span>
          <strong>
            scène{justes > 1 ? 's' : ''} dite{justes > 1 ? 's' : ''} par toi
          </strong>
          <br />
          <small class="doux">{resultats.filter((r) => r.juste && r.essais === 1).length} du premier coup</small>
        </span>
      </header>
      {pousse && (
        <p class="jardin-pousse">
          <b>
            <Ja>{pousse.ja}</Ja>
          </b>
          <span>{pousse.fr}, pour toujours dans ton jardin.</span>
        </p>
      )}
      <ul class="rafale-liste">
        {resultats.map((r, i) => {
          const x = r.juste ? undefined : DEFIS.get(r.id);
          const plan = x && planDe(x);
          const dit = r.dit ?? r.essai?.dit;
          return (
            <li key={i} class={r.juste ? 'v-juste' : 'v-presque'}>
              <p class="rafale-dit">
                <TexteJa texte={r.modele} mode="oui" />
                <button class="jardin-ecouter" aria-label="Écouter" onClick={() => parler(r.modele, 'ami')}>
                  ♪
                </button>
              </p>
              {dit && (
                <p class="rafale-fr">
                  Toi : <span lang="ja">{dit}</span>
                  <br />
                  {r.pourquoi ?? r.essai?.fr}
                </p>
              )}
              {plan && (
                <Plan
                  blocs={plan}
                  etats={dit ? acquis(plan, dit, lecteur() ?? undefined) : plan.map(() => 0 as const)}
                  aide={3}
                  ecart
                  regle={!!dit}
                />
              )}
            </li>
          );
        })}
      </ul>
      <button class="principal plein-large" autoFocus onClick={onFin}>
        {suite}
      </button>
    </section>
  );
}
