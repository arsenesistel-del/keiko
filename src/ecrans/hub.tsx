import type { Ecran } from '../app';
import { anneau, OBJECTIF_SEMAINE, semaine, SEMAINE_TYPE, totaux, type Journee } from '../journal';
import { composerSeance, disponibles, NOUVELLES_PAR_JOUR } from '../srs';
import type { Donnees } from '../stockage';
import { cleJour, dateAffichee } from '../temps';

interface Props {
  donnees: Donnees;
  maintenant: Date;
  changerJournee: (f: (j: Journee) => Journee) => void;
  aller: (e: Ecran, sansLimite?: boolean) => void;
}

const R = 52;
const TOUR = 2 * Math.PI * R;
const ECART = 10;
const TIERS = TOUR / 3;

/** Un tiers de l'anneau, rempli de 0 à 1. */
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

export function Hub({ donnees, maintenant, changerJournee, aller }: Props) {
  const date = dateAffichee(maintenant);
  const jour = cleJour(maintenant);
  const j = donnees.journal[jour];
  const a = anneau(j);
  const sem = semaine(donnees.journal, maintenant);
  const faits = sem.filter((s) => s.pratique).length;
  const tot = totaux(donnees.journal);
  const [aa, mm, jj] = jour.split('-').map(Number);
  const habituel = SEMAINE_TYPE[new Date(aa, mm - 1, jj).getDay()];

  const dispo = disponibles(donnees.phrases, donnees.cartes, 'ecrit', maintenant);
  const restantes = NOUVELLES_PAR_JOUR - (j?.nouvelles ?? 0);
  const prochaine = composerSeance(dispo, restantes);
  const aRevoir = Math.min(dispo.dues.length, prochaine.length);
  const vide = donnees.phrases.length === 0;
  const fait = j?.cartes ?? 0;

  return (
    <main class="ecran hub">
      <header class="entete">
        <h1 class="titre" lang="ja">稽古</h1>
        <p class="date">
          <span lang="ja">{date.ja}</span>
          <span class="date-fr">{date.fr}</span>
        </p>
      </header>

      <section class={`anneau${a.complet ? ' complet' : ''}`} aria-label="Anneau du jour">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle class="anneau-fond" cx="60" cy="60" r="44" />
          {[0, 1, 2].map((i) => (
            <Arc key={`f${i}`} i={i} part={1} classe="arc-vide" />
          ))}
          <Arc i={0} part={a.anki ? 1 : 0} classe="arc-plein" />
          <Arc i={1} part={a.saga ? 1 : 0} classe="arc-plein" />
          <Arc i={2} part={a.keiko} classe="arc-plein" />
        </svg>
        <div class="anneau-texte">
          <span lang="ja">{a.complet ? '完' : '今日'}</span>
          {!vide && !a.complet && (
            <small>
              {Math.min(fait, 10)} / 10
            </small>
          )}
        </div>
      </section>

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

      {vide ? (
        <button class="lancer" onClick={() => aller('import')}>
          <span lang="ja">始める</span>
          <small>Importer mon Anki</small>
        </button>
      ) : prochaine.length ? (
        <button class="lancer" onClick={() => aller('seance')}>
          <span lang="ja">稽古</span>
          <small>
            {prochaine.length} cartes au clavier
            {aRevoir ? ` · ${aRevoir} à revoir` : ''}
          </small>
        </button>
      ) : (
        <p class="repos">
          <span lang="ja">お疲れさま</span>
          Plus rien à revoir au clavier aujourd'hui.
          {dispo.nouvelles.length > 0 && (
            <button class="discret" onClick={() => aller('seance', true)}>
              Continuer avec de nouvelles phrases
            </button>
          )}
        </p>
      )}

      <section class="semaine" aria-label="Cette semaine">
        <p class="habituel">
          {date.fr[0].toUpperCase() + date.fr.slice(1)} : {habituel}
        </p>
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

      <footer class="compteurs">
        <div lang="ja">
          <span>
            読める <b>{donnees.phrases.length || '·'}</b>
          </span>
          <span>
            言える <b>·</b>
          </span>
          <span>
            書ける <b>{donnees.ecrites.length || '·'}</b>
          </span>
        </div>
        {!vide && (
          <button class="discret" onClick={() => aller('import')}>
            Mettre à jour depuis Anki
          </button>
        )}
      </footer>
    </main>
  );
}
