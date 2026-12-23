// 組手 Kumite : l'oral spontané. Haruto, un ami japonais, parle avec toi d'un sujet de ta vie
// et amène sans le dire les structures que tu travailles. Personne ne corrige pendant : tu
// parles, tu relis, tu envoies. Six phrases, puis le bilan : ce qui est sorti tout seul (自),
// ce qu'un Japonais aurait dit, les occasions manquées, et ta courbe d'un round à l'autre.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { morceauFrancais, OBJECTIF_FRANCAIS, passeAuFrancais } from '../aisance';

/** Les phrases de secours à portée de main quand le français revient. */
const SECOURS_RAPIDES = ['ちょっと待ってください', '何て言えばいいかな', '簡単に言うと…', '〜みたいな感じ'];
import { signaler } from '../familier/familier';
import { speechRiho } from '../ia';
import { procheDe } from '../riho';
import { lecteur } from '../lecture';
import { cleJour } from '../temps';
import { aideKumite, bilanKumite, iaActive, MESSAGE_ECHEC, tourKumite, type BilanKumite, type DemandeKumite, type Echec, type Message } from '../ia';
import type { Journee } from '../journal';
import { kataParId, type Kata } from '../kata/catalogue';
import {
  ciblesKumite,
  avecSpeech,
  contexteArticle,
  speechsPasses,
  type Speech,
  etapesRiho,
  preparations,
  SUJET_PREPA,
  cleSpontane,
  joursSpontanes,
  marquerSpontanes,
  mesurer,
  parPhrase,
  reperer,
  sujetDuJour,
  SUJETS,
  tendance,
  TOURS_PAR_ROUND,
  KUMITE_MAX,
  type Replique,
  type RoundKumite,
  type Sujet,
} from '../kumite';
import { chargerLecteur } from '../lecture';
import { attendreMots, instantVoix, micro, microDisponible } from '../micro';
import { aller } from '../route';
import { dire, sonCap, sonJuste, sonSceau } from '../sons';
import { parler, taire } from '../voix';
import { dossierDe } from '../dossier';
import { articleCourant } from '../riho';
import { chiffres, dernierBilan } from '../cours';
import { sauverCarte, sauverFautes, sauverKumite, type Donnees, type Faute } from '../stockage';
import { CATEGORIES } from './fautes';
import { Sceau } from '../ui/ornements';

interface Props {
  donnees: Donnees;
  setDonnees: (f: (d: Donnees | null) => Donnees | null) => void;
  changerJournee: (f: (j: Journee) => Journee) => void;
  onFin: () => void;
  /** Riho virtuelle : la répétition du cours de Riho. */
  riho?: boolean;
}

/** Ce qui change d'un interlocuteur à l'autre. */
interface Voix {
  nom: string;
  avatar: string;
  titre: string;
  tours: number;
  /** Riho : le nom de l'étape en cours, selon le nombre de phrases dites. */
  etape?: (moi: number) => string;
}

/** L'article sert à la préparation pendant deux semaines (le cours a lieu toutes les deux semaines). */
const JOURS_PREPA = 15;

/** Le speech du jour, gardé sur l'appareil tant qu'on n'a pas fait le cours. */
const CLE_SPEECH = 'keiko.speech';
function lireSpeech(): Speech | null {
  try {
    const x = JSON.parse(localStorage.getItem(CLE_SPEECH) ?? 'null') as (Speech & { jour: string }) | null;
    return x && x.jour === cleJour(new Date()) ? { fr: x.fr, phrases: x.phrases } : null;
  } catch {
    return null;
  }
}
function garderSpeech(s: Speech | null) {
  if (s) localStorage.setItem(CLE_SPEECH, JSON.stringify({ ...s, jour: cleJour(new Date()) }));
  else localStorage.removeItem(CLE_SPEECH);
}

type Phase = 'accueil' | 'combat' | 'attente-bilan' | 'bilan';

const cible = (k: Kata) => ({ id: k.id, ja: k.ja, sens: k.sens.slice(0, 280) });

