// 今日 : qu'est-ce que je fais maintenant ? Un bouton pour le 稽古 du jour, l'anneau, la semaine.

import { anneau, OBJECTIF_SEMAINE, semaine, SEMAINE_TYPE, totaux, type Journee } from '../journal';
import { CATALOGUE } from '../kata/catalogue';
import { avancement, composer, estCommence, etatKata, NOUVEAUX_PAR_JOUR } from '../kata/moteur';
import { modePrefere } from '../mode';
import { aller } from '../route';
import type { Donnees } from '../stockage';
import { cleJour, dateAffichee } from '../temps';
import { Sceau, Traits } from '../ui/ornements';

interface Props {
  donnees: Donnees;
  maintenant: Date;
  changerJournee: (f: (j: Journee) => Journee) => void;
}

const R = 52;
const TOUR = 2 * Math.PI * R;
const ECART = 12;
const TIERS = TOUR / 3;

function Arc({ i, part, classe }: { i: number; part: number; classe: string }) {
  if (part <= 0) return null;
  const long = (TIERS - ECART) * part;
  return (
    <circle
      class={classe}
      cx="60"
      cy="60"
      r={R}
      stroke-dasharray={`${long} ${TOUR}`}
      stroke-dashoffset={-(i * TIERS + ECART / 2)}
      transform="rotate(-90 60 60)"
    />
  );
}

export function Aujourdhui({ donnees, maintenant, changerJournee }: Props) {
  const date = dateAffichee(maintenant);
  const jour = cleJour(maintenant);
  const j = donnees.journal[jour];
  const a = anneau(j);
  const sem = semaine(donnees.journal, maintenant);
  const faits = sem.filter((s) => s.pratique).length;
  const tot = totaux(donnees.journal);
  const [aa, mm, jj] = jour.split('-').map(Number);
  const habituel = SEMAINE_TYPE[new Date(aa, mm - 1, jj).getDay()];

  const canal = modePrefere();
  const items = composer(donnees.cartes, { maintenant, canal, nouveaux: NOUVEAUX_PAR_JOUR - (j?.nouvelles ?? 0) });
  const exercices = items.filter((i) => i.type === 'ex');
  const presentes = items.flatMap((i) => (i.type === 'intro' ? [i.kata] : []));
  const dues = exercices.filter((i) => i.type === 'ex' && donnees.cartes[`kata:${i.ex.id}:${canal}`]).length;
  const nomsKata = [...new Set(exercices.map((i) => (i.type === 'ex' ? i.ex.kata.ja : '')))];
  const enCours = CATALOGUE.map((k) => ({ k, e: etatKata(k, donnees.cartes) })).filter((x) => estCommence(x.e));

  return (
    <main class="page aujourdhui">
      <header class="entete">
        <h1 class="titre" lang="ja">
          稽古
        </h1>
        <p class="date">
          <span lang="ja">{date.ja}</span>
          <span class="date-fr">{date.fr}</span>
        </p>
      </header>

      <section class="heros">
        <p class="surtitre" lang="ja">
          今日の稽古
        </p>
        {exercices.length ? (
          <>
            <h2 class="heros-titre">
              {exercices.length} exercice{exercices.length > 1 ? 's' : ''}
              <span class="doux">
                {' '}· environ {Math.max(3, Math.round(exercices.length * 0.8))} min · {canal === 'oral' ? 'au micro' : 'au clavier'}
              </span>
            </h2>
            <ul class="programme">
              {presentes.map((k) => (
                <li key={k.id}>
                  <span class="puce neuf">新</span>
                  Nouveau kata : <b lang="ja">{k.ja}</b>
                </li>
              ))}
              {dues > 0 && (
                <li>
                  <span class="puce">復</span>
                  {dues} à revoir
                </li>
              )}
              {!presentes.length && (
                <li class="doux" lang="ja">
                  {nomsKata.join('　')}
                </li>
              )}
            </ul>
            <button class="lancer" onClick={() => aller({ nom: 'keiko' })}>
              <span lang="ja">始める</span>
              <small>Commencer</small>
            </button>
          </>
        ) : (
          <>
            <h2 class="heros-titre" lang="ja">
              お疲れさま
            </h2>
            <p class="doux">Le 稽古 du jour est fait. Tu peux continuer sans limite.</p>
            <button class="lancer secondaire-lancer" onClick={() => aller({ nom: 'keiko', encore: true })}>
              <span lang="ja">もう一度</span>
              <small>Encore</small>
            </button>
          </>
        )}
      </section>

      <section class="jour-ligne">
        <div class={`anneau${a.complet ? ' complet' : ''}`} aria-label="Anneau du jour">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <Arc key={`f${i}`} i={i} part={1} classe="arc-vide" />
            ))}
            <Arc i={0} part={a.anki ? 1 : 0} classe="arc-plein" />
            <Arc i={1} part={a.saga ? 1 : 0} classe="arc-plein" />
            <Arc i={2} part={a.keiko} classe="arc-plein" />
          </svg>
          <div class="anneau-texte">
            {a.complet ? (
              <Sceau texte="完" taille={52} pose />
            ) : (
              <>
                <span lang="ja">今日</span>
                <small>{Math.min(j?.cartes ?? 0, 10)} / 10</small>
              </>
            )}
          </div>
        </div>
        <div class="coches">
          <button
            class={`coche${a.anki ? ' faite' : ''}`}
            aria-pressed={a.anki}
            onClick={() => changerJournee((x) => ({ ...x, anki: !x.anki }))}
          >
            Anki
          </button>
          <button
            class={`coche${a.saga ? ' faite' : ''}`}
            aria-pressed={a.saga}
            onClick={() => changerJournee((x) => ({ ...x, saga: !x.saga }))}
          >
            Saga
          </button>
          <p class="habituel">
            {date.fr[0].toUpperCase() + date.fr.slice(1)} : {habituel}
          </p>
        </div>
      </section>

      <section class="semaine" aria-label="Cette semaine">
        <ol class="jours" lang="ja">
          {sem.map((s) => (
            <li
              key={s.cle}
              class={[s.pratique && 'pratique', s.aujourdhui && 'aujourdhui', s.futur && 'futur'].filter(Boolean).join(' ')}
            >
              {s.lettre}
            </li>
          ))}
        </ol>
        <p class="objectif">
          {faits} / {OBJECTIF_SEMAINE} jours cette semaine · {tot.jours} jour{tot.jours > 1 ? 's' : ''} de pratique
        </p>
      </section>

      {enCours.length > 0 && (
        <section class="en-cours">
          <h3 class="section-titre">
            <span lang="ja">稽古中</span> Kata en cours
          </h3>
          <ul class="liste-kata">
            {enCours.map(({ k, e }) => (
              <li key={k.id}>
                <a href={`#/kata/${k.id}`} onClick={(ev) => (ev.preventDefault(), aller({ nom: 'kata-detail', id: k.id }))}>
                  <span lang="ja" class="liste-ja">
                    {k.ja}
                  </span>
                  <Traits acquis={e.acquis} enCours={avancement(e)} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
