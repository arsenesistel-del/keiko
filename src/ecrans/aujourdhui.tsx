// 今日 : qu'est-ce que je fais maintenant ? Un bouton pour le 稽古 du jour, l'anneau, la semaine.

import { anneau, OBJECTIF_SEMAINE, semaine, type Journee } from '../journal';
import { signaler } from '../familier/familier';
import { ouvrirPenderie } from '../familier/habits';
import { bourse, neufs } from '../gacha/tirage';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { videosSuivies } from '../video';
import { defiDeLaSemaine, defiReleve, lundiDe } from '../bilan';
import { composerSeance, rattraperJardin, suggestionDuJour } from '../seance';
import { avancee, compte, etapesFinies, lireSeance } from '../seance-sauvee';
import { modePrefere } from '../mode';
import { iaActive } from '../ia';
import { webgl } from '../hakoniwa/webgl';
import { aller, type Route } from '../route';
import { sonMonde } from '../sons';
import { direTouche, entrer, paysageVif } from '../monde/vif';
import type { Donnees } from '../stockage';
import { cleJour } from '../temps';
import { Sceau } from '../ui/ornements';
import { etapeForcee } from '../familier/formes';
import { etapeDe, force as calculerForce, rangDe } from '../rang';
import { PastilleRang } from '../ui/rang';
import { articleCourant } from '../riho';
import { articleLu, dossierDuMoment, joursAvant, prochaineEtape, suiviDuDossier } from '../dossier';
import { preparations } from '../kumite';
import { quand } from './dossier';
import { leconFaite, leconsFaites, numeroLecon } from '../lecon';
import { BasculeLangue } from '../ui/langue';
import { hache } from '../srs';
import { capsuleDue } from '../capsule';
import { Paysage } from '../ui/paysage';
import { etapeAAnnoncer, PassageVoie } from '../ui/passage-voie';
import { etapeVoie, ETAPES_VOIE, mesurer, preuves } from '../voie';
import { CartePreuve, LigneCritere } from './voie';
import { CarteRetour } from './retour';
import { COURS_REGLE } from '../regles';
import { LigneFiches } from './fiches';
import { Plaques, type Plaquette } from '../ui/plaques';

/** Où il en est sur la voie : ce qui reste avant la prochaine étape, et une preuve par jour. */
function CarteVoie({ donnees, maintenant }: { donnees: Donnees; maintenant: Date }) {
  const n = etapeVoie(donnees);
  const e = ETAPES_VOIE[n - 1];
  const m = useMemo(() => mesurer(donnees), [donnees.cartes, donnees.journal, donnees.kumite]);
  const pr = useMemo(() => preuves(donnees).slice(0, 14), [donnees.cartes, donnees.fautes]);
  const preuve = pr[hache(cleJour(maintenant)) % (pr.length || 1)];
  const [due] = useState(() => capsuleDue(maintenant));
  return (
    <section class="carte carte-voie" data-perchoir>
      <button class="carte-voie-tete" onClick={() => aller({ nom: 'voie' })}>
        <span class="carte-voie-age" lang="ja" aria-hidden="true">
          {e.age}
        </span>
        <span>
          <small>Étape {n} sur 5</small>
          <b>{e.nom}</b>
        </span>
        <i aria-hidden="true">›</i>
      </button>
      {e.criteres.length > 0 && (
        <ul class="criteres">
          {e.criteres.map((c) => (
            <LigneCritere key={c.mesure} c={c} m={m} />
          ))}
        </ul>
      )}
      {preuve && (
        <div class="carte-voie-preuve">
          <p class="etiquette-voie">Tu l’avais ratée, tu l’as réussie</p>
          <CartePreuve p={preuve} />
        </div>
      )}
      {due && leconsFaites(donnees.journal) >= 3 && (
        <button class="carte-voie-capsule" onClick={() => aller({ nom: 'capsule' })}>
          <span lang="ja">声</span>
          <span>
            <b>Ta voix de {maintenant.toLocaleDateString('fr-FR', { month: 'long' })}</b>
            <small>Une minute à garder, pour t’entendre progresser</small>
          </span>
          <i aria-hidden="true">›</i>
        </button>
      )}
    </section>
  );
}

/** La semaine du cours : l'article arrive le lundi, le cours a lieu le samedi (et on garde le dimanche). */
const JOURS_COURS = 7;

/** Un cours est-il en vue ? L'accueil le dit avant même de défiler. */
function coursEnVue(donnees: Donnees, maintenant: Date): boolean {
  const dossier = dossierDuMoment(maintenant);
  if (dossier && suiviDuDossier(donnees.riho, dossier)) return true;
  const a = articleCourant(donnees.riho);
  return !!a && maintenant.getTime() - new Date(a.ajoute).getTime() <= JOURS_COURS * 86400_000;
}

