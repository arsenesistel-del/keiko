// 記 : ce qui s'accumule, la semaine, l'import Anki et les réglages.
import { choisirDuree, dureeChoisie, DUREES, type Duree } from '../lecon';
import { nombreSortis } from './kumite';

import { useState } from 'preact/hooks';
import { aller } from '../route';
import { Installation } from '../ui/installation';
import { Rappel } from '../ui/rappel';
import type { Preference } from '../app';
import { choisirVoix, dire, reglerSon, sonActif, voixChoisie, voixDisponibles } from '../sons';
import { choisirVoixDuRole, listeVoix, parler, voixNaturelleVoulue, voixParDefaut, vouloirVoixNaturelle, type ListeVoix, type Role } from '../voix';
import { useEffect } from 'preact/hooks';
import { compteurs } from '../compteurs';
import { semaine, totaux } from '../journal';
import type { Donnees } from '../stockage';
import { Fautes } from './fautes';
import { BandeRang, Compteur } from '../ui/rang';
import { compagnonActif, reglerCompagnon } from '../familier/formes';
import { JoursEncre } from '../ui/jours-encre';
import { force } from '../rang';
import { ReglageIA } from './reglage-ia';
import { iaActive } from '../ia';
import { CLE_MOTEUR, journalMicro, moteurVoulu } from '../micro';

const nb = (n: number) => n.toLocaleString('fr-FR');

interface Props {
  donnees: Donnees;
  maintenant: Date;
  preference: Preference;
  setPreference: (p: Preference) => void;
  importer: () => void;
  synchroniser: () => Promise<boolean>;
  /** L'écran des réglages (#/reglages) plutôt que le Carnet lui-même. */
  reglages?: boolean;
}

export function Carnet({ donnees, maintenant, preference, setPreference, importer, synchroniser, reglages }: Props) {
  const c = compteurs(donnees);
  if (reglages)
    return <EcranReglages donnees={donnees} preference={preference} setPreference={setPreference} importer={importer} synchroniser={synchroniser} />;
  const tot = totaux(donnees.journal);
  const sem = semaine(donnees.journal, maintenant);
  const cetteSemaine = sem.reduce((n, s) => n + (donnees.journal[s.cle]?.cartes ?? 0), 0);

  return (
    <main class="page carnet">
      <header class="entete-espace">
        <h1 lang="ja">記</h1>
        <div>
          <p class="espace-titre">Carnet</p>
          <p class="doux">Ce que tu as construit. Rien ne redescend.</p>
        </div>
        <button class="bouton-icone" aria-label="Réglages" title="Réglages" onClick={() => aller({ nom: 'reglages' })}>
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
          </svg>
        </button>
      </header>

      <BandeRang force={force(donnees.cartes)} />

      <section class="tuiles" data-perchoir>
        <div class="tuile">
          <span lang="ja">型</span>
          <b>
            <Compteur de={0} a={c.paliers} duree={700} />
          </b>
          <small>
            palier{c.paliers > 1 ? 's' : ''} acquis · {c.commences} / {c.kata} kata commencés
          </small>
        </div>
        <div class="tuile">
          <span lang="ja">書ける</span>
          <b>
            <Compteur de={0} a={c.ecrit} duree={800} delai={60} />
          </b>
          <small>phrases écrites justes, sans indice</small>
        </div>
        <div class="tuile">
          <span lang="ja">言える</span>
          <b>
            <Compteur de={0} a={c.dit} duree={800} delai={120} />
          </b>
          <small>phrases dites au micro, justes et sans indice</small>
        </div>
        <button type="button" class="tuile tuile-ji" onClick={() => aller({ nom: 'kumite' })}>
          <span lang="ja">自</span>
          <b>
            <Compteur de={0} a={nombreSortis(donnees.cartes)} duree={800} delai={150} />
          </b>
          <small>
            kata sortis tout seuls en <span lang="ja">組手</span> · {donnees.kumite.length} round{donnees.kumite.length > 1 ? 's' : ''}
          </small>
        </button>
        <div class="tuile">
          <span lang="ja">読める</span>
          <b>
            <Compteur de={0} a={c.lit} duree={800} delai={180} />
          </b>
          <small>phrases de ton Anki dans Keiko</small>
        </div>
        <div class="tuile">
          <span lang="ja">日</span>
          <b>
            <Compteur de={0} a={tot.jours} duree={700} delai={240} />
          </b>
          <small>jour{tot.jours > 1 ? 's' : ''} de pratique</small>
        </div>
        <div class="tuile">
          <span lang="ja">字</span>
          <b>
            <Compteur de={0} a={tot.caracteres} duree={900} delai={300} />
          </b>
          <small>caractères japonais tapés · {nb(cetteSemaine)} exercices cette semaine</small>
        </div>
      </section>

      <JoursEncre journal={donnees.journal} maintenant={maintenant} />

      <button class="defi-mini carnet-semaine" onClick={() => aller({ nom: 'semaine' })}>
        <span lang="ja">週</span> Ta semaine : le défi, les écarts, huit semaines en courbe
        <i aria-hidden="true">›</i>
      </button>

      <section class="bloc">
        <h2 class="section-titre">
          <span lang="ja">誤</span> Carnet de fautes
        </h2>
        <Fautes fautes={donnees.fautes} />
        <button class="defi-mini carnet-semaine" onClick={() => aller({ nom: 'fiches', toutes: true })}>
          <span lang="ja">覚</span> Tes fiches mémo : les règles, les formes, tes structures
          <i aria-hidden="true">›</i>
        </button>
      </section>

      <section class="bloc">
        <div class="reglages-liste">
          <button class="ligne-reglage" onClick={() => aller({ nom: 'outils' })}>
            <span lang="ja">道</span>
            <span>
              <b>Ouvrir les outils</b>
              <small>Dictée, mains libres, vidéo, article, journal, conversations, Saga</small>
            </span>
          </button>
          <button class="ligne-reglage" onClick={() => aller({ nom: 'familier' })}>
            <span lang="ja">狐</span>
            <span>
              <b>狐の間, ton familier</b>
              <small>Pelages, accessoires, décors, son nom</small>
            </span>
          </button>
          <button class="ligne-reglage" onClick={() => aller({ nom: 'reglages' })}>
            <span lang="ja">設</span>
            <span>
              <b>Réglages</b>
              <small>IA et synchro, Anki, rappel, ambiance, son, voix</small>
            </span>
          </button>
        </div>
      </section>
    </main>
  );
}