export function Kumite({ donnees, setDonnees, changerJournee, onFin, riho = false }: Props) {
  const suivi = useMemo(() => {
    const a = articleCourant(donnees.riho);
    return a && Date.now() - new Date(a.ajoute).getTime() < JOURS_PREPA * 86400_000 ? a : undefined;
  }, []);
  const etapes = useMemo(() => etapesRiho(!!suivi, dossierDe(suivi?.article)?.fin), [suivi]);
  const [speech, setSpeech] = useState<Speech | null>(() => (riho ? lireSpeech() : null));
  const changerSpeech = (s: Speech | null) => {
    setSpeech(s);
    garderSpeech(s);
  };
  const voix: Voix = riho
    ? { nom: 'Riho', avatar: 'り', titre: 'Riho virtuelle', tours: etapes.length - 1, etape: (n) => etapes[Math.min(n, etapes.length - 1)].fr }
    : { nom: 'Haruto', avatar: '晴', titre: '', tours: TOURS_PAR_ROUND };
  const [phase, setPhase] = useState<Phase>('accueil');
  const [graine, setGraine] = useState(() => donnees.kumite.length);
  const [sujet, setSujet] = useState<Sujet>(() => sujetDuJour(new Date(), donnees.riho));
  const cibles = useMemo(() => ciblesKumite(donnees.cartes, undefined, graine), [graine]);
  const [repliques, setRepliques] = useState<Replique[]>([]);
  const [attente, setAttente] = useState(false);
  const [echec, setEchec] = useState<Echec | null>(null);
  const [bilan, setBilan] = useState<BilanKumite | null>(null);
  const [round, setRound] = useState<RoundKumite | null>(null);
  const debut = useRef(0);

  // Le tatami est de nuit quelle que soit l'heure : le fond de la page aussi.
  useEffect(() => {
    document.documentElement.classList.add('tatami');
    const meta = document.querySelector('meta[name="theme-color"]');
    const avant = meta?.getAttribute('content');
    meta?.setAttribute('content', '#0c1120');
    return () => {
      document.documentElement.classList.remove('tatami');
      if (avant) meta?.setAttribute('content', avant);
    };
  }, []);

  // Chaque phase commence en haut de l'écran (le fil de la conversation a fait défiler la page).
  useEffect(() => {
    if (phase !== 'combat') window.scrollTo({ top: 0 });
  }, [phase]);

  useEffect(() => {
    chargerLecteur().catch(() => {});
    return () => {
      micro.desarmer();
      taire();
    };
  }, []);

  const demande = (rs: Replique[], dernier = false): DemandeKumite => ({
    sujet: sujet.pour,
    cibles: cibles.map(cible),
    messages: rs.map((r): Message => ({ role: r.qui === 'ami' ? 'assistant' : 'user', content: r.ja.slice(0, 600) })),
    dernier,
    ...(riho
      ? {
          role: 'riho' as const,
          etape: (() => {
            const n = rs.filter((r) => r.qui === 'moi').length;
            const c = etapes[Math.min(n, etapes.length - 1)].consigne;
            return n <= 1 ? avecSpeech(c, speech) : c;
          })(),
          article: contexteArticle(suivi),
        }
      : {}),
  });

  async function replique(rs: Replique[]) {
    const moi = rs.filter((r) => r.qui === 'moi').length;
    setAttente(true);
    setEchec(null);
    const r = await tourKumite(demande(rs, moi >= voix.tours));
    setAttente(false);
    if (typeof r === 'string') return setEchec(r);
    const suite = [...rs, { qui: 'ami' as const, ja: r.reponse, fr: r.traduction }];
    setRepliques(suite);
    if (moi >= voix.tours) {
      await parler(r.reponse, riho ? 'riho' : 'ami').catch(() => {});
      finir(suite);
    }
  }

  function commencer() {
    debut.current = Date.now();
    setPhase('combat');
    replique([]);
  }

  async function finir(rs: Replique[]) {
    setPhase('attente-bilan');
    const m = mesurer(rs);
    const dits = rs.filter((r) => r.qui === 'moi').map((r) => r.ja);
    const reperees = reperer(
      dits,
      cibles.map((k) => k.id),
    ).map(cible);
    const base: RoundKumite = {
      le: new Date().toISOString(),
      sujet: riho ? SUJET_PREPA : sujet.id,
      cibles: cibles.map((k) => k.id),
      ...m,
      ...(riho && speech ? { speech } : {}),
    };
    changerJournee((j) => ({ ...j, kumite: (j.kumite ?? 0) + 1 }));
    const b = await bilanKumite({ ...demande(rs), reperees });
    if (typeof b === 'string') {
      garder(base);
      setRound(base);
      setEchec(b);
      setPhase('bilan');
      return;
    }
    const complet: RoundKumite = {
      ...base,
      justes: b.phrases.filter((p) => p.juste).length,
      employes: [...new Set(b.employes.map((e) => e.id))],
      occasions: b.occasions.map((o) => o.id),
      ...(riho ? { fiche: b.phrases.map((p) => ({ dit: p.dit.slice(0, 300), naturel: p.naturel.slice(0, 300) })) } : {}),
    };
    garder(complet, b);
    setRound(complet);
    setBilan(b);
    setPhase('bilan');
    if (complet.employes!.length) {
      setTimeout(sonCap, 400);
      setTimeout(() => signaler('palier'), 900);
    } else {
      sonSceau();
      setTimeout(() => signaler('juste'), 600);
    }
  }

  /** Le round au carnet : l'historique, les kata sortis tout seuls, les fautes. */
  function garder(r: RoundKumite, b?: BilanKumite) {
    const quand = new Date(r.le);
    setDonnees((d) => {
      if (!d) return d;
      const kumite = [...d.kumite, r].slice(-KUMITE_MAX);
      sauverKumite(kumite);
      if (!b) return { ...d, kumite };
      const marques = marquerSpontanes(d.cartes, r.employes ?? [], quand);
      for (const [cle, e] of Object.entries(marques)) sauverCarte(cle, e);
      const fautes: Faute[] = [
        ...b.phrases
          .filter((p) => !p.juste && p.naturel && p.naturel !== p.dit)
          .map((p, i) => ({
            ex: 'kumite',
            le: new Date(quand.getTime() + i).toISOString(),
            donne: p.dit,
            correction: p.naturel,
            explication: p.remarque || undefined,
            categorie: p.categorie !== 'aucune' ? p.categorie : undefined,
          })),
        ...b.occasions.map((o, i) => ({
          ex: `kumite:${o.id}`,
          le: new Date(quand.getTime() + 50 + i).toISOString(),
          donne: o.dit,
          correction: o.avec,
          explication: o.remarque || undefined,
          categorie: 'structure',
        })),
      ];
      const toutes = fautes.length ? [...d.fautes, ...fautes] : d.fautes;
      if (fautes.length) sauverFautes(toutes);
      return { ...d, kumite, fautes: toutes, cartes: { ...d.cartes, ...marques } };
    });
  }

  function encore() {
    setRepliques([]);
    setBilan(null);
    setRound(null);
    setEchec(null);
    setGraine((g) => g + 1);
    if (!riho) setSujet((s) => SUJETS[(SUJETS.findIndex((x) => x.id === s.id) + 1 + SUJETS.length) % SUJETS.length]);
    setPhase('accueil');
  }

  if (!iaActive())
    return (
      <main class="page plein kumite">
        <header class="barre">
          <button class="fermer" onClick={onFin} aria-label="Fermer">
            ✕
          </button>
          <span class="mission-titre">
            <span lang="ja">組手</span> Oral libre
          </span>
        </header>
        <div class="etat-vide">
          <span lang="ja">組手</span>
          <p class="doux">Le 組手 a besoin de l’IA : branche-la dans le Carnet (phrase secrète), puis reviens.</p>
          <button class="secondaire" onClick={() => aller({ nom: 'carnet' })}>
            Aller au Carnet
          </button>
        </div>
      </main>
    );

  if (phase === 'accueil' && riho)
    return (
      <RihoAccueil
        titre={suivi?.article.titre}
        etapes={etapes}
        rounds={donnees.kumite}
        rappel={dernierBilan(donnees.cours)?.bilan}
        coursFr={donnees.cours.length ? chiffres(donnees.cours[donnees.cours.length - 1]).francais : undefined}
        speech={speech}
        changerSpeech={changerSpeech}
        commencer={commencer}
        onFin={onFin}
      />
    );

  if (phase === 'accueil')
    return (
      <Accueil
        sujet={sujet}
        changerSujet={() => setSujet((s) => SUJETS[(SUJETS.findIndex((x) => x.id === s.id) + 1) % SUJETS.length])}
        cibles={cibles}
        rounds={donnees.kumite}
        cartes={donnees.cartes}
        commencer={commencer}
        onFin={onFin}
      />
    );

  if (phase === 'bilan' || phase === 'attente-bilan')
    return (
      <Bilan
        attente={phase === 'attente-bilan'}
        bilan={bilan}
        round={round}
        echec={echec}
        rounds={donnees.kumite}
        cartes={donnees.cartes}
        voix={voix}
        encore={encore}
        onFin={onFin}
      />
    );

  return (
    <Combat
      voix={voix}
      sujet={sujet}
      repliques={repliques}
      attente={attente}
      echec={echec}
      reessayer={() => replique(repliques)}
      demande={() => demande(repliques)}
      envoyer={(r) => {
        const suite = [...repliques, r];
        setRepliques(suite);
        replique(suite);
      }}
      onFin={onFin}
    />
  );
}

