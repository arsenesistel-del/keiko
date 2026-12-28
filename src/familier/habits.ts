// Ce qu'on peut lui mettre, rangé comme on le cherche : une place ou un genre par rayon.
// Sert à la penderie rapide (着替え), au 狐の間 et à la machine : mettre un objet se fait ici, partout pareil.

import {
  accessoireDe,
  ACCESSOIRES,
  AURAS,
  changerChoix,
  choix,
  DECORS,
  estDebloque,
  PELAGES,
  PLACES,
  SILHOUETTES_LOTS,
  TECHNIQUES_LOTS,
  TRAINEES,
  type Choix,
  type CleStat,
  type Place,
  type Saison,
  type Stats,
} from './garde-robe';
import type { Genre, Rarete } from './lots/type';

export interface Habit {
  id: string;
  ja: string;
  nom: string;
  dit: string;
  condition: string;
  cle: CleStat;
  seuil: number;
  saison?: Saison;
  pelage?: string;
  place?: Place;
  rarete?: Rarete;
  lot?: string;
  lu?: string;
}

export interface Rayon {
  id: string;
  genre: Genre;
  place?: Place;
  ja: string;
  nom: string;
  /** Ce que veut dire « rien » dans ce rayon ; absent : il y en a toujours un. */
  rien?: string;
  liste: Habit[];
}
const COURT: Record<Place, string> = { tete: 'Tête', visage: 'Visage', cou: 'Cou', objet: 'Objet', dos: 'Dos', pattes: 'Pattes', queue: 'Queue' };
export const RAYONS: Rayon[] = [
  { id: 'p', genre: 'p', ja: '毛並', nom: 'Pelage', liste: PELAGES },
  { id: 's', genre: 's', ja: '姿', nom: 'Silhouette', rien: 'Renard', liste: SILHOUETTES_LOTS },
  ...(['tete', 'visage', 'cou', 'dos', 'objet', 'pattes', 'queue'] as Place[]).map((pl): Rayon => ({
    id: pl,
    genre: 'a',
    place: pl,
    ja: PLACES.find((x) => x.id === pl)!.ja,
    nom: COURT[pl],
    rien: 'Rien',
    liste: ACCESSOIRES.filter((a) => a.place === pl),
  })),
  { id: 'o', genre: 'o', ja: '後光', nom: 'Aura', rien: 'Aucune', liste: AURAS },
  { id: 'w', genre: 'w', ja: '技', nom: 'Technique', rien: 'Aucune', liste: TECHNIQUES_LOTS },
  { id: 't', genre: 't', ja: '気', nom: 'Traînée', liste: TRAINEES },
  { id: 'd', genre: 'd', ja: '景', nom: 'Décor', liste: DECORS },
];
export const rayonDe = (genre: Genre, id: string) => RAYONS.find((r) => r.genre === genre && (genre !== 'a' || r.place === accessoireDe(id)?.place))!;

/** Le choix, avec cet objet en plus (`null` : on l'enlève). */
export function avec(c: Choix, genre: Genre, id: string | null, place = id ? accessoireDe(id)?.place : undefined): Choix {
  switch (genre) {
    case 'p':
      return { ...c, pelage: id ?? c.pelage };
    case 's':
      return { ...c, silhouette: id };
    case 'o':
      return { ...c, aura: id };
    case 'w':
      return { ...c, technique: id };
    case 't':
      return { ...c, trainee: id ?? 'auto' };
    case 'd':
      return { ...c, decor: id ?? 'yoru' };
    default: {
      const tenue = { ...c.tenue };
      if (place) {
        if (id) tenue[place] = id;
        else delete tenue[place];
      }
      return { ...c, tenue };
    }
  }
}
/** Le même, sans cet objet s'il le portait. */
export const retirer = (c: Choix, l: { genre: Genre; id: string }): Choix =>
  estPorte(c, l.genre, l.id) ? avec(c, l.genre, null, accessoireDe(l.id)?.place) : c;
