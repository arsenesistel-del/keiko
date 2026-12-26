// 決まり La règle du jour : il reconnaît ces règles en lisant, mais ne les a jamais apprises, et
// y va au feeling en parlant. Une par jour, au début de la leçon : la comprendre, la vérifier du
// doigt, la dire, puis s'en servir pour une phrase vraie. Les jours suivants, deux questions par
// règle, jusqu'à ce qu'elle sorte juste et vite trois jours différents.

import type { Exercice } from './kata/moteur';
import type { Kata } from './kata/catalogue';
import { jugerDit, jugerDitSouple, type Reponse } from './kata/juge';
import { deplier } from './kihon';
import { COURS_REGLES, type CoursRegle, type Dire } from './regles-cours';
import { hache, type EtatCarte } from './srs';
import type { Donnees } from './stockage';
import { cleJour } from './temps';

export const COURS_REGLE = new Map(COURS_REGLES.map((r) => [r.id, r]));
export const cleRegleCours = (id: string) => `regle:${id}`;

/** Questions à voix haute le jour où on apprend la règle, et rappels des règles d'avant. */
export const DIRE_PAR_REGLE = 8;
const RAPPEL_PAR_REGLE = 2;
/** Règles rappelées : deux quand il y en a une neuve à apprendre, trois sinon. */
const RAPPELS_AVEC_NEUVE = 2;
const RAPPELS_SEULS = 3;
/** Une règle tient après trois jours de rappel réussis. */
export const JOURS_REGLE = 3;
/** Commencer à parler sous ce délai : quatre secondes, on part du français ou d'un verbe à transformer. */
export const DELAI_REGLE = 4000;

export interface ItemRegle {
  /** La règle à apprendre aujourd'hui ; absente, il n'y a que des rappels. */
  id?: string;
  /** Les questions de rappel : « nai.3 ». */
  rappel: string[];
}

const vueLe = (c?: EtatCarte) => (c?.fsrs?.last_review ? cleJour(new Date(c.fsrs.last_review)) : '');

/** Les questions d'une règle, à tour de rôle d'un passage à l'autre. */
const tourner = (r: CoursRegle, debut: number, n: number) =>
  Array.from({ length: Math.min(n, r.dire.length) }, (_, i) => `${r.id}.${(debut + i) % r.dire.length}`);

/**
 * Ce que la leçon du jour prend : la première règle jamais apprise (une par jour, quel que soit le
 * nombre de jours sautés), et le rappel de celles qui ne tiennent pas encore, la plus ancienne d'abord.
 */
export function regleDuJour(d: Pick<Donnees, 'cartes'>, maintenant: Date): ItemRegle | null {
  const jour = cleJour(maintenant);
  const etat = (r: CoursRegle) => d.cartes[cleRegleCours(r.id)];
  // Une règle vient d'être apprise aujourd'hui : la suite est pour demain.
  if (COURS_REGLES.some((r) => vueLe(etat(r)) === jour)) return null;
  const neuve = COURS_REGLES.find((r) => !etat(r));
  const aRevoir = COURS_REGLES.filter((r) => etat(r) && (etat(r)!.nets?.length ?? 0) < JOURS_REGLE).sort(
    (a, b) => vueLe(etat(a)).localeCompare(vueLe(etat(b))) || (hache(a.id + jour) >>> 1) - (hache(b.id + jour) >>> 1),
  );
  const rappel = aRevoir
    .slice(0, neuve ? RAPPELS_AVEC_NEUVE : RAPPELS_SEULS)
    .flatMap((r) => tourner(r, DIRE_PAR_REGLE + ((etat(r)!.fsrs?.reps ?? 1) - 1) * RAPPEL_PAR_REGLE, RAPPEL_PAR_REGLE));
  if (!neuve && !rappel.length) return null;
  // Entremêlées, pour qu'il faille choisir la règle avant de l'appliquer.
  const mele = rappel.filter((_, i) => i % 2 === 0).concat(rappel.filter((_, i) => i % 2 === 1));
  return { ...(neuve ? { id: neuve.id } : {}), rappel: mele };
}

/** Les huit questions du jour où on apprend la règle. */
export const questionsNeuves = (r: CoursRegle) => tourner(r, 0, DIRE_PAR_REGLE);

const CHIFFRES: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
/** 二十六日 → 26日 : le micro écrit les nombres comme il veut. */
export const enChiffres = (s: string) =>
  s.replace(/[一二三四五六七八九十]+/g, (m) => {
    const p = /^([二三四五六七八九])?(十)?([一二三四五六七八九])?$/.exec(m);
    if (!p || (p[1] && !p[2] && p[3])) return m;
    if (!p[2]) return String(CHIFFRES[p[1] ?? p[3]]);
    return String((p[1] ? CHIFFRES[p[1]] : 1) * 10 + (p[3] ? CHIFFRES[p[3]] : 0));
  });