/* ——— Avant le round ——— */

function Accueil({
  sujet,
  changerSujet,
  cibles,
  rounds,
  cartes,
  commencer,
  onFin,
}: {
  sujet: Sujet;
  changerSujet: () => void;
  cibles: Kata[];
  rounds: RoundKumite[];
  cartes: Donnees['cartes'];
  commencer: () => void;
  onFin: () => void;
}) {
  const [voir, setVoir] = useState(false);
  const sortis = Object.keys(cartes).filter((c) => c.startsWith('spontane:')).length;
  return (
    <main class="page plein kumite kumite-accueil">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Fermer">
          ✕
        </button>
        <span class="mission-titre">
          <span lang="ja">組手</span> Oral libre
        </span>
      </header>

      <section class="kumite-tatami" data-sol>
        <p class="kumite-kanji" lang="ja" aria-hidden="true">
          組手
        </p>
        <h1>Parle. On corrige à la fin.</h1>
        <p class="doux">
          Haruto, 22 ans, étudiant à Tokyo, discute avec toi. Six de tes phrases, environ quatre minutes. Pas de faute qui coupe : tu dis, tu relis,
          tu envoies.
        </p>
      </section>

      <section class="carte kumite-sujet">
        <span lang="ja" class="kumite-sujet-ja">
          {sujet.ja}
        </span>
        <span class="kumite-sujet-texte">
          <small class="surtitre">Le sujet</small>
          <strong>{sujet.fr}</strong>
        </span>
        <button class="lien" onClick={changerSujet}>
          Autre
        </button>
      </section>

      <section class="carte kumite-cibles">
        <p class="surtitre">
          Ce qu’il va essayer de te faire dire
          <button class="lien" onClick={() => setVoir(!voir)} aria-pressed={voir}>
            {voir ? 'Cacher' : 'Voir'}
          </button>
        </p>
        {voir ? (
          <ul class="kumite-liste-cibles">
            {cibles.map((k) => (
              <li key={k.id}>
                <span lang="ja">{k.ja}</span>
                <small>{k.sens}</small>
              </li>
            ))}
          </ul>
        ) : (
          <p class="doux">
            {cibles.length} structures que tu sais construire. Garde la surprise : ce qui sort tout seul reçoit le sceau <span lang="ja">自</span>.
          </p>
        )}
      </section>

      {rounds.length > 0 && <Courbe rounds={rounds} sortis={sortis} />}

      <div class="kumite-pied" data-sol="bas">
        <button class="lancer kumite-lancer" onClick={commencer}>
          <span lang="ja">始め</span>
          <small>Hajime</small>
        </button>
      </div>
    </main>
  );
}

/* ——— Riho virtuelle : avant la répétition ——— */

