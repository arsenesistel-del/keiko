// 振り返り Le retour de Keiko : sur l'accueil, trois lignes qu'on lit sans rien ouvrir ; en page,
// l'avant et l'après, les règles de base une par une, et les points à 2, 4 et 6 semaines.

import { useEffect, useMemo, useState } from 'preact/hooks';
import { etatAcces, fermerAcces, ouvrirAcces, type EtatAcces } from '../acces';
import { iaActive } from '../ia';
import { etatFormes, JOURS_FORME } from '../katsuyo';
import { JOURS_POUR_TENIR, REGLES, type EtatRegle } from '../kihon';
import { exporter, faireRetour, jalonAAnnoncer, jalons, joursEntre, lireJalon, photo, s, verdict, type Jalon, type Photo } from '../retour';
import { aller, retour } from '../route';
import { cleRedite, toutesRedites, vientSeule } from '../redites';
import { etatCours } from '../regles';
import { COURS_REGLES } from '../regles-cours';
import type { Donnees } from '../stockage';
import { cleJour } from '../temps';
import '../retour.css';
import '../katsuyo.css';

const nb = (n: number) => n.toLocaleString('fr-FR');
const jourCourt = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

const Jours = ({ e }: { e: EtatRegle }) => (
  <span class="retour-jours" aria-label={`${e.jours} jours réussis sur ${JOURS_POUR_TENIR}`}>
    {Array.from({ length: JOURS_POUR_TENIR }, (_, n) => (
      <i key={n} class={n < e.jours ? 'fait' : ''} />
    ))}
  </span>
);

/** Sa faute, puis la bonne phrase ; sans exemple à lui, le piège type de la règle. */
function Faux({ donne, correction }: { donne: string; correction: string }) {
  return (
    <span class="retour-faux" lang="ja">
      <s>{donne}</s>
      <b>{correction}</b>
    </span>
  );
}

/** Sur l'accueil : l'évolution en une phrase, ce qui tient, ce qui revient et ce que Keiko en fait. */
export function CarteRetour({ donnees, maintenant }: { donnees: Donnees; maintenant: Date }) {
  const r = useMemo(() => faireRetour(donnees, maintenant), [donnees.cartes, donnees.journal, donnees.fautes, cleJour(maintenant)]);
  const point = jalonAAnnoncer(donnees, maintenant);
  if (!r) return null;
  const vues = r.regles.filter((x) => x.etat !== 'neuve').length;
  return (
    <button class={`carte carte-retour${point ? ' point' : ''}`} data-perchoir onClick={() => aller({ nom: 'retour' })}>
      <span class="retour-tete">
        {point && (
          <span class="retour-sceau" lang="ja" aria-hidden="true">
            {point.ja}
          </span>
        )}
        <span>
          <small>{point ? `Ton point à ${point.semaines} semaines est prêt` : `Ton retour, semaine ${r.semaine}`}</small>
          <b>{r.verdict.titre}</b>
        </span>
        <i aria-hidden="true">›</i>
      </span>
      <span class="retour-dit">{r.verdict.dit}</span>
      {r.tient && (
        <span class="retour-ligne tient">
          <em>Ça tient</em>
          {'regle' in r.tient ? (
            <span>{r.tient.regle.regle.nom}</span>
          ) : (
            <span>
              Ratée le {jourCourt(r.tient.preuve.rate)}, sortie juste depuis : <b lang="ja">{r.tient.preuve.ja}</b>
            </span>
          )}
        </span>
      )}
      <span class="retour-ligne revient">
        <em>Ça revient</em>
        {r.revient ? (
          <span>
            {r.revient.regle.regle.nom}
            <Faux donne={r.revient.donne ?? r.revient.regle.regle.piege[0]} correction={r.revient.correction ?? r.revient.regle.regle.piege[1]} />
          </span>
        ) : (
          <span>{vues < REGLES.length ? 'Aucune règle de base repérée pour l’instant.' : 'Aucune règle de base en ce moment.'}</span>
        )}
      </span>
      <span class="retour-ligne suite">
        <em>Keiko fait</em>
        <span>
          {r.revient ? (
            <>
              Tes leçons y reviennent jusqu’à ce qu’elle sorte juste {JOURS_POUR_TENIR} jours. <Jours e={r.revient.regle} />
            </>
          ) : vues < REGLES.length ? (
            `Tes prochaines leçons font le tour des ${REGLES.length} règles de base (${vues} vues).`
          ) : (
            'Elle les surveille dans tout ce que tu dis.'
          )}
        </span>
      </span>
    </button>
  );
}