/** Les réponses d'une question, avec les nombres en chiffres et les trois façons d'écrire か月. */
export function reponsesDe(rep: string): Reponse[] {
  const res = new Map<string, Reponse>();
  for (const r of deplier(rep))
    for (const ja of [r.ja, enChiffres(r.ja)])
      for (const x of ja.includes('か月') ? [ja, ja.replace('か月', 'ヶ月'), ja.replace('か月', 'ヵ月')] : [ja])
        if (!res.has(x)) res.set(x, { ja: x, kana: r.kana });
  return [...res.values()];
}

export interface QuestionRegle extends Dire {
  cle: string;
  regleId: string;
  /** Un verbe japonais à transformer (sinon, du français ou un chiffre). */
  enJaponais: boolean;
  reponses: Reponse[];
}

export function questionRegle(cle: string): QuestionRegle | null {
  const [id, n] = cle.split('.');
  const q = COURS_REGLE.get(id)?.dire[Number(n)];
  return q ? { ...q, cle, regleId: id, enJaponais: /[ぁ-ゖ]/.test(q.grand), reponses: reponsesDe(q.rep) } : null;
}

/**
 * Juste dès que ce qui a été dit finit par la réponse. `souple` : à la fin seulement, quand il
 * demande la réponse, un う ou un い parasite ne casse pas le verdict.
 */
export function jugerReponses(reponses: Reponse[], dits: string[], lire?: (s: string) => string, souple = false): { juste: boolean; note?: string } {
  const cands = dits.filter((x) => x.trim());
  if (!cands.length) return { juste: false };
  if (jugerDit(cands, reponses, 3, lire)) return { juste: true };
  const note = souple && lire ? jugerDitSouple(cands, reponses, 3, lire) : null;
  return note ? { juste: true, note } : { juste: false };
}

export interface ResultatRegle {
  cle: string;
  juste: boolean;
  dit: string;
  /** Temps avant le premier mot (ms). */
  temps: number | null;
}

const vite = (r: ResultatRegle) => r.juste && r.temps != null && r.temps < DELAI_REGLE;

/**
 * Ce que l'item change. Le jour où on l'apprend, la règle est seulement ouverte : on vient de la
 * lire, réussir ne prouve rien. Ensuite, un jour compte si tout est juste, et parti vite au moins une fois.
 */
export function noterRegles(cartes: Record<string, EtatCarte>, it: ItemRegle, rs: ResultatRegle[], maintenant: Date): Record<string, EtatCarte> {
  const res: Record<string, EtatCarte> = {};
  const jour = cleJour(maintenant);
  const rappels = new Set(it.rappel.map((c) => c.split('.')[0]));
  for (const id of new Set([...rappels, ...(it.id ? [it.id] : [])])) {
    const vus = rs.filter((r) => r.cle.split('.')[0] === id);
    // Un rappel dont rien n'a été fait reste dû ; la règle apprise, elle, est ouverte.
    if (!vus.length && id !== it.id) continue;
    const avant = cartes[cleRegleCours(id)];
    const justes = vus.filter((r) => r.juste).length;
    const net = id !== it.id && justes === vus.length && vus.some(vite);
    const nets = net ? [...new Set([...(avant?.nets ?? []), jour])].sort() : avant?.nets;
    res[cleRegleCours(id)] = {
      ...avant,
      fsrs: { ...(avant?.fsrs ?? {}), last_review: maintenant.toISOString(), reps: (avant?.fsrs?.reps ?? 0) + 1 } as EtatCarte['fsrs'],
      dernier: justes === vus.length ? 'juste' : 'faux',
      ...(nets?.length ? { nets } : {}),
    };
  }
  return res;
}

/** Où il en est : pour la page du retour. */
export const etatCours = (cartes: Record<string, EtatCarte>) =>
  COURS_REGLES.map((r) => {
    const c = cartes[cleRegleCours(r.id)];
    const jours = Math.min(JOURS_REGLE, c?.nets?.length ?? 0);
    return { regle: r, jours, etat: !c ? ('neuve' as const) : jours >= JOURS_REGLE ? ('tenue' as const) : ('travail' as const) };
  });

/** Sa propre phrase, telle que l'IA la juge : la règle est imposée, le contenu est libre. */
export function exerciceToi(r: CoursRegle, n: number): Exercice {
  const t = r.toi[n];
  const kata: Kata = {
    id: 'regle',
    ja: r.ja,
    famille: 'nuancer',
    sens: r.juge.sens,
    jointures: r.juge.jointures,
    exemple: t.exemple,
    cherche: [],
    p1: [],
    p2: [],
    etiquette: `決まり ${r.nom}`,
  };
  const consigne = t.consigne.replace(/\[[^\]]*\]/g, '');
  return {
    id: `regle.${r.id}.toi.${n}`,
    kata,
    palier: 3,
    fr: `${consigne} (phrase sur sa propre vie : le contenu est libre, ne juge que le japonais)`,
    reponses: [{ ja: t.exemple[0] }],
  };
}
