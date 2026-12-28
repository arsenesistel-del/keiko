// ガチャ La machine à capsules. Ses jetons (メダル) viennent du travail, jamais d'un paiement : leur
// nombre se recalcule du journal, comme tout le reste. Rien ne se gagne deux fois, et rien ne se
// perd en passant d'un appareil à l'autre. Seuls les tirages sont gardés, et ils s'ajoutent.

import { defisReleves, lundiDe } from '../bilan';
import { ACCESSOIRES, AURAS, DECORS, PELAGES, SILHOUETTES_LOTS, TECHNIQUES_LOTS, TRAINEES } from '../familier/garde-robe';
import type { Genre, Rarete } from '../familier/lots/type';
import { estPratique, type Journee } from '../journal';
import { bilanForce, rangDe } from '../rang';
import type { Donnees } from '../stockage';
import { cleJour } from '../temps';

export type { Genre, Rarete };

/** Un lot sorti de la machine, ou pris au comptoir contre des éclats. */
export interface Tirage {
  id: string;
  /** Date ISO. */
  le: string;
  /** « p:goma », « s:neko »… */
  lot: string;
  r: Rarete;
  /** Pris au comptoir : ne compte ni comme un jeton dépensé, ni pour la garantie. */
  echange?: true;
}

export interface Lot {
  lot: string;
  genre: Genre;
  id: string;
  ja: string;
  lu: string;
  nom: string;
  dit: string;
  r: Rarete;
}

const GENRES: [Genre, { id: string; ja: string; lu?: string; nom: string; dit: string; lot?: string; rarete?: Rarete }[]][] = [
  ['s', SILHOUETTES_LOTS],
  ['w', TECHNIQUES_LOTS],
  ['p', PELAGES],
  ['a', ACCESSOIRES],
  ['o', AURAS],
  ['t', TRAINEES],
  ['d', DECORS],
];
export const LOTS: Lot[] = GENRES.flatMap(([genre, xs]) =>
  xs.filter((x) => x.lot).map((x) => ({ lot: x.lot!, genre, id: x.id, ja: x.ja, lu: x.lu!, nom: x.nom, dit: x.dit, r: x.rarete! })),
);
const PAR_CODE = new Map(LOTS.map((l) => [l.lot, l]));
export const lotDe = (code: string) => PAR_CODE.get(code);

export const RARETES: Record<Rarete, { ja: string; lu: string; nom: string; chance: number; couleur: string; clair: string }> = {
  1: { ja: '並', lu: 'なみ', nom: 'Simple', chance: 0.6, couleur: '#6f8fb0', clair: '#c6d8ea' },
  2: { ja: '上', lu: 'じょう', nom: 'Beau', chance: 0.28, couleur: '#8a5ad0', clair: '#dcc8ff' },
  3: { ja: '特上', lu: 'とくじょう', nom: 'Superbe', chance: 0.1, couleur: '#d99a1f', clair: '#ffe79a' },
  4: { ja: '極', lu: 'きわみ', nom: 'Suprême', chance: 0.02, couleur: '#d8322a', clair: '#ffc4b0' },
};
export const NOM_GENRE: Record<Genre, { ja: string; nom: string }> = {
  s: { ja: '姿', nom: 'Silhouette' },
  w: { ja: '技', nom: 'Technique' },
  p: { ja: '毛並', nom: 'Pelage' },
  a: { ja: '装', nom: 'Accessoire' },
  o: { ja: '後光', nom: 'Aura' },
  t: { ja: '気', nom: 'Traînée' },
  d: { ja: '景', nom: 'Décor' },
};

// ——— Les jetons ———

/** Le jour où la machine est arrivée : avant, chaque jour de pratique vaut un jeton, en souvenir. */
export const OUVERTURE = '2026-12-28';
export const CADEAU = 5;
export const GAINS = { lecon: 3, sansLecon: 1, anneau: 1, bonus: 1, bonusLong: 2, oral: 2, trace: 1, semaine: 5, defi: 3, rang: 3 };

