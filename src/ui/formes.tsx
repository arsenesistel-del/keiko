// 活用 L'échauffement : dix verbes, une intention chacun. Le micro écoute sans s'arrêter ; dès que
// la forme est là, elle s'allume et la suivante arrive toute seule. Une forme ratée montre sa
// règle sur ce verbe précis, puis revient une fois à la fin de la série.

import { useMemo, useState } from 'preact/hooks';
import { bilanFormes, DELAI_FORME, expliquer, FORME, jugerForme, question, sansLecture, type Question, type ResultatForme, type Tir } from '../katsuyo';
import type { Canal } from '../srs';
import { parler } from '../voix';
import { IconeMicro } from '../ecrans/keiko';
import { SerieOrale, type QuestionOrale } from './serie-orale';
import '../oral.css';
import '../katsuyo.css';

type Phase = 'pret' | 'serie' | 'bilan';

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

const cleTir = (t: Tir) => `${t.forme}.${t.verbe}`;

/** Un tir, dans la série à voix haute. */
const orale = (q: Question): QuestionOrale => ({
  cle: cleTir({ forme: q.forme.id, verbe: q.verbe.id }),
  haut: q.forme.dis,
  grand: q.verbe.fr,
  modele: { ja: q.modele.ja },
  montre: <Mot q={q} />,
  attendre: [q.modele.ja],
  juger: (dits, lire) => {
    const v = jugerForme(q, dits, lire);
    return { juste: v.juste, note: v.particule ? `La forme est bonne. On dit ${v.particule} ${sansLecture(q.verbe.verbe)}.` : undefined };
  },
  regle: expliquer(q),
  astuce: (dit) => (q.forme.id === 'ba' && /[ただ]ら/.test(dit) ? 'たら se dit aussi. Ici, on fait sortir ば.' : undefined),
});

export function FormesItem({ tirs, mode, onFait, suite = 'Continuer' }: Props) {
  const oral = mode === 'oral';
  const qs = useMemo(() => tirs.map(question).filter((q): q is Question => !!q), [tirs]);
  const [phase, setPhase] = useState<Phase>('pret');
  const [resultats, setResultats] = useState<ResultatForme[]>([]);
  const questions = useMemo(() => qs.map(orale), [qs]);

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
        <button class="principal plein-large" autoFocus onClick={() => setPhase('serie')}>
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

  return (
    <SerieOrale
      questions={questions}
      oral={oral}
      delai={DELAI_FORME}
      voir="Voir la forme"
      onFini={(rs) => {
        setResultats(rs.map((r) => ({ ...tirs.find((t) => cleTir(t) === r.cle)!, juste: r.juste, dit: r.dit, temps: r.temps })));
        setPhase('bilan');
      }}
    />
  );
}
