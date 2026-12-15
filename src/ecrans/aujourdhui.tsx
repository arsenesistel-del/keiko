// 今日 : qu'est-ce que je fais maintenant ? Un bouton pour le 稽古 du jour, l'anneau, la semaine.

import { anneau, OBJECTIF_SEMAINE, semaine, type Journee } from '../journal';
import { signaler } from '../familier/familier';
import { useEffect, useMemo } from 'preact/hooks';
import { videosSuivies } from '../video';
import { defiDeLaSemaine, defiReleve, lundiDe } from '../bilan';
import { composerSeance, suggestionDuJour } from '../seance';
import { avancee, compte, lireSeance } from '../seance-sauvee';
import { modePrefere } from '../mode';
import { iaActive } from '../ia';
import { aller } from '../route';
import type { Donnees } from '../stockage';
import { cleJour, dateAffichee } from '../temps';
import { Sceau } from '../ui/ornements';
import { force as calculerForce } from '../rang';
import { PastilleRang } from '../ui/rang';
import { articleCourant } from '../riho';
import { preparations } from '../kumite';
import { leconFaite, leconJa, leconsFaites, numeroLecon } from '../lecon';
import { CATALOGUE, type Kata } from '../kata/catalogue';
import { estCommence, etatKata, NETS_POUR_ACQUERIR, PALIERS } from '../kata/moteur';
import { Traits } from '../ui/ornements';
import { BasculeLangue } from '../ui/langue';
import type { EtatCarte } from '../srs';

/** Les kata en chantier : commencés, pas encore au bout, les plus avancés d'abord. */
function enChantier(cartes: Record<string, EtatCarte>, n = 3) {
  return CATALOGUE.map((k) => ({ k, e: etatKata(k, cartes) }))
    .filter(({ e }) => estCommence(e) && e.acquis < 5)
    .sort((a, b) => b.e.acquis - a.e.acquis || b.e.vus - a.e.vus)
    .slice(0, n);
}

