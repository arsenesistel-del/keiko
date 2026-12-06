// Le 稽古 : une suite d'exercices de kata, au clavier. Présentation d'un kata nouveau,
// puis palier 1 (remettre la structure dans la phrase) ou 2 (transformer la phrase).

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Journee } from '../journal';
import { caracteresJaponais, difference, estKana, normaliser } from '../kana';
import type { Kata } from '../kata/catalogue';
import { jugerKata } from '../kata/juge';
import {
  cleExercice,
  composer,
  etatKata,
  indices,
  NOUVEAUX_PAR_JOUR,
  PALIERS,
  reponsePrincipale,
  type Exercice,
  type Item,
} from '../kata/moteur';
import { noter, placeDuRate, type Resultat } from '../srs';
import { sauverCarte, type Donnees } from '../stockage';
import { cleJour } from '../temps';
import { Pinceau, Sceau } from '../ui/ornements';

interface Props {
  donnees: Donnees;
  focus?: string;
  /** Sans limite de nouveaux exercices. */
  encore: boolean;
  setDonnees: (f: (d: Donnees | null) => Donnees | null) => void;
  changerJournee: (f: (j: Journee) => Journee) => void;
  onFin: () => void;
}

interface Gagne {
  kata: Kata;
  palier: number;
}

function construire(d: Donnees, focus: string | undefined, encore: boolean): Item[] {
  const maintenant = new Date();
  const j = d.journal[cleJour(maintenant)];
  return composer(d.cartes, {
    maintenant,
    focus,
    nouveaux: encore || focus ? Infinity : NOUVEAUX_PAR_JOUR - (j?.nouvelles ?? 0),
  });
}

export function Keiko({ donnees, focus, encore, setDonnees, changerJournee, onFin }: Props) {
  const [file, setFile] = useState<Item[]>(() => construire(donnees, focus, encore));
  const [i, setI] = useState(0);
  const [bilan, setBilan] = useState({ exercices: 0, justes: 0 });
  const [gagnes, setGagnes] = useState<Gagne[]>([]);

  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onFin();
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [onFin]);

  const item = file[i] as Item | undefined;
  const total = file.length;

  if (!item)
    return (
      <Fin
        bilan={bilan}
        gagnes={gagnes}
        onEncore={() => {
          const suite = construire(donnees, focus, true);
          if (!suite.length) return onFin();
          setFile(suite);
          setI(0);
          setBilan({ exercices: 0, justes: 0 });
          setGagnes([]);
        }}
        onFin={onFin}
      />
    );

  return (
    <main class="page plein keiko">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Arrêter">
          ✕
        </button>
        <Pinceau part={i / total} />
        <span class="compte">
          {i + 1} / {total}
        </span>
      </header>
      {item.type === 'intro' ? (
        <Presentation kata={item.kata} onSuite={() => setI(i + 1)} />
      ) : (
        <ExerciceKata
          key={`${i}-${item.ex.id}`}
          ex={item.ex}
          retourDuRate={item.essai === 2}
          apercu={(resultat) => {
            if (item.essai !== 1) return null;
            const k = cleExercice(item.ex.id);
            const cartes = { ...donnees.cartes, [k]: noter(donnees.cartes[k], resultat, new Date()) };
            const avant = etatKata(item.ex.kata, donnees.cartes).acquis;
            const apres = etatKata(item.ex.kata, cartes).acquis;
            return apres > avant ? { kata: item.ex.kata, palier: apres } : null;
          }}
          onValide={(resultat, saisie, gagne) => {
            if (item.essai === 1) {
              const k = cleExercice(item.ex.id);
              const avant = donnees.cartes[k];
              const etat = noter(avant, resultat, new Date());
              sauverCarte(k, etat);
              setDonnees((d) => d && { ...d, cartes: { ...d.cartes, [k]: etat } });
              changerJournee((j) => ({
                ...j,
                cartes: j.cartes + 1,
                justes: j.justes + (resultat === 'faux' ? 0 : 1),
                nouvelles: j.nouvelles + (avant ? 0 : 1),
                caracteres: j.caracteres + caracteresJaponais(saisie),
              }));
              setBilan((b) => ({ exercices: b.exercices + 1, justes: b.justes + (resultat === 'juste' ? 1 : 0) }));
              if (gagne) setGagnes((x) => [...x, gagne]);
            }
            const copie = [...file];
            if (resultat === 'faux' && item.essai === 1) copie.splice(i + 1 + placeDuRate(file.length - i - 1), 0, { ...item, essai: 2 });
            setFile(copie);
            setI(i + 1);
          }}
        />
      )}
    </main>
  );
}

