import { partFrancais } from './aisance';
// 組手 Kumite : l'oral spontané, là où tout le reste mène. Un ami japonais converse avec toi sur
// un sujet de ta vie et amène, sans les dire, les structures que tu travailles. Personne ne
// corrige pendant : on parle. À la fin, le bilan : tes phrases rendues naturelles, les kata
// sortis tout seuls (自, le vrai but d'un kata), les occasions manquées, et la courbe de ton
// oral d'un round à l'autre (temps avant de parler, longueur des phrases).

import { CATALOGUE, type Kata } from './kata/catalogue';
import { etatKata, estCommence } from './kata/moteur';
import { normaliser } from './kana';
import { lecteur } from './lecture';
import { dossierDe, pistesRiho } from './dossier';
import { articleCourant, type SuiviArticle } from './riho';
import type { EtatCarte } from './srs';
import { cleJour } from './temps';

/** Ses phrases dans un round. */
export const TOURS_PAR_ROUND = 6;
/** Structures que l'ami essaie d'amener. */
export const CIBLES_PAR_ROUND = 4;

/** Un kata sorti tout seul en conversation : les jours où c'est arrivé (parmi les cartes, synchronisé). */
export const cleSpontane = (kataId: string) => `spontane:${kataId}`;

export interface Replique {
  qui: 'ami' | 'moi';
  ja: string;
  fr?: string;
  /** Moi : temps entre la fin de la réplique de l'ami et le premier mot (ms). */
  latence?: number;
  /** Moi : la phrase est venue d'un coup de main. */
  aide?: boolean;
  /** Moi : dit au micro (sinon tapé). */
  oral?: boolean;
  /** Moi : la phrase était d'abord partie en français, puis redite en japonais. */
  rattrape?: boolean;
}

/** Ce qu'on garde d'un round, pour la courbe. */
export interface RoundKumite {
  le: string;
  sujet: string;
  cibles: string[];
  tours: number;
  /** Caractères japonais dits (hors aide). */
  caracteres: number;
  /** Médiane du temps avant de parler, en secondes (une décimale). */
  latence: number | null;
  plusLongue: number;
  aides: number;
  oraux: number;
  /** Bilan : phrases justes, kata sortis tout seuls, occasions manquées. */
  justes?: number;
  employes?: string[];
  occasions?: string[];
  /** Préparation du cours de Riho : ses phrases et leur version naturelle, à relire avant le cours. */
  fiche?: { dit: string; naturel: string }[];
  /** Le speech de départ préparé pour ce cours. */
  speech?: Speech;
  /** Part de français dans ce qu'il a dit (0 à 1), et fois où il est repassé au japonais. */
  francais?: number;
  rattrapages?: number;
}

export interface Speech {
  /** Ce qu'il voulait raconter, en français. */
  fr: string;
  phrases: { ja: string; kana: string; fr: string }[];
}

export interface Sujet {
  id: string;
  ja: string;
  fr: string;
  /** Pour l'ami : le sujet, précis. */
  pour: string;
}

export const SUJETS: Sujet[] = [
  {
    id: 'journee',
    ja: '今日',
    fr: 'Ta journée',
    pour: 'sa journée d’aujourd’hui : ce qu’il a fait, ce qui l’a agacé ou fait plaisir, ce qu’il aurait voulu faire autrement',
  },
  {
    id: 'japon',
    ja: '旅',
    fr: 'Ton voyage au Japon',
    pour: 'son futur voyage au Japon : où il veut aller, ce qu’il craint, ce qu’il espère, ce qu’il ferait si…',
  },
  {
    id: 'travail',
    ja: '仕事',
    fr: 'L’alternance',
    pour: 'son alternance : les semaines en entreprise et à l’école, ses collègues, ce qui est dur, ce qu’il changerait',
  },
  { id: 'jeux', ja: 'ゲーム', fr: 'Les jeux', pour: 'les jeux vidéo qu’il aime (gacha, RPG) : pourquoi il y joue, ce qui le lasse, ses souvenirs' },
  {
    id: 'japonais',
    ja: '勉強',
    fr: 'Apprendre le japonais',
    pour: 'comment il apprend le japonais : ce qui marche, ce qui bloque, ses regrets, ses conseils',
  },
  { id: 'souvenir', ja: '思い出', fr: 'Un souvenir', pour: 'un souvenir d’enfance ou de lycée en France, et ce qui a changé depuis' },
  {
    id: 'avenir',
    ja: '将来',
    fr: 'Plus tard',
    pour: 'ses projets après l’alternance : métier, ville, vie au Japon peut-être, ce qu’il hésite à faire',
  },
  {
    id: 'debat',
    ja: '意見',
    fr: 'Un avis',
    pour: 'une question d’opinion simple à débattre gentiment (vaut-il mieux vivre en ville ou à la campagne, les réseaux sociaux, le travail à distance)',
  },
];

