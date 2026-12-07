// 聞 Dictée : Keiko lit une phrase connue, on la tape comme on l'entend (kanji ou kana).
// La correction compare en kana et montre ce qui a échappé à l'oreille.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { composerDictee, corrigerDictee, phrasesAnki, phrasesDesKata, phrasesRiho, type Corrige, type PhraseDictee } from '../ecoute';
import type { Journee } from '../journal';
import { caracteresJaponais } from '../kana';
import { chargerLecteur, lecteur, type Lecteur } from '../lecture';
import { dire, sonFaux, sonJuste, sonSceau } from '../sons';
import type { Donnees } from '../stockage';
import { Sceau } from '../ui/ornements';

interface Props {
  donnees: Donnees;
  changerJournee: (f: (j: Journee) => Journee) => void;
  onFin: () => void;
}

const LENT = 0.62;
const MOT: Record<Corrige['note'], string> = { juste: 'Juste', presque: 'Presque', faux: 'Pas encore' };

export function DicteeEcran({ donnees, changerJournee, onFin }: Props) {
  const [tour, setTour] = useState(0);
  const phrases = useMemo(
    () => composerDictee({ kata: phrasesDesKata(donnees.cartes), anki: phrasesAnki(donnees.phrases), riho: phrasesRiho(donnees.riho) }),
    [tour],
  );
  const [i, setI] = useState(-1);
  const [saisie, setSaisie] = useState('');
  const [corrige, setCorrige] = useState<Corrige | null>(null);
  const [notes, setNotes] = useState<Corrige['note'][]>([]);
  const [lire, setLire] = useState<Lecteur | null>(lecteur);
  const champ = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!lire) chargerLecteur().then((l) => setLire(() => l), () => setLire(() => (s: string) => s));
  }, []);

  const p: PhraseDictee | undefined = phrases[i];

  function ecouter(vitesse?: number) {
    if (p) dire(p.ja, vitesse);
    champ.current?.focus();
  }

  function aller(n: number) {
    setI(n);
    setSaisie('');
    setCorrige(null);
    if (phrases[n]) {
      dire(phrases[n].ja);
      setTimeout(() => champ.current?.focus(), 50);
    }
  }

  function verifier(abandon = false) {
    if (!p || corrige) return;
    const donne = abandon ? '' : saisie.trim();
    const c = corrigerDictee(p, donne, lire ?? ((s) => s));
    setCorrige(c);
    setNotes((n) => [...n, c.note]);
    if (c.note === 'faux') sonFaux();
    else sonJuste();
    changerJournee((j) => ({
      ...j,
      dictees: (j.dictees ?? 0) + 1,
      dicteesJustes: (j.dicteesJustes ?? 0) + (c.note === 'juste' ? 1 : 0),
      caracteres: j.caracteres + caracteresJaponais(donne),
    }));
  }

  useEffect(() => {
    if (i === phrases.length) sonSceau();
  }, [i]);

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (corrige && e.key === 'Enter') {
        e.preventDefault();
        aller(i + 1);
      }
    };
    addEventListener('keydown', touche);
    return () => removeEventListener('keydown', touche);
  });

  const barre = (
    <header class="barre">
      <button class="fermer" onClick={onFin} aria-label="Fermer">
        ✕
      </button>
      <div class="pinceau" aria-hidden="true">
        <div style={{ width: `${(Math.max(0, i + (corrige ? 1 : 0)) / phrases.length) * 100}%` }} />
      </div>
      <span class="compte">
        {Math.max(0, Math.min(i + 1, phrases.length))} / {phrases.length}
      </span>
    </header>
  );

  if (i < 0)
    return (
      <main class="page plein dictee-ecran">
        {barre}
        <section class="carte mission-consigne">
          <p class="surtitre">
            <span lang="ja">聞</span> Dictée
          </p>
          <p>Keiko lit une phrase. Tape-la comme tu l’entends, en kanji ou en kana : seule la lecture compte.</p>
          <p class="doux">
            {phrases.length} phrases tirées de tes kata, de ton Anki et de l’article de Riho. Mets le son, ou des écouteurs.
          </p>
          <button class="lancer" onClick={() => aller(0)}>
            <span lang="ja">始める</span>
            <small>Commencer</small>
          </button>
        </section>
      </main>
    );

  if (!p) {
    const justes = notes.filter((n) => n === 'juste').length;
    const presque = notes.filter((n) => n === 'presque').length;
    return (
      <main class="page plein fin dictee-ecran">
        <Sceau texte="聞" taille={72} pose />
        <h2 lang="ja">お疲れさま</h2>
        <p>
          <strong>{justes}</strong> juste{justes > 1 ? 's' : ''}
          {presque > 0 && (
            <>
              , <strong>{presque}</strong> presque
            </>
          )}{' '}
          sur {phrases.length}.
        </p>
        <ol class="dictee-bilan">
          {phrases.map((q, n) => (
            <li key={n} class={notes[n]}>
              <button type="button" class="voix" onClick={() => dire(q.ja)} aria-label="Réécouter">
                ♪
              </button>
              <span lang="ja">{q.ja}</span>
            </li>
          ))}
        </ol>
        <div class="actions colonne">
          <button
            class="lancer"
            onClick={() => {
              setNotes([]);
              setTour((t) => t + 1);
              setI(-1);
            }}
          >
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

  return (
    <main class="page plein dictee-ecran">
      {barre}
      <section class={`carte dictee-carte${corrige ? ` ${corrige.note}` : ''}`}>
        <div class="dictee-ecoute">
          <button type="button" class="haut-parleur" onClick={() => ecouter()} aria-label="Écouter">
            ♪
          </button>
          <button type="button" class="secondaire" onClick={() => ecouter(LENT)}>
            Plus lent
          </button>
          <span class="source" lang="ja" title="D’où vient la phrase">
            {p.source}
          </span>
        </div>

        {corrige ? (
          <div class="verdict-dictee" aria-live="polite">
            <p class={`verdict-mot ${corrige.note}`}>{MOT[corrige.note]}</p>
            <p lang="ja" class="dictee-phrase">
              {p.ja}
            </p>
            {corrige.note !== 'juste' && (
              <p lang="ja" class="dictee-lecture">
                {corrige.morceaux
                  .filter((m) => m.etat !== 'enTrop')
                  .map((m, n) => (
                    <span key={n} class={m.etat === 'manque' ? 'manque' : undefined}>
                      {m.texte}
                    </span>
                  ))}
              </p>
            )}
            {corrige.note !== 'juste' && saisie.trim() && (
              <p class="doux petit">
                Tu as écrit : <span lang="ja">{saisie.trim()}</span>
              </p>
            )}
            {p.fr && <p class="doux">{p.fr}</p>}
          </div>
        ) : (
          <form
            class="saisie"
            onSubmit={(e) => {
              e.preventDefault();
              if (saisie.trim()) verifier();
            }}
          >
            <input
              ref={champ}
              lang="ja"
              class="champ"
              value={saisie}
              placeholder="Ce que tu entends"
              autocomplete="off"
              spellcheck={false}
              onInput={(e) => setSaisie(e.currentTarget.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.isComposing || e.keyCode === 229) && e.preventDefault()}
            />
            <button type="submit" class="principal plein-large" disabled={!saisie.trim()}>
              Vérifier
            </button>
            <button type="button" class="discret" onClick={() => verifier(true)}>
              Je n’ai pas compris
            </button>
          </form>
        )}
      </section>
      {corrige && (
        <div class="actions bas">
          <button class="principal plein-large" onClick={() => aller(i + 1)}>
            {i + 1 < phrases.length ? 'Suivante' : 'Voir le bilan'} <small class="doux">Entrée</small>
          </button>
        </div>
      )}
    </main>
  );
}
