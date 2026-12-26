// 録 Le cours enregistré : tu importes l'enregistrement de ton cours avec Riho (dictaphone du
// téléphone), il est transcrit (ta voix et la sienne séparées), puis audité : ta part de
// français, tes hésitations, ton temps de parole, et le bilan. D'un cours à l'autre, les tendances.

import { useEffect, useRef, useState } from 'preact/hooks';
import { OBJECTIF_FRANCAIS } from '../aisance';
import { chiffres, COURS_MAX, dernierBilan, eleveProbable, voix, type CoursEnregistre } from '../cours';
import { bilanDuCours, envoyerCours, iaActive, MESSAGE_COURS, suivreCours, type EchecCours } from '../ia';
import { aller } from '../route';
import { dire, sonSceau } from '../sons';
import { parler } from '../voix';
import { sauverCours, sauverFautes, type Donnees, type Faute } from '../stockage';
import { CATEGORIES } from './fautes';

interface Props {
  donnees: Donnees;
  setDonnees: (f: (d: Donnees | null) => Donnees | null) => void;
  onFin: () => void;
}

/** La transcription en cours, gardée sur l'appareil : on peut fermer l'appli et revenir. */
const CLE_ATTENTE = 'keiko.coursEnCours';
interface Attente {
  id: string;
  fichier: string;
  le: string;
}
const lireAttente = (): Attente | null => {
  try {
    return JSON.parse(localStorage.getItem(CLE_ATTENTE) ?? 'null');
  } catch {
    return null;
  }
};

const pct = (x: number) => `${Math.round(x * 100)} %`;
const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;
const jour = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