/** Le sujet du jour : le soir, la journée ; la semaine du cours, l'article de Riho ; sinon un tour. */
export function sujetDuJour(m: Date, riho: SuiviArticle[] = []): Sujet {
  const a = articleCourant(riho);
  const recent = !!a && m.getTime() - new Date(a.ajoute).getTime() < 7 * 86400_000;
  if (recent && m.getDay() >= 2 && m.getDay() <= 5)
    return {
      id: 'riho',
      ja: '読',
      fr: `L’article de Riho`,
      pour: `l’article « ${a!.article.titre} » qu’il a lu cette semaine (${a!.article.resume_fr.slice(0, 220)}) : ce qu’il en pense, ce que ça lui rappelle`,
    };
  if (m.getHours() >= 19 || m.getHours() < 4) return SUJETS[0];
  const j = Math.floor((m.getTime() - m.getTimezoneOffset() * 60_000) / 86400_000);
  return SUJETS[1 + (j % (SUJETS.length - 1))];
}

/** Un kata est-il déjà sorti tout seul ? */
export const joursSpontanes = (cartes: Record<string, EtatCarte>, kataId: string) => cartes[cleSpontane(kataId)]?.nets?.length ?? 0;

/**
 * Les structures que l'ami va amener : celles qu'il sait construire (paliers 2 et plus) mais
 * qui ne sont pas encore sorties toutes seules, d'abord ; sinon les kata commencés.
 */
export function ciblesKumite(cartes: Record<string, EtatCarte>, n = CIBLES_PAR_ROUND, graine = 0): Kata[] {
  const pret = (k: Kata) => {
    const e = etatKata(k, cartes);
    return { k, e, score: e.acquis * 3 + e.nets[2] + e.nets[3] * 2 + e.nets[4] * 2 - joursSpontanes(cartes, k.id) * 6 };
  };
  const tous = CATALOGUE.filter((k) => !k.kit).map(pret);
  const commences = tous.filter((x) => estCommence(x.e));
  const prets = commences.filter((x) => x.e.ouverts.length >= 2 || x.e.acquis >= 1).sort((a, b) => b.score - a.score);
  const reste = commences.filter((x) => !prets.includes(x)).sort((a, b) => b.score - a.score);
  const choix = [...prets, ...reste].map((x) => x.k);
  if (choix.length < n)
    for (const k of CATALOGUE.filter((k) => !k.kit && k.niveau !== 'N2')) if (choix.length < n && !choix.includes(k)) choix.push(k);
  // Un peu de variété d'un round à l'autre parmi les huit premières.
  const tete = choix.slice(0, Math.max(n, 8));
  const decale = tete.map((_, i) => tete[(i + graine) % tete.length]);
  return decale.slice(0, n);
}

/** Les kata du catalogue dont un signe apparaît dans ses phrases (écrites ou lues en kana). */
export function reperer(phrases: string[], exclure: string[] = []): Kata[] {
  const lire = lecteur();
  const textes = phrases.flatMap((p) => {
    const n = normaliser(p);
    return lire ? [n, normaliser(lire(p))] : [n];
  });
  return CATALOGUE.filter(
    (k) => !k.kit && !exclure.includes(k.id) && k.cherche.some((c) => c.length >= 2 && textes.some((t) => t.includes(normaliser(c)))),
  ).slice(0, 20);
}