/** Ce qu'une journée rapporte, et pourquoi. */
export function gainsDuJour(jour: string, j: Journee | undefined): { quoi: string; n: number }[] {
  if (!j || !estPratique(j)) return [];
  if (jour < OUVERTURE) return [{ quoi: 'Un jour de pratique', n: 1 }];
  const g: { quoi: string; n: number }[] = [];
  g.push(j.lecon || j.es?.lecon ? { quoi: 'La leçon du jour', n: GAINS.lecon } : { quoi: 'Un jour de pratique', n: GAINS.sansLecon });
  if (j.anki) g.push({ quoi: 'Anki', n: GAINS.anneau });
  const b = j.bonus ?? 0;
  if (b >= 15) g.push({ quoi: 'Un long bonus', n: GAINS.bonusLong });
  else if (b >= 5) g.push({ quoi: 'Du bonus', n: GAINS.bonus });
  if (j.kumite || j.recits) g.push({ quoi: 'De l’oral libre', n: GAINS.oral });
  if (j.video || j.texte) g.push({ quoi: 'Une vidéo ou un texte', n: GAINS.trace });
  return g;
}
export const total = (g: { n: number }[]) => g.reduce((n, x) => n + x.n, 0);

export function jetonsGagnes(d: Pick<Donnees, 'journal' | 'cartes'>, maintenant = new Date()): number {
  let n = CADEAU;
  const semaines = new Map<string, number>();
  for (const [jour, j] of Object.entries(d.journal)) {
    n += total(gainsDuJour(jour, j));
    if (jour >= OUVERTURE && estPratique(j)) {
      const l = lundiDe(new Date(`${jour}T12:00`));
      semaines.set(l, (semaines.get(l) ?? 0) + 1);
    }
  }
  for (const jours of semaines.values()) if (jours >= 5) n += GAINS.semaine;
  n += defisReleves(d.journal, maintenant) * GAINS.defi;
  n += rangDe(bilanForce(d.cartes).force).n * GAINS.rang;
  return n;
}

export interface Bourse {
  jetons: number;
  /** かけら, les éclats laissés par les doubles. */
  eclats: number;
  possedes: Set<string>;
  /** Tirages depuis le dernier 特上 ou mieux, et depuis le dernier 極. */
  depuis3: number;
  depuis4: number;
  tirages: number;
}

/** Ce que vaut un double, et ce que coûte un lot au comptoir. */
export const ECLATS: Record<Rarete, number> = { 1: 2, 2: 5, 3: 15, 4: 50 };
export const PRIX: Record<Rarete, number> = { 1: 10, 2: 25, 3: 60, 4: 150 };
/** Un 特上 au moins dans dix tirages ; un 極 au plus tard au cinquantième. */
export const GARANTIE_3 = 10;
export const GARANTIE_4 = 50;

const dansLOrdre = (a: Tirage, b: Tirage) => a.le.localeCompare(b.le) || a.id.localeCompare(b.id);

/** L'état de la bourse après une suite de tirages. */
function compter(ts: Tirage[]) {
  const possedes = new Set<string>();
  let [eclats, tirages, depuis3, depuis4] = [0, 0, 0, 0];
  for (const t of ts) {
    if (t.echange) {
      // Deux appareils ont pu l'échanger chacun de leur côté : payé une fois, pas deux.
      if (!possedes.has(t.lot)) eclats -= PRIX[t.r];
      possedes.add(t.lot);
      continue;
    }
    tirages++;
    depuis3 = t.r >= 3 ? 0 : depuis3 + 1;
    depuis4 = t.r === 4 ? 0 : depuis4 + 1;
    if (possedes.has(t.lot)) eclats += ECLATS[t.r];
    possedes.add(t.lot);
  }
  return { possedes, eclats: Math.max(0, eclats), tirages, depuis3, depuis4 };
}

export function bourse(d: Pick<Donnees, 'journal' | 'cartes' | 'gacha'>, maintenant = new Date()): Bourse {
  const c = compter(d.gacha ?? []);
  return { ...c, jetons: Math.max(0, jetonsGagnes(d, maintenant) - c.tirages) };
}

// ——— Le tirage ———