function EcranReglages({ donnees, preference, setPreference, importer, synchroniser }: Omit<Props, 'maintenant' | 'reglages'>) {
  const [son, setSon] = useState(sonActif);
  const [duree, setDuree] = useState(dureeChoisie);
  return (
    <main class="page carnet reglages">
      <button class="retour" onClick={() => history.back()}>
        ← Carnet
      </button>
      <header class="entete-app">
        <h1 class="grand-titre">Réglages</h1>
      </header>
      <section class="bloc">
        <h2 class="section-titre">
          <span lang="ja">先生</span> L’IA et la synchro
        </h2>
        <p class="doux">
          L’IA juge les phrases que tu construis et explique tes fautes. La synchro partage tes progrès entre le téléphone et l’ordinateur (pas ton
          Anki).
        </p>
        <ReglageIA synchroniser={synchroniser} />
      </section>

      <section class="bloc">
        <h2 class="section-titre">
          <span lang="ja">取り込み</span> Ton Anki
        </h2>
        <p class="doux">
          {donnees.dernierImport
            ? `Dernier import le ${new Date(donnees.dernierImport).toLocaleDateString('fr-FR')}. Tes phrases donnent les exemples réels des kata et, plus tard, le vocabulaire des exercices générés.`
            : 'Tes phrases Anki donnent les exemples réels des kata et, plus tard, le vocabulaire des exercices générés. Rien ne sort de cet appareil.'}
        </p>
        <button class="secondaire large" onClick={importer}>
          {donnees.dernierImport ? 'Mettre à jour depuis Anki' : 'Importer mon Anki (.apkg)'}
        </button>
      </section>

      <section class="bloc">
        <h2 class="section-titre">
          <span lang="ja">家</span> Installer Keiko
        </h2>
        <Installation />
      </section>

      <section class="bloc">
        <h2 class="section-titre">
          <span lang="ja">鈴</span> Rappel du soir
        </h2>
        <Rappel />
      </section>

      <section class="bloc">
        <h2 class="section-titre">
          <span lang="ja">課</span> Durée de la leçon du jour
        </h2>
        <p class="doux">Une fois la leçon faite, elle se ferme (完) ; tout ce que tu fais ensuite compte en bonus.</p>
        <div class="choix" role="radiogroup" aria-label="Durée de la leçon">
          {(Object.keys(DUREES) as Duree[]).map((v) => (
            <button
              key={v}
              role="radio"
              aria-checked={duree === v}
              class={duree === v ? 'actif' : ''}
              onClick={() => {
                choisirDuree(v);
                setDuree(v);
              }}
            >
              {DUREES[v].nom}
              <small> · {DUREES[v].taille} exercices ou un peu plus</small>
            </button>
          ))}
        </div>
      </section>

      <section class="bloc">
        <h2 class="section-titre">
          <span lang="ja">設定</span> Ambiance
        </h2>
        <div class="choix" role="radiogroup" aria-label="Ambiance">
          {(
            [
              ['auto', 'Selon l’heure'],
              ['jour', 'Jour'],
              ['soir', 'Soir'],
            ] as const
          ).map(([v, l]) => (
            <button key={v} role="radio" aria-checked={preference === v} class={preference === v ? 'actif' : ''} onClick={() => setPreference(v)}>
              {l}
            </button>
          ))}
        </div>
        <h2 class="section-titre">
          <span lang="ja">音</span> Son et vibration
        </h2>
        <div class="choix" role="radiogroup" aria-label="Son">
          {(
            [
              [true, 'Oui'],
              [false, 'Non'],
            ] as const
          ).map(([v, l]) => (
            <button
              key={l}
              role="radio"
              aria-checked={son === v}
              class={son === v ? 'actif' : ''}
              onClick={() => {
                reglerSon(v);
                setSon(v);
              }}
            >
              {l}
            </button>
          ))}
        </div>
        <ChoixVoix />
        <ChoixVoixNaturelle />
        <ChoixMicro />
        <ChoixCompagnon />
      </section>
      <p class="note version">Version du {__VERSION__} (UTC)</p>
    </main>
  );
}
/** La voix japonaise : la meilleure du système par défaut, ou celle qu'on choisit (sur PC, Edge a des voix neuronales). */
function ChoixVoix() {
  const [voix, setVoix] = useState(() => voixDisponibles());
  const [choisie, setChoisie] = useState(voixChoisie);
  useEffect(() => {
    const f = () => setVoix(voixDisponibles());
    speechSynthesis?.addEventListener?.('voiceschanged', f);
    return () => speechSynthesis?.removeEventListener?.('voiceschanged', f);
  }, []);
  if (voix.length < 2) return null;
  const actuelle = choisie && voix.some((v) => v.voiceURI === choisie) ? choisie : voix[0].voiceURI;
  return (
    <>
      <h2 class="section-titre">
        <span lang="ja">声</span> Voix japonaise
      </h2>
      <div class="liste-voix" role="radiogroup" aria-label="Voix japonaise">
        {voix.slice(0, 6).map((v) => (
          <button
            key={v.voiceURI}
            role="radio"
            aria-checked={actuelle === v.voiceURI}
            class={`voix-choix${actuelle === v.voiceURI ? ' actif' : ''}`}
            onClick={() => {
              choisirVoix(v.voiceURI);
              setChoisie(v.voiceURI);
              dire('今日も稽古を頑張りましょう。');
            }}
          >
            {v.name.replace(/^Microsoft |^Google /, '').replace(/ - Japanese \(Japan\)| \(Japanese.*\)$/, '')}
          </button>
        ))}
      </div>
    </>
  );
}