export function CoursEnregistreEcran({ donnees, setDonnees, onFin }: Props) {
  const [attente, setAttente] = useState<Attente | null>(lireAttente);
  const [etat, setEtat] = useState<'' | 'envoi' | 'transcription' | 'bilan'>(attente ? 'transcription' : '');
  const [echec, setEchec] = useState<EchecCours | null>(null);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [choisi, setChoisi] = useState<string | null>(null);
  const [voirTexte, setVoirTexte] = useState(false);
  const fichier = useRef<HTMLInputElement>(null);
  const cours = donnees.cours;
  const courant = cours.find((c) => c.le === choisi) ?? cours[cours.length - 1];

  function garder(c: CoursEnregistre, fautes: Faute[] = []) {
    setDonnees((d) => {
      if (!d) return d;
      const tous = [...d.cours.filter((x) => x.le !== c.le), c].sort((a, b) => a.le.localeCompare(b.le)).slice(-COURS_MAX);
      sauverCours(tous);
      const fs = fautes.length ? [...d.fautes.filter((f) => !f.ex.startsWith(`cours:${c.le}`)), ...fautes] : d.fautes;
      if (fautes.length) sauverFautes(fs);
      return { ...d, cours: tous, fautes: fs };
    });
  }

  async function faireBilan(c: CoursEnregistre) {
    setEtat('bilan');
    setEchec(null);
    const avant = dernierBilan(donnees.cours, c.le);
    const b = await bilanDuCours(c.tours, c.eleve, avant?.bilan?.a_travailler);
    setEtat('');
    if (typeof b === 'string') return setEchec(b);
    const fautes: Faute[] = [
      ...b.fautes.map((f, i) => ({
        ex: `cours:${c.le}`,
        le: new Date(new Date(c.le).getTime() + i).toISOString(),
        donne: f.dit,
        correction: f.naturel,
        explication: f.remarque || undefined,
        categorie: f.categorie !== 'aucune' ? f.categorie : undefined,
      })),
      ...b.francais.map((f, i) => ({
        ex: `cours:${c.le}:fr`,
        le: new Date(new Date(c.le).getTime() + 100 + i).toISOString(),
        donne: f.dit,
        correction: f.ja,
        explication: 'Dit en français pendant le cours',
        categorie: 'vocabulaire',
      })),
    ];
    garder({ ...c, bilan: b }, fautes);
    sonSceau();
  }

  // La transcription prend quelques minutes : on demande où elle en est toutes les 15 s.
  useEffect(() => {
    if (!attente) return;
    let fini = false;
    let id = 0;
    const tour = async () => {
      const r = await suivreCours(attente.id, attente.fichier);
      if (fini) return;
      if (typeof r === 'string') {
        setEchec(r);
        id = window.setTimeout(tour, 30_000);
        return;
      }
      if (r.statut === 'attente') {
        id = window.setTimeout(tour, 15_000);
        return;
      }
      localStorage.removeItem(CLE_ATTENTE);
      setAttente(null);
      if (r.statut === 'erreur') {
        setEtat('');
        setEchec('transcription');
        return;
      }
      setEchec(null);
      const c: CoursEnregistre = { le: attente.le, duree: r.duree, eleve: eleveProbable(r.tours), tours: r.tours };
      garder(c);
      setChoisi(c.le);
      faireBilan(c);
    };
    tour();
    return () => {
      fini = true;
      clearTimeout(id);
    };
  }, [attente?.id]);

  async function importer(f: File) {
    setEtat('envoi');
    setEchec(null);
    const r = await envoyerCours(f);
    if (typeof r === 'string') {
      setEtat('');
      return setEchec(r);
    }
    // Midi du jour choisi : la date du cours, sans souci de fuseau.
    const a = { ...r, le: new Date(`${date}T12:00:00`).toISOString() };
    localStorage.setItem(CLE_ATTENTE, JSON.stringify(a));
    setAttente(a);
    setEtat('transcription');
  }

  function inverser(c: CoursEnregistre) {
    const vs = voix(c.tours);
    const autre = vs[(vs.indexOf(c.eleve) + 1) % vs.length];
    const n = { ...c, eleve: autre, bilan: undefined };
    garder(n);
    faireBilan(n);
  }

  const ch = courant ? chiffres(courant) : null;
  const precedent = courant ? cours[cours.indexOf(courant) - 1] : undefined;
  const chPrec = precedent ? chiffres(precedent) : null;
  const evol = (a: number, b: number | undefined, mieuxSiBas: boolean) => {
    if (b === undefined || Math.abs(a - b) < 0.005) return '';
    return a < b === mieuxSiBas ? ' mieux' : ' moins';
  };

  return (
    <main class="page plein cours-enregistre">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Fermer">
          ✕
        </button>
        <span class="mission-titre">
          <span lang="ja">録</span> Ton cours, audité
        </span>
      </header>

      <section class="carte cours-import">
        <p class="surtitre">Importer un cours</p>
        {etat === '' ? (
          <>
            <p class="doux">L’enregistrement du dictaphone de ton téléphone (m4a, mp3…), même 50 minutes. Ta voix et celle de Riho sont séparées.</p>
            <label class="cours-date">
              Date du cours <input class="champ" type="date" value={date} onInput={(e) => setDate((e.target as HTMLInputElement).value)} />
            </label>
            <input
              ref={fichier}
              type="file"
              accept="audio/*,.m4a,.mp3,.wav,.aac,.ogg,.webm,.amr,.flac,.mp4"
              hidden
              onChange={(e) => {
                const f = (e.target as HTMLInputElement).files?.[0];
                if (f) importer(f);
              }}
            />
            <button class="principal" disabled={!iaActive()} onClick={() => fichier.current?.click()}>
              Choisir l’enregistrement
            </button>
          </>
        ) : (
          <p class="cours-etat">
            <span class="points">
              <i />
              <i />
              <i />
            </span>{' '}
            {etat === 'envoi'
              ? 'Envoi du fichier… garde l’appli ouverte.'
              : etat === 'transcription'
                ? 'Transcription en cours (quelques minutes). Tu peux fermer l’appli et revenir.'
                : 'Claude écoute ce que tu as dit et prépare le bilan…'}
          </p>
        )}
        {echec && <p class="doux erreur-texte">{MESSAGE_COURS[echec]}</p>}
        {!iaActive() && (
          <button class="secondaire" onClick={() => aller({ nom: 'carnet' })}>
            Brancher l’IA dans le Carnet
          </button>
        )}
      </section>

      {courant && ch && (
        <>
          {cours.length > 1 && (
            <div class="segments cours-liste" role="tablist">
              {cours.slice(-6).map((c) => (
                <button key={c.le} class={c === courant ? 'actif' : ''} onClick={() => setChoisi(c.le)}>
                  {new Date(c.le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                </button>
              ))}
            </div>
          )}

          <section class="cours-tete">
            <h1>Cours du {jour(courant.le)}</h1>
            <p class="doux">
              {Math.round(courant.duree / 60000)} min ·{' '}
              <button class="lien" onClick={() => inverser(courant)}>
                Ce n’est pas ma voix ? Inverser
              </button>
            </p>
          </section>

          <p class={`objectif-cours${ch.francais <= OBJECTIF_FRANCAIS ? ' atteint' : ''}`}>
            <span lang="ja">目標</span> Rester en japonais : moins de {pct(OBJECTIF_FRANCAIS)} de français.{' '}
            <b>{ch.francais <= OBJECTIF_FRANCAIS ? 'Atteint ✓' : `Ce cours : ${pct(ch.francais)}.`}</b>
          </p>
          <section class="kumite-chiffres cours-chiffres">
            <div class={`carte${evol(ch.francais, chPrec?.francais, true)}`}>
              <strong>{pct(ch.francais)}</strong>
              <small>de français dans ce que tu dis</small>
            </div>
            <div class={`carte${evol(ch.hesitations, chPrec?.hesitations, true)}`}>
              <strong>{String(ch.hesitations).replace('.', ',')}</strong>
              <small>hésitations / 10 min</small>
            </div>
            <div class={`carte${evol(ch.parole, chPrec?.parole, false)}`}>
              <strong>{pct(ch.parole)}</strong>
              <small>de temps de parole</small>
            </div>
          </section>

          {cours.length > 1 && <Tendances cours={cours} />}

          {!courant.bilan && etat !== 'bilan' && (
            <button class="principal" onClick={() => faireBilan(courant)}>
              Faire le bilan
            </button>
          )}

          {courant.bilan && <BilanVue b={courant.bilan} />}

          <section class="carte">
            <p class="surtitre">
              La transcription
              <button class="lien" onClick={() => setVoirTexte(!voirTexte)} aria-pressed={voirTexte}>
                {voirTexte ? 'Cacher' : 'Lire'}
              </button>
            </p>
            {voirTexte && (
              <ul class="cours-transcription">
                {courant.tours.map((t, i) => (
                  <li key={i} class={t.qui === courant.eleve ? 'moi' : 'elle'}>
                    <small class="doux">
                      {mmss(t.debut)} · {t.qui === courant.eleve ? 'Toi' : 'Riho'}
                    </small>
                    <p lang="ja">{t.texte}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}

function BilanVue({ b }: { b: NonNullable<CoursEnregistre['bilan']> }) {
  return (
    <>
      <section class="carte">
        <p class="surtitre">Le cours en bref</p>
        <p>{b.resume}</p>
        {b.reussites.map((r, i) => (
          <p key={i}>
            <span class="pastille matcha">Réussi</span> {r}
          </p>
        ))}
        {b.a_travailler && (
          <p>
            <span class="pastille">À travailler</span> {b.a_travailler}
          </p>
        )}
      </section>

      {!!b.riho?.length && (
        <section class="kumite-phrases">
          <p class="surtitre">Les phrases que Riho t’a données</p>
          <p class="doux">Elles entrent dans tes leçons, trois neuves par jour, jusqu’à ce qu’elles viennent seules.</p>
          <ul class="fautes">
            {b.riho.map((f, i) => (
              <li key={i}>
                <p lang="ja" class="faute-correction">
                  {f.ja}
                  <button class="lien" onClick={() => parler(f.ja, 'riho')} aria-label="Écouter">
                    ♪
                  </button>
                </p>
                <p class="faute-explication">{f.fr}</p>
              </li>
            ))}
          </ul>
          <button class="secondaire" onClick={() => aller({ nom: 'redites' })}>
            Où j’en suis
          </button>
        </section>
      )}

      {b.francais.length > 0 && (
        <section class="kumite-phrases">
          <p class="surtitre">Dit en français : comment le dire en japonais</p>
          <p class="doux">Ces phrases entrent dans tes prochaines leçons, deux par jour, jusqu’à ce qu’elles sortent en japonais.</p>
          <ul class="fautes">
            {b.francais.map((f, i) => (
              <li key={i}>
                <p class="faute-donne">{f.dit}</p>
                <p lang="ja" class="faute-correction">
                  {f.ja}
                  <button class="lien" onClick={() => dire(f.ja)} aria-label="Écouter">
                    ♪
                  </button>
                </p>
                <p lang="ja" class="faute-explication">
                  {f.kana}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {b.fautes.length > 0 && (
        <section class="kumite-phrases">
          <p class="surtitre">Tes phrases, corrigées</p>
          <ul class="fautes">
            {b.fautes.map((p, i) => (
              <li key={i}>
                {CATEGORIES[p.categorie] && (
                  <p class="faute-tete">
                    <span class="pastille doux">{CATEGORIES[p.categorie]}</span>
                  </p>
                )}
                <p lang="ja" class="faute-donne">
                  {p.dit}
                </p>
                <p lang="ja" class="faute-correction">
                  {p.naturel}
                  <button class="lien" onClick={() => dire(p.naturel)} aria-label="Écouter">
                    ♪
                  </button>
                </p>
                {p.remarque && <p class="faute-explication">{p.remarque}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {b.vocabulaire.length > 0 && (
        <section class="carte">
          <p class="surtitre">Mots de Riho à garder</p>
          <ul class="kumite-liste-cibles">
            {b.vocabulaire.map((v, i) => (
              <li key={i}>
                <span lang="ja">
                  {v.mot} <small>{v.lecture}</small>
                </span>
                <small>{v.sens}</small>
              </li>
            ))}
          </ul>
        </section>
      )}

      {b.a_preparer.length > 0 && (
        <section class="carte">
          <p class="surtitre">Pour le prochain cours</p>
          <ul class="prepa-etapes">
            {b.a_preparer.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
          <button class="secondaire" onClick={() => aller({ nom: 'kumite', riho: true })}>
            <span lang="ja">稽古前</span> Préparer avec Riho virtuelle
          </button>
        </section>
      )}
    </>
  );
}

/** D'un cours à l'autre : la part de français et les hésitations doivent descendre, la parole monter. */
function Tendances({ cours }: { cours: CoursEnregistre[] }) {
  const ds = cours.slice(-8).map((c) => ({ le: c.le, ...chiffres(c) }));
  const maxH = Math.max(1, ...ds.map((d) => d.hesitations));
  return (
    <section class="carte cours-tendances">
      <p class="surtitre">D’un cours à l’autre</p>
      <table>
        <thead>
          <tr>
            <th />
            <th>Français</th>
            <th>Hésitations</th>
            <th>Parole</th>
          </tr>
        </thead>
        <tbody>
          {ds.map((d) => (
            <tr key={d.le}>
              <td>{new Date(d.le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</td>
              <td>
                <span class="barre-mini" style={{ width: `${Math.round(d.francais * 100)}%` }} /> {pct(d.francais)}
              </td>
              <td>
                <span class="barre-mini" style={{ width: `${Math.round((d.hesitations / maxH) * 100)}%` }} />{' '}
                {String(d.hesitations).replace('.', ',')}
              </td>
              <td>
                <span class="barre-mini" style={{ width: `${Math.round(d.parole * 100)}%` }} /> {pct(d.parole)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
