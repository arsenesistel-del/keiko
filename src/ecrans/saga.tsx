// 物 La Saga en relais : coller l'épisode du jour (ça coche la Saga dans l'anneau), et l'IA
// en tire les tournures, cinq phrases à construire et trois questions, qui entrent dans le
// 稽古 du jour. Les mots nouveaux se copient pour Anki. DESIGN.md, section 12.

import { useRef, useState } from 'preact/hooks';
import { iaActive, MESSAGE_ECHEC, preparerSaga, type Echec } from '../ia';
import type { Journee } from '../journal';
import { cleExercice, enregistrer } from '../kata/moteur';
import { modePrefere } from '../mode';
import { aller } from '../route';
import { episodeCourant, exercicesEpisode, fusionnerSaga, kataDuTexte, lignesAnki, lireEpisode, nomEpisode, titreEpisode, type EpisodeSaga } from '../saga';
import { sauverSaga, type Donnees } from '../stockage';
import { Sceau } from '../ui/ornements';
import { ReglageIA } from './reglage-ia';

interface Props {
  donnees: Donnees;
  setDonnees: (f: (d: Donnees | null) => Donnees | null) => void;
  changerJournee: (f: (j: Journee) => Journee) => void;
  onFin: () => void;
}

const message = (e: Echec) => MESSAGE_ECHEC[e].replace(' Compare toi-même.', '').replace(' : compare toi-même.', '.');

export function SagaEcran({ donnees, setDonnees, changerJournee, onFin }: Props) {
  const courant = episodeCourant(donnees.saga);
  const [coller, setColler] = useState(!courant);
  const [attente, setAttente] = useState(false);
  const [echec, setEchec] = useState<string | null>(null);
  const [active, setActive] = useState(iaActive);

  const garder = (ep: EpisodeSaga) =>
    setDonnees((d) => {
      if (!d) return d;
      const saga = fusionnerSaga(d.saga.filter((x) => x.cle !== ep.cle), [ep]);
      sauverSaga(saga);
      return { ...d, saga };
    });

  async function preparer(ep: EpisodeSaga) {
    if (!iaActive()) return;
    setAttente(true);
    setEchec(null);
    const brut = [nomEpisode(ep), ep.texte, ...ep.nouveautes].join('\n');
    const r = await preparerSaga(brut);
    setAttente(false);
    if (typeof r === 'string') return setEchec(r === 'reseau' ? 'Keiko n’a pas réussi à préparer l’épisode. Réessaie dans un instant.' : message(r));
    garder({ ...ep, analyse: r });
  }

  function recevoir(brut: string) {
    const lu = lireEpisode(brut);
    if (!lu) return setEchec('Je ne trouve pas de texte japonais là-dedans. Copie tout l’export de l’épisode (en-tête et texte).');
    const ancien = donnees.saga.find((x) => x.cle === lu.cle);
    const ep: EpisodeSaga = { ...lu, ajoute: new Date().toISOString(), analyse: ancien?.texte === lu.texte ? ancien.analyse : undefined };
    garder(ep);
    // Coller l'épisode du jour, c'est l'avoir lu : la Saga se coche dans l'anneau.
    changerJournee((j) => ({ ...j, saga: true }));
    setColler(false);
    if (!ep.analyse) preparer(ep);
  }

  return (
    <main class="page plein saga-ecran">
      <header class="barre">
        <button class="fermer" onClick={coller && courant ? () => setColler(false) : onFin} aria-label="Fermer">
          ✕
        </button>
        <span class="mission-titre">
          <span lang="ja">物</span> La Saga
        </span>
        <span />
      </header>

      {attente ? (
        <section class="carte attente-article">
          <Sceau texte="物" taille={56} />
          <p>Keiko prépare l’épisode : tournures, phrases à construire, questions et mots. Une minute environ.</p>
          <span class="points">
            <i />
            <i />
            <i />
          </span>
        </section>
      ) : coller || !courant ? (
        <Coller onRecu={recevoir} echec={echec} setEchec={setEchec} />
      ) : (
        <Episode
          ep={courant}
          donnees={donnees}
          active={active}
          echec={echec}
          onActive={() => setActive(true)}
          onPreparer={() => preparer(courant)}
          onAutre={() => {
            setEchec(null);
            setColler(true);
          }}
        />
      )}
    </main>
  );
}

function Coller({ onRecu, echec, setEchec }: { onRecu: (t: string) => void; echec: string | null; setEchec: (s: string | null) => void }) {
  const [texte, setTexte] = useState('');
  const zone = useRef<HTMLTextAreaElement>(null);

  async function depuisPressePapiers() {
    setEchec(null);
    try {
      const t = await navigator.clipboard.readText();
      if (!t.trim()) return setEchec('Rien à coller : demande d’abord « texte brut » à ta Saga, puis copie le bloc.');
      setTexte(t);
      onRecu(t);
    } catch {
      zone.current?.focus();
      setEchec('Ton téléphone ne laisse pas Keiko lire le presse-papiers : appuie longuement dans la case ci-dessous, puis « Coller ».');
    }
  }

  return (
    <>
      <section class="carte mission-consigne coller-article saga-coller">
        <p class="surtitre">L’épisode du jour</p>
        <ol class="etapes-coller">
          <li>Après ta lecture, demande « texte brut » à ta Saga.</li>
          <li>Copie le bloc (en-tête, texte, mots et tournures nouveaux).</li>
          <li>Reviens ici et appuie sur le bouton.</li>
        </ol>
        <button type="button" class="lancer" onClick={depuisPressePapiers}>
          <small>Coller l’épisode</small>
        </button>
      </section>
      {echec && <p class="note">{echec}</p>}
      <form
        class="saisie bloc"
        onSubmit={(e) => {
          e.preventDefault();
          if (texte.trim()) onRecu(texte);
        }}
      >
        <p class="surtitre">Ou colle-le toi-même ici</p>
        <textarea
          ref={zone}
          class="champ zone"
          lang="ja"
          rows={5}
          value={texte}
          placeholder="Saga 5 · Épisode 9 · 冬至 · 7 décembre 2026, puis le texte."
          onInput={(e) => setTexte(e.currentTarget.value)}
        />
        <button type="submit" class="principal plein-large" disabled={!texte.trim()}>
          Garder l’épisode
        </button>
      </form>
    </>
  );
}

