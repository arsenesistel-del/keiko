// Le 稽古 : une suite d'exercices de kata, au micro ou au clavier. Présentation d'un kata
// nouveau, puis palier 1 (remettre la structure dans la phrase) ou 2 (transformer la phrase).

import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { estLibre, iaActive, juger, MESSAGE_ECHEC, type Echec, type Jugement } from '../ia';
import type { Journee } from '../journal';
import { caracteresJaponais, difference, estKana, normaliser, toutKana } from '../kana';
import type { Kata } from '../kata/catalogue';
import { diagnostic, ecartOral, jugerDit, jugerDitSouple, jugerKata } from '../kata/juge';
import { TexteJa, useFurigana } from '../ui/furigana';
import {
  aidesBequilles,
  bequilles,
  bequillesMax,
  cleExercice,
  enVrac,
  etatKata,
  indices,
  PALIERS,
  reponsePrincipale,
  type Exercice,
  type Item,
} from '../kata/moteur';
import { chargerLecteur, lecteur, morceaux } from '../lecture';
import { composerSeance, rattraperJardin, suggestionDuJour, type Suggestion } from '../seance';
import { attendreMots, instantVoix, micro, microDisponible, type Entendu } from '../micro';
import { modePrefere, retenirMode } from '../mode';
import { comboActuel, dire, noterCombo, sonCap, sonFaux, sonJuste, sonSceau } from '../sons';
import { noter, placeDuRate, type Canal, type Resultat } from '../srs';
import { sauverCarte, sauverFautes, type Donnees, type Faute } from '../stockage';
import { cleJour } from '../temps';
import { Pinceau, Sceau } from '../ui/ornements';
import { aller } from '../route';
import { corrigerDictee, type Note, type PhraseDictee } from '../ecoute';
import { procheDe } from '../riho';
import { force as calculerForce, etapeDe, rangDe } from '../rang';
import { GainForce, Promotion } from '../ui/rang';
import { ChampAuto } from '../ui/champ';
import { signaler } from '../familier/familier';
import { bourse, GAINS, gainsAujourdhui, total as totalGains } from '../gacha/tirage';
import { FormesItem } from '../ui/formes';
import { RegleItem } from '../ui/regle';
import { ReditesItem } from '../ui/redites';
import { noterRegles } from '../regles';
import { noterRedites, toutesRedites } from '../redites';
import { FichesItem } from './fiches';
import { cleFiche, noterFiche } from '../fiches';
import { RafaleItem } from '../ui/rafale';
import { fautesJardin, noterJardin } from '../hakoniwa/defis';
import { JardinItem } from '../hakoniwa/jardin';
import { webgl } from '../hakoniwa/webgl';
import { bilanFormes, noterFormes } from '../katsuyo';
import { bilanRafale, DELAI_RAFALE } from '../rafale';
import { cleRegle, noterKihon } from '../kihon';
import { parler, taire } from '../voix';
import { noterSerie, nouveautes, stats } from '../familier/garde-robe';
import { Deblocage } from '../familier/deblocage';
import { etapeForcee } from '../familier/formes';
import { creerLecteur, type LecteurYT } from '../ui/youtube';
import { garderVideo, videosSuivies } from '../video';
import { avancee, etapesFinies, garderSeance, lireSeance, oublierSeance } from '../seance-sauvee';
import { leconFaite, leconJa, numeroLecon } from '../lecon';

interface Props {
  donnees: Donnees;
  focus?: string;
  /** Sans limite de nouveaux exercices. */
  encore: boolean;
  setDonnees: (f: (d: Donnees | null) => Donnees | null) => void;
  changerJournee: (f: (j: Journee) => Journee) => void;
  onFin: () => void;
  sauter: (kata: string, n: number) => void;
}

interface Gagne {
  kata: Kata;
  palier: number;
}

/** Un réflexe : commencer à parler en moins de 3 secondes. */
const REFLEXE = 3000;
/** Au kit Japon, une phrase de voyage doit partir en moins de 2 secondes. */
const reflexe = (ex: Exercice) => (ex.kata.kit ? 2000 : REFLEXE);

const construire = (d: Donnees, focus: string | undefined, encore: boolean, canal: Canal): Item[] =>
  composerSeance(d, { focus, encore, canal, videos: videosSuivies(), jardin: webgl() });

