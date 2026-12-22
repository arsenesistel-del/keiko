// La progression visible : le rang (級 puis 段), gagné par la force (力) que donnent les paliers
// acquis. Rien ne redescend : le 力 ne vient que de ce qui est acquis pour de bon.
//
// - Chaque palier acquis d'un kata donne son numéro en 力 (Remettre 1, Transformer 2,
//   Construire 3, Répondre 4, Placer 5).
// - Un palier acquis aussi à l'oral seul (au micro) compte double : l'oral passe avant l'écrit.
// - Le kit Japon : 1 力 pour deux phrases de voyage réussies.
// Les premiers rangs viennent vite (les béquilles du début), les suivants demandent plus.

import { CATALOGUE, type Kata } from './kata/catalogue';
import { KATA_KIT } from './japon/kit';
import {
  cleExercice,
  etatKata,
  exercicesDuKata,
  NETS_POUR_ACQUERIR,
  NETS_POUR_OUVRIR,
  PALIERS,
  type EtatKata,
  type Exercice,
  type PalierEx,
} from './kata/moteur';
import type { Canal, EtatCarte } from './srs';

export interface Rang {
  /** Rang 0 (十級) à 19 (十段). */
  n: number;
  ja: string;
  /** Lecture, pour l'affichage. */
  lu: string;
  /** 力 qu'il faut pour l'atteindre. */
  seuil: number;
}

const KYU = ['十級', '九級', '八級', '七級', '六級', '五級', '四級', '三級', '二級', '一級'];
const DAN = ['初段', '二段', '三段', '四段', '五段', '六段', '七段', '八段', '九段', '十段'];
const LU_KYU = ['jukkyū', 'kyūkyū', 'hachikyū', 'nanakyū', 'rokkyū', 'gokyū', 'yonkyū', 'sankyū', 'nikyū', 'ikkyū'];
const LU_DAN = ['shodan', 'nidan', 'sandan', 'yondan', 'godan', 'rokudan', 'nanadan', 'hachidan', 'kudan', 'jūdan'];
const SEUILS = [0, 4, 10, 18, 30, 45, 65, 90, 120, 160, 210, 280, 370, 480, 620, 800, 1000, 1250, 1550, 1900];

export const RANGS: Rang[] = SEUILS.map((seuil, n) => ({
  n,
  seuil,
  ja: n < 10 ? KYU[n] : DAN[n - 10],
  lu: n < 10 ? LU_KYU[n] : LU_DAN[n - 10],
}));

/** Le rang atteint avec ce 力. */
export const rangDe = (force: number): Rang => [...RANGS].reverse().find((r) => force >= r.seuil)!;
export const rangSuivant = (r: Rang): Rang | null => RANGS[r.n + 1] ?? null;

/** Avancement vers le rang suivant, de 0 à 1. */
export function versSuivant(force: number) {
  const r = rangDe(force);
  const s = rangSuivant(r);
  if (!s) return { rang: r, suivant: null, part: 1, manque: 0 };
  return { rang: r, suivant: s, part: (force - r.seuil) / (s.seuil - r.seuil), manque: s.seuil - force };
}

/** Le palier est-il acquis avec un seul canal ? (mêmes règles que le moteur : 4 réussites nettes sur 2 jours) */
function acquisSur(exs: Exercice[], cartes: Record<string, EtatCarte>, canal: Canal): boolean {
  if (!exs.length) return false;
  const jours = new Set<string>();
  let nets = 0;
  for (const e of exs) {
    const n = cartes[cleExercice(e.id, canal)]?.nets ?? [];
    if (n.length) {
      nets++;
      n.forEach((j) => jours.add(j));
    }
  }
  return nets >= Math.min(NETS_POUR_ACQUERIR, exs.length) && jours.size >= 2;
}

export interface ForceKata {
  kata: Kata;
  etat: EtatKata;
  force: number;
  /** Paliers acquis aussi à l'oral seul. */
  oraux: number;
}

