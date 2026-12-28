import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Bientot } from './ecrans/bientot';
import { Carnet } from './ecrans/carnet';
import { Import } from './ecrans/import';
import { CarteKata, DetailKata } from './ecrans/kata';
import { Keiko } from './ecrans/keiko';
import { ArticleRiho } from './ecrans/article';
import { DossierEcran } from './ecrans/dossier';
import { useDossier } from './ui/use-dossier';
import { DicteeEcran } from './ecrans/dictee';
import { Journal } from './ecrans/journal';
import { Kumite } from './ecrans/kumite';
import { Recit } from './ecrans/recit';
import { CoursEnregistreEcran } from './ecrans/cours';
import { Trajet } from './ecrans/trajet';
import { EcouteVideo } from './ecrans/video';
import { SagaEcran } from './ecrans/saga';
import { Outils } from './ecrans/outils';
import { RangEcran } from './ecrans/rang';
import { VoieEcran } from './ecrans/voie';
import { deposerResultats } from './acces';
import { RetourEcran } from './ecrans/retour';
import { CapsuleEcran } from './ecrans/capsule';
import { SemaineEcran } from './ecrans/semaine';
import { FamilierEcran } from './ecrans/familier';
import { GachaEcran } from './ecrans/gacha';
import { fusionnerGacha } from './gacha/tirage';
import { Penderie } from './familier/penderie';
import { Familier } from './familier/familier';
import { annonceDuJour, nouveautes, stats } from './familier/garde-robe';
import { bilanForce, etapeDe, rangDe } from './rang';
import { etapeAFeter, Evolution } from './familier/evolution';
import { compagnonActif, etapeForcee } from './familier/formes';
import { exercicesEpisode } from './saga';
import { exercicesRihoTous } from './seance';
import { exercicesDuCours } from './cours';
import { bilanFormes, noterFormes } from './katsuyo';
import { ReditesEcran } from './ecrans/redites';
import { ReglesEcran } from './ecrans/regles';
import { FormesEcran } from './ecrans/formes';
import { FichesEcran } from './ecrans/fiches';
import { cleFiche, noterFiche } from './fiches';
import { JardinEcran } from './ecrans/jardin';
import { fautesJardin, noterJardin } from './hakoniwa/defis';
import { noterLe } from './hakoniwa/histoires';
import { Mission } from './ecrans/mission';
import { Aujourdhui } from './ecrans/aujourdhui';
import { estPratique, journeeVide, type Journee } from './journal';
import { aller, espaceDe, retour, useRoute } from './route';
import { iaActive } from './ia';
import { cleSaut, enregistrer, estCommence, etatKata } from './kata/moteur';
import { CATALOGUE } from './kata/catalogue';
import { modePrefere } from './mode';
import { charger, sauverCarte, sauverFautes, sauverGacha, sauverJournee, sauverTout, type Donnees } from './stockage';
import { fusionner, synchroniser } from './synchro';
import { ambianceA, cleJour, type Ambiance } from './temps';
import { Coquille } from './ui/navigation';
import { useLangue } from './langue';
import { EstructurasEs, HoyEs, SeanceEs } from './es/ecrans';
import { etapeVoie } from './voie';
import { saisonDu } from './monde/lumiere';
import { Horizon } from './ui/scene';
import { Raccourcis } from './ui/raccourcis';

export type Preference = Ambiance | 'auto';
const CLE_AMBIANCE = 'keiko.ambiance';

// ?ambiance=jour ou ?ambiance=soir force l'ambiance (utile pour les captures).
function ambianceForcee(): Ambiance | null {
  const v = new URLSearchParams(location.search).get('ambiance');
  return v === 'jour' || v === 'soir' ? v : null;
}

