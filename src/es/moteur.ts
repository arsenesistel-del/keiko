// Le moteur de l'espagnol : les exercices des estructuras, leurs cartes FSRS (clés « es:… »,
// parmi les cartes, donc synchronisées), les paliers, la leçon du jour, le jugement.

import { cle, estDue, hache, type Canal, type EtatCarte } from '../srs';
import { ESTRUCTURAS, type Estructura } from './catalogue';

export type PalierEs = 1 | 2 | 3;

export const PALIERS_ES: { n: PalierEs; nom: string; dit: string }[] = [
  { n: 1, nom: 'Completar', dit: 'La forme qui manque' },
  { n: 2, nom: 'Transformar', dit: 'Changer la phrase' },
  { n: 3, nom: 'Construir', dit: 'Une idée, en espagnol' },
];

export interface EjercicioEs {
  id: string;
  est: Estructura;
  palier: PalierEs;
  /** Ce qu'on demande, en français. */
  consigne: string;
  /** Palier 1 : la phrase à trou (___). Palier 2 : la phrase de départ. */
  phrase?: string;
  /** Palier 1 : l'infinitif ou l'indice. */
  indice?: string;
  /** Palier 3 : l'idée en français. */
  fr?: string;
  reponses: string[];
}

const alternatives = (s: string) =>
  s
    .split(' / ')
    .map((x) => x.trim())
    .filter(Boolean);

function exercicesDe(e: Estructura): EjercicioEs[] {
  const p1 = e.p1.map((l, i): EjercicioEs => {
    const [phrase, rep, indice] = l.split('|');
    return { id: `es.${e.id}.1.${i}`, est: e, palier: 1, consigne: 'Complète', phrase, indice, reponses: alternatives(rep) };
  });
  const p2 = e.p2.map(
    ([consigne, phrase, rep], i): EjercicioEs => ({ id: `es.${e.id}.2.${i}`, est: e, palier: 2, consigne, phrase, reponses: alternatives(rep) }),
  );
  const p3 = e.p3.map(
    ([fr, rep], i): EjercicioEs => ({ id: `es.${e.id}.3.${i}`, est: e, palier: 3, consigne: 'Dis-le en espagnol', fr, reponses: alternatives(rep) }),
  );
  return [...p1, ...p2, ...p3];
}

export const EJERCICIOS = new Map(ESTRUCTURAS.flatMap(exercicesDe).map((x) => [x.id, x]));
export const ejerciciosDe = (e: Estructura) => [...EJERCICIOS.values()].filter((x) => x.est === e);

export const cleEs = (id: string, canal: Canal) => cle(`es:${id}`, canal);
const carteDe = (cartes: Record<string, EtatCarte>, x: EjercicioEs, canal: Canal) => cartes[cleEs(x.id, canal)];
const vu = (cartes: Record<string, EtatCarte>, x: EjercicioEs) => !!(carteDe(cartes, x, 'ecrit') || carteDe(cartes, x, 'oral'));

/** Placement : « je sais déjà » saute les paliers 1 et 2 (clé parmi les cartes, synchronisée). */
export const cleSautEs = (id: string) => `es-saut:${id}`;

export interface EtatEs {
  acquis: number;
  ouverts: PalierEs[];
  nets: Record<PalierEs, number>;
  vus: number;
  total: number;
  saut: number;
}

/** 4 réussites nettes sur 2 jours pour acquérir un palier ; 3 pour ouvrir le suivant. */
export const NETS_ES = 4;
export const OUVRIR_ES = 3;

export function etatEs(e: Estructura, cartes: Record<string, EtatCarte>): EtatEs {
  const exs = ejerciciosDe(e);
  const saut = cartes[cleSautEs(e.id)]?.saut ?? 0;
  const parPalier = ([1, 2, 3] as PalierEs[]).map((p) => {
    const jours = new Set<string>();
    let nets = 0;
    const liste = exs.filter((x) => x.palier === p);
    for (const x of liste) {
      const n = [...(carteDe(cartes, x, 'ecrit')?.nets ?? []), ...(carteDe(cartes, x, 'oral')?.nets ?? [])];
      if (n.length) {
        nets++;
        n.forEach((j) => jours.add(j));
      }
    }
    return { nets, acquis: p <= saut || (nets >= Math.min(NETS_ES, liste.length) && jours.size >= 2) };
  });
  let acquis = 0;
  while (acquis < 3 && parPalier[acquis].acquis) acquis++;
  const ouverts: PalierEs[] = [1];
  if (saut >= 1 || parPalier[0].nets >= OUVRIR_ES) ouverts.push(2);
  if (saut >= 2 || parPalier[1].nets >= OUVRIR_ES) ouverts.push(3);
  return {
    acquis,
    ouverts,
    nets: { 1: parPalier[0].nets, 2: parPalier[1].nets, 3: parPalier[2].nets },
    vus: exs.filter((x) => vu(cartes, x)).length,
    total: exs.length,
    saut,
  };
}

export const commencee = (s: EtatEs) => s.vus > 0 || s.saut > 0;

export type ItemEs = { type: 'intro'; est: Estructura } | { type: 'ex'; ex: EjercicioEs; essai: 1 | 2 };