/** Ton chemin : le rang, les kata en chantier palier par palier, les leçons faites, demain. */
function Chemin({ donnees, maintenant, demain }: { donnees: Donnees; maintenant: Date; demain: { revoir: number; nouveau: Kata | null } | null }) {
  const chantier = useMemo(() => enChantier(donnees.cartes), [donnees.cartes]);
  const acquis = useMemo(() => CATALOGUE.filter((k) => etatKata(k, donnees.cartes).acquis >= 4).length, [donnees.cartes]);
  const lecons = leconsFaites(donnees.journal);
  const faite = leconFaite(donnees.journal[cleJour(maintenant)], cleJour(maintenant));
  return (
    <section class="chemin">
      <div class="chemin-chiffres">
        <div>
          <b>{lecons}</b>
          <small>
            leçon{lecons > 1 ? 's' : ''} faite{lecons > 1 ? 's' : ''}
          </small>
        </div>
        <div>
          <b>{acquis}</b>
          <small>kata maîtrisé{acquis > 1 ? 's' : ''}</small>
        </div>
        <div>
          <b>{CATALOGUE.length - acquis}</b>
          <small>encore à conquérir</small>
        </div>
      </div>
      {chantier.length > 0 && (
        <ul class="chantier">
          {chantier.map(({ k, e }) => {
            const suivant = PALIERS[Math.min(4, e.acquis)];
            const part = e.acquis < 4 ? Math.min(1, (e.nets[(e.acquis + 1) as 1 | 2 | 3 | 4] ?? 0) / NETS_POUR_ACQUERIR) : e.placer.jours / 2;
            return (
              <li key={k.id} data-famille={k.famille}>
                <button class="chantier-ligne" onClick={() => aller({ nom: 'kata-detail', id: k.id })}>
                  <span class="chantier-ja" lang="ja">
                    {k.ja}
                  </span>
                  <span class="chantier-corps">
                    <Traits acquis={e.acquis} enCours={Math.max(0.08, part)} />
                    <small>
                      palier {suivant.n} · {suivant.nom.toLowerCase()} {Math.round(part * 100)} %
                    </small>
                  </span>
                  <i aria-hidden="true">›</i>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {faite && demain && (
        <p class="chemin-demain">
          <span lang="ja">明日</span> Leçon {numeroLecon(donnees.journal, maintenant) + 1}
          {demain.revoir > 0 ? ` · ${demain.revoir} à revoir` : ''}
          {demain.nouveau ? (
            <>
              {' '}
              · nouveau : <b lang="ja">{demain.nouveau.ja}</b>
            </>
          ) : null}
        </p>
      )}
    </section>
  );
}

/** La semaine du cours : l'article arrive le lundi, le cours a lieu le samedi (et on garde le dimanche). */
const JOURS_COURS = 7;

/** Le cours de Riho : l'article de la semaine et la répétition, sur l'accueil toute la semaine du cours. */
function CoursRiho({ donnees, maintenant }: { donnees: Donnees; maintenant: Date }) {
  const a = articleCourant(donnees.riho);
  if (!a || maintenant.getTime() - new Date(a.ajoute).getTime() > JOURS_COURS * 86400_000) return null;
  const prepa = preparations(donnees.kumite).find((r) => cleJour(new Date(r.le)) === cleJour(maintenant));
  return (
    <section class="carte cours-riho">
      <p class="surtitre">
        <span lang="ja">先生</span> {maintenant.getDay() === 6 ? 'Cours de Riho aujourd’hui' : 'Le cours de Riho'}
      </p>
      <p class="cours-riho-titre" lang="ja">
        {a.article.titre}
      </p>
      <div class="cours-riho-boutons">
        <button class="secondaire" onClick={() => aller({ nom: 'article' })}>
          <span lang="ja">読</span> L’article
        </button>
        <button class={prepa ? 'secondaire' : 'principal'} onClick={() => aller({ nom: 'kumite', riho: true })}>
          <span lang="ja">稽古前</span> {prepa ? 'Préparation faite ✓' : 'Répéter avec Riho'}
        </button>
      </div>
      {maintenant.getDay() === 6 || maintenant.getDay() === 0 ? (
        <button class="lien" onClick={() => aller({ nom: 'cours' })}>
          <span lang="ja">録</span> Après le cours : importer l’enregistrement
        </button>
      ) : null}
    </section>
  );
}

const jourLong = (d: Date) => {
  const x = new Date(d.getTime() - 4 * 3600 * 1000);
  const t = x.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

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
  // Une séance commencée aujourd'hui : on montre ce qui reste, pas une nouvelle composition.
  const enCours = useMemo(() => lireSeance('', maintenant), [donnees, maintenant]);
  const items = useMemo(
    () => (enCours ? enCours.file.slice(enCours.i) : composerSeance(donnees, { maintenant, canal, videos: videosSuivies() })),
    [donnees, maintenant, canal, enCours],
  );
  const etapes = items.filter(compte).length;
  const dejaFaites = enCours ? avancee(enCours.file, enCours.i).faites : 0;
  const aLoreille = items.filter((i) => i.type === 'ecoute').length;
  const defi = useMemo(() => defiDeLaSemaine(donnees.journal, maintenant), [donnees.journal, maintenant]);
  const passageVideo = items.some((i) => i.type === 'video');
  const suggestion = suggestionDuJour(maintenant, donnees, j, iaActive());
  const exercices = items.filter((i) => i.type === 'ex');
  const presentes = items.flatMap((i) => (i.type === 'intro' ? [i.kata] : []));
  const dues = exercices.filter((i) => i.type === 'ex' && donnees.cartes[`kata:${i.ex.id}:${canal}`]).length;
  const force = useMemo(() => calculerForce(donnees.cartes), [donnees.cartes]);
  // L'anneau bouclé : le familier fête ça, une fois par jour.
  useEffect(() => {
    if (!a.complet || localStorage.getItem('keiko.anneauFete') === jour) return;
    const id = setTimeout(() => {
      localStorage.setItem('keiko.anneauFete', jour);
      signaler('anneau');
    }, 1400);
    return () => clearTimeout(id);
  }, [a.complet, jour]);
  // Le défi de la semaine relevé : le familier le fête, une fois par semaine.
  const releve = defiReleve(defi);
  useEffect(() => {
    const semaine = `${defi.id}:${lundiDe(maintenant)}`;
    if (!releve || localStorage.getItem('keiko.defiFete') === semaine) return;
    const id = setTimeout(
      () => {
        localStorage.setItem('keiko.defiFete', semaine);
        signaler('defi');
      },
      a.complet && localStorage.getItem('keiko.anneauFete') !== jour ? 3200 : 1400,
    );
    return () => clearTimeout(id);
  }, [releve]);

  const faite = leconFaite(j, jour);
  const numero = numeroLecon(donnees.journal, maintenant);
  const bonusEnPause = faite && !!enCours?.bonus;
  const demain = useMemo(() => {
    if (!faite) return null;
    const its = composerSeance(donnees, { maintenant: new Date(maintenant.getTime() + 86400_000), canal, ecoute: false });
    return {
      revoir: its.filter((i) => i.type === 'ex' && donnees.cartes[`kata:${i.ex.id}:${canal}`]).length,
      nouveau: its.flatMap((i) => (i.type === 'intro' ? [i.kata] : []))[0] ?? null,
    };
  }, [faite, donnees, canal]);
  const bonusFait = j?.bonus ?? 0;
  const leconExos = Math.max(0, (j?.cartes ?? 0) - bonusFait);
  const taux = j?.cartes ? Math.round((j.justes / j.cartes) * 100) : 0;

  const katas = [...new Map(exercices.flatMap((i) => (i.type === 'ex' ? [[i.ex.kata.etiquette ?? i.ex.kata.ja, i.ex.kata] as const] : []))).values()];
  const minutes = Math.max(3, Math.round(etapes * 0.8));

  return (
    <main class="page aujourdhui">
      <header class="entete-app">
        <div>
          <p class="entete-sur">
            {jourLong(maintenant)} <span lang="ja">· {date.ja}</span>
          </p>
          <h1 class="grand-titre">Aujourd'hui</h1>
        </div>
        <div class="entete-droite">
          <BasculeLangue />
          <PastilleRang force={force} />
        </div>
      </header>

      <div class="colonne-gauche">
        <section class={`heros${faite ? ' fait' : ''}`} data-sol>
          <p class="surtitre" lang="ja">
            今日の稽古 · {leconJa(numero)}
          </p>
          {faite ? (
            <>
              <div class="heros-fait">
                <Sceau texte="完" taille={64} pose />
                <div>
                  <h2 class="heros-titre">Leçon {numero} faite</h2>
                  <p class="heros-duree">
                    {leconExos} exercice{leconExos > 1 ? 's' : ''}
                    {j?.cartes ? ` · ${taux} % justes` : ''}
                    {j?.kumite && !j.cartes ? ' · un round d’oral libre' : ''}
                  </p>
                </div>
              </div>
              {bonusFait > 0 && (
                <p class="heros-bonus">
                  <span lang="ja">ボーナス</span> +{bonusFait} exercice{bonusFait > 1 ? 's' : ''} en plus aujourd’hui
                </p>
              )}
              <button class="lancer secondaire-lancer" onClick={() => aller({ nom: 'keiko', encore: true })}>
                <span lang="ja">ボーナス</span>
                <small>{bonusEnPause ? 'Reprendre le bonus' : 'Bonus, sans limite'}</small>
              </button>
            </>
          ) : etapes ? (
            <>
              <h2 class="heros-titre">{enCours ? `Leçon ${numero}, en pause` : `Leçon ${numero}`}</h2>
              <p class="heros-duree">
                {enCours ? (
                  <>
                    {dejaFaites} faites sur {dejaFaites + etapes} · encore {etapes}, environ {minutes} min
                  </>
                ) : (
                  <>
                    {etapes} exercices · environ {minutes} min{canal === 'oral' ? ' · au micro' : ''}
                  </>
                )}
              </p>
              <ul class="programme">
                {katas.slice(0, 4).map((k) => {
                  const neuf = presentes.some((p) => p.ja === k.ja);
                  return (
                    <li key={k.id + (k.etiquette ?? '')} data-famille={k.famille}>
                      <span class={`puce-programme${neuf ? ' neuf' : ''}`} lang="ja" aria-hidden="true">
                        {neuf ? '新' : '型'}
                      </span>
                      <span class="programme-texte">
                        <b lang="ja">{k.etiquette ?? k.ja}</b>
                        <small>
                          {neuf ? 'nouveau · ' : ''}
                          {k.sens}
                        </small>
                      </span>
                    </li>
                  );
                })}
                {katas.length > 4 && <li class="programme-plus">et {katas.length - 4} autres kata</li>}
                {dues > 0 && (
                  <li>
                    <span class="puce-programme revoir" lang="ja" aria-hidden="true">
                      復
                    </span>
                    <span class="programme-texte">
                      <b>{dues} à revoir</b>
                      <small>ce qui revient aujourd'hui</small>
                    </span>
                  </li>
                )}
                {aLoreille > 0 && (
                  <li>
                    <span class="puce-programme oreille" lang="ja" aria-hidden="true">
                      聞
                    </span>
                    <span class="programme-texte">
                      <b>{aLoreille > 1 ? `${aLoreille} phrases à répéter` : 'Une phrase à répéter'}</b>
                      <small>écoute</small>
                    </span>
                  </li>
                )}
                {passageVideo && (
                  <li>
                    <span class="puce-programme oreille" lang="ja" aria-hidden="true">
                      観
                    </span>
                    <span class="programme-texte">
                      <b>Un passage de ta vidéo</b>
                      <small>écoute</small>
                    </span>
                  </li>
                )}
              </ul>
              <button class="lancer" onClick={() => aller({ nom: 'keiko' })}>
                <span lang="ja">{enCours ? '続ける' : '始める'}</span>
                <small>{enCours ? 'Reprendre' : 'Commencer'}</small>
              </button>
            </>
          ) : (
            <>
              <h2 class="heros-titre" lang="ja">
                お疲れさま
              </h2>
              <p class="heros-duree">Le 稽古 du jour est fait. Tu peux continuer sans limite.</p>
              <button class="lancer secondaire-lancer" onClick={() => aller({ nom: 'keiko', encore: true })}>
                <span lang="ja">もう一度</span>
                <small>Encore</small>
              </button>
            </>
          )}
        </section>

        <CoursRiho donnees={donnees} maintenant={maintenant} />

        <h2 class="titre-section titre-chemin">Ton chemin</h2>
        <Chemin donnees={donnees} maintenant={maintenant} demain={demain} />
      </div>

      <h2 class="titre-section">Ta journée</h2>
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
          <div class="anneau-texte">{a.complet ? <Sceau texte="完" taille={40} pose /> : <small>{Math.min(j?.cartes ?? 0, 10)}/10</small>}</div>
        </div>
        <div class="journee-droite">
          <div class="coches">
            <button class={`coche${a.anki ? ' faite' : ''}`} aria-pressed={a.anki} onClick={() => changerJournee((x) => ({ ...x, anki: !x.anki }))}>
              Anki
            </button>
            <button class={`coche${a.saga ? ' faite' : ''}`} aria-pressed={a.saga} onClick={() => changerJournee((x) => ({ ...x, saga: !x.saga }))}>
              Saga
            </button>
            <button
              class={`coche en-plus${j?.video ? ' faite' : ''}`}
              aria-pressed={!!j?.video}
              onClick={() => changerJournee((x) => ({ ...x, video: !x.video }))}
            >
              Vidéo
            </button>
            <button
              class={`coche en-plus${j?.texte ? ' faite' : ''}`}
              aria-pressed={!!j?.texte}
              onClick={() => changerJournee((x) => ({ ...x, texte: !x.texte }))}
            >
              Texte
            </button>
          </div>
          <p class="journee-legende">{a.complet ? 'Anneau bouclé, bravo.' : 'Anki, Saga et ta séance bouclent l’anneau.'}</p>
        </div>
      </section>
      <section class="semaine-carte">
        <ol class="jours" lang="ja" aria-label={`${faits} jours sur ${OBJECTIF_SEMAINE} cette semaine`}>
          {sem.map((s) => (
            <li key={s.cle} class={[s.pratique && 'pratique', s.aujourdhui && 'ce-jour', s.futur && 'futur'].filter(Boolean).join(' ')}>
              {s.lettre}
            </li>
          ))}
        </ol>
        <button class={`defi-mini${defiReleve(defi) ? ' releve' : ''}`} onClick={() => aller({ nom: 'semaine' })}>
          <span lang="ja">{defi.ja}</span> {defi.titre}
          <small>{defi.id === 'reflexe' ? (defi.fait ? `${defi.fait} s` : '…') : `${defi.fait}/${defi.but}`}</small>
          <i aria-hidden="true">›</i>
        </button>
      </section>
      {suggestion && (
        <button class={`suggestion entree ${suggestion.couleur} entree-large`} onClick={() => aller(suggestion.route)}>
          <span lang="ja" class="entree-kanji">
            {suggestion.ja}
          </span>
          <span class="entree-texte">
            <strong>{suggestion.nom}</strong>
            <small>{suggestion.dit}</small>
          </span>
        </button>
      )}
    </main>
  );
}