export const portee = (c: Choix, genre: Genre, place?: Place): string | null =>
  genre === 'p'
    ? c.pelage
    : genre === 's'
      ? c.silhouette
      : genre === 'o'
        ? c.aura
        : genre === 'w'
          ? c.technique
          : genre === 't'
            ? c.trainee
            : genre === 'd'
              ? c.decor
              : place
                ? (c.tenue[place] ?? null)
                : null;
export const estPorte = (c: Choix, genre: Genre, id: string) => portee(c, genre, accessoireDe(id)?.place) === id;

/** Met l'objet (ou l'enlève s'il le porte déjà et qu'on peut s'en passer), et l'enregistre. */
export function mettre(genre: Genre, id: string | null, place?: Place): Choix {
  const c = choix();
  const enleve = id && (genre === 'a' || genre === 's' || genre === 'o' || genre === 'w') && estPorte(c, genre, id);
  const n = avec(c, genre, enleve ? null : id, place ?? (id ? accessoireDe(id)?.place : undefined));
  changerChoix(n);
  return n;
}

/** Porte l'objet, sans jamais l'enlever. */
export function porter(genre: Genre, id: string): Choix {
  const n = avec(choix(), genre, id);
  changerChoix(n);
  return n;
}

const auSort = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
/** お任せ : une tenue au hasard parmi ce qu'il a, jamais trop chargée. */
export function auHasard(c: Choix, s: Stats): Choix {
  const a = (r: Rayon) => r.liste.filter((x) => estDebloque(x, s));
  let n: Choix = { ...c, tenue: {}, silhouette: null, aura: null };
  const places = RAYONS.filter((r) => r.genre === 'a' && a(r).length).sort(() => Math.random() - 0.5);
  const combien = 1 + Math.floor(Math.random() * 3);
  for (const r of places.slice(0, combien)) n = avec(n, 'a', auSort(a(r)).id);
  for (const r of RAYONS) {
    if (r.genre === 'a' || !a(r).length) continue;
    const chance = r.genre === 's' ? 0.45 : r.genre === 'o' ? 0.6 : 1;
    if (Math.random() < chance) n = avec(n, r.genre, auSort(a(r)).id);
  }
  return n;
}

// ——— Les tenues gardées (sur l'appareil) ———
export interface Coordonne {
  id: string;
  c: Pick<Choix, 'pelage' | 'tenue' | 'trainee' | 'decor' | 'silhouette' | 'aura' | 'technique'>;
}
const CLE = 'keiko.familier.coordonnes';
export const MAX_COORDONNES = 12;
export function coordonnes(): Coordonne[] {
  try {
    return JSON.parse(localStorage.getItem(CLE) ?? '[]');
  } catch {
    return [];
  }
}
const noter = (xs: Coordonne[]) => (localStorage.setItem(CLE, JSON.stringify(xs)), xs);
export const memeTenue = (a: Coordonne['c'], b: Coordonne['c']) =>
  a.pelage === b.pelage &&
  a.trainee === b.trainee &&
  a.decor === b.decor &&
  a.silhouette === b.silhouette &&
  a.aura === b.aura &&
  (a.technique ?? null) === (b.technique ?? null) &&
  PLACES.every((p) => a.tenue[p.id] === b.tenue[p.id]);
export function garderTenue({ pelage, tenue, trainee, decor, silhouette, aura, technique }: Choix): Coordonne[] {
  const c = { pelage, tenue, trainee, decor, silhouette, aura, technique };
  const xs = coordonnes();
  if (xs.some((x) => memeTenue(x.c, c))) return xs;
  return noter([{ id: Date.now().toString(36), c }, ...xs].slice(0, MAX_COORDONNES));
}
export const oublierTenue = (id: string) => noter(coordonnes().filter((x) => x.id !== id));

/** Ouvre la penderie, d'où qu'on soit ; `rayon` : directement au bon endroit. */
export const ouvrirPenderie = (rayon?: string) => dispatchEvent(new CustomEvent('keiko-penderie', { detail: rayon }));
