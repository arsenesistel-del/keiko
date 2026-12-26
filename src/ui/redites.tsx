// 先生の言葉 Dans la leçon : les phrases que Riho lui a données. Les neuves s'écoutent et se
// redisent avec le texte ; ensuite tout se dit de mémoire, à partir de sa question ou du français.

import { useMemo, useState } from 'preact/hooks';
import { IconeMicro } from '../ecrans/keiko';
import { iaActive, juger } from '../ia';
import type { Exercice } from '../kata/moteur';
import { pseudoCours } from '../cours';
import { lecteur } from '../lecture';
import { cleRedite, DELAI_REDITE, demandeDe, JOURS_REDITE, type Redite, type ResultatRedite } from '../redites';
import { jugerReponses } from '../regles';
import type { Canal, EtatCarte } from '../srs';
import { parler, preparerVoix } from '../voix';
import { SerieOrale, type QuestionOrale, type ResultatOral } from './serie-orale';

type Phase = 'pret' | 'serie' | 'relecture' | 'bilan';

interface Props {
  phrases: Redite[];
  cartes: Record<string, EtatCarte>;
  mode: Canal;
  onFait: (rs: ResultatRedite[]) => void;
}

export function ReditesItem({ phrases, cartes, mode, onFait }: Props) {
  const oral = mode === 'oral';
  const [phase, setPhase] = useState<Phase>('pret');
  const [resultats, setResultats] = useState<ResultatOral[]>([]);
  const demandes = useMemo(() => phrases.map((r) => ({ r, neuve: !cartes[cleRedite(r.id)], d: demandeDe(r, cartes[cleRedite(r.id)]) })), [phrases]);
  const neuves = demandes.filter((x) => x.neuve);

  const questions = useMemo<QuestionOrale[]>(() => {
    const reponses = (x: (typeof demandes)[number]) => [{ ja: x.d.ja, kana: x.d.kana }, ...(x.d.aussi ?? []).map((ja) => ({ ja }))];
    const base = (x: (typeof demandes)[number]): QuestionOrale => ({
      cle: x.r.id,
      haut:
        x.r.question && !x.d.variante ? (
          <>
            Riho : <span lang="ja">{x.r.question.ja}</span>
          </>
        ) : x.d.variante ? (
          'La même tournure, une autre idée'
        ) : (
          'Dis-le en japonais'
        ),
      grand: x.d.fr,
      modele: { ja: x.d.ja },
      attendre: [x.d.ja],
      juger: (dits, lire, souple) => jugerReponses(reponses(x), dits, lire, souple),
      regle: x.d.variante ? `Comme : ${x.r.ja}` : undefined,
    });
    return [
      ...neuves.map((x) => ({ ...base(x), haut: 'Écoute, puis redis-la', avecTexte: true })),
      // De mémoire : les connues d'abord, pour laisser un peu de temps passer avant de reprendre les neuves.
      ...[...demandes.filter((x) => !x.neuve), ...neuves].map((x) => ({
        ...base(x),
        ...(x.r.question && !x.d.variante ? { annonce: x.r.question.ja } : {}),
      })),
    ];
  }, [demandes]);

  /** Une phrase dite autrement peut être aussi bonne : l'IA relit celles que la comparaison a refusées. */
  async function relire(rs: ResultatOral[]) {
    const douteuses = rs.filter((r) => !r.juste && r.dit);
    if (!douteuses.length || !iaActive()) {
      setResultats(rs);
      return setPhase('bilan');
    }
    setPhase('relecture');
    const lire = lecteur();
    const verdicts = await Promise.all(
      douteuses.map((r) => {
        const { d } = demandes.find((x) => x.r.id === r.cle)!;
        const ex: Exercice = { id: `redite.${r.cle}`, kata: pseudoCours, palier: 3, fr: d.fr, reponses: [{ ja: d.ja, kana: d.kana }] };
        return juger(ex, r.dit, oral ? { lecture: lire ? lire(r.dit) : r.dit } : undefined);
      }),
    );
    const bonnes = new Set(douteuses.filter((_, i) => (verdicts[i] as { verdict?: string }).verdict === 'juste').map((r) => r.cle));
    setResultats(rs.map((r) => (bonnes.has(r.cle) ? { ...r, juste: true } : r)));
    setPhase('bilan');
  }

  if (phase === 'pret')
    return (
      <section class="rafale rafale-pret redites-pret" data-sol="bas">
        <p class="surtitre">
          <span lang="ja">先生の言葉</span> Les phrases de Riho
        </p>
        <h2>À toi de les garder</h2>
        <p class="doux">
          {neuves.length > 0 && `${neuves.length} nouvelle${neuves.length > 1 ? 's' : ''} à écouter et redire. `}
          {demandes.length} à dire de mémoire. Une phrase est à toi quand elle vient seule {JOURS_REDITE} jours différents.
        </p>
        <button
          class="principal plein-large"
          autoFocus
          onClick={() => {
            for (const q of questions.slice(0, 3)) preparerVoix(q.annonce ?? q.modele.ja, 'riho', q.annonce ? 1 : 0.9);
            setPhase('serie');
          }}
        >
          {oral && <IconeMicro />} C’est parti
        </button>
      </section>
    );
  if (phase === 'serie')
    return <SerieOrale questions={questions} oral={oral} delai={DELAI_REDITE} voix="riho" voir="Voir la phrase" onFini={relire} />;
  if (phase === 'relecture')
    return (
      <section class="rafale rafale-pret">
        <p class="doux" role="status">
          Je relis tes phrases…
        </p>
      </section>
    );

  const justes = resultats.filter((r) => r.juste).length;
  return (
    <section class="rafale rafale-bilan redites-bilan">
      <header class="rafale-score">
        <span class="rafale-gros">
          {justes}
          <small>/{resultats.length}</small>
        </span>
        <span>
          <strong>de mémoire</strong>
          <br />
          <small class="doux">Les phrases de Riho</small>
        </span>
      </header>
      <ul class="rafale-liste">
        {resultats.map((r) => {
          const x = demandes.find((y) => y.r.id === r.cle)!;
          return (
            <li key={r.cle} class={r.juste ? 'v-juste' : 'v-faux'}>
              <p class="rafale-fr">{x.d.fr}</p>
              <p class="rafale-dit" lang="ja">
                {x.d.ja}
                <button class="voix" onClick={() => parler(x.d.ja, 'riho')} aria-label="Écouter">
                  ♪
                </button>
              </p>
            </li>
          );
        })}
      </ul>
      <button
        class="principal plein-large"
        autoFocus
        onClick={() =>
          onFait(resultats.map((r) => ({ id: r.cle, juste: r.juste, temps: r.temps, neuve: demandes.find((x) => x.r.id === r.cle)!.neuve })))
        }
      >
        Continuer
      </button>
    </section>
  );
}
