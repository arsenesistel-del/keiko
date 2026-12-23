// 活用 L'échauffement : dix verbes, une intention chacun. Le micro écoute sans s'arrêter ; dès que
// la forme est là, elle s'allume et la suivante arrive toute seule. Une forme ratée montre sa
// règle sur ce verbe précis, puis revient une fois à la fin de la série.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { signaler } from '../familier/familier';
import { bilanFormes, DELAI_FORME, expliquer, FORME, jugerForme, question, type Question, type ResultatForme, type Tir } from '../katsuyo';
import { chargerLecteur, lecteur } from '../lecture';
import { attendreMots, instantVoix, micro } from '../micro';
import { sonFaux, sonJuste, vibrer } from '../sons';
import type { Canal } from '../srs';
import { parler } from '../voix';
import { IconeMicro, Onde } from '../ecrans/keiko';
import '../oral.css';
import '../katsuyo.css';

type Phase = 'pret' | 'tir' | 'juste' | 'rate' | 'bilan';

/** Le temps de voir la forme s'allumer avant la suivante. */
const PAUSE = 850;
const secondes = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;

interface Props {
  tirs: Tir[];
  mode: Canal;
  onFait: (rs: ResultatForme[]) => void;
  /** Le bouton de la fin. */
  suite?: string;
}

const Mot = ({ q }: { q: Question }) => (
  <span lang="ja">
    <small>{q.avant.ja}</small>
    {q.mots[0].ja}
  </span>
);

