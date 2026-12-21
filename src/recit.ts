// 4・3・2 : la même histoire, trois fois, de plus en plus vite (90, 60, 45 s). Une méthode connue
// pour la fluidité (Paul Nation) : à chaque reprise, les phrases sont déjà là, il reste à les
// sortir plus vite. C'est exactement le début d'un cours avec Riho : « comment s'est passée ta semaine ? ».

import { partFrancais } from './aisance';
import { entetes, iaActive, SERVEUR, type Echec } from './ia';
import { articleCourant, type SuiviArticle } from './riho';

export const DUREES_RECIT = [90, 60, 45] as const;

export interface SujetRecit {
  id: string;
  ja: string;
  fr: string;
  /** Trois pistes pour ne pas rester muet au premier tour. */
  pistes: string[];
}

export const SUJETS_RECIT: SujetRecit[] = [
  {
    id: 'semaine',
    ja: '今週',
    fr: 'Ta semaine',
    pistes: ['Ce que tu as fait au travail ou à l’école', 'Un moment qui t’a plu ou agacé', 'Ce que tu prévois ce week-end'],
  },
  {
    id: 'jeu',
    ja: 'ゲーム',
    fr: 'Le jeu auquel tu joues en ce moment',
    pistes: ['Ce que c’est, en deux mots', 'Ce qui t’y plaît', 'Une partie récente qui t’a marqué'],
  },
  {
    id: 'serie',
    ja: 'ドラマ・アニメ',
    fr: 'Une série ou un anime que tu regardes',
    pistes: ['L’histoire, en gros', 'Un personnage que tu aimes', 'Pourquoi tu le conseillerais (ou pas)'],
  },
  {
    id: 'travail',
    ja: '仕事',
    fr: 'Ton alternance',
    pistes: ['Où tu travailles et ce que tu y fais', 'Ce qui est dur', 'Ce que tu as appris'],
  },
  {
    id: 'japon',
    ja: '旅行',
    fr: 'Ton voyage au Japon',
    pistes: ['Où tu veux aller', 'Ce que tu veux absolument faire ou manger', 'Ce qui t’inquiète un peu'],
  },
  {
    id: 'japonais',
    ja: '日本語',
    fr: 'Comment tu apprends le japonais',
    pistes: ['Depuis quand et pourquoi', 'Ce que tu fais chaque jour', 'Ce qui est encore difficile'],
  },
  {
    id: 'hier',
    ja: '昨日',
    fr: 'Ta journée d’hier, du matin au soir',
    pistes: ['Le matin', 'L’après-midi', 'Le soir'],
  },
  {
    id: 'souvenir',
    ja: '思い出',
    fr: 'Un souvenir d’enfance',
    pistes: ['Où et quand', 'Ce qui s’est passé', 'Pourquoi tu t’en souviens'],
  },
];

/** Le sujet du jour : la semaine écoulée la semaine du cours de Riho, sinon un tour des sujets. */
export function sujetRecitDuJour(m: Date, riho: SuiviArticle[]): SujetRecit {
  const a = articleCourant(riho);
  const jour = new Date(m.getTime() - 4 * 3600_000);
  // Vendredi et samedi de la semaine du cours : on répète l'ouverture « comment s'est passée ta semaine ».
  if (a && m.getTime() - new Date(a.ajoute).getTime() < 7 * 86400_000 && (jour.getDay() === 5 || jour.getDay() === 6)) return SUJETS_RECIT[0];
  const n = Math.floor(jour.getTime() / 86400_000);
  return SUJETS_RECIT[n % SUJETS_RECIT.length];
}

export interface Version {
  texte: string;
  /** Durée réellement parlée (s), du premier mot à l'arrêt. */
  secondes: number;
  /** Longueur en kana (ce qui a été dit, mesuré au son). */
  kana: number;
  /** Kana par minute. */
  debit: number;
  /** Part de français, de 0 à 1. */
  francais: number;
  /** Hésitations (えっと, あの, えー, うーん). */
  hesitations: number;
}

const HESITATIONS = /えっと|ええと|えーと|あのー?|えー+|うーん|んー/g;

/** Mesure une version : ce qui compte pour la fluidité, sans IA. */
export function mesurer(texte: string, secondes: number, lire?: (s: string) => string): Version {
  const propre = texte.trim();
  const ja = (propre.match(/[぀-ヿ一-鿿ー]+/g) ?? []).join('');
  const kana = (lire ? lire(ja) : ja).replace(/[^぀-ヿー]/g, '').length || [...ja].length;
  const s = Math.max(1, secondes);
  return {
    texte: propre,
    secondes: Math.round(secondes),
    kana,
    debit: Math.round((kana / s) * 60),
    francais: Math.round(partFrancais(propre) * 100) / 100,
    hesitations: (propre.match(HESITATIONS) ?? []).length,
  };
}

export interface Recit {
  le: string;
  sujet: string;
  versions: Version[];
}

const CLE = 'keiko.recits';

export function lireRecits(): Recit[] {
  try {
    const r = JSON.parse(localStorage.getItem(CLE) ?? '[]');
    return Array.isArray(r) ? r : [];
  } catch {
    return [];
  }
}

export function garderRecit(r: Recit) {
  localStorage.setItem(CLE, JSON.stringify([...lireRecits(), r].slice(-60)));
}

export interface BilanRecit {
  naturel: string;
  phrases: { dit: string; naturel: string; remarque: string }[];
  mots: { fr: string; ja: string; kana: string }[];
  progres: string;
  conseil: string;
}

export async function demanderBilanRecit(sujet: string, versions: Version[]): Promise<BilanRecit | Echec> {
  if (!iaActive()) return 'sans-ia';
  try {
    const r = await fetch(`${SERVEUR}/recit`, {
      method: 'POST',
      headers: entetes(),
      body: JSON.stringify({ sujet, versions: versions.map((v) => ({ texte: v.texte.slice(0, 4000), secondes: v.secondes })) }),
      signal: AbortSignal.timeout(60_000),
    });
    if (r.status === 429) return 'plafond';
    if (r.status === 401) return 'phrase';
    if (!r.ok) return 'reseau';
    return (await r.json()) as BilanRecit;
  } catch {
    return 'reseau';
  }
}