function Presentation({ kata, onSuite }: { kata: Kata; onSuite: () => void }) {
  const bouton = useRef<HTMLButtonElement>(null);
  useEffect(() => bouton.current?.focus(), []);
  return (
    <>
      <section class="carte presentation">
        <p class="surtitre">
          <span lang="ja">新しい型</span> · Nouveau kata
        </p>
        <h2 class="presentation-ja" lang="ja">
          {kata.ja}
        </h2>
        <p class="presentation-sens">{kata.sens}</p>
        <ul class="jointures" lang="ja">
          {kata.jointures.map((j) => (
            <li key={j}>{j}</li>
          ))}
        </ul>
        <blockquote class="exemple">
          <p lang="ja">{kata.exemple[0]}</p>
          <p class="doux">{kata.exemple[1]}</p>
        </blockquote>
        {kata.note && <p class="note">{kata.note}</p>}
      </section>
      <div class="actions bas">
        <button ref={bouton} class="principal" onClick={onSuite}>
          C'est parti
        </button>
      </div>
    </>
  );
}

interface PropsEx {
  ex: Exercice;
  retourDuRate: boolean;
  /** Le palier que ce résultat ferait gagner, sans rien enregistrer. */
  apercu: (r: Resultat) => Gagne | null;
  /** Enregistre le résultat et passe à la suite. */
  onValide: (r: Resultat, saisie: string, gagne: Gagne | null) => void;
}

function ExerciceKata({ ex, retourDuRate, apercu, onValide }: PropsEx) {
  const [saisie, setSaisie] = useState('');
  const [nbIndices, setNbIndices] = useState(0);
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [gagne, setGagne] = useState<Gagne | null>(null);
  const champ = useRef<HTMLInputElement>(null);
  const lesIndices = useMemo(() => indices(ex), [ex]);
  const rep = reponsePrincipale(ex);
  const palier = PALIERS[ex.palier - 1];

  useEffect(() => champ.current?.focus(), []);

  function conclure(r: Resultat) {
    setResultat(r);
    setGagne(apercu(r));
  }

  function envoyer(e: Event) {
    e.preventDefault();
    if (resultat) return onValide(resultat, saisie, gagne);
    if (!saisie.trim()) return;
    conclure(jugerKata(saisie, ex.reponses, ex.palier === 2) ? (nbIndices ? 'aide' : 'juste') : 'faux');
  }

  const largeur = `${Math.min(4.5, Math.max(2.2, [...rep.ja].length * 0.55))}em`;

  return (
    <>
      <section class={`carte exercice${resultat ? ` ${resultat}` : ''}`}>
        <p class="kata-etiquette">
          <span lang="ja" class="kata-nom">
            {ex.kata.ja}
          </span>
          <span class="palier-pastille">
            <span lang="ja">{palier.ja}</span> {palier.nom}
          </span>
          {retourDuRate && <span class="palier-pastille doux">retour</span>}
        </p>

        {ex.palier === 1 ? (
          <>
            <p class="phrase" lang="ja">
              {ex.avant}
              <span class={resultat ? `cible ${resultat}` : 'trou'} style={resultat ? undefined : { width: largeur }}>
                {resultat ? rep.ja : '\u00a0'}
              </span>
              {ex.apres}
            </p>
            {!resultat && (
              <p class="a-conjuguer">
                <span class="etiquette">à conjuguer</span>
                <span lang="ja">{ex.mot}</span>
              </p>
            )}
            <p class="fr">{ex.fr}</p>
          </>
        ) : (
          <>
            <p class="consigne">{ex.consigne}</p>
            <p class="phrase" lang="ja">
              {ex.base}
            </p>
            {resultat && (
              <p class={`phrase reponse cible ${resultat}`} lang="ja">
                {rep.ja}
              </p>
            )}
          </>
        )}

        {!resultat && nbIndices > 0 && (
          <ol class="indices" lang="ja">
            {lesIndices.slice(0, nbIndices).map((t, k) => (
              <li key={k}>{t}</li>
            ))}
          </ol>
        )}

        {resultat && (
          <div class="solution">
            {rep.kana && (
              <p class="kana" lang="ja">
                {rep.kana}
              </p>
            )}
            {ex.palier === 2 && <p class="fr">{ex.fr}</p>}
            {ex.reponses.length > 1 && (
              <p class="variantes">
                <span class="etiquette">aussi juste</span>
                <span lang="ja">
                  {ex.reponses
                    .slice(1, 4)
                    .map((r) => r.ja)
                    .join('　·　')}
                </span>
              </p>
            )}
            {resultat === 'faux' && <p class="note">{ex.kata.jointures.join(' · ')}</p>}
          </div>
        )}
      </section>

      <form class="saisie" onSubmit={envoyer}>
        {resultat && (
          <div class={`verdict ${resultat}`}>
            {resultat === 'faux' ? (
              <p>
                <span lang="ja">まだ</span> Pas encore
              </p>
            ) : (
              <p>
                <span lang="ja">正解</span> {resultat === 'juste' ? 'Juste' : 'Juste, avec indice'}
              </p>
            )}
            {gagne && (
              <p class="palier-gagne">
                <Sceau texte={PALIERS[gagne.palier - 1].ja} taille={44} pose />
                Palier « {PALIERS[gagne.palier - 1].nom} » acquis
              </p>
            )}
          </div>
        )}
        {resultat === 'faux' && saisie.trim() && <Difference attendu={rep} saisie={saisie} />}
        <input
          ref={champ}
          lang="ja"
          class="champ"
          value={saisie}
          readOnly={!!resultat}
          placeholder={ex.palier === 1 ? 'Ce qui manque' : 'La phrase transformée'}
          autocomplete="off"
          autocapitalize="off"
          spellcheck={false}
          enterKeyHint={resultat ? 'next' : 'done'}
          onInput={(e) => setSaisie(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
          }}
        />
        <div class="actions">
          {!resultat ? (
            <>
              <button
                type="button"
                class="secondaire"
                disabled={nbIndices >= lesIndices.length}
                onClick={() => {
                  setNbIndices(nbIndices + 1);
                  champ.current?.focus();
                }}
              >
                Indice {nbIndices}/{lesIndices.length}
              </button>
              <button type="button" class="secondaire" onClick={() => conclure('faux')}>
                Je sèche
              </button>
              <button type="submit" class="principal" disabled={!saisie.trim()}>
                Valider
              </button>
            </>
          ) : (
            <>
              {resultat === 'faux' && saisie.trim() && (
                <button
                  type="button"
                  class="secondaire"
                  onClick={() => conclure(nbIndices ? 'aide' : 'juste')}
                >
                  C'était juste
                </button>
              )}
              <button type="submit" class="principal">
                Suivant
              </button>
            </>
          )}
        </div>
      </form>
    </>
  );
}

