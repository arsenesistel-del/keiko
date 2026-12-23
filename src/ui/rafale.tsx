// 瞬間作文 La rafale, dans la leçon : six idées en français, à dire en japonais l'une après
// l'autre, trois secondes pour commencer. On appuie une fois pour partir ; ensuite le micro
// écoute chaque idée, et c'est toi qui passes à la suivante. Le verdict vient à la fin.

import { useEffect, useRef, useState } from 'preact/hooks';
import { EXERCICES } from '../kata/moteur';
import { iaActive, juger } from '../ia';
import { chargerLecteur, lecteur } from '../lecture';
import { attendreMots, instantVoix, micro } from '../micro';
import { signaler } from '../familier/familier';
import { sonFaux, sonJuste, vibrer } from '../sons';
import { parler } from '../voix';
import type { Canal } from '../srs';
import { bilanRafale, DELAI_RAFALE, jugerRafale, type PhraseRafale, type ReponseRafale } from '../rafale';
import { JOURS_POUR_TENIR, REGLE } from '../kihon';
import { IconeMicro, Onde } from '../ecrans/keiko';
import '../oral.css';
import '../retour.css';

type Phase = 'pret' | 'tir' | 'bilan';

const secondes = (ms: number | null) => (ms == null ? '–' : `${(ms / 1000).toFixed(1).replace('.', ',')} s`);

interface Props {
  phrases: PhraseRafale[];
  mode: Canal;
  /** 基本 La série travaille une règle de base (`cible`), ou fait le tour de celles que Keiko n'a pas encore vues. */
  kihon?: { cible?: string };
  /** Jours où la règle visée est déjà passée. */
  jours?: number;
  onFait: (rs: ReponseRafale[]) => void;
}