export function Keiko({ donnees, focus, encore, setDonnees, changerJournee, onFin, sauter }: Props) {
  const [mode, setModeBrut] = useState<Canal>(modePrefere);
  // Une séance laissée en route aujourd'hui reprend où elle en était, avec le même contenu.
  const [reprise] = useState(() => {
    const s = lireSeance(focus ?? '');
    return s && !focus && !s.bonus && webgl() ? { ...s, file: rattraperJardin(s.file, s.i, donnees, new Date()) } : s;
  });
  const [file, setFile] = useState<Item[]>(() => reprise?.file ?? construire(donnees, focus, encore, mode));
  const [i, setI] = useState(reprise?.i ?? 0);
  const [bilan, setBilan] = useState(reprise?.bilan ?? { exercices: 0, justes: 0, reflexes: 0 });
  const [gagnes, setGagnes] = useState<Gagne[]>(reprise?.gagnes ?? []);
  /** Le 力 au début de la séance : la fin montre ce qui a été gagné. */
  const [forceAvant, setForceAvant] = useState(() => reprise?.forceAvant ?? calculerForce(donnees.cartes));
  /** Réponses justes d'affilée, du premier coup. */
  const [serie, setSerie] = useState(() => (noterCombo(reprise?.serie ?? 0), reprise?.serie ?? 0));
  const [meilleure, setMeilleure] = useState(reprise?.meilleure ?? 0);
  // La leçon du jour, ou du bonus : une fois la leçon faite, tout ce qui suit le même jour est en plus.
  const [bonus, setBonus] = useState(
    () => reprise?.bonus ?? (!!encore || (!focus && leconFaite(donnees.journal[cleJour(new Date())], cleJour(new Date())))),
  );
  const [numero] = useState(() => numeroLecon(donnees.journal, new Date()));
  const [ceremonieVue, setCeremonieVue] = useState(false);
  // useLayoutEffect : écrit tout de suite, même si l'appli passe en fond à cet instant.
  useLayoutEffect(() => {
    garderSeance({ jour: cleJour(new Date()), focus: focus ?? '', file, i, bilan, gagnes, serie, meilleure, forceAvant, bonus });
  }, [file, i]);
  const setMode = (m: Canal) => {
    retenirMode(m);
    setModeBrut(m);
  };

  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onFin();
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [onFin]);

  // Le micro et le dictionnaire de lecture, seulement en mode oral.
  useEffect(() => {
    if (mode !== 'oral') return;
    micro.demarrer();
    chargerLecteur().catch((e) => console.warn('lecteur', e));
  }, [mode]);
  useEffect(() => () => micro.arreter(), []);

  // Chaque exercice commence en haut, même si le précédent dépassait de l'écran.
  useLayoutEffect(() => window.scrollTo(0, 0), [i]);

  const item = file[i] as Item | undefined;
  // Le total ne compte ni les présentations ni les retours d'une faute : il ne grossit pas en route.
  const { faites, total } = avancee(file, i);
  const enRetour = item?.type === 'ex' && item.essai === 2;
  const estLecon = !focus && !bonus;
  // La leçon est finie : on la marque une fois pour toutes (完), le reste de la journée sera du bonus.
  // Dès la dernière étape : quitter pendant les reprises de fautes ne doit pas faire perdre la leçon.
  const finie = etapesFinies(file, i);
  useLayoutEffect(() => {
    if (!finie || !estLecon) return;
    changerJournee((j) => (j.lecon ? j : { ...j, lecon: true, leconEtapes: total }));
  }, [finie]);

  if (!item && estLecon && file.length && !ceremonieVue)
    return <LeconFinie n={numero} bilan={{ ...bilan, exercices: total }} onSuite={() => setCeremonieVue(true)} />;

  if (!item)
    return (
      <Fin
        titre={
          estLecon && file.length ? { ja: leconJa(numero), fr: `Leçon ${numero} terminée` } : bonus ? { ja: 'ボーナス', fr: 'Bonus fait' } : null
        }
        bonus={!focus}
        donnees={donnees}
        bilan={bilan}
        etapes={total}
        gagnes={gagnes}
        meilleure={meilleure}
        forceAvant={forceAvant}
        forceApres={calculerForce(donnees.cartes)}
        onEncore={() => {
          const suite = construire(donnees, focus, true, mode);
          oublierSeance();
          if (!suite.length) return onFin();
          if (!focus) setBonus(true);
          setFile(suite);
          setI(0);
          setBilan({ exercices: 0, justes: 0, reflexes: 0 });
          setGagnes([]);
          setForceAvant(calculerForce(donnees.cartes));
          setSerie(0);
          noterCombo(0);
          setMeilleure(0);
        }}
        onFin={onFin}
        suggestion={focus ? null : suggestionDuJour(new Date(), donnees, donnees.journal[cleJour(new Date())], iaActive(), webgl())}
      />
    );

  return (
    <main class={`page plein keiko${bonus && !focus ? ' en-bonus' : ''}`}>
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Arrêter">
          ✕
        </button>
        {!focus && (
          <span class={`puce-lecon${bonus ? ' bonus' : ''}`} lang="ja" title={bonus ? 'Bonus : la leçon du jour est faite' : `Leçon ${numero}`}>
            {bonus ? 'ボーナス' : leconJa(numero)}
          </span>
        )}
        <Pinceau part={total ? faites / total : 0} feu={serie >= 3} />
        {serie >= 2 ? (
          <span key={serie} class={`serie${serie >= 5 ? ' feu' : ''}`} aria-label={`${serie} justes d'affilée`}>
            <span lang="ja">連</span>
            {serie}
          </span>
        ) : (
          <span class="compte" title={enRetour ? 'Une faute qui revient : hors du compte' : undefined}>
            {enRetour ? <>↺ {Math.min(faites, total)}</> : Math.min(faites + 1, total)} / {total}
          </span>
        )}
        {microDisponible() && (
          <button
            class="bascule-mode"
            onClick={() => setMode(mode === 'oral' ? 'ecrit' : 'oral')}
            aria-label={mode === 'oral' ? 'Passer au clavier' : 'Passer au micro'}
            title={mode === 'oral' ? 'Au micro (toucher pour le clavier)' : 'Au clavier (toucher pour le micro)'}
          >
            <span lang="ja">{mode === 'oral' ? '話' : '書'}</span>
          </button>
        )}
      </header>
      {item.type === 'intro' ? (
        <Presentation
          kata={item.kata}
          raison={item.raison}
          onSuite={() => setI(i + 1)}
          onConnu={() => {
            // Placement : les paliers 1 et 2 sont sus ; ses exercices de la séance s'en vont.
            sauter(item.kata.id, 2);
            const reste = file.filter((x, j) => j <= i || x.type !== 'ex' || x.ex.kata.id !== item.kata.id);
            setFile(reste);
            setI(i + 1);
          }}
        />
      ) : item.type === 'video' ? (
        <VideoItem
          key={`${i}-video-${mode}`}
          id={item.id}
          n={item.n}
          mode={mode}
          onFait={(note) => {
            if (note)
              changerJournee((j) => ({
                ...j,
                dictees: (j.dictees ?? 0) + 1,
                dicteesJustes: (j.dicteesJustes ?? 0) + (note === 'faux' ? 0 : 1),
              }));
            setI(i + 1);
          }}
        />
      ) : item.type === 'rafale' ? (
        <RafaleItem
          key={`${i}-rafale-${mode}`}
          phrases={item.phrases}
          mode={mode}
          kihon={item.kihon}
          jours={item.kihon?.cible ? donnees.cartes[cleRegle(item.kihon.cible)]?.nets?.length : undefined}
          onFait={(rs) => {
            const b = bilanRafale(rs);
            if (item.kihon) {
              const k = noterKihon(
                donnees.cartes,
                rs.map((r) => ({
                  ex: r.id,
                  dit: r.dit,
                  juste: r.verdict === 'juste',
                  // Sans IA, une phrase jamais jugée ne compte ni pour ni contre lui.
                  incertain: r.verdict === 'a-voir',
                  vite: r.temps != null && r.temps < DELAI_RAFALE,
                  correction: r.correction,
                  note: r.note,
                })),
                new Date(),
              );
              for (const [cle, etat] of Object.entries(k.cartes)) sauverCarte(cle, etat);
              setDonnees((d) => {
                if (!d) return d;
                const fautes = [...d.fautes, ...k.fautes];
                if (k.fautes.length) sauverFautes(fautes);
                return { ...d, fautes, cartes: { ...d.cartes, ...k.cartes } };
              });
            }
            const temps = rs.filter((r) => r.temps != null && r.verdict !== 'faux').map((r) => Math.round(r.temps!));
            changerJournee((j) => ({
              ...j,
              rafales: (j.rafales ?? 0) + rs.length,
              rafalesJustes: (j.rafalesJustes ?? 0) + b.justes,
              rafalesReflexes: (j.rafalesReflexes ?? 0) + b.reflexes,
              rafaleTemps: [...(j.rafaleTemps ?? []), ...temps],
              dites: (j.dites ?? 0) + (mode === 'oral' ? rs.filter((r) => r.dit).length : 0),
              bonus: bonus ? (j.bonus ?? 0) + 1 : j.bonus,
            }));
            setBilan((x) => ({ exercices: x.exercices + rs.length, justes: x.justes + b.justes, reflexes: x.reflexes + b.reflexes }));
            setI(i + 1);
          }}
        />
      ) : item.type === 'formes' ? (
        <FormesItem
          key={`${i}-formes-${mode}`}
          tirs={item.tirs}
          mode={mode}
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
              dites: (j.dites ?? 0) + (mode === 'oral' ? rs.filter((r) => r.dit).length : 0),
              bonus: bonus ? (j.bonus ?? 0) + 1 : j.bonus,
            }));
            setBilan((x) => ({ exercices: x.exercices + rs.length, justes: x.justes + b.justes, reflexes: x.reflexes + b.reflexes }));
            setI(i + 1);
          }}
        />
      ) : item.type === 'regle' ? (
        <RegleItem
          key={`${i}-regle-${mode}`}
          item={item.regle}
          mode={mode}
          onFait={(rs) => {
            const cartes = noterRegles(donnees.cartes, item.regle, rs, new Date());
            for (const [cle, etat] of Object.entries(cartes)) sauverCarte(cle, etat);
            setDonnees((d) => d && { ...d, cartes: { ...d.cartes, ...cartes } });
            const justes = rs.filter((r) => r.juste).length;
            changerJournee((j) => ({
              ...j,
              regles: (j.regles ?? 0) + rs.length,
              reglesJustes: (j.reglesJustes ?? 0) + justes,
              dites: (j.dites ?? 0) + (mode === 'oral' ? rs.filter((r) => r.dit).length : 0),
            }));
            setBilan((x) => ({ ...x, exercices: x.exercices + rs.length, justes: x.justes + justes }));
            setI(i + 1);
          }}
        />
      ) : item.type === 'redites' ? (
        <ReditesItem
          key={`${i}-redites-${mode}`}
          phrases={toutesRedites(donnees).filter((r) => item.ids.includes(r.id))}
          cartes={donnees.cartes}
          mode={mode}
          onFait={(rs) => {
            const cartes = noterRedites(donnees.cartes, rs, new Date());
            for (const [cle, etat] of Object.entries(cartes)) sauverCarte(cle, etat);
            setDonnees((d) => d && { ...d, cartes: { ...d.cartes, ...cartes } });
            const justes = rs.filter((r) => r.juste).length;
            changerJournee((j) => ({
              ...j,
              redites: (j.redites ?? 0) + rs.length,
              reditesJustes: (j.reditesJustes ?? 0) + justes,
              dites: (j.dites ?? 0) + (mode === 'oral' ? justes : 0),
            }));
            setBilan((x) => ({ ...x, exercices: x.exercices + rs.length, justes: x.justes + justes }));
            setI(i + 1);
          }}
        />
      ) : item.type === 'fiches' ? (
        <FichesItem
          key={`${i}-fiches`}
          donnees={donnees}
          onNote={(id, sue) => {
            const k = cleFiche(id);
            const etat = noterFiche(donnees.cartes[k], sue, new Date());
            sauverCarte(k, etat);
            setDonnees((d) => d && { ...d, cartes: { ...d.cartes, [k]: etat } });
          }}
          onFait={(vues, sues) => {
            if (vues) changerJournee((j) => ({ ...j, fiches: (j.fiches ?? 0) + vues, fichesSues: (j.fichesSues ?? 0) + sues }));
            setI(i + 1);
          }}
        />
      ) : item.type === 'jardin' ? (
        <JardinItem
          key={`${i}-jardin-${mode}`}
          cartes={donnees.cartes}
          defis={item.defis}
          mode={mode}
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
              dites: (j.dites ?? 0) + (mode === 'oral' ? justes : 0),
              bonus: bonus ? (j.bonus ?? 0) + 1 : j.bonus,
            }));
            setBilan((x) => ({ ...x, exercices: x.exercices + rs.length, justes: x.justes + justes }));
            setI(i + 1);
          }}
        />
      ) : item.type === 'ecoute' ? (
        <EcouteItem
          key={`${i}-ecoute-${mode}`}
          phrase={item.phrase}
          mode={mode}
          onFait={(note) => {
            changerJournee((j) => ({
              ...j,
              dictees: (j.dictees ?? 0) + 1,
              dicteesJustes: (j.dicteesJustes ?? 0) + (note === 'faux' ? 0 : 1),
            }));
            setI(i + 1);
          }}
        />
      ) : (
        <ExerciceKata
          key={`${i}-${item.ex.id}-${mode}`}
          ex={item.ex}
          mode={mode}
          retourDuRate={item.essai === 2}
          bequilles={bequilles(item.ex, donnees.cartes)}
          bequillesApres={(resultat) => {
            if (item.essai !== 1) return bequilles(item.ex, donnees.cartes);
            const k = cleExercice(item.ex.id, mode);
            return bequilles(item.ex, { ...donnees.cartes, [k]: noter(donnees.cartes[k], resultat, new Date()) });
          }}
          apercu={(resultat) => {
            if (item.essai !== 1 || item.ex.kata.etiquette) return null;
            const k = cleExercice(item.ex.id, mode);
            const cartes = {
              ...donnees.cartes,
              [k]: noter(donnees.cartes[k], resultat, new Date()),
            };
            const avant = etatKata(item.ex.kata, donnees.cartes).acquis;
            const apres = etatKata(item.ex.kata, cartes).acquis;
            return apres > avant ? { kata: item.ex.kata, palier: apres } : null;
          }}
          onValide={(resultat, saisie, gagne, temps, ia) => {
            if (resultat === 'faux' && saisie.trim() && item.essai === 1) {
              const f: Faute = {
                ex: item.ex.id,
                le: new Date().toISOString(),
                donne: saisie.trim(),
                correction: ia?.correction || reponsePrincipale(item.ex).ja,
                explication: ia?.explication || undefined,
                categorie: ia?.categorie && ia.categorie !== 'aucune' ? ia.categorie : undefined,
              };
              setDonnees((d) => {
                if (!d) return d;
                const fautes = [...d.fautes, f];
                sauverFautes(fautes);
                return { ...d, fautes };
              });
            }
            if (item.essai === 1) {
              const k = cleExercice(item.ex.id, mode);
              const avant = donnees.cartes[k];
              const etat = noter(avant, resultat, new Date());
              sauverCarte(k, etat);
              setDonnees((d) => d && { ...d, cartes: { ...d.cartes, [k]: etat } });
              changerJournee((j) => ({
                ...j,
                cartes: j.cartes + 1,
                justes: j.justes + (resultat === 'faux' ? 0 : 1),
                nouvelles: j.nouvelles + (avant ? 0 : 1),
                caracteres: j.caracteres + (mode === 'ecrit' ? caracteresJaponais(saisie) : 0),
                dites: (j.dites ?? 0) + (mode === 'oral' ? 1 : 0),
                bonus: bonus ? (j.bonus ?? 0) + 1 : j.bonus,
                reactions: mode === 'oral' && temps != null && resultat !== 'faux' ? [...(j.reactions ?? []), Math.round(temps)] : j.reactions,
              }));
              setBilan((b) => ({
                exercices: b.exercices + 1,
                justes: b.justes + (resultat === 'juste' ? 1 : 0),
                reflexes: b.reflexes + (mode === 'oral' && resultat === 'juste' && temps != null && temps < reflexe(item.ex) ? 1 : 0),
              }));
              if (gagne) setGagnes((x) => [...x, gagne]);
              const s2 = resultat === 'juste' ? serie + 1 : 0;
              setSerie(s2);
              setMeilleure((m) => Math.max(m, s2));
              noterSerie(s2);
              noterCombo(s2);
              signaler('serie', { n: s2 });
            }
            const copie = [...file];
            if (resultat === 'faux' && item.essai === 1)
              copie.splice(i + 1 + placeDuRate(file.length - i - 1), 0, {
                ...item,
                essai: 2,
              });
            setFile(copie);
            setI(i + 1);
          }}
          onClavier={() => setMode('ecrit')}
        />
      )}
      <div class="compagnon-sol" />
    </main>
  );
}