/** Ta réponse face à l'attendu : en kana si tu as tapé en kana, sinon tel qu'écrit. */
function Difference({ attendu, saisie }: { attendu: { ja: string; kana?: string }; saisie: string }) {
  const donne = normaliser(saisie);
  const enKana = [...donne].every(estKana) && attendu.kana;
  const cible = normaliser(enKana ? attendu.kana! : attendu.ja);
  return (
    <p class="difference" lang="ja">
      <span class="etiquette">Ta réponse</span>
      {difference(cible, donne).map((m, k) => (
        <span key={k} class={m.etat}>
          {m.texte}
        </span>
      ))}
    </p>
  );
}

function Fin({
  bilan,
  gagnes,
  onEncore,
  onFin,
}: {
  bilan: { exercices: number; justes: number };
  gagnes: Gagne[];
  onEncore: () => void;
  onFin: () => void;
}) {
  return (
    <main class="page plein fin">
      <h2 lang="ja">お疲れさま</h2>
      <p class="grand">
        {bilan.exercices} exercice{bilan.exercices > 1 ? 's' : ''}, <b>{bilan.justes}</b> du premier coup sans indice.
      </p>
      {gagnes.length > 0 && (
        <ul class="sceaux-gagnes">
          {gagnes.map((g, k) => (
            <li key={k} style={{ animationDelay: `${0.25 + k * 0.35}s` }}>
              <Sceau texte={PALIERS[g.palier - 1].ja} taille={72} pose />
              <span lang="ja">{g.kata.ja}</span>
              <small>{PALIERS[g.palier - 1].nom}</small>
            </li>
          ))}
        </ul>
      )}
      <div class="actions colonne">
        <button class="lancer" onClick={onEncore}>
          <span lang="ja">もう一度</span>
          <small>Encore</small>
        </button>
        <button class="discret" onClick={onFin}>
          Terminer
        </button>
      </div>
    </main>
  );
}