interface PropsEpisode {
  ep: EpisodeSaga;
  donnees: Donnees;
  active: boolean;
  echec: string | null;
  onActive: () => void;
  onPreparer: () => void;
  onAutre: () => void;
}

function Episode({ ep, donnees, active, echec, onActive, onPreparer, onAutre }: PropsEpisode) {
  const a = ep.analyse;
  const exs = exercicesEpisode(ep);
  enregistrer(exs);
  const canal = modePrefere();
  const vus = exs.filter((e) => donnees.cartes[cleExercice(e.id, canal)]).length;
  const kata = kataDuTexte(ep.texte);
  const [copie, setCopie] = useState(false);

  async function copierAnki() {
    if (!a) return;
    try {
      await navigator.clipboard.writeText(lignesAnki(a, ep));
      setCopie(true);
    } catch {
      setCopie(false);
    }
  }

  return (
    <>
      <section class="carte saga-tete">
        <p class="surtitre">
          {[ep.saga && `Saga ${ep.saga}`, ep.numero && `Épisode ${ep.numero}`, ep.date].filter(Boolean).join(' · ')}
        </p>
        <h2 class="saga-titre" lang="ja">
          {titreEpisode(ep)}
        </h2>
        <p class="doux petit">Lu aujourd’hui : la Saga est cochée dans ton anneau.</p>
      </section>

      {a ? (
        <section class="carte saga-keiko">
          <p class="surtitre">Dans ton 稽古</p>
          <p>
            {a.phrases.length} phrase{a.phrases.length > 1 ? 's' : ''} à construire et {a.questions.length} question{a.questions.length > 1 ? 's' : ''} sur l’épisode, mêlées à ta séance du jour.
            {vus > 0 && ` Déjà faites : ${vus} sur ${exs.length}.`}
          </p>
          <button class="lancer" onClick={() => aller({ nom: 'keiko', focus: 'saga' })}>
            <span lang="ja">稽古</span>
            <small>{vus >= exs.length ? 'Les revoir maintenant' : 'Les faire maintenant'}</small>
          </button>
        </section>
      ) : !active ? (
        <section class="carte mission-consigne">
          <p class="surtitre">Pour en tirer des phrases à construire</p>
          <p class="doux">Il faut l’IA sur cet appareil. Tape la même phrase secrète que sur ton autre appareil.</p>
          <ReglageIA
            synchroniser={async () => true}
            onBranche={() => {
              onActive();
              onPreparer();
            }}
          />
        </section>
      ) : (
        <section class="carte">
          {echec && <p class="note">{echec}</p>}
          <button class="principal plein-large" onClick={onPreparer}>
            Préparer l’épisode
          </button>
        </section>
      )}

      {a && a.tournures.length > 0 && (
        <section class="bloc">
          <p class="surtitre">Tournures de l’épisode</p>
          <ul class="structures-article">
            {a.tournures.map((t) => (
              <li key={t.forme}>
                <strong lang="ja">{t.forme}</strong> <span class="doux">{t.sens}</span>
                <p lang="ja">{t.exemple}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {kata.length > 0 && (
        <section class="bloc">
          <p class="surtitre">Tes kata dans l’épisode</p>
          <div class="kata-saga">
            {kata.map(({ kata: k, fois }) => (
              <button key={k.id} class="puce-kata" data-famille={k.famille} onClick={() => aller({ nom: 'kata-detail', id: k.id })}>
                <span lang="ja">{k.ja}</span>
                {fois > 1 && <small>×{fois}</small>}
              </button>
            ))}
          </div>
        </section>
      )}

      {a && a.mots.length > 0 ? (
        <section class="carte vocabulaire saga-mots">
          <p class="surtitre">{a.mots.length} mots nouveaux</p>
          <dl>
            {a.mots.map((m) => (
              <div key={m.mot}>
                <dt lang="ja">
                  {m.mot} <small>{m.lecture}</small>
                </dt>
                <dd>{m.sens}</dd>
              </div>
            ))}
          </dl>
          <div class="rangee">
            <button class="secondaire" onClick={copierAnki}>
              {copie ? 'Copié' : 'Copier pour Anki'}
            </button>
          </div>
          {copie && <p class="doux petit">Dans Anki sur PC : Fichier, Importer, puis coller dans un fichier .txt. Séparateur : tabulation (mot, lecture, sens, phrase, épisode).</p>}
        </section>
      ) : (
        ep.nouveautes.length > 0 && (
          <section class="carte saga-mots">
            <p class="surtitre">Nouveautés de l’épisode</p>
            <ul class="nouveautes" lang="ja">
              {ep.nouveautes.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          </section>
        )
      )}

      <button class="discret" onClick={onAutre}>
        Coller un autre épisode
      </button>
    </>
  );
}