function Presentation({ kata, raison, onSuite, onConnu }: { kata: Kata; raison?: string; onSuite: () => void; onConnu: () => void }) {
  const bouton = useRef<HTMLButtonElement>(null);
  useEffect(() => bouton.current?.focus(), []);
  return (
    <>
      <section class="carte presentation" data-famille={kata.kit ? 'kit' : kata.famille}>
        <p class="surtitre">
          {kata.kit ? (
            <>
              <span lang="ja">旅</span> · Kit Japon
            </>
          ) : (
            <>
              <span lang="ja">新しい型</span> · Nouveau kata
            </>
          )}
        </p>
        <h2 class="presentation-ja" lang="ja">
          {kata.ja}
        </h2>
        <p class="presentation-sens">{kata.sens}</p>
        {raison && <p class="presentation-raison">{raison}</p>}
        <ul class="jointures" lang="ja">
          {kata.jointures.map((j) => (
            <li key={j}>{j}</li>
          ))}
        </ul>
        <blockquote class="exemple">
          <p lang="ja">
            {kata.exemple[0]}
            <BoutonVoix texte={kata.exemple[0]} />
          </p>
          <p class="doux">{kata.exemple[1]}</p>
        </blockquote>
        {kata.note && <p class="note">{kata.note}</p>}
      </section>
      <div class="actions bas colonne" data-sol>
        <button ref={bouton} class="principal" onClick={onSuite}>
          C'est parti
        </button>
        {!kata.kit && (
          <button class="discret" onClick={onConnu}>
            Je la connais déjà : passer à « Construire »
          </button>
        )}
      </div>
    </>
  );
}

function BoutonVoix({ texte }: { texte: string }) {
  if (typeof speechSynthesis === 'undefined') return null;
  return (
    <button type="button" class="voix" onClick={() => dire(texte)} aria-label="Écouter">
      ♪
    </button>
  );
}

interface PropsEx {
  ex: Exercice;
  mode: Canal;
  retourDuRate: boolean;
  /** Le palier que ce résultat ferait gagner, sans rien enregistrer. */
  apercu: (r: Resultat) => Gagne | null;
  /** Béquilles montrées d'office (0 à 2). */
  bequilles: number;
  /** Combien il en resterait après ce résultat (pour annoncer celle qui tombe). */
  bequillesApres: (r: Resultat) => number;
  /** Enregistre le résultat et passe à la suite. */
  onValide: (r: Resultat, saisie: string, gagne: Gagne | null, temps: number | null, ia: Jugement | null) => void;
  onClavier: () => void;
}

/** La lecture en kana d'une réponse, pour le diagnostic. */
function enKana(s: string): string | null {
  if (toutKana(s)) return normaliser(s);
  const l = lecteur();
  return l ? normaliser(l(s)) : null;
}

/** Diagnostic d'une réponse fausse, en la comparant à la fin de l'attendu (palier 2). */
function diagnostiquer(ex: Exercice, donne: string): string | null {
  const d = enKana(donne);
  if (!d) return null;
  for (const r of ex.reponses) {
    const a = normaliser(r.kana ?? r.ja);
    if (ex.palier === 1) {
      const m = diagnostic(a, d);
      if (m) return m;
      continue;
    }
    for (let n = d.length - 1; n <= d.length + 2; n++) {
      const m = n > 0 && n <= a.length ? diagnostic(a.slice(-n), d) : null;
      if (m) return m;
    }
  }
  return null;
}