const mediane = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const japonais = (s: string) => [...normaliser(s)].filter((c) => /[぀-ヿ一-鿿]/.test(c)).length;

/** Les chiffres d'un round, tirés de la conversation. */
export function mesurer(repliques: Replique[]) {
  const moi = repliques.filter((r) => r.qui === 'moi');
  const siennes = moi.filter((r) => !r.aide);
  const lat = siennes.map((r) => r.latence).filter((x): x is number => typeof x === 'number' && x >= 0);
  const med = mediane(lat);
  return {
    tours: moi.length,
    caracteres: siennes.reduce((n, r) => n + japonais(r.ja), 0),
    latence: med === null ? null : Math.round(med / 100) / 10,
    plusLongue: Math.max(0, ...siennes.map((r) => japonais(r.ja))),
    aides: moi.length - siennes.length,
    oraux: moi.filter((r) => r.oral).length,
    francais: Math.round(partFrancais(siennes.map((r) => r.ja).join(' ')) * 100) / 100,
    rattrapages: moi.filter((r) => r.rattrape).length,
  };
}

/** Les kata sortis tout seuls : un jour de plus pour chacun. */
export function marquerSpontanes(cartes: Record<string, EtatCarte>, ids: string[], quand: Date): Record<string, EtatCarte> {
  const jour = cleJour(quand);
  const res: Record<string, EtatCarte> = {};
  for (const id of new Set(ids)) {
    const cle = cleSpontane(id);
    const avant = cartes[cle];
    const nets = [...new Set([...(avant?.nets ?? []), jour])].sort();
    res[cle] = {
      fsrs: { ...(avant?.fsrs ?? {}), last_review: quand.toISOString(), reps: (avant?.fsrs?.reps ?? 0) + 1 } as EtatCarte['fsrs'],
      nets,
    };
  }
  return res;
}

/** Les kata sortis tout seuls au moins une fois. */
export const spontanes = (cartes: Record<string, EtatCarte>) => CATALOGUE.filter((k) => !k.kit && joursSpontanes(cartes, k.id) > 0);

/** Fusion de deux historiques (synchro) : par date. */
export function fusionnerKumite(a: RoundKumite[], b: RoundKumite[]): RoundKumite[] {
  const m = new Map<string, RoundKumite>();
  for (const r of [...a, ...b]) {
    const x = m.get(r.le);
    // Celui qui a son bilan gagne.
    if (!x || (!x.employes && r.employes)) m.set(r.le, r);
  }
  return [...m.values()].sort((x, y) => x.le.localeCompare(y.le)).slice(-KUMITE_MAX);
}

export const KUMITE_MAX = 300;

/** La tendance sur les derniers rounds : moyenne des 3 derniers contre les 3 d'avant. */
export function tendance(rounds: RoundKumite[], f: (r: RoundKumite) => number | null): { avant: number; apres: number } | null {
  const xs = rounds.map(f).filter((x): x is number => x !== null);
  if (xs.length < 4) return null;
  const apres = xs.slice(-3);
  const avant = xs.slice(-6, -3);
  const moy = (t: number[]) => t.reduce((s, x) => s + x, 0) / t.length;
  return { avant: moy(avant), apres: moy(apres) };
}

/** Caractères par phrase, pour la courbe. */
export const parPhrase = (r: RoundKumite) => (r.tours - r.aides > 0 ? Math.round(r.caracteres / (r.tours - r.aides)) : 0);

/* ——— Riho virtuelle : la répétition du cours ——— */

/** Le sujet d'un round de préparation (id 'prepa-riho' : la trace dans l'historique). */
export const SUJET_PREPA = 'prepa-riho';

/**
 * Le déroulé du vrai cours, tour par tour (n : ses phrases déjà dites). D'abord les questions
 * rituelles, puis ses nouvelles (2 ou 3 anecdotes), puis l'article : compréhension, avis, une
 * tournure du texte, et pour finir c'est lui qui pose une question à Riho.
 */