function RihoAccueil({
  titre,
  etapes,
  rounds,
  rappel,
  coursFr,
  speech,
  changerSpeech,
  commencer,
  onFin,
}: {
  rappel?: { a_travailler: string; a_preparer: string[] };
  coursFr?: number;
  titre?: string;
  etapes: { id: string; fr: string }[];
  rounds: RoundKumite[];
  speech: Speech | null;
  changerSpeech: (s: Speech | null) => void;
  commencer: () => void;
  onFin: () => void;
}) {
  const faites = preparations(rounds);
  const derniere = faites[0];
  const [voir, setVoir] = useState(false);
  return (
    <main class="page plein kumite kumite-accueil">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Fermer">
          ✕
        </button>
        <span class="mission-titre">
          <span lang="ja">稽古前</span> Riho virtuelle
        </span>
      </header>

      <section class="kumite-tatami" data-sol>
        <p class="kumite-kanji" lang="ja" aria-hidden="true">
          予習
        </p>
        <h1>Répète ton cours avec Riho.</h1>
        <p class="doux">
          Le même déroulé que le vrai : ta semaine, chez toi, tes nouvelles, puis{' '}
          {titre ? 'l’article, une tournure de grammaire et ta question pour elle' : 'ta question pour elle'}. Tu appuies sur 話, tu parles, tu relis,
          tu envoies. On corrige à la fin.
        </p>
      </section>

      {rappel && (rappel.a_preparer.length > 0 || rappel.a_travailler) && (
        <section class="carte kumite-cibles">
          <p class="surtitre">
            <span lang="ja">録</span> Retenu du dernier cours
          </p>
          {rappel.a_travailler && <p>{rappel.a_travailler}</p>}
          {rappel.a_preparer.length > 0 && (
            <ul class="prepa-etapes">
              {rappel.a_preparer.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      <ObjectifJaponais rounds={faites} coursFr={coursFr} />

      <PreparerSpeech speech={speech} changer={changerSpeech} passes={speechsPasses(rounds)} />

      <section class="carte kumite-sujet">
        <span lang="ja" class="kumite-sujet-ja">
          読
        </span>
        <span class="kumite-sujet-texte">
          <small class="surtitre">L’article</small>
          <strong>{titre ?? 'Aucun article récent : ajoute-le dans Le cours de Riho'}</strong>
        </span>
        <button class="lien" onClick={() => aller({ nom: 'article' })}>
          {titre ? 'Relire' : 'Ajouter'}
        </button>
      </section>

      <section class="carte kumite-cibles">
        <p class="surtitre">Le déroulé</p>
        <ol class="prepa-etapes">
          {etapes.map((e) => (
            <li key={e.id}>{e.fr}</li>
          ))}
        </ol>
      </section>

      {derniere?.fiche && (
        <section class="carte kumite-cibles">
          <p class="surtitre">
            Ta dernière préparation ({new Date(derniere.le).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })})
            <button class="lien" onClick={() => setVoir(!voir)} aria-pressed={voir}>
              {voir ? 'Cacher' : 'Relire'}
            </button>
          </p>
          {voir && (
            <ul class="kumite-liste-cibles">
              {derniere.fiche.map((p, i) => (
                <li key={i}>
                  <span lang="ja">{p.naturel}</span>
                  <button class="lien" onClick={() => dire(p.naturel)} aria-label="Écouter">
                    ♪
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div class="kumite-pied" data-sol="bas">
        <button class="lancer kumite-lancer" onClick={commencer}>
          <span lang="ja">始めましょう</span>
          <small>Commencer le cours</small>
        </button>
      </div>
    </main>
  );
}

/**
 * L'objectif du prochain cours : rester en japonais. La part de français du dernier vrai cours,
 * puis celle des répétitions, de la plus ancienne à la plus récente.
 */
function ObjectifJaponais({ rounds, coursFr }: { rounds: RoundKumite[]; coursFr?: number }) {
  const mesures = rounds
    .filter((r) => typeof r.francais === 'number')
    .slice(0, 8)
    .reverse();
  const pct = (x: number) => `${Math.round(x * 100)} %`;
  return (
    <section class="carte objectif-japonais">
      <p class="surtitre">
        <span lang="ja">目標</span> L’objectif du prochain cours
      </p>
      <p>
        <b>Rester en japonais</b> : moins de {pct(OBJECTIF_FRANCAIS)} de français avec Riho.
        {coursFr !== undefined && <> Au dernier cours, tu étais à {pct(coursFr)}.</>}
      </p>
      {mesures.length > 0 && (
        <ol class="objectif-barres" aria-label="Part de français à chaque répétition">
          {mesures.map((r) => (
            <li key={r.le} class={r.francais! <= OBJECTIF_FRANCAIS ? 'ok' : ''} title={pct(r.francais!)}>
              <span style={{ height: `${Math.max(6, Math.min(100, r.francais! * 250))}%` }} />
              <small>{pct(r.francais!)}</small>
            </li>
          ))}
        </ol>
      )}
      <p class="doux">
        Quand ça coince, ne repasse pas au français : <span lang="ja">ちょっと待ってください</span>, <span lang="ja">何て言えばいいかな</span>, puis
        dis l’idée avec des mots simples. Si tu bascules pendant la répétition, Riho t’arrête pour la redire.
      </p>
    </section>
  );
}

/* ——— Le speech de départ : ce que tu veux raconter à Riho, prêt à dire ——— */

function PreparerSpeech({
  speech,
  changer,
  passes,
}: {
  speech: Speech | null;
  changer: (s: Speech | null) => void;
  passes: (Speech & { le: string })[];
}) {
  const [idee, setIdee] = useState(speech?.fr ?? '');
  const [attente, setAttente] = useState(false);
  const [echec, setEchec] = useState<Echec | null>(null);
  const [dites, setDites] = useState<Record<number, 'juste' | 'faux'>>({});
  const [fr, setFr] = useState<Record<number, boolean>>({});
  const [ecoute, setEcoute] = useState<number | null>(null);
  const [entendu, setEntendu] = useState('');
  const [anciens, setAnciens] = useState(false);
  const dernier = useRef<{ fin: string; inter: string; cands: string[] } | null>(null);

  async function preparer() {
    if (!idee.trim()) return;
    setAttente(true);
    setEchec(null);
    const r = await speechRiho(idee.trim());
    setAttente(false);
    if (typeof r === 'string') return setEchec(r);
    setDites({});
    changer({ fr: idee.trim(), phrases: r.phrases });
  }

  function parler(i: number) {
    speechSynthesis?.cancel();
    attendreMots([]);
    micro.relancer();
    dernier.current = null;
    setEntendu('');
    setEcoute(i);
    micro.armer((e) => {
      dernier.current = e;
      setEntendu(e.fin + e.inter);
    });
  }

  async function envoyer(i: number) {
    const e = dernier.current;
    micro.couper();
    setEcoute(null);
    if (!e || !(e.fin + e.inter).trim() || !speech) return;
    const lire = lecteur() ?? (await chargerLecteur().catch(() => null)) ?? ((x: string) => x);
    const cands = e.cands.length ? e.cands : [e.fin + e.inter];
    const ok = cands.some((c) => procheDe(speech.phrases[i].kana || speech.phrases[i].ja, c, lire));
    setDites((d) => ({ ...d, [i]: ok ? 'juste' : 'faux' }));
    if (ok) sonJuste();
    else dire(speech.phrases[i].ja, 0.8).catch(() => {});
  }

  function annuler() {
    micro.couper();
    setEcoute(null);
    setEntendu('');
  }

  const justes = Object.values(dites).filter((x) => x === 'juste').length;

  return (
    <section class="carte speech">
      <p class="surtitre">
        <span lang="ja">挨拶</span> Ton speech de départ
      </p>
      {!speech ? (
        <>
          <p class="doux">
            Ce que tu veux raconter à Riho cette semaine, en français, comme ça vient. Keiko le met en phrases japonaises simples, à répéter.
          </p>
          <textarea
            class="champ"
            rows={4}
            value={idee}
            onInput={(e) => setIdee((e.target as HTMLTextAreaElement).value)}
            placeholder="Ex. : on approche des vacances de Noël. La semaine prochaine j’ai cours en visio, puis je pars en Bretagne voir mon frère, qui vient d’avoir une petite fille."
            disabled={attente}
          />
          {echec && <p class="doux">{MESSAGE_ECHEC[echec]}</p>}
          <button class="principal" disabled={!idee.trim() || attente} onClick={preparer}>
            {attente ? 'Keiko écrit ton speech…' : 'Le mettre en japonais'}
          </button>
        </>
      ) : (
        <>
          <p class="doux">
            Écoute, puis dis chaque phrase au micro. {justes}/{speech.phrases.length} dites juste.
          </p>
          <ol class="speech-phrases">
            {speech.phrases.map((p, i) => (
              <li key={i} class={dites[i] ?? ''}>
                <p lang="ja" class="speech-ja" onClick={() => setFr({ ...fr, [i]: !fr[i] })}>
                  {p.ja}
                </p>
                {fr[i] && (
                  <p class="doux">
                    <span lang="ja">{p.kana}</span>
                    <br />
                    {p.fr}
                  </p>
                )}
                {ecoute === i && entendu && (
                  <p lang="ja" class="doux speech-entendu">
                    {entendu}
                  </p>
                )}
                <p class="bulle-outils">
                  <button class="lien" onClick={() => dire(p.ja)} aria-label="Écouter">
                    ♪
                  </button>
                  <button class="lien" onClick={() => dire(p.ja, 0.7)}>
                    lent
                  </button>
                  <button class="lien" onClick={() => setFr({ ...fr, [i]: !fr[i] })}>
                    FR
                  </button>
                  {microDisponible() &&
                    (ecoute === i ? (
                      <>
                        <button class="lien" onClick={annuler}>
                          Annuler
                        </button>
                        <button class="secondaire" onClick={() => envoyer(i)}>
                          Envoyer
                        </button>
                      </>
                    ) : (
                      <button class="secondaire" onClick={() => parler(i)} disabled={ecoute !== null}>
                        <span lang="ja">話</span> {dites[i] === 'juste' ? '✓' : dites[i] === 'faux' ? 'Encore' : 'Dire'}
                      </button>
                    ))}
                </p>
              </li>
            ))}
          </ol>
          <p class="liens-bas">
            <button
              class="lien"
              onClick={() => {
                setDites({});
                changer(null);
              }}
            >
              Changer mon speech
            </button>
          </p>
        </>
      )}
      {passes.length > 0 && (
        <>
          <button class="lien" onClick={() => setAnciens(!anciens)} aria-pressed={anciens}>
            {anciens ? 'Cacher' : 'Tes speechs passés'} ({passes.length})
          </button>
          {anciens && (
            <ul class="speech-passes">
              {passes.slice(0, 8).map((p) => (
                <li key={p.le}>
                  <small class="doux">{new Date(p.le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</small>
                  {p.phrases.map((x, i) => (
                    <p key={i} lang="ja">
                      {x.ja}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

/* ——— Pendant le round ——— */

function Combat({
  voix,
  sujet,
  repliques,
  attente,
  echec,
  reessayer,
  envoyer,
  demande,
  onFin,
}: {
  voix: Voix;
  sujet: Sujet;
  repliques: Replique[];
  attente: boolean;
  echec: Echec | null;
  reessayer: () => void;
  envoyer: (r: Replique) => void;
  demande: () => DemandeKumite;
  onFin: () => void;
}) {
  const role = voix.nom === 'Riho' ? 'riho' : 'ami';
  const [texte, setTexte] = useState('');
  const [ecoute, setEcoute] = useState(false);
  const [clavier, setClavier] = useState(!microDisponible());
  const [aide, setAide] = useState<null | 'ouverte' | 'attente' | { ja: string; kana: string; note: string }>(null);
  const [idee, setIdee] = useState('');
  const [fr, setFr] = useState<Record<number, boolean>>({});
  /** La phrase est repartie en français : on l'arrête avant qu'elle parte, pour la redire en japonais. */
  const [francais, setFrancais] = useState<string | null>(null);
  const rattrape = useRef(false);
  const pret = useRef<number | null>(null);
  const premier = useRef<number | null>(null);
  const aidee = useRef(false);
  const base = useRef('');
  const courant = useRef('');
  courant.current = texte;
  const bas = useRef<HTMLDivElement>(null);
  const champ = useRef<HTMLTextAreaElement>(null);
  const moi = repliques.filter((r) => r.qui === 'moi').length;
  const derniere = repliques[repliques.length - 1];
  const aMoi = !attente && derniere?.qui === 'ami' && moi < voix.tours;

  // L'ami parle : on lit sa réplique, puis le chrono du « temps avant de parler » démarre.
  useEffect(() => {
    if (derniere?.qui !== 'ami') return;
    pret.current = null;
    premier.current = null;
    let fini = false;
    const go = () => {
      if (!fini) pret.current = Date.now();
    };
    // dire() se résout quand la voix se tait (ou après un délai, sans voix japonaise).
    parler(derniere.ja, role).then(go, go);
    return () => {
      fini = true;
    };
  }, [repliques.length]);

  useEffect(() => {
    bas.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [repliques.length, attente, aide]);

  const noterPremier = () => {
    if (premier.current === null && pret.current !== null) premier.current = Date.now() - Math.round(performance.now() - instantVoix(performance.now() - (Date.now() - pret.current)));
  };

  // Le micro : on appuie, on parle, on appuie pour finir. Rien ne part tout seul.
  useEffect(() => {
    if (!ecoute) return micro.desarmer();
    taire();
    pret.current ??= Date.now();
    micro.demarrer();
    base.current = courant.current ? courant.current + ' ' : '';
    micro.armer(function suite(e) {
      if (e.fin || e.inter) noterPremier();
      setTexte(base.current + e.fin + e.inter);
      if (e.pose) {
        base.current = base.current + e.fin;
        micro.armer(suite);
      }
    });
    return () => micro.desarmer();
  }, [ecoute]);

  function partir(quandMeme = false) {
    const t = texte.trim();
    if (!t || !aMoi) return;
    setEcoute(false);
    if (!quandMeme && !aidee.current && passeAuFrancais(t)) {
      setFrancais(t);
      rattrape.current = true;
      signaler('ecoute');
      return;
    }
    const latence = premier.current !== null && pret.current !== null ? premier.current - pret.current : undefined;
    envoyer({ qui: 'moi', ja: t, latence, aide: aidee.current, oral: !clavier, rattrape: rattrape.current && !passeAuFrancais(t) });
    rattrape.current = false;
    setFrancais(null);
    sonJuste();
    signaler('frappe');
    setTexte('');
    setAide(null);
    setIdee('');
    aidee.current = false;
  }

  async function demanderAide() {
    if (!idee.trim()) return;
    setAide('attente');
    const r = await aideKumite(demande(), idee.trim());
    if (typeof r === 'string') return setAide('ouverte');
    aidee.current = true;
    setAide(r);
    parler(r.ja, role);
  }

  return (
    <main class="page plein kumite kumite-combat">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Arrêter">
          ✕
        </button>
        <span class="mission-titre">
          {voix.etape ? (
            <>
              <span lang="ja">稽古前</span> {voix.etape(moi)}
            </>
          ) : (
            <>
              <span lang="ja">組手</span> {sujet.fr}
            </>
          )}
        </span>
        <ol class="kumite-tours" aria-label={`${moi} phrases sur ${voix.tours}`}>
          {Array.from({ length: voix.tours }, (_, i) => (
            <li key={i} class={i < moi ? 'fait' : i === moi ? 'courant' : ''} />
          ))}
        </ol>
      </header>

      <section class="kumite-fil" aria-live="polite">
        {repliques.map((r, i) =>
          r.qui === 'ami' ? (
            <div key={i} class="bulle ami">
              <span class="kumite-avatar" lang="ja" aria-hidden="true">
                {voix.avatar}
              </span>
              <div>
                <p lang="ja" class="bulle-ja" onClick={() => setFr({ ...fr, [i]: !fr[i] })}>
                  {r.ja}
                </p>
                {fr[i] && <p class="bulle-fr">{r.fr}</p>}
                <p class="bulle-outils">
                  <button class="lien" onClick={() => parler(r.ja, role)} aria-label="Réécouter">
                    ♪
                  </button>
                  <button class="lien" onClick={() => parler(r.ja, role, 0.75)}>
                    lent
                  </button>
                  <button class="lien" onClick={() => setFr({ ...fr, [i]: !fr[i] })}>
                    FR
                  </button>
                </p>
              </div>
            </div>
          ) : (
            <div key={i} class={`bulle moi${r.aide ? ' aidee' : ''}`}>
              <p lang="ja" class="bulle-ja">
                {r.ja}
              </p>
              <p class="bulle-meta">
                {r.aide ? '助け舟' : r.latence !== undefined ? `${(r.latence / 1000).toFixed(1).replace('.', ',')} s avant de parler` : ''}
              </p>
            </div>
          ),
        )}
        {attente && (
          <div class="bulle ami attente">
            <span class="kumite-avatar" lang="ja" aria-hidden="true">
              晴
            </span>
            <p class="points" aria-label={`${voix.nom} réfléchit`}>
              <i />
              <i />
              <i />
            </p>
          </div>
        )}
        {echec && (
          <div class="carte erreur">
            <p>{MESSAGE_ECHEC[echec].replace(' Compare toi-même.', '')}</p>
            <button class="secondaire" onClick={reessayer}>
              Réessayer
            </button>
          </div>
        )}
        <div ref={bas} />
      </section>

      {aMoi && (
        <section class="kumite-saisie" data-sol="bas">
          {francais && !aide && (
            <div class="carte kumite-francais" role="alert">
              <p class="surtitre">
                <span lang="ja">日本語で！</span> Tu es repassé au français
              </p>
              <p class="kumite-francais-dit">« {morceauFrancais(francais)} »</p>
              <p class="doux">Dis-le autrement, en japonais simple. Pour gagner du temps :</p>
              <p class="secours-puces">
                {SECOURS_RAPIDES.map((p) => (
                  <button key={p} class="puce-secours" lang="ja" onClick={() => dire(p)}>
                    {p}
                  </button>
                ))}
              </p>
              <div class="kumite-francais-boutons">
                <button
                  class="principal"
                  onClick={() => {
                    setTexte('');
                    setFrancais(null);
                    if (!clavier) setEcoute(true);
                    else setTimeout(() => champ.current?.focus(), 0);
                  }}
                >
                  Redire en japonais
                </button>
                <button
                  class="secondaire"
                  onClick={() => {
                    setIdee(morceauFrancais(francais));
                    setFrancais(null);
                    setAide('ouverte');
                  }}
                >
                  <span lang="ja">助け舟</span> Aide-moi
                </button>
              </div>
              <button class="lien" onClick={() => partir(true)}>
                Envoyer quand même
              </button>
            </div>
          )}
          {aide && (
            <div class="carte kumite-aide">
              <p class="surtitre">
                <span lang="ja">助け舟</span> Le coup de main
              </p>
              {typeof aide === 'object' ? (
                <>
                  <p lang="ja" class="kumite-aide-ja">
                    {aide.ja}
                    <button class="lien" onClick={() => parler(aide.ja, role)} aria-label="Réécouter">
                      ♪
                    </button>
                  </p>
                  <p lang="ja" class="doux">
                    {aide.kana}
                  </p>
                  {aide.note && <p class="doux">{aide.note}</p>}
                  <p class="kumite-consigne">À toi de la redire, à ta façon.</p>
                </>
              ) : (
                <form
                  class="kumite-idee"
                  onSubmit={(e) => {
                    e.preventDefault();
                    demanderAide();
                  }}
                >
                  <input
                    class="champ"
                    value={idee}
                    onInput={(e) => setIdee((e.target as HTMLInputElement).value)}
                    placeholder="Ce que tu veux dire, en français"
                    disabled={aide === 'attente'}
                    autoFocus
                  />
                  <button class="secondaire" disabled={!idee.trim() || aide === 'attente'}>
                    {aide === 'attente' ? '…' : 'Dis-le-moi'}
                  </button>
                </form>
              )}
            </div>
          )}

          <textarea
            ref={champ}
            class={`champ kumite-champ${ecoute ? ' ecoute' : ''}`}
            lang="ja"
            rows={2}
            value={texte}
            placeholder={clavier ? 'Ta réponse, en japonais' : 'Appuie sur 話, parle, puis envoie'}
            onInput={(e) => {
              noterPremier();
              setTexte((e.target as HTMLTextAreaElement).value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
                e.preventDefault();
                partir();
              }
            }}
          />
          <div class="kumite-boutons">
            {!clavier && (
              <button
                class={`kumite-micro${ecoute ? ' actif' : ''}`}
                onClick={() => setEcoute(!ecoute)}
                aria-pressed={ecoute}
                aria-label={ecoute ? 'Arrêter le micro' : 'Parler'}
              >
                <span lang="ja">{ecoute ? '止' : '話'}</span>
              </button>
            )}
            {texte && (
              <button
                class="secondaire"
                onClick={() => {
                  setEcoute(false);
                  setTexte('');
                }}
              >
                Effacer
              </button>
            )}
            <button class="principal kumite-envoyer" disabled={!texte.trim()} onClick={() => partir()}>
              Envoyer
            </button>
          </div>
          <p class="liens-bas">
            {!aide && (
              <button class="lien" onClick={() => setAide('ouverte')}>
                <span lang="ja">助け舟</span> Je bloque
              </button>
            )}
            {microDisponible() && (
              <button
                class="lien"
                onClick={() => {
                  setEcoute(false);
                  setClavier(!clavier);
                  setTimeout(() => champ.current?.focus(), 0);
                }}
              >
                {clavier ? 'Micro' : 'Clavier'}
              </button>
            )}
          </p>
        </section>
      )}
    </main>
  );
}

/* ——— Le bilan ——— */

function Bilan({
  attente,
  bilan,
  round,
  echec,
  rounds,
  cartes,
  voix,
  encore,
  onFin,
}: {
  voix: Voix;
  attente: boolean;
  bilan: BilanKumite | null;
  round: RoundKumite | null;
  echec: Echec | null;
  rounds: RoundKumite[];
  cartes: Donnees['cartes'];
  encore: () => void;
  onFin: () => void;
}) {
  if (attente || !round)
    return (
      <main class="page plein kumite kumite-bilan">
        <div class="kumite-attente">
          <p lang="ja" class="kumite-kanji">
            礼
          </p>
          <p>{voix.nom} relit ce que tu as dit…</p>
          <p class="points">
            <i />
            <i />
            <i />
          </p>
        </div>
      </main>
    );
  const sortis = (round.employes ?? []).map((id) => kataParId.get(id)).filter((k): k is Kata => !!k);
  const premiers = sortis.filter((k) => joursSpontanes(cartes, k.id) <= 1);
  const totalSortis = Object.keys(cartes).filter((c) => c.startsWith('spontane:')).length;
  const nombre = (x: number | null, unite = '') => (x === null ? '–' : `${String(x).replace('.', ',')}${unite}`);
  return (
    <main class="page plein kumite kumite-bilan">
      <header class="barre">
        <button class="fermer" onClick={onFin} aria-label="Fermer">
          ✕
        </button>
        <span class="mission-titre">
          <span lang="ja">{voix.etape ? '稽古前' : '組手'}</span> Le bilan
        </span>
      </header>

      {voix.etape && (
        <section class="kumite-verdict prepa-faite" data-sol>
          <Sceau texte="済" taille={64} pose />
          <p lang="ja" class="kumite-ippon">
            準備完了
          </p>
          <p class="doux">Préparation faite. Relis tes phrases corrigées juste avant le cours : ce sont tes réponses pour Riho.</p>
        </section>
      )}

      <section class="kumite-verdict" data-sol hidden={!!voix.etape}>
        <p lang="ja" class="kumite-ippon">
          {sortis.length ? '一本' : bilan && round.justes! >= round.tours - 1 ? '技あり' : 'お疲れ'}
        </p>
        <p class="doux">
          {sortis.length
            ? `${sortis.length === 1 ? 'Une structure est sortie' : `${sortis.length} structures sont sorties`} toute${sortis.length > 1 ? 's' : ''} seule${sortis.length > 1 ? 's' : ''}.`
            : bilan
              ? `${round.justes} phrase${(round.justes ?? 0) > 1 ? 's' : ''} sur ${round.tours} comprise${(round.justes ?? 0) > 1 ? 's' : ''} sans effort.`
              : 'Round gardé. Le bilan n’a pas pu être fait.'}
        </p>
      </section>

      {round.francais !== undefined && (
        <section class={`kumite-francais-bilan${round.francais <= 0.1 ? ' fort' : ''}`}>
          <span lang="ja">日本語</span>
          <p>
            <b>{Math.round((1 - round.francais) * 100)} %</b> en japonais
            {round.rattrapages ? ` · ${round.rattrapages} fois repassé du français au japonais` : ''}
            <small>
              {round.francais <= 0.1
                ? 'Tu es resté en japonais. C’est exactement ce qu’il faut samedi.'
                : 'Le but pour le cours : moins de 10 % de français.'}
            </small>
          </p>
        </section>
      )}

      <section class="kumite-chiffres">
        <div class="carte">
          <strong>{nombre(round.latence, ' s')}</strong>
          <small>avant de parler</small>
        </div>
        <div class="carte">
          <strong>{parPhrase(round)}</strong>
          <small>caractères par phrase</small>
        </div>
        <div class="carte">
          <strong>{round.plusLongue}</strong>
          <small>la plus longue</small>
        </div>
      </section>

      {sortis.length > 0 && (
        <section class="carte kumite-ji">
          <p class="surtitre">
            <span lang="ja">自</span> Sortis tout seuls
          </p>
          <ul>
            {sortis.map((k) => {
              const e = bilan?.employes.find((x) => x.id === k.id);
              return (
                <li key={k.id}>
                  <Sceau texte="自" taille={44} pose />
                  <div>
                    <strong lang="ja">{k.ja}</strong>
                    {premiers.includes(k) && <span class="pastille">Première fois</span>}
                    {e && (
                      <p lang="ja" class="doux">
                        {e.phrase}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <p class="doux kumite-note">
            Un kata sorti tout seul vaut une conversation réussie pour le palier 5, et 3 de <span lang="ja">力</span>. {totalSortis} au total.
          </p>
        </section>
      )}

      {echec && !bilan && (
        <div class="carte erreur">
          <p>{MESSAGE_ECHEC[echec].replace(' Compare toi-même.', '')} Tes chiffres sont gardés.</p>
        </div>
      )}

      {bilan && (
        <>
          {(bilan.point_fort || bilan.a_travailler) && (
            <section class="carte kumite-mots">
              {bilan.point_fort && (
                <p>
                  <span class="pastille matcha">Réussi</span> {bilan.point_fort}
                </p>
              )}
              {bilan.a_travailler && (
                <p>
                  <span class="pastille">À travailler</span> {bilan.a_travailler}
                </p>
              )}
            </section>
          )}

          {bilan.occasions.length > 0 && (
            <section class="kumite-occasions">
              <p class="surtitre">Occasions manquées</p>
              {bilan.occasions.map((o, i) => {
                const k = kataParId.get(o.id);
                return (
                  <div key={i} class="carte kumite-occasion">
                    <p>
                      <strong lang="ja">{k?.ja ?? o.id}</strong> <span class="doux">{o.remarque}</span>
                    </p>
                    <p lang="ja" class="faute-donne">
                      {o.dit}
                    </p>
                    <p lang="ja" class="faute-correction">
                      {o.avec}
                      <button class="lien" onClick={() => dire(o.avec)} aria-label="Écouter">
                        ♪
                      </button>
                    </p>
                    {k && (
                      <button class="secondaire" onClick={() => aller({ nom: 'keiko', focus: k.id })}>
                        Travailler <span lang="ja">{k.ja}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </section>
          )}

          <section class="kumite-phrases">
            <p class="surtitre">
              {voix.etape ? 'Ta fiche pour le cours : tes phrases, comme tu les diras à Riho' : 'Tes phrases, comme un Japonais les dirait'}
            </p>
            <ul class="fautes">
              {bilan.phrases.map((p, i) => (
                <li key={i} class={p.juste ? 'juste' : ''}>
                  {!p.juste && CATEGORIES[p.categorie] && (
                    <p class="faute-tete">
                      <span class="pastille doux">{CATEGORIES[p.categorie]}</span>
                    </p>
                  )}
                  <p lang="ja" class={p.naturel === p.dit ? 'faute-correction' : 'faute-donne'}>
                    {p.dit}
                  </p>
                  {p.naturel !== p.dit && (
                    <p lang="ja" class="faute-correction">
                      {p.naturel}
                      <button class="lien" onClick={() => dire(p.naturel)} aria-label="Écouter">
                        ♪
                      </button>
                    </p>
                  )}
                  {p.remarque && <p class="faute-explication">{p.remarque}</p>}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {!voix.etape && <Courbe rounds={rounds} sortis={totalSortis} />}

      <div class="kumite-pied" data-sol="bas">
        <button class="lancer kumite-lancer" onClick={encore}>
          <span lang="ja">{voix.etape ? 'もう一回' : 'もう一本'}</span>
          <small>{voix.etape ? 'Refaire la répétition' : 'Un autre round'}</small>
        </button>
        <button class="lien" onClick={onFin}>
          Terminer
        </button>
      </div>
    </main>
  );
}

/* ——— La courbe : ton oral spontané, round après round ——— */

export function Courbe({ rounds, sortis }: { rounds: RoundKumite[]; sortis: number }) {
  const derniers = rounds.slice(-12);
  if (!derniers.length) return null;
  const lat = tendance(rounds, (r) => r.latence);
  const lon = tendance(rounds, (r) => parPhrase(r) || null);
  const maxLong = Math.max(10, ...derniers.map(parPhrase));
  const maxLat = Math.max(4, ...derniers.map((r) => r.latence ?? 0));
  const fleche = (t: { avant: number; apres: number } | null, mieux: 'haut' | 'bas', unite: string) => {
    if (!t) return null;
    const d = t.apres - t.avant;
    const bien = mieux === 'haut' ? d > 0 : d < 0;
    const txt = `${d > 0 ? '+' : ''}${(Math.round(d * 10) / 10).toString().replace('.', ',')}${unite}`;
    return <span class={`kumite-tendance ${Math.abs(d) < 0.05 ? '' : bien ? 'bien' : 'moins'}`}>{txt}</span>;
  };
  return (
    <section class="carte kumite-courbe">
      <p class="surtitre">
        Ton oral spontané{' '}
        <span class="doux">
          · {rounds.length} round{rounds.length > 1 ? 's' : ''}
        </span>
      </p>
      <div class="kumite-barres" aria-hidden="true">
        {derniers.map((r) => (
          <div key={r.le} class="kumite-barre">
            <i class="long" style={{ height: `${(parPhrase(r) / maxLong) * 100}%` }} />
            <i class="lat" style={{ height: `${((r.latence ?? 0) / maxLat) * 100}%` }} />
          </div>
        ))}
      </div>
      <p class="kumite-legende">
        <span>
          <i class="long" /> caractères par phrase {fleche(lon, 'haut', '')}
        </span>
        <span>
          <i class="lat" /> secondes avant de parler {fleche(lat, 'bas', ' s')}
        </span>
        <span>
          <span lang="ja">自</span> {sortis} kata sorti{sortis > 1 ? 's' : ''} tout seul{sortis > 1 ? 's' : ''}
        </span>
      </p>
    </section>
  );
}

/** Pour le Carnet : le nombre de kata sortis tout seuls. */
export const nombreSortis = (cartes: Donnees['cartes']) =>
  Object.keys(cartes).filter((c) => c.startsWith('spontane:') && cartes[c]?.nets?.length).length;
export { cleSpontane };