function ExerciceKata({ ex, mode, retourDuRate, apercu, bequilles: nbBequilles, bequillesApres, onValide, onClavier }: PropsEx) {
  const [restent, setRestent] = useState(nbBequilles);
  const [saisie, setSaisie] = useState('');
  const [nbIndices, setNbIndices] = useState(0);
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [gagne, setGagne] = useState<Gagne | null>(null);
  const [entendu, setEntendu] = useState('');
  const [temps, setTemps] = useState<number | null>(null);
  const [refuse, setRefuse] = useState(micro.refuse);
  const [essai2, setEssai2] = useState<boolean | null>(null);
  /** Ce que le micro a écrit quand c'est juste au son mais pas à l'écrit. */
  const [memeSon, setMemeSon] = useState<string | null>(null);
  /** Juste, mais avec une voyelle parasite entendue : le mot sur la prononciation. */
  const [accent, setAccent] = useState<string | null>(null);
  /** Palier 3 : le jugement de l'IA quand la réponse n'est pas dans les connues. */
  const [ia, setIa] = useState<Jugement | null>(null);
  const [echec, setEchec] = useState<Echec | null>(null);
  const [attente, setAttente] = useState(false);
  /** L'IA n'a pas pu juger : la phrase dite, à comparer soi-même avant de conclure. */
  const [aVoir, setAVoir] = useState<string | null>(null);
  const champ = useRef<HTMLTextAreaElement>(null);
  // Au verdict, la bonne réponse se lit en entier au-dessus de la feuille, même sur un petit écran.
  useEffect(() => {
    if (!resultat) return;
    const reponse = document.querySelector('.carte.exercice .cible')?.getBoundingClientRect();
    const feuille = document.querySelector<HTMLElement>('.saisie.tranche')?.offsetHeight ?? 0;
    const cache = reponse ? reponse.bottom - (innerHeight - feuille - 14) : 0;
    if (cache > 0 && innerWidth < 900)
      window.scrollBy({ top: cache, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [resultat]);
  // Les indices ne répètent pas ce que les béquilles montrent déjà.
  const lesIndices = useMemo(() => indices(ex, nbBequilles), [ex, nbBequilles]);
  const rep = reponsePrincipale(ex);
  // Furigana de la phrase selon le réglage (au toucher par défaut) ; toujours sur les aides.
  const furi = useFurigana();
  // Troisième béquille (Construire, Répondre) : les morceaux de la réponse, en vrac.
  const [dicoPret, setDicoPret] = useState(() => !!lecteur());
  const avecVrac = !resultat && nbBequilles >= 3;
  useEffect(() => {
    if (avecVrac && !dicoPret)
      chargerLecteur().then(
        () => setDicoPret(true),
        () => null,
      );
  }, [avecVrac, dicoPret]);
  const vrac = useMemo(() => {
    if (!avecVrac || !dicoPret) return null;
    const m = morceaux(rep.ja);
    return m && m.length > 1 ? enVrac(m, ex.id) : [];
  }, [avecVrac, dicoPret, rep.ja, ex.id]);
  const [pris, setPris] = useState<number[]>([]);
  const prendre = (k: number) => {
    if (!vrac || pris.includes(k) || k >= vrac.length) return;
    if (oral) return dire(vrac[k]);
    setPris([...pris, k]);
    setSaisie((v) => v + vrac[k]);
    signaler('frappe');
  };

  // Sur PC, des raccourcis avec Alt (la saisie japonaise garde toutes les autres touches).
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || resultat || aVoir !== null) return;
      if (e.code === 'KeyH') {
        e.preventDefault();
        setNbIndices((n) => Math.min(lesIndices.length, n + 1));
      } else if (e.code === 'KeyS') {
        e.preventDefault();
        conclure('faux', oral ? entendu : saisie);
      } else if (e.code === 'KeyL' && ex.palier === 4) {
        e.preventDefault();
        parler(ex.base!, 'ami');
      } else if (/^Digit[1-9]$/.test(e.code)) {
        e.preventDefault();
        prendre(Number(e.code.slice(5)) - 1);
      }
    };
    addEventListener('keydown', touche);
    return () => removeEventListener('keydown', touche);
  });
  const palier = PALIERS[ex.palier - 1];
  const oral = mode === 'oral' && !refuse;
  const depart = useRef(performance.now());
  const indicesRef = useRef(0);
  indicesRef.current = nbIndices;
  const resultatRef = useRef<Resultat | null>(null);
  resultatRef.current = resultat;

  useEffect(() => {
    if (!oral) champ.current?.focus();
  }, [oral]);
  // Le micro met un instant à s'ouvrir après « Parler » : on ne dit « je t'écoute » qu'une fois ouvert.
  const [ouvert, setOuvert] = useState(micro.actif);
  useEffect(() => micro.ecouter(() => (setRefuse(micro.refuse), setOuvert(micro.actif))), []);

  function conclure(r: Resultat, donne: string, t: number | null = null) {
    setAVoir(null);
    setResultat(r);
    resultatRef.current = r;
    setTemps(t);
    const g = apercu(r);
    setGagne(g);
    setRestent(bequillesApres(r));
    if (g) sonSceau();
    else if (r === 'faux') sonFaux();
    else sonJuste();
    signaler(g ? 'palier' : r === 'faux' ? 'faux' : 'juste', g && !ex.kata.kit && !ex.kata.etiquette ? { id: ex.kata.id } : {});
    if (r === 'faux') setSaisie(donne);
  }

  /** Palier 3, réponse inconnue : l'IA juge ; sans elle, on compare soi-même. */
  async function jugerLibre(donne: string, t: number | null) {
    setAttente(true);
    setSaisie(donne);
    // À l'oral, l'IA reçoit aussi la lecture en kana : elle juge le son, pas l'écriture du micro.
    const lu = oral ? enKana(donne) : null;
    const j = await juger(ex, donne, oral ? { lecture: lu ?? donne } : undefined);
    setAttente(false);
    if (typeof j === 'string') {
      // Ni juste ni faux tant qu'il n'a pas comparé : une panne ne doit pas devenir une faute.
      setEchec(j);
      setTemps(t);
      return setAVoir(donne);
    }
    setIa(j);
    conclure(j.verdict === 'juste' ? (indicesRef.current ? 'aide' : 'juste') : 'faux', donne, t);
  }

  // Palier 4 : la question est lue d'abord ; le chrono part quand la voix se tait.
  const [ecoutee, setEcoutee] = useState(ex.palier !== 4);
  const [questionVisible, setQuestionVisible] = useState(false);
  useEffect(() => {
    if (ex.palier !== 4) return;
    let actif = true;
    // La question est posée par Haruto, avec sa voix naturelle (ElevenLabs) quand elle est branchée.
    parler(ex.base!, 'ami').then(() => {
      if (!actif) return;
      depart.current = performance.now();
      setEcoutee(true);
    });
    return () => {
      actif = false;
      taire();
    };
  }, [ex]);

  // Au micro : on parle quand on veut (bouton Parler), on relit ce qui a été entendu, puis on
  // envoie soi-même. Rien ne part tout seul : on peut se reprendre, ou dire un mot de français.
  // Le temps de réaction va de l'affichage au premier mot dit.
  const [parle, setParle] = useState(false);
  const dernier = useRef<Entendu | null>(null);
  const premier = useRef<number | null>(null);
  useEffect(() => {
    setParle(false);
    dernier.current = null;
    premier.current = null;
    return () => micro.couper();
  }, [ex, oral]);

  function ecouterMaintenant() {
    taire();
    attendreMots(ex.reponses.map((r) => r.ja));
    micro.relancer();
    dernier.current = null;
    setEntendu('');
    setEssai2(null);
    setParle(true);
    signaler('ecoute');
    micro.armer((e) => {
      const texte = e.fin + e.inter;
      if (texte.trim() && premier.current == null) premier.current = Math.max(0, instantVoix(depart.current) - depart.current);
      dernier.current = e;
      setEntendu(texte);
    });
  }

  /** Annuler : l'écoute s'arrête, ce qui a été entendu est oublié ; « Parler » repart de zéro. */
  function annuler() {
    micro.couper();
    dernier.current = null;
    setEntendu('');
    setParle(false);
    signaler('ecoute-fin');
  }

  async function envoyerOral() {
    const e = dernier.current;
    micro.couper();
    setParle(false);
    signaler('ecoute-fin');
    if (!e || !(e.fin + e.inter).trim()) return;
    const lire = lecteur() ?? (await chargerLecteur().catch(() => null));
    const ok = jugerDit(e.cands, ex.reponses, ex.palier, lire ?? undefined);
    if (resultatRef.current) {
      // Nouvel essai après une faute : pour s'entraîner, sans changer le résultat.
      setEssai2(ok || !!(lire && jugerDitSouple(e.cands, ex.reponses, ex.palier, lire)));
      if (ok) sonJuste();
      return;
    }
    // Un う ou un い parasite (l'accent) ne casse pas le verdict : on le signale à part.
    const souple = !ok && lire ? jugerDitSouple(e.cands, ex.reponses, ex.palier, lire) : null;
    if (souple) {
      setAccent(souple);
      conclure(indicesRef.current ? 'aide' : 'juste', e.cands[0], premier.current);
    } else if (ok) {
      // Juste au son, mais écrit autrement par le micro (homophone, autres kanji) : on le dit.
      setMemeSon(jugerDit(e.cands, ex.reponses, ex.palier) ? null : e.cands[0]);
      conclure(indicesRef.current ? 'aide' : 'juste', e.cands[0], premier.current);
    } else if (ex.palier >= 3) await jugerLibre(e.cands[0], premier.current);
    else conclure('faux', e.cands[0], premier.current);
  }

  function envoyer(e: Event) {
    e.preventDefault();
    if (aVoir !== null) return;
    if (oral && !resultat) {
      if (attente) return;
      return parle ? void envoyerOral() : ecouterMaintenant();
    }
    if (resultat) return onValide(resultat, saisie, gagne, temps, ia);
    if (!saisie.trim() || attente) return;
    const t = performance.now() - depart.current;
    const connue = ex.palier === 4 ? jugerDit([saisie], ex.reponses, 4) : jugerKata(saisie, ex.reponses, ex.palier === 2);
    if (connue) conclure(nbIndices ? 'aide' : 'juste', saisie, t);
    else if (ex.palier >= 3) jugerLibre(saisie, t);
    else conclure('faux', saisie, t);
  }

  const largeur = `${Math.min(4.5, Math.max(2.2, [...rep.ja].length * 0.55))}em`;
  const phraseComplete = ex.palier === 1 ? `${ex.avant}${rep.ja}${ex.apres}` : rep.ja;
  const diag = resultat === 'faux' && saisie.trim() && !ia ? diagnostiquer(ex, saisie) : null;
  /** Ce qu'on montre comme bonne phrase : la sienne si l'IA l'accepte, sa correction, ou la réponse connue. */
  const montree = ia ? (ia.verdict === 'juste' ? saisie.trim() : ia.correction) : rep.ja;
  const autres = ex.reponses.filter((r) => normaliser(r.ja) !== normaliser(montree));
  // À l'oral, après une faute, on entend la bonne phrase : l'oreille retient le modèle avant de redire.
  useEffect(() => {
    if (!(oral && resultat === 'faux')) return;
    const t = setTimeout(() => parler(ex.palier === 1 ? phraseComplete : montree, 'ami'), 400);
    return () => clearTimeout(t);
  }, [resultat]);

  return (
    <>
      <section class={`carte exercice${resultat ? ` ${resultat}` : ''}`} data-famille={ex.kata.kit ? 'kit' : ex.kata.famille}>
        <p class="kata-etiquette">
          <span lang="ja" class="kata-nom">
            {ex.kata.ja}
          </span>
          <span class="palier-pastille" title={palier.nom}>
            {ex.kata.kit ? <span lang="ja">旅 {ex.kata.sens}</span> : ex.kata.etiquette ? <span lang="ja">{ex.kata.etiquette}</span> : palier.nom}
          </span>
          {retourDuRate && <span class="palier-pastille doux">retour</span>}
        </p>

        {ex.palier === 4 ? (
          <>
            <p class="consigne">
              Réponds à la question
              {!estLibre(ex) && (
                <>
                  , avec <span lang="ja">{ex.kata.ja}</span>
                </>
              )}
            </p>
            <div class="question">
              <button type="button" class="voix grande" onClick={() => parler(ex.base!, 'ami')} aria-label="Réécouter la question">
                ♪
              </button>
              {questionVisible || resultat ? (
                <p class="phrase" lang="ja">
                  <TexteJa texte={ex.base ?? ''} mode={furi} />
                  <small class="doux question-fr">{ex.fr}</small>
                </p>
              ) : (
                <button type="button" class="discret" onClick={() => setQuestionVisible(true)}>
                  Lire la question
                </button>
              )}
            </div>
            <p class="idee petite">
              <span class="etiquette">Tu veux dire</span>
              {ex.consigne}
            </p>
            {resultat && (
              <p class={`phrase reponse cible ${resultat}`} lang="ja">
                <TexteJa texte={montree} mode="oui" />
                <BoutonVoix texte={montree} />
              </p>
            )}
          </>
        ) : ex.palier === 3 ? (
          <>
            <p class="consigne">
              {ex.kata.kit ? (
                'Dis-le en japonais, poliment'
              ) : ex.kata.etiquette && (ex.kata.ja === 'サガ' || ex.kata.ja === '読') ? (
                'Dis-le en japonais'
              ) : ex.kata.id === 'randori' ? (
                <>
                  <span lang="ja">乱取り</span> · Dis-le en japonais : à toi de trouver la structure
                </>
              ) : ex.kata.id === 'secours' || ex.kata.id === 'iikae' ? (
                <>
                  <span lang="ja">{ex.kata.ja}</span> · Dis-le en japonais, sans repasser au français
                </>
              ) : (
                <>
                  Dis-le en japonais, avec <span lang="ja">{ex.kata.ja}</span>
                </>
              )}
            </p>
            <p class="idee">{ex.fr}</p>
            {estLibre(ex) && !ex.kata.kit && (
              <p class="piste-libre">
                {ex.kata.ja === '読' && ex.kata.sens && !ex.kata.sens.startsWith('Phrase clé') ? (
                  <>
                    <span class="etiquette">Tournure de l’article</span> {ex.kata.sens}
                    <small>Une piste : toute phrase juste qui dit l’idée compte.</small>
                  </>
                ) : ex.kata.id === 'randori' ? (
                  <small>Tu as déjà réussi cette phrase, structure annoncée. Cette fois rien ne t’aide, et toute phrase juste compte.</small>
                ) : ex.kata.id === 'secours' || ex.kata.id === 'iikae' ? (
                  <>
                    <span class="etiquette">Astuce</span> {ex.kata.jointures[0]}
                    <small>Toute phrase juste en japonais compte, même très simple.</small>
                  </>
                ) : (
                  <small>Aucune structure imposée : toute phrase juste qui dit l’idée compte.</small>
                )}
              </p>
            )}
            {resultat && (
              <p class={`phrase reponse cible ${resultat}`} lang="ja">
                <TexteJa texte={montree} mode="oui" />
                <BoutonVoix texte={montree} />
              </p>
            )}
          </>
        ) : ex.palier === 1 ? (
          <>
            <p class="phrase" lang="ja">
              <TexteJa texte={ex.avant ?? ''} mode={furi} />
              <span class={resultat ? `cible ${resultat}` : 'trou'} style={resultat ? undefined : { width: largeur }}>
                {resultat ? rep.ja : ' '}
              </span>
              <TexteJa texte={ex.apres ?? ''} mode={furi} />
            </p>
            {!resultat && (
              <p class="a-conjuguer">
                <span lang="ja">
                  <TexteJa texte={ex.mot ?? ''} mode="oui" />
                </span>
              </p>
            )}
            <p class="fr">{ex.fr}</p>
          </>
        ) : (
          <>
            <p class="consigne">{ex.consigne}</p>
            <p class="phrase" lang="ja">
              <TexteJa texte={ex.base ?? ''} mode={furi} />
            </p>
            {resultat && (
              <p class={`phrase reponse cible ${resultat}`} lang="ja">
                <TexteJa texte={rep.ja} mode="oui" />
              </p>
            )}
          </>
        )}

        {!resultat && aVoir === null && nbBequilles > 0 && (
          <div class="bequilles-aide">
            <p class="bequilles-jauge">
              Béquilles
              {Array.from({ length: bequillesMax(ex) }, (_, k) => (
                <i key={k} class={k < nbBequilles ? 'on' : undefined} />
              ))}
              <small>{nbBequilles === 1 ? 'plus qu’une' : 'elles tombent quand tu réussis'}</small>
            </p>
            <ul lang="ja">
              {aidesBequilles(ex)
                .slice(0, nbBequilles)
                .map((t, k) => (
                  <li key={k}>
                    <span class="etiquette">{k === 0 ? 'Jointure' : ex.palier >= 3 ? 'Modèle' : 'Commence par'}</span>{' '}
                    <TexteJa texte={t} mode="oui" contexte={rep.ja} />
                    {k === 1 && ex.palier >= 3 && (
                      <small class="modele-fr" lang="fr">
                        {ex.kata.exemple[1]}
                      </small>
                    )}
                  </li>
                ))}
              {nbBequilles >= 3 && (!vrac || vrac.length > 0) && (
                <li class="vrac-ligne">
                  <span class="etiquette">Les morceaux, en vrac</span>
                  {vrac ? (
                    <span class="vrac">
                      {vrac.map((m, k) => (
                        <button
                          type="button"
                          key={k}
                          class={`tuile${pris.includes(k) ? ' prise' : ''}`}
                          disabled={pris.includes(k)}
                          onClick={() => prendre(k)}
                          title={`Alt+${k + 1}`}
                        >
                          <TexteJa texte={m} mode="oui" />
                        </button>
                      ))}
                      {!oral && pris.length > 0 && (
                        <button
                          type="button"
                          class="tuile efface"
                          aria-label="Effacer"
                          onClick={() => {
                            setPris([]);
                            setSaisie('');
                          }}
                        >
                          ⌫
                        </button>
                      )}
                    </span>
                  ) : (
                    <span class="doux">…</span>
                  )}
                </li>
              )}
            </ul>
          </div>
        )}
        {!resultat && aVoir === null && nbIndices > 0 && (
          <ol class="indices" lang="ja">
            {lesIndices.slice(0, nbIndices).map((t, k) => (
              <li key={k}>
                <TexteJa texte={t} mode="oui" contexte={rep.ja} />
              </li>
            ))}
          </ol>
        )}

        {resultat && ex.palier >= 3 && (
          <div class="solution">
            {ia?.explication && <p class="explication">{ia.explication}</p>}
            {echec && <p class="note">{MESSAGE_ECHEC[echec]}</p>}
            {autres.length > 0 && (
              <p class="variantes">
                <span class="etiquette">{ia ? 'Autres façons' : 'Aussi juste'}</span>
                <span lang="ja">
                  {autres
                    .slice(0, 3)
                    .map((r) => r.ja)
                    .join('　·　')}
                </span>
              </p>
            )}
          </div>
        )}

        {resultat && ex.palier < 3 && (
          <div class="solution">
            <p class="kana" lang="ja">
              {rep.kana ?? rep.ja}
              <BoutonVoix texte={phraseComplete} />
            </p>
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
            {resultat === 'faux' && !diag && <p class="note">{ex.kata.jointures.join(' · ')}</p>}
          </div>
        )}
      </section>

      <form
        data-sol={resultat ? 'verdict' : ''}
        class={`saisie${resultat ? ` tranche ${resultat === 'faux' ? 'faux' : 'juste'}` : ''}`}
        onSubmit={envoyer}
      >
        {resultat && (
          <div class={`verdict ${resultat}`}>
            <Pastille juste={resultat !== 'faux'} />
            {resultat === 'faux' ? (
              ia?.verdict === 'presque' ? (
                <p>
                  <span lang="ja">惜しい</span> Presque
                </p>
              ) : (
                <p>
                  <span lang="ja">まだ</span> Pas encore
                </p>
              )
            ) : (
              <p>
                <span lang="ja">正解</span> {resultat === 'juste' ? 'Juste' : 'Juste, avec indice'}
                {temps != null && (oral || ex.palier === 4) && (
                  <span class={`reaction${oral && temps < reflexe(ex) ? ' reflexe' : ''}`}>
                    {oral && temps < reflexe(ex) && <span lang="ja">反射 </span>}
                    {(temps / 1000).toLocaleString('fr-FR', {
                      maximumFractionDigits: 1,
                    })}{' '}
                    s
                  </span>
                )}
              </p>
            )}
            {diag && <p class="diagnostic">{diag}</p>}
            {resultat !== 'faux' && accent && <p class="meme-son">{accent}</p>}
            {resultat !== 'faux' && memeSon && (
              <p class="meme-son">
                Le micro a écrit <span lang="ja">{memeSon}</span> : ça se lit pareil, compté juste.
              </p>
            )}
            {resultat !== 'faux' && restent < nbBequilles && (
              <p class="bequille-tombe">
                <span lang="ja">杖</span> {restent === 0 ? 'Dernière béquille tombée : la prochaine fois, sans aide.' : 'Une béquille tombe.'}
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
        {attente && (
          <div class="verdict attente" aria-live="polite">
            <p>
              <span lang="ja">先生</span> L’IA lit ta phrase…
            </p>
          </div>
        )}
        {resultat === 'faux' && saisie.trim() && !ia && (
          <Difference attendu={rep} saisie={saisie} entendu={oral} phrase={ex.palier === 1 ? { ja: phraseComplete } : undefined} />
        )}
        {resultat === 'faux' && ia && oral && saisie.trim() && <Difference attendu={{ ja: montree }} saisie={saisie} entendu />}
        {resultat === 'faux' && ia && !oral && (
          <p class="difference" lang="ja">
            <span class="etiquette">{oral ? 'Entendu' : 'Ta réponse'}</span>
            <span class="enTrop">{saisie}</span>
          </p>
        )}

        {aVoir !== null && (
          <div class="a-voir">
            <p class="a-voir-titre">À toi de voir</p>
            {echec && <p class="note">{MESSAGE_ECHEC[echec]}</p>}
            <p lang="ja">
              <span class="etiquette" lang="fr">
                Ta phrase
              </span>
              {aVoir}
            </p>
            <p lang="ja">
              <span class="etiquette" lang="fr">
                Attendu
              </span>
              <TexteJa texte={rep.ja} mode="oui" />
              <BoutonVoix texte={rep.ja} />
            </p>
            <div class="a-voir-choix">
              <button type="button" onClick={() => conclure('faux', aVoir, temps)}>
                Pas encore
              </button>
              <button type="button" onClick={() => conclure(nbIndices ? 'aide' : 'juste', aVoir, temps)}>
                C'était juste
              </button>
            </div>
          </div>
        )}
        {aVoir !== null ? null : oral ? (
          !resultat || resultat === 'faux' ? (
            <div class={`ecoute${parle ? ' parle' : ''}`} aria-live="polite">
              <Onde parle={parle} />
              <span class="ecoute-texte" lang="ja">
                {parle
                  ? entendu ||
                    (ouvert
                      ? micro.moteur === 'chrome' && iaActive()
                        ? 'Je t’écoute… (Chrome, Soniox ne répond pas)'
                        : 'Je t’écoute…'
                      : 'Le micro s’ouvre…')
                  : resultat === 'faux'
                    ? essai2 === true
                      ? 'Juste au deuxième essai.'
                      : essai2 === false
                        ? `${entendu}　· pas encore`
                        : 'Redis-la pour t’entraîner : « Parler ».'
                    : ex.palier === 1
                      ? 'Touche le micro, dis ce qui manque (ou toute la phrase).'
                      : ex.palier === 2
                        ? 'Touche le micro, dis la phrase transformée.'
                        : ex.palier === 3
                          ? 'Touche le micro, dis la phrase en japonais.'
                          : ecoutee
                            ? 'Touche le micro et réponds.'
                            : 'Écoute la question…'}
              </span>
            </div>
          ) : null
        ) : (
          <ChampAuto
            champRef={champ}
            lang="ja"
            class="champ"
            value={saisie}
            readOnly={!!resultat}
            placeholder={ex.palier === 1 ? 'Ce qui manque' : ex.palier === 2 ? 'La phrase transformée' : ex.palier === 3 ? 'Ta phrase' : 'Ta réponse'}
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
            enterkeyhint={resultat ? 'next' : 'done'}
            onInput={(e) => (setSaisie(e.currentTarget.value), signaler('frappe'))}
          />
        )}
        {mode === 'oral' && refuse && !resultat && (
          <p class="note">Le micro est refusé par le navigateur : réponds au clavier, ou autorise-le dans les réglages du site.</p>
        )}

        {oral && resultat === 'faux' && (
          <BoutonsMicro parle={parle} entendu={entendu} onParler={ecouterMaintenant} onAnnuler={annuler} onEnvoyer={envoyerOral} secondaire />
        )}
        {aVoir !== null ? null : !resultat ? (
          <>
            {oral ? (
              <BoutonsMicro
                parle={parle}
                entendu={entendu}
                attente={attente}
                onParler={ecouterMaintenant}
                onAnnuler={annuler}
                onEnvoyer={envoyerOral}
              />
            ) : (
              <button type="submit" class="principal plein-large" disabled={!saisie.trim() || attente}>
                Valider
              </button>
            )}
            <div class="petites-actions">
              <button
                type="button"
                disabled={nbIndices >= lesIndices.length}
                onClick={() => {
                  setNbIndices(nbIndices + 1);
                  if (!oral) champ.current?.focus();
                }}
              >
                Indice{nbIndices ? ` ${nbIndices}/${lesIndices.length}` : ''}
              </button>
              <button type="button" onClick={() => conclure('faux', oral ? entendu : saisie)}>
                Je sèche
              </button>
              {oral && (
                <button type="button" onClick={onClavier}>
                  Clavier
                </button>
              )}
            </div>
            <p class="aide-pc">
              <kbd>Entrée</kbd> valider · <kbd>Alt</kbd>+<kbd>H</kbd> indice · <kbd>Alt</kbd>+<kbd>S</kbd> je sèche
              {ex.palier === 4 && (
                <>
                  {' '}
                  · <kbd>Alt</kbd>+<kbd>L</kbd> réécouter
                </>
              )}
              {vrac && vrac.length > 0 && (
                <>
                  {' '}
                  · <kbd>Alt</kbd>+<kbd>1</kbd>…<kbd>{Math.min(9, vrac.length)}</kbd> morceaux
                </>
              )}
            </p>
          </>
        ) : (
          <>
            <button type="submit" class="principal plein-large" autoFocus={oral}>
              Suivant
            </button>
            {resultat === 'faux' && saisie.trim() && (
              <div class="petites-actions">
                <button type="button" onClick={() => conclure(nbIndices ? 'aide' : 'juste', saisie, temps)}>
                  C'était juste
                </button>
              </div>
            )}
          </>
        )}
      </form>
    </>
  );
}

/**
 * Au micro, deux temps seulement. « Parler » ouvre une écoute neuve ; pendant l'écoute,
 * « Annuler » coupe tout et oublie ce qui a été entendu, « Envoyer » fait juger. Rien ne part seul.
 */
export function BoutonsMicro({
  parle,
  entendu,
  attente,
  secondaire,
  onParler,
  onAnnuler,
  onEnvoyer,
}: {
  parle: boolean;
  entendu: string;
  attente?: boolean;
  secondaire?: boolean;
  onParler: () => void;
  onAnnuler: () => void;
  onEnvoyer: () => void;
}) {
  if (!parle)
    return (
      <button type="button" class={`${secondaire ? 'secondaire' : 'principal'} plein-large parler`} disabled={attente} onClick={onParler}>
        <IconeMicro /> {secondaire ? 'Redire' : 'Parler'}
      </button>
    );
  return (
    <div class="micro-actions">
      <button type="button" class="secondaire annuler-micro" onClick={onAnnuler}>
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
        Annuler
      </button>
      <button type="button" class="principal" disabled={!entendu.trim()} onClick={onEnvoyer}>
        Envoyer
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </div>
  );
}

/** Le micro, dessiné. */
export function IconeMicro({ taille = 20 }: { taille?: number }) {
  return (
    <svg
      class="icone-micro"
      viewBox="0 0 24 24"
      width={taille}
      height={taille}
      fill="none"
      stroke="currentColor"
      stroke-width="2.1"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </svg>
  );
}

/** L'écoute : un point qui respire au repos, une onde qui bouge quand le micro est ouvert. */
export function Onde({ parle }: { parle: boolean }) {
  return parle ? (
    <span class="onde" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  ) : (
    <span class="ecoute-point" aria-hidden="true" />
  );
}

/** Ta réponse face à l'attendu : en kana si tu as tapé en kana, sinon tel qu'écrit. */
function Difference({
  attendu,
  saisie,
  entendu,
  phrase,
}: {
  attendu: { ja: string; kana?: string };
  saisie: string;
  entendu: boolean;
  /** Palier 1 : la phrase entière, quand c'est elle qui a été dite. */
  phrase?: { ja: string; kana?: string };
}) {
  const lu = entendu ? enKana(saisie) : null;
  const donne = lu ?? normaliser(saisie);
  const lecture = (r: { ja: string; kana?: string }) => (r.kana ? normaliser(r.kana) : entendu ? enKana(r.ja) : null);
  // À l'oral, on compare des sons : la lecture de l'attendu contre celle de ce qui a été entendu.
  let cible = entendu ? lecture(attendu) : [...donne].every(estKana) && attendu.kana ? normaliser(attendu.kana) : null;
  if (entendu && phrase && cible && donne.length > cible.length + 3) cible = lecture(phrase) ?? cible;
  cible ??= normaliser(attendu.ja);
  const ecart = entendu && lu ? ecartOral(cible, donne) : null;
  const ecrit = normaliser(saisie);
  return (
    <div class="difference-bloc">
      {entendu && ecrit !== donne && (
        <p class="difference micro-ecrit" lang="ja">
          <span class="etiquette">Le micro a écrit</span>
          {saisie}
        </p>
      )}
      <p class="difference" lang="ja">
        <span class="etiquette">{entendu ? (ecrit !== donne ? 'Ce qui se lit' : 'Entendu') : 'Ta réponse'}</span>
        {difference(cible, donne).map((m, k) => (
          <span key={k} class={m.etat}>
            {m.texte}
          </span>
        ))}
      </p>
      {ecart && <p class={`ecart-oral ${ecart.genre}`}>{ecart.message}</p>}
    </div>
  );
}

const CAPS: Record<number, [string, string]> = {
  5: ['見事', 'Superbe'],
  10: ['天晴', 'Bravo !'],
  15: ['達人', 'Maître'],
  20: ['無双', 'Sans égal'],
};

/** Un cap de série : un grand sceau rouge frappe l'écran, puis s'efface. Posé sur le body (hors des feuilles animées). */
function frapperSceau(n: number) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const [ja, fr] = CAPS[n] ?? CAPS[n % 20 === 0 ? 20 : 15];
  const el = document.createElement('div');
  el.className = 'sceau-cap';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="sceau-cap-rond"><b lang="ja">${ja}</b><small>${n} 連</small></div><p>${fr}</p>`;
  document.body.appendChild(el);
  document.documentElement.classList.add('secousse');
  setTimeout(() => document.documentElement.classList.remove('secousse'), 420);
  setTimeout(() => el.remove(), 1700);
}

/** Le rond du verdict : un trait d'encre qui coche, ou une vague pour « pas encore ». Plus la série monte, plus ça éclate. */
export function Pastille({ juste }: { juste: boolean }) {
  // La série que cette bonne réponse atteint (elle n'est notée qu'au « Continuer »).
  const [n] = useState(() => (juste ? comboActuel() + 1 : 0));
  useEffect(() => {
    if (!juste) return;
    const racine = document.documentElement;
    racine.style.setProperty('--eclair', `${Math.min(0.5, 0.16 + n * 0.03)}`);
    racine.classList.remove('eclair-juste');
    void racine.offsetWidth;
    racine.classList.add('eclair-juste');
    const t = setTimeout(() => racine.classList.remove('eclair-juste'), 700);
    if (n >= 5 && n % 5 === 0) {
      const t2 = setTimeout(() => {
        sonCap();
        frapperSceau(n);
      }, 260);
      return () => (clearTimeout(t), clearTimeout(t2));
    }
    return () => clearTimeout(t);
  }, []);
  const nb = juste ? 10 + Math.min(10, n * 2) : 0;
  return (
    <span class={`pastille-verdict ${juste ? 'juste' : 'faux'}${n >= 5 ? ' feu' : ''}`} aria-hidden="true">
      {juste && <span class="onde" />}
      {juste && n >= 3 && <span class="onde deux" />}
      <svg viewBox="0 0 24 24">{juste ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M5 13c2.5-3 4.5-3 7 0s4.5 3 7 0" />}</svg>
      {juste && (
        <span class="eclats">
          {Array.from({ length: nb }, (_, k) => (
            <i
              key={k}
              class={k % 3 === 2 ? 'petale' : undefined}
              style={{
                '--a': `${(k * 360) / nb + (k % 2) * 9}deg`,
                '--d': `${30 + ((k * 37) % 23) + Math.min(20, n * 2)}px`,
                '--r': `${(k * 71) % 360}deg`,
                animationDelay: `${0.06 + (k % 4) * 0.025}s`,
              }}
            />
          ))}
        </span>
      )}
      {juste && n >= 2 && (
        <span class="combo-vol" key={n}>
          <span lang="ja">連</span>
          {n}
        </span>
      )}
    </span>
  );
}

/**
 * La leçon du jour est finie : le sceau 完 tombe, l'écran tremble, c'est fait pour aujourd'hui.
 * Un toucher (ou quelques secondes) mène au bilan.
 */
export function LeconFinie({
  n,
  bilan,
  onSuite,
  es = false,
}: {
  n: number;
  bilan: { exercices: number; justes: number };
  onSuite: () => void;
  /** La lección d'espagnol : mêmes gestes, autres mots. */
  es?: boolean;
}) {
  const bouton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const ts = [
      setTimeout(() => {
        sonSceau();
        signaler('anneau');
      }, 520),
      setTimeout(() => bouton.current?.focus(), 900),
      setTimeout(onSuite, 5200),
    ];
    return () => ts.forEach(clearTimeout);
  }, []);
  return (
    <main class="page plein lecon-finie" onClick={onSuite}>
      <div class="lecon-finie-fond" aria-hidden="true" />
      <p class="lecon-finie-num" lang={es ? 'es' : 'ja'}>
        {es ? `Lección ${n}` : leconJa(n)}
      </p>
      <div class="lecon-finie-sceau">
        <Sceau texte={es ? '¡Ya!' : '完'} taille={148} />
      </div>
      <h1 class="lecon-finie-titre">{es ? `Lección ${n} completada` : `Leçon ${n} terminée`}</h1>
      <p class="lecon-finie-dit">
        {bilan.exercices} exercice{bilan.exercices > 1 ? 's' : ''} · c’est fait pour aujourd’hui. Ce que tu feras en plus, c’est du bonus.
      </p>
      {!es && (
        <p class="lecon-finie-jetons">
          <i class="jeton" aria-hidden="true" /> +{GAINS.lecon} jetons pour la machine
        </p>
      )}
      <button ref={bouton} class="lancer" onClick={onSuite}>
        <span lang="ja">次へ</span>
        <small>Voir le bilan</small>
      </button>
    </main>
  );
}

function Fin({
  titre,
  bonus,
  donnees,
  bilan,
  etapes,
  gagnes,
  meilleure,
  forceAvant,
  forceApres,
  onEncore,
  onFin,
  suggestion,
}: {
  titre: { ja: string; fr: string } | null;
  /** Encore = du bonus (séance du jour), sinon on continue le même kata. */
  bonus: boolean;
  donnees: Donnees;
  bilan: { exercices: number; justes: number; reflexes: number };
  /** Étapes de la séance : le même compte que pendant la leçon. */
  etapes: number;
  gagnes: Gagne[];
  meilleure: number;
  forceAvant: number;
  forceApres: number;
  onEncore: () => void;
  onFin: () => void;
  suggestion: Suggestion | null;
}) {
  const [promotion, setPromotion] = useState(false);
  const [vue, setVue] = useState(false);
  useEffect(() => {
    if (gagnes.length) setTimeout(sonSceau, 250);
  }, []);
  // 解放 : ce que la séance a débloqué pour le familier, après le rang s'il y en a un.
  const [pret, setPret] = useState(false);
  const [ceremonie, setCeremonie] = useState<string[] | null>(null);
  const ref = useRef(donnees);
  ref.current = donnees;
  useEffect(() => {
    const t = setTimeout(() => setPret(true), 2300);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (pret && !promotion && ceremonie === null) setCeremonie(nouveautes(stats(ref.current)));
  }, [pret, promotion]);
  const taux = bilan.exercices ? Math.round((bilan.justes / bilan.exercices) * 100) : 0;
  const jetons = useMemo(() => bourse(donnees).jetons, [donnees]);
  const gagnesJour = totalGains(gainsAujourdhui(donnees.journal));
  return (
    <main class="page plein fin">
      {promotion && (
        <Promotion
          rang={rangDe(forceApres)}
          onSuite={() => {
            setPromotion(false);
            setVue(true);
          }}
        />
      )}
      {ceremonie && ceremonie.length > 0 && !promotion && (
        <Deblocage ids={ceremonie} etape={etapeForcee() ?? etapeDe(rangDe(forceApres))} onFin={() => setCeremonie([])} />
      )}
      {titre ? (
        <header class="fin-titre">
          <span class="fin-titre-ja" lang="ja">
            {titre.ja}
          </span>
          <h2>{titre.fr}</h2>
        </header>
      ) : (
        <h2 lang="ja">お疲れさま</h2>
      )}
      <div class="compagnon-fin" data-sol="bas" />
      <ul class="fin-chiffres">
        <li>
          <b>{etapes}</b>
          <small>exercice{etapes > 1 ? 's' : ''}</small>
        </li>
        <li class={taux >= 70 ? 'fort' : undefined}>
          <b>{taux}%</b>
          <small>du premier coup</small>
        </li>
        {meilleure >= 2 ? (
          <li>
            <b>
              <span lang="ja">連</span>
              {meilleure}
            </b>
            <small>d’affilée</small>
          </li>
        ) : (
          <li>
            <b>{bilan.justes}</b>
            <small>sans indice</small>
          </li>
        )}
      </ul>
      <GainForce
        avant={forceAvant}
        apres={forceApres}
        onMonte={() => {
          if (vue) return;
          sonSceau();
          setTimeout(sonSceau, 420);
          setPromotion(true);
          setTimeout(() => signaler('rang', { n: forceApres }), 50);
        }}
      />
      {bilan.reflexes > 0 && (
        <p class="doux">
          <span lang="ja">反射</span> {bilan.reflexes} réponse
          {bilan.reflexes > 1 ? 's' : ''} commencée
          {bilan.reflexes > 1 ? 's' : ''} en moins de 3 secondes.
        </p>
      )}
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
      {jetons > 0 && (
        <button class="fin-gacha" onClick={() => aller({ nom: 'gacha' })}>
          <i class="jeton" aria-hidden="true" />
          <span>
            <b>{jetons > 1 ? `${jetons} jetons` : 'Un jeton'} pour la machine</b>
            <small>{gagnesJour ? `+${gagnesJour} aujourd’hui. ` : ''}Va tirer une capsule pour ton renard.</small>
          </span>
          <i aria-hidden="true">›</i>
        </button>
      )}
      {suggestion && (
        <button class={`pour-finir couleur-${suggestion.couleur}`} onClick={() => aller(suggestion.route)}>
          <span class="etiquette">Pour finir, si tu veux</span>
          <span class="pour-finir-ligne">
            <span lang="ja" class="pour-finir-ja">
              {suggestion.ja}
            </span>
            <span>
              <b>{suggestion.nom}</b>
              <small>{suggestion.dit}</small>
            </span>
          </span>
        </button>
      )}
      <div class="actions colonne">
        <button class={bonus ? 'lancer bonus' : 'lancer'} onClick={onEncore}>
          <span lang="ja">{bonus ? 'ボーナス' : 'もう一度'}</span>
          <small>{bonus ? 'Continuer en bonus' : 'Encore'}</small>
        </button>
        <button class="discret" onClick={onFin}>
          Terminer
        </button>
      </div>
    </main>
  );
}

/**
 * 聞 Répète : une phrase connue (kata, Anki, Riho), entendue d'abord. Au micro on la redit,
 * au clavier on la tape comme on l'entend. Pas de carte : une trace dans la journée.
 */
function EcouteItem({
  phrase,
  mode,
  onFait,
  jouer: jouerSource,
  cadre,
  titre = 'Répète ce que tu entends',
  nom = '聞',
}: {
  phrase: PhraseDictee;
  mode: Canal;
  onFait: (n: Note) => void;
  /** Une autre source que la voix de synthèse (la vidéo) ; sans elle, Keiko lit la phrase. */
  jouer?: ((vitesse?: number) => void) | null;
  cadre?: ComponentChildren;
  titre?: string;
  nom?: string;
}) {
  const jouer = jouerSource === undefined ? (v = 1) => dire(phrase.ja, v) : (v = 1) => jouerSource?.(v);
  const [note, setNote] = useState<Note | null>(null);
  const [saisie, setSaisie] = useState('');
  const [parle, setParle] = useState(false);
  const [entendu, setEntendu] = useState('');
  const [refuse, setRefuse] = useState(micro.refuse);
  const dernier = useRef<Entendu | null>(null);
  const champ = useRef<HTMLTextAreaElement>(null);
  const oral = mode === 'oral' && !refuse;

  useEffect(() => {
    if (jouerSource === undefined) dire(phrase.ja);
    return () => micro.couper();
  }, [phrase]);
  useEffect(() => micro.ecouter(() => setRefuse(micro.refuse)), []);
  useEffect(() => {
    if (!oral) champ.current?.focus();
  }, [oral]);

  function finir(n: Note) {
    setNote(n);
    signaler(n === 'faux' ? 'faux' : 'juste');
    if (n === 'faux') {
      sonFaux();
      setTimeout(() => jouer(0.8), 400);
    } else sonJuste();
  }

  function ecouterMaintenant() {
    attendreMots([phrase.ja]);
    micro.relancer();
    dernier.current = null;
    setEntendu('');
    setParle(true);
    signaler('ecoute');
    micro.armer((e) => {
      dernier.current = e;
      setEntendu(e.fin + e.inter);
    });
  }

  /** Annuler : l'écoute s'arrête, ce qui a été entendu est oublié ; « Parler » repart de zéro. */
  function annuler() {
    micro.couper();
    dernier.current = null;
    setEntendu('');
    setParle(false);
    signaler('ecoute-fin');
  }

  async function envoyerOral() {
    const e = dernier.current;
    micro.couper();
    setParle(false);
    signaler('ecoute-fin');
    if (!e || !(e.fin + e.inter).trim()) return;
    const lire = lecteur() ?? (await chargerLecteur().catch(() => null)) ?? ((x: string) => x);
    const cands = e.cands.length ? e.cands : [e.fin + e.inter];
    finir(cands.some((c) => procheDe(phrase.kana ?? phrase.ja, c, lire)) ? 'juste' : 'faux');
  }

  async function envoyer(ev: Event) {
    ev.preventDefault();
    if (note) return onFait(note);
    if (oral) return parle ? void envoyerOral() : ecouterMaintenant();
    if (!saisie.trim()) return;
    const lire = lecteur() ?? (await chargerLecteur().catch(() => null)) ?? ((x: string) => x);
    finir(corrigerDictee(phrase, saisie, lire).note);
  }

  return (
    <>
      <section class={`carte exercice ecoute-item${note ? ` ${note === 'faux' ? 'faux' : 'juste'}` : ''}`} data-famille="ecoute">
        <p class="kata-etiquette">
          <span lang="ja" class="kata-nom">
            {nom}
          </span>
          <span class="palier-pastille">{titre}</span>
        </p>
        {cadre}
        <div class="question">
          <button type="button" class="voix grande" onClick={() => jouer()} disabled={jouerSource === null} aria-label="Écouter">
            ♪
          </button>
          <button type="button" class="discret" onClick={() => jouer(0.7)} disabled={jouerSource === null}>
            Plus lent
          </button>
        </div>
        {note ? (
          <>
            <p class={`phrase reponse cible ${note === 'faux' ? 'faux' : 'juste'}`} lang="ja">
              {phrase.ja}
            </p>
            {phrase.kana && phrase.kana !== phrase.ja && (
              <p class="kana" lang="ja">
                {phrase.kana}
              </p>
            )}
            {phrase.fr && <p class="fr">{phrase.fr}</p>}
          </>
        ) : (
          <p class="consigne">{oral ? 'Écoute, puis redis la phrase.' : 'Écoute, puis tape la phrase comme tu l’entends.'}</p>
        )}
      </section>
      <form data-sol={note ? 'verdict' : ''} class={`saisie${note ? ` tranche ${note === 'faux' ? 'faux' : 'juste'}` : ''}`} onSubmit={envoyer}>
        {note && (
          <div class={`verdict ${note === 'faux' ? 'faux' : 'juste'}`}>
            <Pastille juste={note !== 'faux'} />
            <p>
              {note === 'faux' ? (
                <>
                  <span lang="ja">まだ</span> Pas encore : réécoute-la avec le texte
                </>
              ) : (
                <>
                  <span lang="ja">正解</span> {note === 'juste' ? 'Bien entendu' : 'Presque mot pour mot'}
                </>
              )}
            </p>
          </div>
        )}
        {oral && !note && (
          <div class={`ecoute${parle ? ' parle' : ''}`} aria-live="polite">
            <Onde parle={parle} />
            <span class="ecoute-texte" lang="ja">
              {parle ? entendu || 'Je t’écoute…' : 'Touche le micro et redis la phrase.'}
            </span>
          </div>
        )}
        {!oral && !note && (
          <ChampAuto
            champRef={champ}
            lang="ja"
            class="champ"
            value={saisie}
            placeholder="Ce que tu entends"
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
            onInput={(e) => (setSaisie(e.currentTarget.value), signaler('frappe'))}
          />
        )}
        {note ? (
          <button type="submit" class="principal plein-large" autoFocus>
            Suivant
          </button>
        ) : (
          <>
            {oral ? (
              <BoutonsMicro parle={parle} entendu={entendu} onParler={ecouterMaintenant} onAnnuler={annuler} onEnvoyer={envoyerOral} />
            ) : (
              <button type="submit" class="principal plein-large" disabled={!saisie.trim()}>
                Valider
              </button>
            )}
            <div class="petites-actions">
              <button type="button" onClick={() => finir('faux')}>
                Je n’ai pas compris
              </button>
            </div>
          </>
        )}
      </form>
    </>
  );
}

/**
 * 観 Un passage de sa dernière vidéo, dans la séance : la vraie voix de la youtubeuse, coupée au
 * passage. Il le redit ou l'écrit ; juste, le passage compte comme compris et la vidéo avance.
 * Sans réseau, la voix de synthèse prend le relais.
 */
function VideoItem({ id, n, mode, onFait }: { id: string; n: number; mode: Canal; onFait: (n: Note | null) => void }) {
  const video = useMemo(() => videosSuivies().find((v) => v.id === id), [id]);
  const p = video?.passages[n];
  const cadre = useRef<HTMLDivElement>(null);
  const yt = useRef<LecteurYT | null>(null);
  const arret = useRef<number | null>(null);
  const [pret, setPret] = useState(false);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    if (!p) return onFait(null);
    let fini = false;
    creerLecteur(cadre.current!, id).then(
      (l) => {
        if (fini) return l.destroy();
        yt.current = l;
        setPret(true);
      },
      () => setErreur(true),
    );
    // Si YouTube ne répond pas, la synthèse vocale.
    const delai = setTimeout(() => !fini && !yt.current && setErreur(true), 8000);
    return () => {
      fini = true;
      clearTimeout(delai);
      if (arret.current) clearInterval(arret.current);
      yt.current?.destroy();
    };
  }, [id]);

  if (!video || !p) return null;

  function jouer(vitesse = 1) {
    const l = yt.current;
    if (!l) return dire(p!.texte, vitesse);
    if (arret.current) clearInterval(arret.current);
    l.setPlaybackRate(vitesse >= 1 ? 1 : vitesse >= 0.75 ? 0.75 : 0.5);
    l.seekTo(p!.debut, true);
    l.playVideo();
    arret.current = window.setInterval(() => {
      if (l.getCurrentTime() >= p!.fin) {
        l.pauseVideo();
        if (arret.current) clearInterval(arret.current);
      }
    }, 100);
  }

  return (
    <EcouteItem
      phrase={{ ja: p.texte, source: '聞' }}
      mode={mode}
      nom="観"
      titre={`Un passage de ta vidéo · ${n + 1}/${video.passages.length}`}
      jouer={pret || erreur ? jouer : null}
      cadre={
        <div class="cadre-video seance-video">
          <div ref={cadre} />
          {!pret && !erreur && <p class="doux attente-video">Chargement de la vidéo…</p>}
          {erreur && <p class="doux attente-video">Vidéo injoignable : Keiko lit le passage.</p>}
        </div>
      }
      onFait={(note) => {
        const v = videosSuivies().find((x) => x.id === id) ?? video;
        const compris = note === 'faux' ? v.compris : [...new Set([...v.compris, n])].sort((a, b) => a - b);
        garderVideo({ ...v, compris, position: note === 'faux' ? n : Math.max(v.position, n + 1) });
        onFait(note);
      }}
    />
  );
}