export function etapesRiho(avecArticle: boolean, motDeLaFin?: string): { id: string; fr: string; consigne: string }[] {
  const debut = [
    {
      id: 'semaine',
      fr: 'Ta semaine',
      consigne:
        'Ouvre le cours : salue-le chaleureusement par son prénom (アルセーヌさん) et demande-lui comment s’est passée sa semaine (今週はどうでしたか).',
    },
    {
      id: 'maison',
      fr: 'Chez toi ?',
      consigne:
        'Réagis à ce qu’il a dit de sa semaine, puis demande-lui s’il est chez lui aujourd’hui (今日はお家ですか), comme tu le fais toujours.',
    },
    {
      id: 'nouvelles',
      fr: 'Tes nouvelles',
      consigne: 'Réagis, puis demande-lui s’il y a eu du nouveau cette semaine : un jeu, une série, une sortie, quelque chose qu’il a fait.',
    },
    {
      id: 'anecdote',
      fr: 'Raconte',
      consigne:
        'Rebondis sur son anecdote avec curiosité : une question précise qui l’oblige à donner des détails (comment, pourquoi, avec qui, qu’est-ce qui lui plaît).',
    },
    {
      id: 'autre',
      fr: 'Autre chose ?',
      consigne: 'Réagis, puis demande-lui s’il a autre chose à raconter (他に何かありましたか), un deuxième sujet.',
    },
  ];
  const article = [
    {
      id: 'article',
      fr: 'L’article',
      consigne:
        'Réagis brièvement, puis passe à l’article de la semaine (じゃあ、記事の話をしましょう) : pose une question simple de compréhension sur son contenu.',
    },
    {
      id: 'avis',
      fr: 'Ton avis',
      consigne: 'Réagis, puis pose une question d’avis ou de comparaison liée à l’article (et en France ? et toi, tu as déjà… ? qu’en penses-tu ?).',
    },
    {
      id: 'grammaire',
      fr: 'Grammaire',
      consigne:
        'Comme en cours, prends une tournure de grammaire ou une expression de l’article : cite-la, et demande-lui de faire une phrase à lui avec (この表現を使って、文を作ってみてください).',
    },
    {
      id: 'question',
      fr: 'Ta question',
      consigne: 'Réagis à sa phrase, puis invite-le à te poser une question à toi sur l’article ou sur toi (何か質問はありますか).',
    },
  ];
  const fin = {
    id: 'fin',
    fr: 'Fin',
    consigne: 'Réponds à sa question simplement et gentiment, en deux phrases, puis conclus le cours chaleureusement (今日もお疲れさまでした).' + (motDeLaFin ? ` ${motDeLaFin}` : ''),
  };
  return [...debut, ...(avecArticle ? article : []), fin];
}

/** Ce que Riho doit savoir de l'article (titre, résumé, début du texte, tournures). */
export function contexteArticle(s: SuiviArticle | undefined): string | undefined {
  if (!s) return undefined;
  const a = s.article;
  const tournures = a.structures.map((x) => `${x.forme} (${x.sens})`).join(' ; ');
  const d = dossierDe(a);
  return `Titre : ${a.titre}\nRésumé : ${a.resume_fr}\nTournures : ${tournures}\n${d ? `${pistesRiho(d)}\n` : ''}Texte : ${a.paragraphes.join('\n')}`.slice(0, 2800);
}

/** Les préparations déjà faites (les plus récentes d'abord). */
export const preparations = (rounds: RoundKumite[]) => rounds.filter((r) => r.sujet === SUJET_PREPA).sort((a, b) => b.le.localeCompare(a.le));

/** Les speechs de départ déjà préparés (le plus récent d'abord, un par texte). */
export const speechsPasses = (rounds: RoundKumite[]) => {
  const vus = new Set<string>();
  return preparations(rounds).flatMap((r) => (r.speech && !vus.has(r.speech.fr) && vus.add(r.speech.fr) ? [{ le: r.le, ...r.speech }] : []));
};

/** Riho, à l'ouverture, sait ce qu'il a préparé : elle le laisse dérouler puis rebondit dessus. */
export const avecSpeech = (consigne: string, s: Speech | null) =>
  s ? `${consigne} Il a préparé ce qu’il veut raconter (${s.fr.slice(0, 220)}) : laisse-le dérouler, puis rebondis dessus.`.slice(0, 500) : consigne;