/** Un petit hasard à graine, pour les vedettes : les mêmes toute la semaine, sur tous les appareils. */
function graine(texte: string) {
  let h = 2166136261;
  for (const c of texte) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** 今週の目玉 : les lots mis en avant cette semaine (un 極, deux 特上, deux 上). */
export function vedettes(maintenant = new Date()): Lot[] {
  const r = graine(lundiDe(maintenant));
  const prises: Lot[] = [];
  for (const [rar, n] of [
    [4, 1],
    [3, 2],
    [2, 2],
  ] as const)
    for (let i = 0; i < n; i++) {
      const xs = LOTS.filter((l) => l.r === rar && !prises.includes(l) && (rar !== 4 || !'td'.includes(l.genre)));
      prises.push(xs[Math.floor(r() * xs.length)]);
    }
  return prises;
}

const auSort = <T>(xs: T[], hasard: () => number): T => xs[Math.min(xs.length - 1, Math.floor(hasard() * xs.length))];

function rareteTiree(depuis3: number, depuis4: number, hasard: () => number): Rarete {
  if (depuis4 + 1 >= GARANTIE_4) return 4;
  const h = hasard();
  if (h < RARETES[4].chance) return 4;
  if (h < RARETES[4].chance + RARETES[3].chance || depuis3 + 1 >= GARANTIE_3) return 3;
  return h < 1 - RARETES[1].chance ? 2 : 1;
}

/** Tire `n` capsules. Ne vérifie pas les jetons : voir `bourse`. */
export function tirer(deja: Tirage[], n: number, maintenant = new Date(), hasard: () => number = Math.random): Tirage[] {
  const tous = [...deja];
  const res: Tirage[] = [];
  const enAvant = vedettes(maintenant);
  const base = maintenant.getTime();
  for (let i = 0; i < n; i++) {
    const { depuis3, depuis4, possedes } = compter(tous);
    const r = rareteTiree(depuis3, depuis4, hasard);
    const choisir = () => {
      const v = enAvant.filter((l) => l.r === r);
      return auSort(v.length && hasard() < 0.5 ? v : LOTS.filter((l) => l.r === r), hasard);
    };
    let l = choisir();
    // Déjà à lui : la machine fouille une seconde fois. Les doubles restent rares.
    if (possedes.has(l.lot))
      l = auSort(
        LOTS.filter((x) => x.r === r),
        hasard,
      );
    const t: Tirage = {
      id: `${(base + i).toString(36)}${Math.floor(hasard() * 1e9).toString(36)}`,
      le: new Date(base + i).toISOString(),
      lot: l.lot,
      r,
    };
    tous.push(t);
    res.push(t);
  }
  return res;
}

/** Prend un lot au comptoir, s'il manque et si les éclats suffisent. */
export function echanger(d: Pick<Donnees, 'journal' | 'cartes' | 'gacha'>, code: string, maintenant = new Date()): Tirage | null {
  const l = lotDe(code);
  const b = bourse(d, maintenant);
  if (!l || b.possedes.has(code) || b.eclats < PRIX[l.r]) return null;
  return { id: `${maintenant.getTime().toString(36)}e`, le: maintenant.toISOString(), lot: code, r: l.r, echange: true };
}

/** Deux appareils : tous les tirages des deux, chacun une fois. */
export function fusionnerGacha(a: Tirage[], b: Tirage[]): Tirage[] {
  const m = new Map<string, Tirage>();
  for (const t of [...a, ...b]) m.set(t.id, t);
  return [...m.values()].sort(dansLOrdre);
}

/** Les jetons gagnés aujourd'hui. */
export const gainsAujourdhui = (journal: Record<string, Journee>, maintenant = new Date()) => {
  const k = cleJour(maintenant);
  return gainsDuJour(k, journal[k]);
};

// ——— Ce qu'il n'a pas encore regardé dans sa garde-robe (sur l'appareil) ———
const CLE_NEUFS = 'keiko.gacha.neufs';
export const neufs = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(CLE_NEUFS) ?? '[]');
  } catch {
    return [];
  }
};
export const ajouterNeufs = (codes: string[]) => localStorage.setItem(CLE_NEUFS, JSON.stringify([...new Set([...neufs(), ...codes])]));
export const retirerNeufs = (codes: string[]) => localStorage.setItem(CLE_NEUFS, JSON.stringify(neufs().filter((x) => !codes.includes(x))));