/** Le 力 d'un kata : la somme des paliers acquis, doublés à l'oral. */
export function forceKata(k: Kata, cartes: Record<string, EtatCarte>, etat = etatKata(k, cartes)): ForceKata {
  const exs = exercicesDuKata(k);
  let force = 0;
  let oraux = 0;
  // Le palier le plus haut acquis à l'oral entraîne ceux d'en dessous : dire toute la phrase, c'est aussi savoir remettre le mot.
  const plafondOral = ([4, 3, 2, 1] as PalierEx[]).find(
    (p) =>
      p <= etat.acquis &&
      acquisSur(
        exs.filter((e) => e.palier === p),
        cartes,
        'oral',
      ),
  );
  for (let p = 1; p <= etat.acquis; p++) {
    // Le palier 5 se gagne en conversation, à voix haute ou non : il compte double d'office.
    const oral = p === 5 || p <= (plafondOral ?? 0);
    force += p * (oral ? 2 : 1);
    if (oral) oraux++;
  }
  return { kata: k, etat, force, oraux };
}

export interface Bilan {
  force: number;
  /** Ce qui vient de l'oral (les doublements). */
  forceOrale: number;
  kit: number;
  paliers: number;
  paliersOraux: number;
  /** Kata commencés, et kata dont les quatre premiers paliers sont acquis. */
  commences: number;
  maitrises: number;
  /** Kata sortis tout seuls en 組手 (自) : 3 de 力 chacun. */
  spontanes: number;
  /** Béquilles tombées : paliers où l'aide n'est plus montrée. */
  bequillesTombees: number;
  parKata: ForceKata[];
}

/** Tout le 力, avec le détail de ce qui le compose. */
export function bilanForce(cartes: Record<string, EtatCarte>): Bilan {
  const parKata = CATALOGUE.map((k) => forceKata(k, cartes));
  let forceOrale = 0;
  let paliers = 0;
  let paliersOraux = 0;
  let bequillesTombees = 0;
  for (const f of parKata) {
    paliers += f.etat.acquis;
    paliersOraux += f.oraux;
    for (const p of [1, 2, 3, 4] as PalierEx[]) if (f.etat.nets[p] >= NETS_POUR_OUVRIR) bequillesTombees++;
  }
  // Ce que l'oral a ajouté : la force moins ce qu'elle serait sans doublement.
  for (const f of parKata) {
    let simple = 0;
    for (let p = 1; p <= f.etat.acquis; p++) simple += p;
    forceOrale += f.force - simple;
  }
  // 自 : une structure sortie toute seule en conversation, le vrai but d'un kata.
  const spontanes = CATALOGUE.filter((k) => !k.kit && (cartes[`spontane:${k.id}`]?.nets?.length ?? 0) > 0).length;
  const kit = KATA_KIT.reduce((n, k) => n + Math.floor(etatKata(k, cartes).nets[3] / 2), 0);
  return {
    force: parKata.reduce((n, f) => n + f.force, 0) + kit + spontanes * BONUS_SPONTANE,
    spontanes,
    forceOrale,
    kit,
    paliers,
    paliersOraux,
    commences: parKata.filter((f) => f.etat.vus > 0 || f.etat.saut > 0).length,
    maitrises: parKata.filter((f) => f.etat.acquis >= 4).length,
    bequillesTombees,
    parKata,
  };
}

/** Le 力 d'un kata sorti tout seul. */
export const BONUS_SPONTANE = 3;

export const force = (cartes: Record<string, EtatCarte>) => bilanForce(cartes).force;

/** Le nom d'un palier, pour les phrases (« Construire »). */
export const nomPalier = (p: number) => PALIERS[p - 1]?.nom ?? '';

/**
 * L'étape du compagnon : il change de forme tous les deux ou trois rangs.
 * 0 : l'étincelle (十級, 九級) … 7 : la forme ultime (八段 et plus).
 */
export const ETAPES = [0, 2, 4, 7, 10, 12, 14, 17];
export const etapeDe = (r: Rang) => ETAPES.filter((s) => r.n >= s).length - 1;