export function RafaleItem({ phrases, mode, kihon, jours = 0, onFait }: Props) {
  const cible = kihon?.cible ? REGLE.get(kihon.cible) : undefined;
  const oral = mode === 'oral';
  const [phase, setPhase] = useState<Phase>('pret');
  const [k, setK] = useState(0);
  const [reponses, setReponses] = useState<ReponseRafale[]>([]);
  const [texte, setTexte] = useState('');
  const [parle, setParle] = useState(false);
  /** La voix est partie : le chrono s'arrête là, quoi que fasse la reconnaissance ensuite. */
  const [parti, setParti] = useState(false);
  const debut = useRef(0);
  const premier = useRef<number | null>(null);
  const cands = useRef<string[]>([]);
  const base = useRef('');
  const champ = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chargerLecteur().catch(() => {});
    return () => micro.desarmer();
  }, []);

  // Une idée apparaît : le chrono part, le micro écoute (au clavier, le champ prend la main).
  useEffect(() => {
    if (phase !== 'tir') return;
    debut.current = performance.now();
    premier.current = null;
    setParti(false);
    cands.current = [];
    base.current = '';
    setTexte('');
    if (!oral) {
      setTimeout(() => champ.current?.focus(), 0);
      return;
    }
    attendreMots(phrases[k].reponses.map((r) => r.ja));
    micro.relancer();
    setParle(true);
    micro.armer(function suite(e) {
      if ((e.fin || e.inter) && premier.current === null) {
        premier.current = Math.max(0, instantVoix(debut.current) - debut.current);
        setParti(true);
      }
      cands.current = e.cands;
      setTexte(base.current + e.fin + e.inter);
      if (e.pose) {
        base.current = base.current + e.fin;
        micro.armer(suite);
      }
    });
    // Le micro repère le début de la voix au son, bien avant que le texte arrive.
    const guet = setInterval(() => {
      const v = micro.debutVoix;
      if (v === null || v < debut.current) return;
      premier.current ??= Math.max(0, v - debut.current);
      setParti(true);
      clearInterval(guet);
    }, 80);
    return () => {
      clearInterval(guet);
      micro.desarmer();
    };
  }, [phase, k]);

  function suivante(passer = false) {
    const p = phrases[k];
    const dit = passer ? '' : texte.trim();
    if (oral) {
      micro.couper();
      setParle(false);
    }
    const lire = lecteur() ?? undefined;
    const j = jugerRafale(p, dit ? [dit, ...cands.current] : [], lire);
    const r: ReponseRafale = { id: p.id, dit, temps: dit ? premier.current : null, verdict: j.verdict, note: j.note };
    const suite = [...reponses, r];
    setReponses(suite);
    vibrer(12);
    signaler('frappe');
    if (k + 1 < phrases.length) setK(k + 1);
    else {
      setPhase('bilan');
      verifier(suite);
    }
  }

  /** Ce que le jugement sur place ne reconnaît pas part à l'IA, toutes les phrases en même temps. */
  async function verifier(rs: ReponseRafale[]) {
    if (!iaActive()) return;
    await Promise.all(
      rs.map(async (r, i) => {
        if (r.verdict !== 'a-voir') return;
        const ex = EXERCICES.get(r.id);
        if (!ex) return;
        const lire = lecteur();
        const j = await juger({ ...ex, palier: 3 }, r.dit, oral && lire ? { lecture: lire(r.dit) } : undefined);
        if (typeof j === 'string') return;
        setReponses((t) =>
          t.map((x, n) =>
            n === i
              ? {
                  ...x,
                  verdict: j.verdict,
                  note: j.explication || undefined,
                  correction: j.correction && j.correction !== x.dit ? j.correction : undefined,
                }
              : x,
          ),
        );
      }),
    );
  }

  // Au clavier : Entrée passe à la suivante ; Espace aussi au micro, pour garder les mains libres.
  useEffect(() => {
    if (phase !== 'tir') return;
    const f = (e: KeyboardEvent) => {
      if (oral && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        suivante();
      }
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  });

  if (phase === 'pret' && kihon)
    return (
      <section class="rafale rafale-pret kihon-pret" data-sol="bas">
        <p class="surtitre">
          <span lang="ja">基本</span> {cible ? 'La base du jour' : 'Le tour des bases'}
        </p>
        {cible ? (
          <>
            <p class="kihon-forme" lang="ja">
              {cible.ja}
            </p>
            <h2>{cible.nom}</h2>
            <p class="kihon-regle">{cible.dit}</p>
            <p class="kihon-piege" lang="ja">
              <s>{cible.piege[0]}</s> <b>{cible.piege[1]}</b>
            </p>
            <p class="doux">
              {phrases.length} phrases courtes, à lancer en moins de {DELAI_RAFALE / 1000} secondes.{' '}
              {phrases.filter((p) => p.regle === cible.id).length} demandent cette règle, les autres non.
            </p>
            <p class="kihon-jours" aria-label={`${jours} jours réussis sur ${JOURS_POUR_TENIR}`}>
              {Array.from({ length: JOURS_POUR_TENIR }, (_, n) => (
                <i key={n} class={n < jours ? 'fait' : ''} />
              ))}
              <small>{jours ? `Réussie ${jours} jour${jours > 1 ? 's' : ''} sur ${JOURS_POUR_TENIR}` : `À réussir ${JOURS_POUR_TENIR} jours`}</small>
            </p>
          </>
        ) : (
          <>
            <h2>Qu’est-ce qui sort tout seul ?</h2>
            <p class="doux">
              {phrases.length} phrases simples, une règle de base chacune. Lance-toi en moins de {DELAI_RAFALE / 1000} secondes : Keiko repère celles
              qui t’échappent et te les fera travailler.
            </p>
          </>
        )}
        <button class="principal plein-large" autoFocus onClick={() => setPhase('tir')}>
          {oral && <IconeMicro />} C’est parti
        </button>
      </section>
    );

  if (phase === 'pret')
    return (
      <section class="rafale rafale-pret" data-sol="bas">
        <p class="rafale-kanji" lang="ja" aria-hidden="true">
          瞬間作文
        </p>
        <h2>La rafale</h2>
        <p class="doux">
          {phrases.length} idées que tu sais déjà dire. Commence chacune en moins de {DELAI_RAFALE / 1000} secondes, sans chercher la phrase parfaite.
          Rien n’est corrigé avant la fin.
        </p>
        <ol class="rafale-points" aria-hidden="true">
          {phrases.map((p) => (
            <li key={p.id} />
          ))}
        </ol>
        <button class="principal plein-large" autoFocus onClick={() => setPhase('tir')}>
          {oral && <IconeMicro />} C’est parti
        </button>
      </section>
    );

  if (phase === 'tir') {
    const p = phrases[k];
    return (
      <section class="rafale rafale-tir" key={k}>
        <ol class="rafale-points" aria-label={`Idée ${k + 1} sur ${phrases.length}`}>
          {phrases.map((x, n) => (
            <li key={x.id} class={n < k ? 'fait' : n === k ? 'ici' : ''} />
          ))}
        </ol>
        <div
          class={`rafale-chrono${parti ? ` parti${(premier.current ?? Infinity) < DELAI_RAFALE ? ' a-temps' : ''}` : ''}`}
          style={{ '--delai': `${DELAI_RAFALE}ms` }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 120 120">
            <circle class="fond" cx="60" cy="60" r="54" />
            <circle class="reste" cx="60" cy="60" r="54" />
          </svg>
          <span class="rafale-num">{parti && premier.current != null ? secondes(premier.current) : k + 1}</span>
        </div>
        <p class="rafale-idee">{p.fr}</p>
        {oral ? (
          <>
            <p class={`rafale-entendu${texte ? '' : ' vide'}`} lang="ja">
              {texte || (
                <>
                  <Onde parle={parle} /> Parle
                </>
              )}
            </p>
            <button class="principal plein-large" onClick={() => suivante()}>
              {k + 1 < phrases.length ? 'Suivante' : 'Fini'}
              <span class="touche" aria-hidden="true">
                Espace
              </span>
            </button>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              suivante();
            }}
          >
            <input
              ref={champ}
              class="champ"
              lang="ja"
              value={texte}
              placeholder="En japonais, vite"
              onInput={(e) => {
                if (premier.current === null) {
                  premier.current = performance.now() - debut.current;
                  setParti(true);
                }
                setTexte((e.target as HTMLInputElement).value);
              }}
            />
            <button class="principal plein-large">{k + 1 < phrases.length ? 'Suivante' : 'Fini'}</button>
          </form>
        )}
        <button class="oral-lien rafale-passer" onClick={() => suivante(true)}>
          Je passe
        </button>
      </section>
    );
  }

  const b = bilanRafale(reponses);
  const enCours = reponses.some((r) => r.verdict === 'a-voir') && iaActive();
  return (
    <section class="rafale rafale-bilan">
      <header class="rafale-score">
        <span class="rafale-gros">
          {b.justes}
          <small>/{phrases.length}</small>
        </span>
        <span>
          <strong>
            {b.reflexes} réflexe{b.reflexes > 1 ? 's' : ''}
          </strong>{' '}
          sous {DELAI_RAFALE / 1000} s
          <br />
          <small class="doux">{b.moyenne != null ? `${secondes(b.moyenne)} en moyenne avant de parler` : ''}</small>
        </span>
      </header>
      <ul class="rafale-liste">
        {reponses.map((r, n) => {
          const p = phrases[n];
          const modele = p.reponses[0].ja;
          return (
            <li key={r.id} class={`v-${r.verdict}`}>
              <p class="rafale-fr">{p.fr}</p>
              {r.dit ? (
                <p lang="ja" class="rafale-dit">
                  {r.dit}
                  <span class="rafale-temps">{secondes(r.temps)}</span>
                </p>
              ) : (
                <p class="doux">Passée</p>
              )}
              {r.verdict !== 'juste' && (
                <p lang="ja" class="rafale-modele">
                  <button class="oral-lien" onClick={() => parler(r.correction ?? modele, 'ami')} aria-label="Écouter">
                    ♪
                  </button>{' '}
                  {r.correction ?? modele}
                </p>
              )}
              {r.note && <p class="doux rafale-note">{r.note}</p>}
              {r.verdict !== 'juste' && p.regle && REGLE.has(p.regle) && (
                <p class="kihon-rappel">
                  <b>{REGLE.get(p.regle)!.nom}.</b> {REGLE.get(p.regle)!.dit}
                </p>
              )}
              {r.verdict === 'a-voir' &&
                (iaActive() ? (
                  <p class="doux">On vérifie…</p>
                ) : (
                  <p class="petites-actions">
                    <button
                      onClick={() => {
                        sonJuste();
                        setReponses((t) => t.map((x, m) => (m === n ? { ...x, verdict: 'juste' } : x)));
                      }}
                    >
                      C’était juste
                    </button>
                    <button
                      onClick={() => {
                        sonFaux();
                        setReponses((t) => t.map((x, m) => (m === n ? { ...x, verdict: 'faux' } : x)));
                      }}
                    >
                      Non
                    </button>
                  </p>
                ))}
            </li>
          );
        })}
      </ul>
      <button class="principal plein-large" disabled={enCours} onClick={() => onFait(reponses)}>
        {enCours ? 'On vérifie…' : 'Continuer'}
      </button>
    </section>
  );
}