function Comparaison({ a, b, titres }: { a: Photo; b: Photo; titres: [string, string] }) {
  const lignes: [string, string, string, boolean | null][] = [
    ['Structures commencées', nb(a.structures), nb(b.structures), b.structures > a.structures],
    ['Phrases dites justes, sans aide', nb(a.dites), nb(b.dites), b.dites > a.dites],
    [
      'Avant de parler',
      a.reaction == null ? '–' : `${nb(a.reaction)} s`,
      b.reaction == null ? '–' : `${nb(b.reaction)} s`,
      a.reaction == null || b.reaction == null ? null : b.reaction < a.reaction,
    ],
    [
      'Justes du premier coup',
      a.justesse == null ? '–' : `${a.justesse} %`,
      b.justesse == null ? '–' : `${b.justesse} %`,
      a.justesse == null || b.justesse == null ? null : b.justesse > a.justesse,
    ],
    ['Règles de base qui tiennent', nb(a.bases), nb(b.bases), b.bases > a.bases],
  ];
  return (
    <table class="retour-table">
      <thead>
        <tr>
          <th />
          <th>{titres[0]}</th>
          <th>{titres[1]}</th>
        </tr>
      </thead>
      <tbody>
        {lignes.map(([nom, x, y, mieux]) => (
          <tr key={nom} class={mieux ? 'mieux' : ''}>
            <th scope="row">{nom}</th>
            <td>{x}</td>
            <td>{y}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Point({ j, donnees, maintenant, ouvert }: { j: Jalon; donnees: Donnees; maintenant: Date; ouvert: boolean }) {
  const [vu, setVu] = useState(ouvert);
  const photos = useMemo(
    () => (j.passe ? ([photo(donnees, j.depuis), photo(donnees, j.jour)] as const) : null),
    [donnees.cartes, donnees.journal, j.jour],
  );
  const dans = joursEntre(cleJour(maintenant), j.jour);
  if (!photos)
    return (
      <li class="retour-point futur-point">
        <span class="retour-sceau" lang="ja" aria-hidden="true">
          {j.ja}
        </span>
        <span>
          <b>{j.semaines} semaines</b>
          <small>
            Le {jourCourt(j.jour)}, {dans === 1 ? 'demain' : `dans ${s(dans, 'jour')}`}
          </small>
        </span>
      </li>
    );
  const v = verdict(photos[0], photos[1]);
  return (
    <li class="retour-point">
      <button aria-expanded={vu} onClick={() => setVu(!vu)}>
        <span class="retour-sceau" lang="ja" aria-hidden="true">
          {j.ja}
        </span>
        <span>
          <b>
            {j.semaines} semaines : {v.titre.toLowerCase()}
          </b>
          <small>Le {jourCourt(j.jour)}</small>
        </span>
        <i aria-hidden="true">{vu ? '−' : '+'}</i>
      </button>
      {vu && (
        <div class="retour-point-corps">
          <p>{v.dit}</p>
          <Comparaison
            a={photos[0]}
            b={photos[1]}
            titres={[j.semaines === 2 ? '1re semaine' : `${j.semaines - 2} semaines`, `${j.semaines} semaines`]}
          />
        </div>
      )}
    </li>
  );
}

const NOM_ETAT = { travail: 'En travail', tenue: 'Ça tient', bien: 'Rien à signaler', neuve: 'Pas encore vue' } as const;
const ORDRE = ['travail', 'tenue', 'bien', 'neuve'] as const;

function Bases({ regles }: { regles: EtatRegle[] }) {
  const [ouverte, setOuverte] = useState<string | null>(regles.find((r) => r.etat === 'travail')?.regle.id ?? null);
  const [toutes, setToutes] = useState(false);
  const neuves = regles.filter((r) => r.etat === 'neuve').length;
  const tri = regles
    .filter((r) => toutes || r.etat !== 'neuve')
    .sort((a, b) => ORDRE.indexOf(a.etat) - ORDRE.indexOf(b.etat) || b.fautes.length - a.fautes.length);
  return (
    <ul class="retour-bases">
      {tri.map((e) => {
        const vue = ouverte === e.regle.id;
        const fautes = e.fautes
          .filter((f) => f.donne.trim())
          .slice(-3)
          .reverse();
        return (
          <li key={e.regle.id} class={`etat-${e.etat}`}>
            <button aria-expanded={vue} onClick={() => setOuverte(vue ? null : e.regle.id)}>
              <span>
                <b>{e.regle.nom}</b>
                <small lang="ja">{e.regle.ja}</small>
              </span>
              {e.etat === 'travail' ? <Jours e={e} /> : null}
              <span class="retour-etat">{NOM_ETAT[e.etat]}</span>
            </button>
            {vue && (
              <div class="retour-base-corps">
                <p>{e.regle.dit}</p>
                {fautes.length ? (
                  fautes.map((f) => <Faux key={f.le} donne={f.donne} correction={f.correction} />)
                ) : (
                  <Faux donne={e.regle.piege[0]} correction={e.regle.piege[1]} />
                )}
              </div>
            )}
          </li>
        );
      })}
      {neuves > 0 && !toutes && (
        <li>
          <button class="retour-toutes" onClick={() => setToutes(true)}>
            <span>
              <b>{neuves === regles.length ? `Les ${neuves} règles` : `${s(neuves, 'autre')}`}</b>
              <small>Tes prochaines leçons les passent en revue</small>
            </span>
            <i aria-hidden="true">+</i>
          </button>
        </li>
      )}
    </ul>
  );
}

/** Le fichier de résultats part par le menu de partage du téléphone, sinon il se télécharge. */
async function envoyer(donnees: Donnees): Promise<string> {
  const maintenant = new Date();
  // En .txt : le partage d'Android refuse les fichiers .json.
  const f = new File([JSON.stringify(exporter(donnees, maintenant))], `keiko-${cleJour(maintenant)}.txt`, { type: 'text/plain' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) {
    try {
      await navigator.share({ files: [f] });
      return 'Fichier prêt : ajoute-le au chat du projet.';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return '';
    }
  }
  const url = URL.createObjectURL(f);
  const a = document.createElement('a');
  a.href = url;
  a.download = f.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return `${f.name} est dans tes téléchargements : ajoute-le au chat du projet.`;
}

/** Claude lit les résultats directement (une clé en lecture seule, retirable), ou reçoit un fichier. */
function Acces({ donnees }: { donnees: Donnees }) {
  const [etat, setEtat] = useState<EtatAcces | null>(null);
  const [cle, setCle] = useState('');
  const [mot, setMot] = useState('');
  const [occupe, setOccupe] = useState(false);
  useEffect(() => {
    if (iaActive()) etatAcces().then(setEtat);
  }, []);
  const faire = async (f: () => Promise<void>) => {
    setOccupe(true);
    setMot('');
    try {
      await f();
    } catch {
      setMot('Le serveur de Keiko ne répond pas. Réessaie dans un moment.');
    }
    setOccupe(false);
  };
  const copier = () =>
    navigator.clipboard.writeText(cle).then(
      () => setMot('Clé copiée.'),
      () => setMot('Appuie longuement sur la clé pour la copier.'),
    );
  return (
    <section class="carte retour-envoi">
      <h2 class="voie-titre">Ouvrir tes résultats à Claude</h2>
      <p class="doux">
        Tes chiffres et tes fautes d’exercice, pour suivre ton évolution et adapter Keiko. Ton journal, tes conversations, tes cours et tes cartes
        Anki n’y sont pas.
      </p>
      {cle ? (
        <>
          <code class="retour-cle">{cle}</code>
          <button class="principal plein-large" onClick={copier}>
            Copier la clé
          </button>
          <p class="doux">
            Colle-la dans les réglages du projet Claude (environnement cloud, secrets réseau), jamais dans le chat. Elle ne sera plus affichée.
          </p>
        </>
      ) : etat?.ouvert ? (
        <>
          <p class="retour-ouvert">
            <b>Accès ouvert</b> {etat.vu ? `Lu pour la dernière fois le ${jourCourt(cleJour(new Date(etat.vu)))}.` : 'Pas encore lu.'}
          </p>
          <div class="retour-actions">
            <button class="secondaire" disabled={occupe} onClick={() => faire(async () => setCle(await ouvrirAcces(donnees)))}>
              Nouvelle clé
            </button>
            <button
              class="secondaire"
              disabled={occupe}
              onClick={() =>
                faire(async () => {
                  setEtat(await fermerAcces());
                  setMot('Accès fermé, la copie est effacée du serveur.');
                })
              }
            >
              Fermer l’accès
            </button>
          </div>
        </>
      ) : etat ? (
        <button class="principal plein-large" disabled={occupe} onClick={() => faire(async () => setCle(await ouvrirAcces(donnees)))}>
          Créer la clé de lecture
        </button>
      ) : null}
      <button class="oral-lien retour-fichier" onClick={() => envoyer(donnees).then(setMot)}>
        {etat ? 'Ou préparer un fichier' : 'Préparer un fichier'}
      </button>
      {mot && (
        <p class="doux" role="status">
          {mot}
        </p>
      )}
    </section>
  );
}

export function RetourEcran({ donnees, maintenant }: { donnees: Donnees; maintenant: Date }) {
  const r = useMemo(() => faireRetour(donnees, maintenant), [donnees.cartes, donnees.journal, donnees.fautes]);
  const points = jalons(donnees, maintenant);
  const redites = toutesRedites(donnees);
  const seules = redites.filter((x) => vientSeule(donnees.cartes[cleRedite(x.id)])).length;
  const dernier = points.filter((p) => p.passe).pop();
  useEffect(() => {
    if (dernier) lireJalon(dernier.semaines);
  }, [dernier?.semaines]);
  return (
    <main class="page plein voie-page retour-page">
      <header class="barre-rang">
        <button class="fermer" onClick={() => retour()} aria-label="Retour">
          ✕
        </button>
        <p class="surtitre">
          <span lang="ja">振り返り</span> Ton retour
        </p>
      </header>
      {r ? (
        <section class="retour-verdict">
          <h1>{r.verdict.titre}</h1>
          <p>{r.verdict.dit}</p>
        </section>
      ) : (
        <section class="retour-verdict">
          <h1>Encore trop tôt</h1>
          <p>Il faut trois jours de leçons pour que Keiko ait quelque chose à te dire.</p>
        </section>
      )}
      {points.length > 0 && (
        <section class="carte">
          <h2 class="voie-titre">Tes points d’étape</h2>
          <ul class="retour-points">
            {points.map((j) => (
              <Point key={j.semaines} j={j} donnees={donnees} maintenant={maintenant} ouvert={j === dernier} />
            ))}
          </ul>
        </section>
      )}
      {r && (
        <section class="carte">
          <h2 class="voie-titre">Tes règles de base</h2>
          <p class="doux">
            Repérées dans tes fautes, quelle que soit la structure du jour. Une règle tient quand elle sort juste et vite {JOURS_POUR_TENIR} jours.
          </p>
          <Bases regles={r.regles} />
          <button class="secondaire plein-large" onClick={() => aller({ nom: 'fiches', toutes: true })}>
            Toutes les fiches mémo
          </button>
        </section>
      )}
      <section class="carte retour-oral">
        <h2 class="voie-titre">Ce que tu rends automatique</h2>
        <button class="secondaire plein-large" onClick={() => aller({ nom: 'regles' })}>
          Une règle par jour · {etatCours(donnees.cartes).filter((e) => e.etat !== 'neuve').length} / {COURS_REGLES.length}
        </button>
        <button class="secondaire plein-large" onClick={() => aller({ nom: 'redites' })}>
          Les phrases de Riho{redites.length ? ` · ${seules} / ${redites.length}` : ''}
        </button>
      </section>
      <section class="carte">
        <h2 class="voie-titre">Tes douze formes</h2>
        <p class="doux">
          Une minute au début de chaque leçon. Une forme tient quand elle sort juste et en moins de 3 secondes, {JOURS_FORME} jours différents.
        </p>
        <ul class="formes-grille">
          {etatFormes(donnees.cartes, maintenant).map((e) => (
            <li key={e.forme.id} class={e.etat}>
              <b lang="ja">{e.forme.ja}</b>
              <small>{e.forme.nom}</small>
              <span class="retour-jours" aria-label={`${e.jours} jours réussis sur ${JOURS_FORME}`}>
                {Array.from({ length: JOURS_FORME }, (_, n) => (
                  <i key={n} class={n < e.jours ? 'fait' : ''} />
                ))}
              </span>
            </li>
          ))}
        </ul>
        <button class="secondaire plein-large" onClick={() => aller({ nom: 'formes' })}>
          Faire une série
        </button>
      </section>
      <Acces donnees={donnees} />
    </main>
  );
}
