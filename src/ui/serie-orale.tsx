// La série à voix haute : une intention, on parle, et dès que c'est juste la suivante arrive toute
// seule. Le micro écoute sans s'arrêter. Une question ratée montre sa règle, puis revient une fois à
// la fin. L'échauffement 活用, la règle du jour 決まり et les phrases de Riho 先生の言葉 s'en servent.

import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { signaler } from '../familier/familier';
import { chargerLecteur, lecteur } from '../lecture';
import { attendreMots, instantVoix, micro } from '../micro';
import { sonFaux, sonJuste, vibrer } from '../sons';
import { parler, taire, type Role } from '../voix';
import { Onde } from '../ecrans/keiko';
import { TexteJa } from './furigana';
import '../oral.css';
import '../katsuyo.css';
import '../regles.css';

export interface QuestionOrale {
  cle: string;
  /** L'intention, en rouge. */
  haut: ComponentChildren;
  /** Ce qu'on lit en grand. */
  grand: ComponentChildren;
  sous?: string;
  modele: { ja: string; kana?: string };
  /** La réponse affichée ; sinon le modèle. */
  montre?: ComponentChildren;
  /** Tous les mots que le micro peut attendre. */
  attendre: string[];
  /** `souple` : il demande la réponse, un son parasite ne casse plus le verdict. */
  juger: (dits: string[], lire: ((s: string) => string) | undefined, souple: boolean) => { juste: boolean; note?: string };
  regle?: string;
  astuce?: (dit: string) => string | undefined;
  /** Le micro écrit 6日 quoi qu'on dise : après une bonne réponse, on fait entendre la bonne lecture. */
  confirmer?: boolean;
  /** Découverte : la phrase reste à l'écran, on l'écoute puis on la redit. Rien n'est noté. */
  avecTexte?: boolean;
  /** Une question posée à voix haute avant qu'il réponde. */
  annonce?: string;
}

export interface ResultatOral {
  cle: string;
  juste: boolean;
  dit: string;
  /** Temps avant le premier mot (ms). */
  temps: number | null;
}

type Phase = 'ecoute' | 'tir' | 'juste' | 'rate';

/** Le temps de voir la réponse s'allumer avant la suivante. */
const PAUSE = 850;

interface Props {
  questions: QuestionOrale[];
  oral: boolean;
  delai: number;
  voix?: Role;
  /** « Voir la forme », « Voir la phrase ». */
  voir?: string;
  onFini: (rs: ResultatOral[]) => void;
}