export function FormesItem({ tirs, mode, onFait, suite = 'Continuer' }: Props) {
  const oral = mode === 'oral';
  const qs = useMemo(() => tirs.map(question).filter((q): q is Question => !!q), [tirs]);
  const [phase, setPhase] = useState<Phase>('pret');
  /** Les questions dans l'ordre, celles qu'on a ratées revenant à la fin. */
  const [file, setFile] = useState<number[]>(() => qs.map((_, i) => i));
  const [k, setK] = useState(0);
  const [resultats, setResultats] = useState<ResultatForme[]>([]);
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
    return () => micro.desarmer();
  }, []);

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
    attendreMots([q.modele.ja]);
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
    // La reprise fait redire la forme ; c'est le premier essai qui compte.
    if (!reprise) setResultats((r) => [...r, { ...tirs[file[k]], juste, dit, temps: dit ? premier.current : null }]);
  }

  function verifier(dits: string[]): boolean {
    if (fini.current) return true;
    const v = jugerForme(q, dits, lecteur() ?? undefined);
    if (!v.juste) return false;
    fini.current = true;
    if (oral) {
      micro.couper();
      setParle(false);
    }
    noter(true, dits[0]);
    setNote(v.particule ? `La forme est bonne. On dit ${v.particule} ${q.verbe.verbe.replace(/\[[^\]]*\]/g, '')}.` : '');
    sonJuste();
    vibrer(12);
    signaler('frappe');
    setPhase('juste');
    return true;
  }

  function montrer() {
    if (fini.current || verifier([texte])) return;
    fini.current = true;
    if (oral) {
      micro.couper();
      setParle(false);
    }
    noter(false, texte.trim());
    if (!reprise) setFile((f) => [...f, f[k]]);
    sonFaux();
    setPhase('rate');
    parler(q.modele.ja, 'ami');
  }

  function suivante() {
    if (k + 1 < file.length) {
      setK(k + 1);
      setPhase('tir');
    } else setPhase('bilan');
  }

  /** Le micro s'est trompé : la forme compte, et ne revient pas. */
  function jeLaiDite() {
    if (!reprise) {
      setResultats((r) => r.map((x, i) => (i === r.length - 1 ? { ...x, juste: true } : x)));
      setFile((f) => f.slice(0, -1));
    }
    sonJuste();
    if (k + 1 < file.length - (reprise ? 0 : 1)) {
      setK(k + 1);
      setPhase('tir');
    } else setPhase('bilan');
  }

  useEffect(() => {
    if (phase !== 'juste') return;
    const id = setTimeout(suivante, note ? PAUSE * 3 : PAUSE);
    return () => clearTimeout(id);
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

  if (phase === 'pret') {
    const formes = [...new Set(tirs.map((t) => t.forme))].slice(0, 2).map((id) => FORME.get(id)!);
    return (
      <section class="rafale rafale-pret formes-pret" data-sol="bas">
        <p class="surtitre">
          <span lang="ja">活用</span> L’échauffement
        </p>
        <h2>Les formes, sans réfléchir</h2>
        <ul class="formes-cibles">
          {formes.map((f) => (
            <li key={f.id}>
              <b lang="ja">{f.ja}</b>
              <span>{f.nom}</span>
            </li>
          ))}
        </ul>
        <p class="doux">
          {qs.length} verbes, une minute. Tu vois une intention et un verbe, tu {oral ? 'dis' : 'tapes'} la forme. Dès qu’elle est juste, la suivante
          arrive.
        </p>
        <button class="principal plein-large" autoFocus onClick={() => setPhase('tir')}>
          {oral && <IconeMicro />} C’est parti
        </button>
      </section>
    );
  }

  if (phase === 'bilan') {
    const b = bilanFormes(resultats);
    const formes = [...new Set(resultats.map((r) => r.forme))].map((id) => ({ f: FORME.get(id)!, rs: resultats.filter((r) => r.forme === id) }));
    return (
      <section class="rafale rafale-bilan formes-bilan">
        <header class="rafale-score">
          <span class="rafale-gros">
            {b.justes}
            <small>/{resultats.length}</small>
          </span>
          <span>
            <strong>
              {b.reflexes} réflexe{b.reflexes > 1 ? 's' : ''}
            </strong>{' '}
            sous 3 s
            <br />
            <small class="doux">{b.moyenne != null ? `${secondes(b.moyenne)} en moyenne avant de parler` : ''}</small>
          </span>
        </header>
        <ul class="formes-recap">
          {formes.map(({ f, rs }) => (
            <li key={f.id}>
              <span class="formes-tete">
                <b lang="ja">{f.ja}</b>
                <small>{f.nom}</small>
              </span>
              <span class="formes-dites">
                {rs.map((r) => {
                  const x = question(r)!;
                  return (
                    <button key={r.verbe} lang="ja" class={r.juste ? 'juste' : 'rate'} onClick={() => parler(x.modele.ja, 'ami')}>
                      {x.mots[0].ja}
                    </button>
                  );
                })}
              </span>
            </li>
          ))}
        </ul>
        <button class="principal plein-large" autoFocus onClick={() => onFait(resultats)}>
          {suite}
        </button>
      </section>
    );
  }

  const nu = q.verbe.verbe.replace(/\[[^\]]*\]/g, '');
  return (
    <section class={`rafale rafale-tir formes-tir est-${phase}`} key={k}>
      <ol class="rafale-points" aria-label={reprise ? 'Reprise' : `Verbe ${k + 1} sur ${qs.length}`}>
        {qs.map((_, n) => (
          <li key={n} class={reprise || n < k ? `fait${resultats[n]?.juste === false ? ' rate' : ''}` : n === k ? 'ici' : ''} />
        ))}
      </ol>
      <div class={`formes-carte${parti ? ' parti' : ''}`} style={{ '--delai': `${DELAI_FORME}ms` }}>
        <p class="formes-dis">{q.forme.dis}</p>
        <p class="formes-fr">{q.verbe.fr}</p>
        <i class="formes-temps" aria-hidden="true" />
      </div>
      {phase === 'tir' ? (
        oral ? (
          <>
            <p class={`rafale-entendu${texte ? '' : ' vide'}`} lang="ja">
              {texte || (
                <>
                  <Onde parle={parle} /> Parle
                </>
              )}
            </p>
            <button class="secondaire plein-large" onClick={montrer}>
              Voir la forme
            </button>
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
          <p class="formes-mot">
            <Mot q={q} />
          </p>
          {phase === 'rate' ? (
            <>
              {texte.trim() && (
                <p class="formes-dit" lang="ja">
                  <s>{texte}</s>
                </p>
              )}
              <p class="formes-regle">{expliquer(q)}</p>
              {q.forme.id === 'ba' && /[ただ]ら/.test(texte) && <p class="doux">たら se dit aussi. Ici, on fait sortir ば.</p>}
              <button class="principal plein-large" autoFocus onClick={suivante}>
                Suivante
              </button>
              <p class="petites-actions">
                <button onClick={() => parler(q.modele.ja, 'ami')} aria-label={`Écouter ${nu}`}>
                  ♪ Réécouter
                </button>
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