/** Les estructuras qui reçoivent du neuf : commencées et pas au bout, puis les suivantes. */
export function actives(cartes: Record<string, EtatCarte>, canal: Canal, n = 2): Estructura[] {
  const aDuNeuf = (e: Estructura) => {
    const s = etatEs(e, cartes);
    return ejerciciosDe(e).some((x) => s.ouverts.includes(x.palier) && x.palier > s.saut && !carteDe(cartes, x, canal));
  };
  const enCours = ESTRUCTURAS.filter((e) => commencee(etatEs(e, cartes)) && aDuNeuf(e));
  const neuves = ESTRUCTURAS.filter((e) => !commencee(etatEs(e, cartes)));
  return [...enCours, ...neuves].slice(0, n);
}

/** La lección : ce qui est dû, puis du neuf sur deux (ou trois) estructuras en alternance, puis des renforts. */
export function composerEs(
  cartes: Record<string, EtatCarte>,
  o: { maintenant: Date; canal: Canal; taille: number; nouveaux: number; focus?: string },
): ItemEs[] {
  const c = (x: EjercicioEs) => carteDe(cartes, x, o.canal);
  const dans = (x: EjercicioEs) => !o.focus || x.est.id === o.focus;
  const dues = [...EJERCICIOS.values()]
    .filter((x) => dans(x) && c(x) && estDue(c(x), o.maintenant))
    .sort((a, b) => c(a).fsrs.due.localeCompare(c(b).fsrs.due))
    .slice(0, o.taille);
  const place = Math.min(o.taille - dues.length, Math.max(0, o.nouveaux));
  const filesDe = (n: number) =>
    (o.focus ? ESTRUCTURAS.filter((e) => e.id === o.focus) : actives(cartes, o.canal, n)).map((e) => {
      const s = etatEs(e, cartes);
      return ejerciciosDe(e).filter((x) => s.ouverts.includes(x.palier) && x.palier > s.saut && !c(x));
    });
  let files = filesDe(2);
  if (!o.focus && files.reduce((n, f) => n + f.length, 0) < place) files = filesDe(3);
  const neufs: EjercicioEs[] = [];
  for (let tour = 0; neufs.length < place && files.some((f) => f.length); tour++)
    for (const f of files) if (f.length && neufs.length < place) neufs.push(f.shift()!);
  const pris = new Set([...dues, ...neufs].map((x) => x.id));
  const renforts = [...EJERCICIOS.values()]
    .filter((x) => dans(x) && !pris.has(x.id) && c(x) && etatEs(x.est, cartes).ouverts.includes(x.palier))
    .sort((a, b) => c(a).fsrs.due.localeCompare(c(b).fsrs.due) || hache(a.id) - hache(b.id))
    .slice(0, Math.max(0, o.taille - pris.size));
  const items: ItemEs[] = [];
  const presentees = new Set<string>();
  for (const x of [...dues, ...neufs, ...renforts]) {
    if (!presentees.has(x.est.id) && !commencee(etatEs(x.est, cartes))) items.push({ type: 'intro', est: x.est });
    presentees.add(x.est.id);
    items.push({ type: 'ex', ex: x, essai: 1 });
  }
  return items;
}

/* ——— Le jugement ——— */

const PRONOMS = /^(yo|tú|tu|él|el|ella|usted|nosotros|nosotras|vosotros|vosotras|ellos|ellas|ustedes)\s+/;

/** Minuscules, sans ponctuation ni espaces en trop. Les accents restent. */
export const nettoyer = (s: string) =>
  s
    .toLowerCase()
    .replace(/[¿?¡!.,;:«»"“”()…]/g, ' ')
    .replace(/['’]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export const sansAccents = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC');
const sansPronom = (s: string) => s.replace(PRONOMS, '');

export type VerdictEs = { resultat: 'juste' | 'faux'; attendu: string; remarque?: string };

/**
 * Juste si la réponse est l'une des réponses connues : sans la ponctuation, avec ou sans le
 * pronom sujet. Un accent oublié compte juste, avec une remarque. Au palier 1, la forme seule
 * ou la phrase entière ; à l'oral, la forme dite au milieu d'une phrase compte aussi.
 */
export function jugerEs(x: EjercicioEs, donne: string, oral = false): VerdictEs {
  const d = sansPronom(nettoyer(donne));
  const attendu = x.palier === 1 ? x.phrase!.replace('___', x.reponses[0]) : x.reponses[0];
  const candidats = x.reponses.flatMap((r) => (x.palier === 1 ? [r, x.phrase!.replace('___', r)] : [r])).map((r) => sansPronom(nettoyer(r)));
  if (candidats.includes(d)) return { resultat: 'juste', attendu };
  const mots = ` ${d} `;
  if (x.palier === 1 && oral && x.reponses.some((r) => mots.includes(` ${nettoyer(r)} `))) return { resultat: 'juste', attendu };
  const bon = candidats.find((c) => sansAccents(c) === sansAccents(d));
  if (bon)
    return {
      resultat: 'juste',
      attendu,
      remarque: `Attention aux accents : ${x.palier === 1 ? x.reponses[0] : attendu}.`,
    };
  return { resultat: 'faux', attendu };
}

/** Une estructura de la lección : son nom pour le programme. */
export const nomEs = (e: Estructura) => e.es;
