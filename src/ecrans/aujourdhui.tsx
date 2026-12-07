// 今日 : qu'est-ce que je fais maintenant ? Un bouton pour le 稽古 du jour, l'anneau, la semaine.

import { anneau, OBJECTIF_SEMAINE, semaine, type Journee } from '../journal';
import { composer, enregistrer, NOUVEAUX_PAR_JOUR } from '../kata/moteur';
import { modePrefere } from '../mode';
import { articleCourant } from '../riho';
import { aller } from '../route';
import { episodeCourant, exercicesRecents, SAGA_PAR_SEANCE } from '../saga';
import type { Donnees } from '../stockage';
import { cleJour, dateAffichee } from '../temps';
import { Sceau } from '../ui/ornements';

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

  const canal = modePrefere();
  const saga = exercicesRecents(donnees.saga);
  enregistrer(saga);
  const items = composer(donnees.cartes, { maintenant, canal, nouveaux: NOUVEAUX_PAR_JOUR - (j?.nouvelles ?? 0), extra: saga, extraMax: SAGA_PAR_SEANCE });
  const episode = episodeCourant(donnees.saga);
  const exercices = items.filter((i) => i.type === 'ex');
  const presentes = items.flatMap((i) => (i.type === 'intro' ? [i.kata] : []));
  const dues = exercices.filter((i) => i.type === 'ex' && donnees.cartes[`kata:${i.ex.id}:${canal}`]).length;
  const riho = articleCourant(donnees.riho);
  const nomsKata = [...new Set(exercices.map((i) => (i.type === 'ex' ? (i.ex.kata.saga ? `物 ${i.ex.kata.saga}` : i.ex.kata.ja) : '')))];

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
              {exercices.length} exercices
              <span class="doux">
                {' '}· {Math.max(3, Math.round(exercices.length * 0.8))} min{canal === 'oral' ? ' · au micro' : ''}
              </span>
            </h2>
            <ul class="programme">
              <li lang="ja" class="programme-kata">
                {nomsKata.map((n) => (
                  <span key={n} class={presentes.some((k) => k.ja === n) ? 'neuf' : undefined}>
                    {n}
                  </span>
                ))}
              </li>
              {dues > 0 && <li class="doux">{dues} à revoir</li>}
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

      <section class="journee">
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
            {a.complet ? <Sceau texte="完" taille={40} pose /> : <small>{Math.min(j?.cartes ?? 0, 10)}/10</small>}
          </div>
        </div>
        <div class="journee-droite">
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
          </div>
          <ol class="jours" lang="ja" aria-label={`${faits} jours sur ${OBJECTIF_SEMAINE} cette semaine`}>
            {sem.map((s) => (
              <li
                key={s.cle}
                class={[s.pratique && 'pratique', s.aujourdhui && 'aujourdhui', s.futur && 'futur'].filter(Boolean).join(' ')}
              >
                {s.lettre}
              </li>
            ))}
          </ol>
        </div>
      </section>
      <div class="entrees">
        <button class="entree cha entree-large" onClick={() => aller({ nom: 'saga' })}>
          <span lang="ja" class="entree-kanji">
            物
          </span>
          <span class="entree-texte">
            <strong>La Saga</strong>
            <small>
              {episode && cleJour(new Date(episode.ajoute)) === jour ? <><span lang="ja">{episode.titre}</span> · dans ton 稽古</> : 'Colle l’épisode du jour'}
            </small>
          </span>
        </button>
        <button class="entree ai" onClick={() => aller({ nom: 'article' })}>
          <span lang="ja" class="entree-kanji">
            読
          </span>
          <strong>L’article de Riho</strong>
          <small lang={riho ? 'ja' : undefined}>{riho ? riho.article.titre : 'Le préparer pour le cours'}</small>
        </button>
        <button class="entree yamabuki" onClick={() => aller({ nom: 'journal' })}>
          <span lang="ja" class="entree-kanji">
            日記
          </span>
          <strong>Ta journée</strong>
          <small>Quelques lignes, corrigées</small>
        </button>
        <button class="entree sora" onClick={() => aller({ nom: 'dictee' })}>
          <span lang="ja" class="entree-kanji">
            聞
          </span>
          <strong>Dictée</strong>
          <small>{j?.dictees ? `${j.dicteesJustes ?? 0} / ${j.dictees} justes aujourd’hui` : 'Huit phrases à l’oreille'}</small>
        </button>
        <button class="entree matcha" onClick={() => aller({ nom: 'trajet' })}>
          <span lang="ja" class="entree-kanji">
            行
          </span>
          <strong>Mains libres</strong>
          <small>La voix demande, tu réponds</small>
        </button>
        <button class="entree fuji entree-large" onClick={() => aller({ nom: 'video' })}>
          <span lang="ja" class="entree-kanji">
            観
          </span>
          <span class="entree-texte">
            <strong>Une vidéo</strong>
            <small>Ta youtubeuse, passage par passage</small>
          </span>
        </button>
      </div>
    </main>
  );
}