export function SerieOrale({ questions: qs, oral, delai, voix = 'ami', voir = 'Voir la réponse', onFini }: Props) {
  /** Les questions dans l'ordre, celles qu'on a ratées revenant à la fin. */
  const [file, setFile] = useState<number[]>(() => qs.map((_, i) => i));
  const [k, setK] = useState(0);
  const depart = (n: number): Phase => (qs[file[n]]?.avecTexte || qs[file[n]]?.annonce ? 'ecoute' : 'tir');
  const [phase, setPhase] = useState<Phase>(() => depart(0));
  const resultats = useRef<ResultatOral[]>([]);
  const [texte, setTexte] = useState('');
  const [parle, setParle] = useState(false);
  /** La voix est partie (repérée au son) : la barre du temps s'arrête là. */
  const [parti, setParti] = useState(false);
  const [note, setNote] = useState('');
  const debut = useRef(0);
  const premier = useRef<number | null>(null);
  const base = useRef('');
  const fini = useRef(false);
  const champ = useRef<HTMLInputElement>(null);
  const q = qs[file[k]];
  const reprise = k >= qs.length;

  useEffect(() => {
    chargerLecteur().catch(() => {});
    return () => {
      micro.desarmer();
      taire();
    };
  }, []);

  // La phrase à découvrir, ou la question posée, s'écoute d'abord, micro fermé : il entendrait la voix.
  useEffect(() => {
    if (phase !== 'ecoute') return;
    let vivant = true;
    const suite = () => vivant && setPhase('tir');
    const secours = setTimeout(suite, 9000);
    parler(q.annonce ?? q.modele.ja, voix, q.annonce ? 1 : 0.9).then(suite, suite);
    return () => {
      vivant = false;
      clearTimeout(secours);
    };
  }, [phase, k]);

  useEffect(() => {
    if (phase !== 'tir') return;
    debut.current = performance.now();
    premier.current = null;
    setParti(false);
    base.current = '';
    fini.current = false;
    setTexte('');
    setNote('');
    if (!oral) {
      const id = setTimeout(() => champ.current?.focus(), 0);
      return () => clearTimeout(id);
    }
    attendreMots(q.attendre);
    micro.relancer();
    setParle(true);
    micro.armer(function ecoute(e) {
      if ((e.fin || e.inter) && premier.current === null) {
        premier.current = Math.max(0, instantVoix(debut.current) - debut.current);
        setParti(true);
      }
      const dit = base.current + e.fin + e.inter;
      setTexte(dit);
      verifier([dit, ...e.cands]);
      if (e.pose && !fini.current) {
        base.current += e.fin;
        micro.armer(ecoute);
      }
    });
    // Le début de la voix, au son : bien avant le texte reconnu.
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

  function noter(juste: boolean, dit: string) {
    // La reprise fait redire ; c'est le premier essai qui compte.
    if (!reprise && !q.avecTexte) resultats.current[file[k]] = { cle: q.cle, juste, dit, temps: dit ? premier.current : null };
  }

  function arreter() {
    fini.current = true;
    if (!oral) return;
    micro.couper();
    setParle(false);
  }

  function verifier(dits: string[], souple = false): boolean {
    if (fini.current) return true;
    const v = q.juger(dits, lecteur() ?? undefined, souple);
    if (!v.juste) return false;
    arreter();
    noter(true, dits[0]);
    setNote(v.note ?? '');
    sonJuste();
    vibrer(12);
    signaler('frappe');
    setPhase('juste');
    return true;
  }

  function montrer() {
    if (fini.current || verifier([texte], true)) return;
    arreter();
    // Une découverte ne se rate pas : elle revient de mémoire en fin de série.
    if (q.avecTexte) return suivante();
    noter(false, texte.trim());
    if (!reprise) setFile((f) => [...f, f[k]]);
    sonFaux();
    setPhase('rate');
    parler(q.modele.ja, voix);
  }

  function avancer(longueur: number) {
    if (k + 1 >= longueur) return onFini(resultats.current.filter(Boolean));
    setK(k + 1);
    setPhase(depart(k + 1));
  }
  const suivante = () => avancer(file.length);

  /** Le micro s'est trompé : la réponse compte, et ne revient pas. */
  function jeLaiDite() {
    if (!reprise) {
      const r = resultats.current[file[k]];
      if (r) r.juste = true;
      setFile((f) => f.slice(0, -1));
    }
    sonJuste();
    avancer(file.length - (reprise ? 0 : 1));
  }

  useEffect(() => {
    if (phase !== 'juste') return;
    let vivant = true;
    const suite = () => {
      if (!vivant) return;
      vivant = false;
      suivante();
    };
    if (q.confirmer && !note) parler(q.modele.ja, voix).then(() => setTimeout(suite, 350), suite);
    const id = setTimeout(suite, note ? PAUSE * 3 : q.confirmer ? 4000 : PAUSE);
    return () => {
      vivant = false;
      clearTimeout(id);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'rate' && !(phase === 'tir' && oral)) return;
    const f = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (phase === 'rate') suivante();
      else montrer();
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  });

  const lecture = q.modele.kana && q.modele.kana !== q.modele.ja ? q.modele.kana : '';
  const modele = (
    <>
      <p class={`formes-mot${q.modele.ja.length > 12 ? ' long' : ''}`} lang="ja">
        {q.montre ?? (lecture ? q.modele.ja : <TexteJa texte={q.modele.ja} mode="oui" />)}
      </p>
      {lecture && !q.montre && (
        <p class="formes-lecture" lang="ja">
          {lecture}
        </p>
      )}
    </>
  );
  const astuce = phase === 'rate' ? q.astuce?.(texte) : undefined;
  return (
    <section class={`rafale rafale-tir formes-tir est-${phase}${q.avecTexte ? ' avec-texte' : ''}`} key={k}>
      <ol class="rafale-points" aria-label={reprise ? 'Reprise' : `Question ${k + 1} sur ${qs.length}`}>
        {qs.map((_, n) => (
          <li key={n} class={reprise || n < k ? `fait${resultats.current[n]?.juste === false ? ' rate' : ''}` : n === k ? 'ici' : ''} />
        ))}
      </ol>
      <div class={`formes-carte${parti ? ' parti' : ''}`} style={{ '--delai': `${delai}ms` }}>
        <p class="formes-dis">{q.haut}</p>
        <p class="formes-fr">{q.grand}</p>
        {q.sous && <p class="formes-sous">{q.sous}</p>}
        <i class="formes-temps" aria-hidden="true" />
      </div>
      {q.avecTexte && phase !== 'juste' && phase !== 'rate' && <div class="formes-reponse">{modele}</div>}
      {phase === 'ecoute' ? (
        <>
          <p class="rafale-entendu vide">Écoute</p>
          <button class="secondaire plein-large" onClick={() => (taire(), setPhase('tir'))}>
            {q.avecTexte ? 'Je la dis' : 'Je réponds'}
          </button>
        </>
      ) : phase === 'tir' ? (
        oral ? (
          <>
            <p class={`rafale-entendu${texte ? '' : ' vide'}`} lang={texte ? 'ja' : undefined}>
              {texte || (
                <>
                  <Onde parle={parle} /> {q.avecTexte ? 'À toi, redis-la' : 'Parle'}
                </>
              )}
            </p>
            {q.avecTexte ? (
              <>
                <button class="secondaire plein-large" onClick={montrer}>
                  Je l’ai dite
                </button>
                <p class="petites-actions">
                  <button onClick={() => (micro.couper(), setPhase('ecoute'))}>♪ Réécouter</button>
                </p>
              </>
            ) : (
              <button class="secondaire plein-large" onClick={montrer}>
                {voir}
              </button>
            )}
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              montrer();
            }}
          >
            <input
              ref={champ}
              class="champ"
              lang="ja"
              value={texte}
              placeholder="En japonais"
              autocomplete="off"
              onInput={(e) => {
                if (premier.current === null) {
                  premier.current = performance.now() - debut.current;
                  setParti(true);
                }
                setTexte((e.target as HTMLInputElement).value);
              }}
            />
            <button class="principal plein-large">Vérifier</button>
          </form>
        )
      ) : (
        <div class="formes-reponse" role="status">
          {modele}
          {phase === 'rate' ? (
            <>
              {texte.trim() && (
                <p class="formes-dit" lang="ja">
                  <s>{texte}</s>
                </p>
              )}
              {q.regle && <p class="formes-regle">{q.regle}</p>}
              {astuce && <p class="doux">{astuce}</p>}
              <button class="principal plein-large" autoFocus onClick={suivante}>
                Suivante
              </button>
              <p class="petites-actions">
                <button onClick={() => parler(q.modele.ja, voix)}>♪ Réécouter</button>
                {texte.trim() && <button onClick={jeLaiDite}>Je l’ai bien dite</button>}
              </p>
            </>
          ) : (
            note && <p class="doux">{note}</p>
          )}
        </div>
      )}
    </section>
  );
}