/** Le cours de Riho : l'article de la semaine et la répétition, sur l'accueil toute la semaine du cours. */
function CoursRiho({ donnees, maintenant }: { donnees: Donnees; maintenant: Date }) {
  const dossier = dossierDuMoment(maintenant);
  if (dossier && suiviDuDossier(donnees.riho, dossier)) return <CarteDossier donnees={donnees} maintenant={maintenant} />;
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

/** La semaine d'un article qui a son dossier : une étape à faire, et le jour venu, la feuille de poche. */
function CarteDossier({ donnees, maintenant }: { donnees: Donnees; maintenant: Date }) {
  const d = dossierDuMoment(maintenant)!;
  const avancee = suiviDuDossier(donnees.riho, d)?.dossier;
  const suivante = prochaineEtape(d, avancee);
  const jours = joursAvant(d, maintenant);
  const lu = articleLu(avancee);
  const faites = d.etapes.filter((e) => avancee?.faites[e.id]).length;
  return (
    <section class="carte cours-riho carte-dossier">
      <p class="surtitre">{quand(jours)}</p>
      <button class="carte-dossier-tete" onClick={() => aller({ nom: 'dossier' })}>
        <span class="cours-riho-titre" lang="ja">
          {d.titre}
        </span>
        <i aria-hidden="true">›</i>
      </button>
      <p class="dossier-points" aria-label={`${faites} étapes faites sur ${d.etapes.length}`}>
        {d.etapes.map((e) => (
          <i key={e.id} class={avancee?.faites[e.id] ? 'fait' : e === suivante ? 'ici' : ''} />
        ))}
      </p>
      <div class="cours-riho-boutons">
        <button class={lu || jours < 0 ? 'secondaire' : 'principal'} onClick={() => aller({ nom: 'article', onglet: 'lire' })}>
          <span lang="ja">読</span> {lu ? 'L’article' : 'Lire l’article'}
        </button>
        {jours >= 0 && (
          <button
            class={lu ? 'principal' : 'secondaire'}
            onClick={() => aller(suivante ? { nom: 'dossier', etape: suivante.id } : { nom: 'kumite', riho: true })}
          >
            {suivante ? `${suivante.nom} · ${suivante.minutes} min` : 'Répéter avec Riho'}
          </button>
        )}
        {(jours === 0 || !suivante) && (
          <button class="secondaire" onClick={() => aller({ nom: 'dossier', etape: 'feuille' })}>
            Feuille de poche
          </button>
        )}
        {jours <= 0 && (
          <button class="secondaire" onClick={() => aller({ nom: 'cours' })}>
            Importer l’enregistrement
          </button>
        )}
      </div>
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
  const jour = cleJour(maintenant);
  const j = donnees.journal[jour];
  const a = anneau(j);
  const sem = semaine(donnees.journal, maintenant);
  const faits = sem.filter((s) => s.pratique).length;

  const canal = modePrefere();
  // Une séance commencée aujourd'hui : on montre ce qui reste, pas une nouvelle composition.
  const enCours = useMemo(() => lireSeance('', maintenant), [donnees, maintenant]);
  const items = useMemo(
    () =>
      enCours
        ? (webgl() && !enCours.bonus ? rattraperJardin(enCours.file, enCours.i, donnees, maintenant) : enCours.file).slice(enCours.i)
        : composerSeance(donnees, { maintenant, canal, videos: videosSuivies(), jardin: webgl() }),
    [donnees, maintenant, canal, enCours],
  );
  const etapes = items.filter(compte).length;
  const dejaFaites = enCours ? avancee(enCours.file, enCours.i).faites : 0;
  const defi = useMemo(() => defiDeLaSemaine(donnees.journal, maintenant), [donnees.journal, maintenant]);
  const passageVideo = items.some((i) => i.type === 'video');
  const jardin = items.some((i) => i.type === 'jardin');
  const regle = items.flatMap((i) => (i.type === 'regle' ? [i.regle] : []))[0];
  const redites = items.some((i) => i.type === 'redites');
  const fiches = items.some((i) => i.type === 'fiches');
  const suggestion = suggestionDuJour(maintenant, donnees, j, iaActive(), webgl());
  const exercices = items.filter((i) => i.type === 'ex');
  const presentes = items.flatMap((i) => (i.type === 'intro' ? [i.kata] : []));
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

  // Le renard : ce qu'il n'a pas encore essayé, et les jetons de la machine.
  const jetons = useMemo(() => bourse(donnees, maintenant).jetons, [donnees, maintenant]);
  const [aEssayer, setAEssayer] = useState(() => neufs().length);
  useEffect(() => {
    const f = () => setTimeout(() => setAEssayer(neufs().length), 0);
    addEventListener('keiko-penderie', f);
    return () => removeEventListener('keiko-penderie', f);
  }, []);

  const etape = etapeVoie(donnees);
  const [passage, setPassage] = useState(() => etapeAAnnoncer(etape));
  const faite = leconFaite(j, jour);
  // Une leçon quittée pendant les reprises de fautes, avant qu'elle ne se marque d'elle-même : elle est faite.
  const quittee = !faite && !!enCours && !enCours.bonus && etapesFinies(enCours.file, enCours.i);
  useEffect(() => {
    if (quittee) changerJournee((x) => ({ ...x, lecon: true, leconEtapes: dejaFaites }));
  }, [quittee]);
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
  const leconExos = j?.leconEtapes ?? Math.max(0, (j?.cartes ?? 0) - bonusFait);
  const taux = j?.cartes ? Math.round((j.justes / j.cartes) * 100) : 0;

  const katas = [...new Map(exercices.flatMap((i) => (i.type === 'ex' ? [[i.ex.kata.etiquette ?? i.ex.kata.ja, i.ex.kata] as const] : []))).values()];
  // Une règle à apprendre prend cinq minutes, les phrases de Riho deux : bien plus qu'un exercice.
  const minutes = Math.max(3, Math.round(etapes * 0.8 + (regle ? (regle.id ? 4.2 : 0.7) : 0) + (redites ? 1.4 : 0)));

  // Ce que la leçon contient, en plaquettes : le neuf d'abord, puis ce qu'on revoit, puis le reste.
  const plaques: Plaquette[] = [
    ...(regle
      ? [
          regle.id
            ? { cle: 'regle', ja: '決まり', nom: `Règle du jour : ${COURS_REGLE.get(regle.id)!.nom}`, mot: 'règle', neuf: true }
            : { cle: 'regle', ja: '決まり', nom: 'Les règles d’avant, à redire', mot: 'règles' },
        ]
      : []),
    ...[...katas]
      .sort((x, y) => Number(presentes.some((p) => p.id === y.id)) - Number(presentes.some((p) => p.id === x.id)))
      .slice(0, 4)
      .map((k) => {
        const neuf = presentes.some((p) => p.id === k.id);
        return {
          cle: k.id + (k.etiquette ?? ''),
          ja: k.etiquette ?? k.ja,
          nom: `${k.etiquette ?? k.ja} : ${k.sens}`,
          mot: neuf ? 'neuf' : undefined,
          neuf,
        };
      }),
    ...(redites ? [{ cle: 'redites', ja: '先生の言葉', nom: 'Les phrases de Riho', mot: 'Riho' }] : []),
    ...(fiches ? [{ cle: 'fiches', ja: '覚え書き', nom: 'Tes fiches mémo', mot: 'fiches' }] : []),
    ...(jardin ? [{ cle: 'jardin', ja: '箱庭', nom: 'Le jardin', mot: 'jardin' }] : []),
    ...(passageVideo ? [{ cle: 'video', ja: '動画', nom: 'Ta vidéo', mot: 'vidéo' }] : []),
  ];
  const cours = coursEnVue(donnees, maintenant);
  // Anki et la Saga : deux lanternes de rue dans le paysage. Une touche les allume, et le renard vient voir.
  const boutons = { anki: useRef<HTMLButtonElement>(null), saga: useRef<HTMLButtonElement>(null) };
  const lampion = (id: 'anki' | 'saga', nom: string) => (
    <button
      ref={boutons[id]}
      class={`coche lampion${a[id] ? ' faite' : ''}`}
      aria-pressed={a[id]}
      onClick={(e) => {
        // En lisant plus bas, le village est derrière la page : on n'y touche pas.
        if (e.detail && scrollY > 160) return;
        sonMonde(a[id] ? 'bois' : 'flamme');
        const o = paysageVif()?.vie.m.objet(id);
        if (o && !a[id]) direTouche({ genre: 'objet', id, X: o.X * 0.72, f: o.f + 0.06 });
        changerJournee((x) => ({ ...x, [id]: !x[id] }));
      }}
    >
      <span>{nom}</span>
    </button>
  );
  /** On entre dans le village, et la leçon commence. */
  const partir = (r: Route) => void entrer(() => aller(r));

  return (
    <main class="page aujourdhui">
      <div class="vue" data-monde>
        <Paysage
          etape={etape}
          maintenant={maintenant}
          vif
          fete={faite}
          forme={etapeForcee() ?? etapeDe(rangDe(force))}
          lampions={{ anki: a.anki, saga: a.saga }}
          boutons={boutons}
        />
        {lampion('anki', 'Anki')}
        {lampion('saga', 'Saga')}
      </div>
      {passage && <PassageVoie etape={passage} maintenant={maintenant} onFin={() => setPassage(null)} />}
      <div class="scene-accueil">
        <h1 class="lu">Aujourd’hui</h1>
        <header class="entete-scene">
          <button class="vue-lieu" onClick={() => aller({ nom: 'voie' })} aria-label={`Ta voie : ${ETAPES_VOIE[etape - 1].nom}`}>
            <span class="vue-cartouche" lang="ja">
              {ETAPES_VOIE[etape - 1].ja}
            </span>
            <span class="vue-nom">
              <b>{ETAPES_VOIE[etape - 1].nom}</b>
              <small>{jourLong(maintenant)}</small>
            </span>
          </button>
          <div class="vue-gestes">
            <button onClick={() => ouvrirPenderie()} aria-label="Habiller le renard">
              <span lang="ja">着</span>
              {aEssayer > 0 && <i>{aEssayer}</i>}
            </button>
            <button class="vue-gacha" onClick={() => aller({ nom: 'gacha' })} aria-label={`La machine à capsules, ${jetons} jetons`}>
              <span class="jeton" />
              {jetons > 0 && <i>{jetons}</i>}
            </button>
            <PastilleRang force={force} />
          </div>
        </header>
        <BasculeLangue />
        <button
          class={`lanternes${faits >= OBJECTIF_SEMAINE ? ' bouclee' : ''}`}
          onClick={() => aller({ nom: 'semaine' })}
          aria-label={`${faits} jours sur ${OBJECTIF_SEMAINE} cette semaine. Voir ta semaine`}
        >
          {sem.map((s, i) => (
            <span
              key={s.cle}
              class={`lanterne${s.pratique ? ' allumee' : ''}${s.aujourdhui ? ' ce-jour' : ''}${s.futur ? ' futur' : ''}`}
              style={{ '--i': i }}
              lang="ja"
            >
              {s.lettre}
            </span>
          ))}
        </button>

        <section class={`heros${faite ? ' fait' : ''}`}>
          {faite ? (
            <>
              <div class="poutre" data-perchoir aria-hidden="true" />
              <div class="panneau">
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
                {demain && (
                  <p class="heros-demain">
                    <b>Demain</b>
                    {demain.revoir > 0 ? ` ${demain.revoir} à revoir` : ''}
                    {demain.revoir > 0 && demain.nouveau ? ' et' : ''}
                    {demain.nouveau ? (
                      <>
                        {' '}
                        une nouvelle structure, <span lang="ja">{demain.nouveau.ja}</span>
                      </>
                    ) : null}
                  </p>
                )}
                {/* Avant la leçon, elles sont dedans ; après, celles qui restent. */}
                <LigneFiches donnees={donnees} maintenant={maintenant} />
              </div>
              <div class="heros-air" />
              <div class="allee">
                <button class="lancer secondaire-lancer" onClick={() => partir({ nom: 'keiko', encore: true })}>
                  <span lang="ja">ボーナス</span>
                  <small>{bonusEnPause ? 'Reprendre' : 'Bonus'}</small>
                </button>
              </div>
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
              <Plaques
                plaques={plaques}
                legende={regle?.id ? `Règle du jour : ${COURS_REGLE.get(regle.id)?.nom}` : 'Touche une plaquette pour savoir ce que c’est'}
              />
              <div class="heros-air" />
              <div class="allee">
                <button class="lancer" onClick={() => partir({ nom: 'keiko' })}>
                  <span lang="ja">{enCours ? '続ける' : '始める'}</span>
                  <small>{enCours ? 'Reprendre' : 'Commencer'}</small>
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 class="heros-titre" lang="ja">
                お疲れさま
              </h2>
              <p class="heros-duree">Le 稽古 du jour est fait. Tu peux continuer sans limite.</p>
              <div class="heros-air" />
              <div class="allee">
                <button class="lancer secondaire-lancer" onClick={() => partir({ nom: 'keiko', encore: true })}>
                  <span lang="ja">もう一度</span>
                  <small>Encore</small>
                </button>
              </div>
            </>
          )}
          <button class="vers-suite" onClick={() => document.querySelector('.suite')?.scrollIntoView({ behavior: 'smooth' })}>
            {cours ? 'Le cours de Riho, ta voie' : 'Ta voie, ta journée'}
            <i aria-hidden="true" />
          </button>
        </section>
      </div>

      <div class="suite">
        <div class="colonne-gauche">
          <CoursRiho donnees={donnees} maintenant={maintenant} />

          <CarteRetour donnees={donnees} maintenant={maintenant} />

          <h2 class="titre-section titre-chemin">Ta voie</h2>
          <CarteVoie donnees={donnees} maintenant={maintenant} />
        </div>

        <div class="colonne-droite">
          <h2 class="titre-section">Ta journée</h2>
          <section class="journee" data-perchoir>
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
        </div>
      </div>
    </main>
  );
}