/** Les voix naturelles (ElevenLabs) de Riho virtuelle et d'Haruto. */
function ChoixVoixNaturelle() {
  const [l, setL] = useState<ListeVoix | null | undefined>(undefined);
  const [oui, setOui] = useState(voixNaturelleVoulue);
  const [, rafraichir] = useState(0);
  useEffect(() => {
    if (iaActive()) listeVoix(true).then(setL);
  }, []);
  if (!iaActive() || l === undefined) return null;
  if (!l || !l.voix.length)
    return (
      <>
        <h2 class="section-titre">
          <span lang="ja">肉声</span> Voix naturelles
        </h2>
        <p class="note">Ajoute la clé ElevenLabs au serveur (secret ELEVENLABS_API_KEY) pour que Riho et Haruto aient une vraie voix.</p>
      </>
    );
  const roles: [Role, string, string][] = [
    ['riho', 'Riho', 'はじめまして、リホです。今日はどんな一週間でしたか？'],
    ['ami', 'Haruto', 'よう！最近どう？週末は何してた？'],
  ];
  return (
    <>
      <h2 class="section-titre">
        <span lang="ja">肉声</span> Voix naturelles
      </h2>
      <div class="choix" role="radiogroup" aria-label="Voix naturelles">
        {(
          [
            [true, 'ElevenLabs'],
            [false, 'Voix du téléphone'],
          ] as const
        ).map(([v, t]) => (
          <button
            key={t}
            role="radio"
            aria-checked={oui === v}
            class={oui === v ? 'actif' : ''}
            onClick={() => {
              vouloirVoixNaturelle(v);
              setOui(v);
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {oui &&
        roles.map(([r, nom, essai]) => {
          const actuelle = voixParDefaut(l.voix, r)?.id;
          return (
            <div key={r}>
              <p class="note">
                <b>{nom}</b>
              </p>
              <div class="liste-voix" role="radiogroup" aria-label={`Voix de ${nom}`}>
                {l.voix.slice(0, 12).map((v) => (
                  <button
                    key={v.id}
                    role="radio"
                    aria-checked={actuelle === v.id}
                    class={`voix-choix${actuelle === v.id ? ' actif' : ''}`}
                    onClick={() => {
                      choisirVoixDuRole(r, v.id);
                      rafraichir((n) => n + 1);
                      parler(essai, r);
                    }}
                  >
                    {v.nom}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      <p class="note">
        {l.utilise.toLocaleString('fr-FR')} caractères sur {l.plafond.toLocaleString('fr-FR')} ce mois-ci. Au-delà, ou sans réseau, Keiko reprend la
        voix du téléphone. Les voix japonaises ajoutées à ton compte ElevenLabs (bibliothèque) passent en premier.
      </p>
    </>
  );
}

/** La reconnaissance du micro : Soniox (par le serveur de Keiko) ou celle de Chrome. */
function ChoixMicro() {
  const [m, setM] = useState(moteurVoulu);
  if (!iaActive()) return null;
  return (
    <>
      <h2 class="section-titre">
        <span lang="ja">耳</span> Reconnaissance du micro
      </h2>
      <div class="choix" role="radiogroup" aria-label="Reconnaissance du micro">
        {(
          [
            ['soniox', 'Soniox'],
            ['chrome', 'Chrome'],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            role="radio"
            aria-checked={m === v}
            class={m === v ? 'actif' : ''}
            onClick={() => {
              if (v === 'chrome') localStorage.setItem(CLE_MOTEUR, 'chrome');
              else localStorage.removeItem(CLE_MOTEUR);
              setM(v);
            }}
          >
            {l}
          </button>
        ))}
      </div>
      <p class="note">Soniox comprend bien mieux, en japonais comme en français. Chrome sert de secours s’il ne répond pas.</p>
      <JournalMicro />
    </>
  );
}

/** Les dernières écoutes au micro : où passe le temps (micro, connexion, premier mot), et les pannes. */
function JournalMicro() {
  const [ouvert, setOuvert] = useState(false);
  const j = journalMicro();
  if (!j.length) return null;
  const ms = (x: number | null) => (x == null ? '–' : x < 1000 ? `${x} ms` : `${(x / 1000).toFixed(1)} s`);
  return (
    <details class="journal-micro" open={ouvert} onToggle={(e) => setOuvert((e.target as HTMLDetailsElement).open)}>
      <summary>Journal du micro ({j.length} écoutes)</summary>
      <ul>
        {j.slice(0, 15).map((t) => (
          <li key={t.quand}>
            <b>{new Date(t.quand).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</b> micro {ms(t.micro)} · connexion{' '}
            {ms(t.connexion)} · 1er mot {ms(t.premier)} · durée {ms(t.duree)}
            {t.panne && <span class="panne"> · panne : {t.panne}</span>}
          </li>
        ))}
      </ul>
    </details>
  );
}

function ChoixCompagnon() {
  const [oui, setOui] = useState(compagnonActif);
  return (
    <>
      <h2 class="section-titre">
        <span lang="ja">狐</span> Le familier
      </h2>
      <button class="lien-familier" onClick={() => aller({ nom: 'familier' })}>
        <span lang="ja">狐の間</span> Pelages, accessoires, son nom
        <span aria-hidden="true">›</span>
      </button>
      <div class="choix" role="radiogroup" aria-label="Familier">
        {(
          [
            [true, 'Visible'],
            [false, 'Caché'],
          ] as const
        ).map(([v, l]) => (
          <button
            key={l}
            role="radio"
            aria-checked={oui === v}
            class={oui === v ? 'actif' : ''}
            onClick={() => {
              reglerCompagnon(v);
              setOui(v);
            }}
          >
            {l}
          </button>
        ))}
      </div>
    </>
  );
}