export function App() {
  const route = useRoute();
  const [maintenant, setMaintenant] = useState(() => new Date());
  const langue = useLangue();
  const [donnees, setDonnees] = useState<Donnees | null>(null);
  const [preference, setPreferenceBrute] = useState<Preference>(() => (localStorage.getItem(CLE_AMBIANCE) as Preference | null) ?? 'auto');
  const setPreference = (p: Preference) => {
    localStorage.setItem(CLE_AMBIANCE, p);
    setPreferenceBrute(p);
  };

  useEffect(() => {
    const id = setInterval(() => setMaintenant(new Date()), 60_000);
    charger().then(setDonnees, () =>
      setDonnees({
        phrases: [],
        cartes: {},
        journal: {},
        ecrites: [],
        fautes: [],
        riho: [],
        saga: [],
        kumite: [],
        cours: [],
        redites: [],
        gacha: [],
      }),
    );
    return () => clearInterval(id);
  }, []);

  const ambiance = ambianceForcee() ?? (preference === 'auto' ? ambianceA(maintenant) : preference);
  useEffect(() => {
    document.documentElement.dataset.ambiance = ambiance;
    document.documentElement.dataset.saison = saisonDu(maintenant);
    const fond = getComputedStyle(document.documentElement).getPropertyValue('--fond').trim();
    document.documentElement.style.backgroundColor = ''; // la feuille de style prend le relais de index.html
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', fond);
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', ambiance === 'soir' ? 'dark' : 'light');
  }, [ambiance]);

  // Synchro avec l'autre appareil : au démarrage, à la fin d'un 稽古 et quand l'appli passe en fond.
  const ref = useRef(donnees);
  ref.current = donnees;
  const enCours = useRef(false);
  /** Demandée pendant qu'une autre attendait le serveur : elle part juste après. */
  const aRefaire = useRef(false);
  const lancerSynchro = useCallback(async (): Promise<boolean> => {
    const d = ref.current;
    if (!d || !iaActive()) return false;
    if (enCours.current) {
      aRefaire.current = true;
      return false;
    }
    enCours.current = true;
    try {
      const f = await synchroniser(d);
      if (!f) return false;
      // Il a pu finir sa leçon ou ajouter des phrases pendant l'attente : on part de ce qui est vrai
      // maintenant, jamais de ce qui était vrai au départ de la synchro, sinon on l'effacerait.
      let garde: Promise<void> | undefined;
      setDonnees((x) => {
        if (!x) return x;
        const tout = { ...x, ...fusionner(x, f) };
        garde = sauverTout(tout);
        // Si l'accès de Claude est ouvert, sa copie filtrée suit la synchro.
        deposerResultats(tout);
        return tout;
      });
      await garde;
      return true;
    } catch (e) {
      console.warn('synchro', e);
      return false;
    } finally {
      enCours.current = false;
      if (aRefaire.current) {
        aRefaire.current = false;
        setTimeout(lancerSynchro, 0);
      }
    }
  }, []);
  const charge = !!donnees;
  useDossier(donnees, setDonnees);
  useEffect(() => {
    if (!charge) return;
    lancerSynchro();
    const f = () => document.visibilityState === 'hidden' && lancerSynchro();
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, [charge]);

  /** Placement : les paliers jusqu'à `n` comptent comme sus pour ce kata. */
  const sauter = useCallback((kataId: string, n: number) => {
    const e = { fsrs: { last_review: new Date().toISOString(), reps: n } as any, saut: n };
    sauverCarte(cleSaut(kataId), e);
    setDonnees((d) => d && { ...d, cartes: { ...d.cartes, [cleSaut(kataId)]: e } });
  }, []);

  /** Modifie la journée de pratique en cours et l'enregistre. */
  const changerJournee = useCallback((f: (j: Journee) => Journee) => {
    setDonnees((d) => {
      if (!d) return d;
      const jour = cleJour(new Date());
      const j = f({ ...journeeVide(), ...d.journal[jour] });
      sauverJournee(jour, j);
      return { ...d, journal: { ...d.journal, [jour]: j } };
    });
  }, []);

  const force = useMemo(() => (donnees ? bilanForce(donnees.cartes).force : 0), [donnees?.cartes]);
  // Un pelage ou un accessoire débloqué hors séance : le familier le fait savoir.
  const nouveau = useMemo(() => !!donnees && route.nom !== 'keiko' && nouveautes(stats(donnees)).length > 0, [donnees, route.nom]);
  // Il a changé de forme pendant la séance : la cérémonie 進化, une fois revenu hors du 稽古.
  const [evolution, setEvolution] = useState<{ avant: number; apres: number } | null>(null);
  useEffect(() => {
    if (!donnees || route.nom === 'keiko' || evolution || !compagnonActif()) return;
    const apres = etapeForcee() ?? etapeDe(rangDe(force));
    const avant = etapeAFeter(apres);
    if (avant != null) setEvolution({ avant, apres });
  }, [force, route.nom, !!donnees]);
  // Ce que le renard annonce à l'accueil (une fois par jour).
  const annonce = useMemo(() => (donnees ? annonceDuJour(stats(donnees)) : null), [donnees?.journal, donnees?.cartes]);
  // Les phrases modèles des kata commencés : le renard en souffle une quand on le touche.
  const souffle = useMemo(
    () =>
      donnees
        ? CATALOGUE.filter((k) => estCommence(etatKata(k, donnees.cartes))).map((k): [string, string] => [k.exemple[0], `${k.exemple[1]} (${k.ja})`])
        : [],
    [donnees?.cartes],
  );
  const etape = useMemo(() => (donnees ? etapeVoie(donnees) : 1), [donnees]);
  if (!donnees) return <main class="page" />;
  // Le familier vit au-dessus de tous les écrans ; il n'a pas de sol sur sa garde-robe et le 段位.
  const dort = route.nom === 'aujourdhui' && !estPratique(donnees.journal[cleJour(maintenant)]);
  // Pendant une leçon ou un outil, le lieu de la voie reste au loin, au bas de l'écran.
  const horizon = !espaceDe(route) && !['familier', 'gacha', 'rang', 'voie', 'retour', 'capsule', 'kumite', 'jardin'].includes(route.nom);
  return (
    <>
      {horizon && <Horizon etape={etape} dedans={route.nom === 'keiko'} />}
      {ecran(donnees)}
      <Penderie donnees={donnees} />
      {route.nom !== 'familier' && route.nom !== 'gacha' && route.nom !== 'rang' && (
        <Familier force={force} dort={dort} ecran={route.nom} nouveau={nouveau} souffle={souffle} annonce={annonce} />
      )}
      {evolution && <Evolution avant={evolution.avant} apres={evolution.apres} onFin={() => setEvolution(null)} />}
    </>
  );

  function ecran(donnees: Donnees) {
    // Les phrases de la Saga : le carnet de fautes et les révisions doivent les retrouver.
    enregistrer([...donnees.saga.flatMap(exercicesEpisode), ...exercicesRihoTous(donnees.riho), ...donnees.cours.flatMap(exercicesDuCours)]);

    if (route.nom === 'import')
      return (
        <Import
          onFin={async (recharger) => {
            if (recharger) setDonnees(await charger());
            retour({ nom: 'carnet' });
          }}
        />
      );

    if (route.nom === 'mission')
      return (
        <Mission
          key={route.id}
          id={route.id}
          setDonnees={setDonnees}
          onFin={() => {
            setTimeout(lancerSynchro, 0);
            retour({ nom: 'kata' });
          }}
        />
      );

    if (route.nom === 'placer')
      return (
        <Mission
          key={`p${route.id}`}
          id={route.id}
          placer
          setDonnees={setDonnees}
          onFin={() => {
            setTimeout(lancerSynchro, 0);
            retour({ nom: 'kata-detail', id: route.id });
          }}
        />
      );

    if (route.nom === 'article')
      return (
        <ArticleRiho
          key={route.onglet ?? 'article'}
          depart={route.onglet}
          donnees={donnees}
          setDonnees={setDonnees}
          onFin={() => {
            setTimeout(lancerSynchro, 0);
            retour();
          }}
        />
      );

    if (route.nom === 'dossier')
      return (
        <DossierEcran
          key={route.etape ?? 'dossier'}
          etape={route.etape}
          donnees={donnees}
          setDonnees={setDonnees}
          onFin={() => {
            setTimeout(lancerSynchro, 0);
            retour(route.etape ? { nom: 'dossier' } : undefined);
          }}
        />
      );

    if (route.nom === 'video') return <EcouteVideo onFin={retour} />;

    if (route.nom === 'rang') return <RangEcran donnees={donnees} />;
    if (route.nom === 'semaine') return <SemaineEcran donnees={donnees} />;
    if (route.nom === 'voie') return <VoieEcran donnees={donnees} maintenant={maintenant} />;
    if (route.nom === 'retour') return <RetourEcran donnees={donnees} maintenant={maintenant} />;
    if (route.nom === 'formes')
      return (
        <FormesEcran
          donnees={donnees}
          onFait={(rs) => {
            const cartes = noterFormes(donnees.cartes, rs, new Date());
            for (const [cle, etat] of Object.entries(cartes)) sauverCarte(cle, etat);
            setDonnees((d) => d && { ...d, cartes: { ...d.cartes, ...cartes } });
            const b = bilanFormes(rs);
            changerJournee((j) => ({
              ...j,
              formes: (j.formes ?? 0) + rs.length,
              formesJustes: (j.formesJustes ?? 0) + b.justes,
              formesReflexes: (j.formesReflexes ?? 0) + b.reflexes,
              dites: (j.dites ?? 0) + rs.filter((r) => r.dit).length,
            }));
          }}
        />
      );
    if (route.nom === 'regles') return <ReglesEcran key={route.id ?? 'toutes'} id={route.id} donnees={donnees} />;
    if (route.nom === 'redites')
      return (
        <ReditesEcran
          key={route.paquet ?? 'toutes'}
          paquet={route.paquet}
          donnees={donnees}
          setDonnees={setDonnees}
          onChange={() => setTimeout(lancerSynchro, 0)}
        />
      );
    if (route.nom === 'fiches')
      return (
        <FichesEcran
          key={route.toutes ? 'toutes' : 'pile'}
          toutes={!!route.toutes}
          donnees={donnees}
          onNote={(id, sue) =>
            setDonnees((d) => {
              if (!d) return d;
              const k = cleFiche(id);
              const etat = noterFiche(d.cartes[k], sue, new Date());
              sauverCarte(k, etat);
              return { ...d, cartes: { ...d.cartes, [k]: etat } };
            })
          }
          onFin={() => setTimeout(lancerSynchro, 0)}
        />
      );
    if (route.nom === 'jardin')
      return (
        <JardinEcran
          donnees={donnees}
          onTrouve={(cles) => {
            const cartes = noterLe(donnees.cartes, cles, new Date());
            for (const [cle, etat] of Object.entries(cartes)) sauverCarte(cle, etat);
            setDonnees((d) => d && { ...d, cartes: { ...d.cartes, ...cartes } });
            setTimeout(lancerSynchro, 0);
          }}
          onFait={(rs) => {
            const cartes = noterJardin(donnees.cartes, rs, new Date());
            for (const [cle, etat] of Object.entries(cartes)) sauverCarte(cle, etat);
            const ratees = fautesJardin(rs, new Date());
            setDonnees((d) => {
              if (!d) return d;
              const fautes = [...d.fautes, ...ratees];
              if (ratees.length) sauverFautes(fautes);
              return { ...d, fautes, cartes: { ...d.cartes, ...cartes } };
            });
            const justes = rs.filter((r) => r.juste).length;
            changerJournee((j) => ({
              ...j,
              scenes: (j.scenes ?? 0) + rs.length,
              scenesJustes: (j.scenesJustes ?? 0) + justes,
              dites: (j.dites ?? 0) + (modePrefere() === 'oral' ? justes : 0),
            }));
            setTimeout(lancerSynchro, 0);
          }}
        />
      );
    if (route.nom === 'capsule') return <CapsuleEcran />;
    if (route.nom === 'familier') return <FamilierEcran donnees={donnees} />;
    if (route.nom === 'gacha')
      return (
        <GachaEcran
          donnees={donnees}
          onTirages={(ts) =>
            setDonnees((d) => {
              if (!d) return d;
              const gacha = fusionnerGacha(d.gacha ?? [], ts);
              sauverGacha(gacha);
              return { ...d, gacha };
            })
          }
          onFin={() => {
            setTimeout(lancerSynchro, 0);
            retour();
          }}
        />
      );

    if (route.nom === 'saga')
      return (
        <SagaEcran
          donnees={donnees}
          setDonnees={setDonnees}
          changerJournee={changerJournee}
          onFin={() => {
            setTimeout(lancerSynchro, 0);
            retour();
          }}
        />
      );

    if (route.nom === 'trajet')
      return (
        <Trajet
          donnees={donnees}
          changerJournee={changerJournee}
          onFin={() => {
            setTimeout(lancerSynchro, 0);
            retour();
          }}
        />
      );

    if (route.nom === 'dictee')
      return (
        <DicteeEcran
          donnees={donnees}
          changerJournee={changerJournee}
          onFin={() => {
            setTimeout(lancerSynchro, 0);
            retour();
          }}
        />
      );

    if (route.nom === 'cours')
      return (
        <CoursEnregistreEcran
          donnees={donnees}
          setDonnees={setDonnees}
          onFin={() => {
            setTimeout(lancerSynchro, 0);
            retour();
          }}
        />
      );

    if (route.nom === 'kumite')
      return (
        <Kumite
          key={route.riho ? 'riho' : 'kumite'}
          riho={route.riho}
          donnees={donnees}
          setDonnees={setDonnees}
          changerJournee={changerJournee}
          onFin={() => {
            setMaintenant(new Date());
            setTimeout(lancerSynchro, 0);
            retour();
          }}
        />
      );

    if (route.nom === 'recit')
      return (
        <Recit
          donnees={donnees}
          changerJournee={changerJournee}
          onFin={() => {
            setMaintenant(new Date());
            setTimeout(lancerSynchro, 0);
            retour();
          }}
        />
      );

    if (route.nom === 'journal')
      return (
        <Journal
          setDonnees={setDonnees}
          onFin={() => {
            setTimeout(lancerSynchro, 0);
            retour();
          }}
        />
      );

    if (route.nom === 'es')
      return (
        <SeanceEs
          key={`es${route.focus ?? ''}${route.encore ? '+' : ''}`}
          donnees={donnees}
          focus={route.focus}
          encore={!!route.encore}
          setDonnees={setDonnees}
          changerJournee={changerJournee}
          onFin={() => {
            setMaintenant(new Date());
            setTimeout(lancerSynchro, 0);
            retour();
          }}
        />
      );

    if (route.nom === 'keiko')
      return (
        <Keiko
          key={`${route.focus ?? ''}${route.encore ? '+' : ''}`}
          donnees={donnees}
          focus={route.focus}
          encore={!!route.encore}
          setDonnees={setDonnees}
          changerJournee={changerJournee}
          sauter={sauter}
          onFin={() => {
            setMaintenant(new Date());
            setTimeout(lancerSynchro, 0);
            retour();
          }}
        />
      );

    const espace = espaceDe(route) ?? 'aujourdhui';
    return (
      <Coquille actif={espace} etape={etape}>
        <Raccourcis />
        {route.nom === 'aujourdhui' &&
          (langue === 'es' ? (
            <HoyEs donnees={donnees} maintenant={maintenant} />
          ) : (
            <Aujourdhui donnees={donnees} maintenant={maintenant} changerJournee={changerJournee} />
          ))}
        {route.nom === 'kata' && (langue === 'es' ? <EstructurasEs donnees={donnees} /> : <CarteKata donnees={donnees} />)}
        {route.nom === 'kata-detail' && <DetailKata id={route.id} donnees={donnees} sauter={sauter} />}
        {route.nom === 'outils' && <Outils donnees={donnees} />}
        {route.nom === 'ecoute' && <Bientot espace="ecoute" />}
        {route.nom === 'parole' && <Bientot espace="parole" />}
        {(route.nom === 'carnet' || route.nom === 'reglages') && (
          <Carnet
            reglages={route.nom === 'reglages'}
            donnees={donnees}
            maintenant={maintenant}
            preference={preference}
            setPreference={setPreference}
            importer={() => aller({ nom: 'import' })}
            synchroniser={lancerSynchro}
          />
        )}
      </Coquille>
    );
  }
}
