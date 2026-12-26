// 先生の言葉 Les phrases que Riho lui donne pendant le cours : il les répète une fois, puis elles
// se perdent. Ici elles reviennent dans la leçon, d'abord telles quelles, puis la même tournure
// avec une autre idée, jusqu'à sortir seules trois jours différents.
// Elles viennent du bilan d'un cours enregistré (cours.ts), ou d'un paquet préparé par Claude et
// ouvert par un lien : le contenu est dans l'adresse, après le #, donc il ne passe par aucun serveur
// et n'entre jamais dans ce dépôt public.

import { deflateSync, inflateSync } from 'fflate';
import type { CoursEnregistre } from './cours';
import { hache, type EtatCarte } from './srs';
import type { Donnees } from './stockage';
import { cleJour } from './temps';

export interface Phrase3 {
  ja: string;
  kana: string;
  fr: string;
  /** D'autres façons de la dire, comptées justes. */
  aussi?: string[];
}

export interface Redite extends Phrase3 {
  id: string;
  /** Le jour du cours (AAAA-MM-JJ). */
  le: string;
  /** La question de Riho à laquelle la phrase répond. */
  question?: { ja: string; fr: string };
  /** La même tournure, d'autres idées. */
  variantes: Phrase3[];
  /** Retirée par lui : ne revient plus, sur aucun appareil. */
  retiree?: boolean;
}

export interface Paquet {
  le: string;
  phrases: Omit<Redite, 'id' | 'le' | 'retiree'>[];
}

export const REDITES_MAX = 200;
const idDe = (le: string, ja: string) => `${le}.${hache(ja).toString(36)}`;

const texte = (x: unknown, max = 200): x is string => typeof x === 'string' && x.trim().length > 0 && x.length <= max;
const phrase3 = (x: any): x is Phrase3 => !!x && texte(x.ja) && texte(x.kana) && texte(x.fr, 300);
const propre = ({ ja, kana, fr, aussi }: Phrase3): Phrase3 => {
  const autres = (Array.isArray(aussi) ? aussi : []).filter((x) => texte(x)).slice(0, 6);
  return { ja, kana, fr, ...(autres.length ? { aussi: autres } : {}) };
};

/** Un paquet vérifié : ce qui n'a pas la bonne forme est laissé de côté. */
export function reditesDe(p: unknown): Redite[] {
  const { le, phrases } = (p ?? {}) as Paquet;
  if (!texte(le, 10) || !/^\d{4}-\d\d-\d\d$/.test(le) || !Array.isArray(phrases)) return [];
  return phrases
    .filter(phrase3)
    .slice(0, 60)
    .map((x) => ({
      id: idDe(le, x.ja),
      le,
      ...propre(x),
      ...(x.question && texte(x.question.ja) && texte(x.question.fr, 300) ? { question: { ja: x.question.ja, fr: x.question.fr } } : {}),
      variantes: (Array.isArray(x.variantes) ? x.variantes : []).filter(phrase3).slice(0, 3).map(propre),
    }));
}

// ——— Le lien ———

export function emballer(p: Paquet): string {
  const o = deflateSync(new TextEncoder().encode(JSON.stringify(p)), { level: 9 });
  return btoa(String.fromCharCode(...o))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/** Rend les phrases du lien, ou une liste vide s'il est abîmé. */
export function deballer(s: string): Redite[] {
  try {
    const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    return reditesDe(JSON.parse(new TextDecoder().decode(inflateSync(Uint8Array.from(b, (c) => c.charCodeAt(0))))));
  } catch {
    return [];
  }
}

// ——— Toutes les phrases ———

export function fusionnerRedites(a: Redite[], b: Redite[]): Redite[] {
  const m = new Map<string, Redite>();
  for (const r of [...a, ...b]) {
    const x = m.get(r.id);
    m.set(r.id, x ? { ...x, ...(x.retiree || r.retiree ? { retiree: true } : {}) } : r);
  }
  return [...m.values()].sort((x, y) => x.le.localeCompare(y.le)).slice(-REDITES_MAX);
}

/** Celles d'un cours enregistré dans Keiko : son bilan les relève. */
const duCours = (c: CoursEnregistre): Redite[] =>
  reditesDe({
    le: cleJour(new Date(c.le)),
    phrases: (c.bilan?.riho ?? []).map((x) => ({ ...x, question: x.question?.ja ? x.question : undefined })),
  });

export const toutesRedites = (d: Pick<Donnees, 'redites' | 'cours'>): Redite[] =>
  fusionnerRedites(d.redites ?? [], (d.cours ?? []).flatMap(duCours)).filter((r) => !r.retiree);

// ——— La série du jour ———

export const cleRedite = (id: string) => `redite:${id}`;
export const JOURS_REDITE = 3;
export const TAILLE_REDITES = 7;
/** Des phrases jamais redites, par leçon. */
export const NEUVES_PAR_LECON = 3;
export const DELAI_REDITE = 4000;
/** Combien de jours attendre après 0, 1, 2 et 3 jours réussis (la dernière : une vérification). */
const ATTENTE = [1, 1, 2, 14];

const joursDepuis = (c: EtatCarte, maintenant: Date) =>
  Math.round((Date.parse(`${cleJour(maintenant)}T12:00:00Z`) - Date.parse(`${cleJour(new Date(c.fsrs.last_review!))}T12:00:00Z`)) / 86400_000);

const nets = (c?: EtatCarte) => Math.min(JOURS_REDITE, c?.nets?.length ?? 0);

/** Elle vient seule : trois jours réussis, et pas ratée depuis. */
export const vientSeule = (c?: EtatCarte) => nets(c) >= JOURS_REDITE && c?.dernier !== 'faux';

function due(c: EtatCarte, maintenant: Date) {
  if (!c.fsrs?.last_review) return true;
  return joursDepuis(c, maintenant) >= (c.dernier === 'faux' ? 1 : ATTENTE[nets(c)]);
}

/** Celles à redire aujourd'hui : les commencées d'abord (la moins solide en tête), puis trois neuves du cours le plus récent. */
export function serieRedites(d: Pick<Donnees, 'redites' | 'cours' | 'cartes'>, maintenant: Date): Redite[] {
  const toutes = toutesRedites(d);
  const c = (r: Redite) => d.cartes[cleRedite(r.id)];
  const neuves = toutes
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => !c(r))
    .sort((a, b) => b.r.le.localeCompare(a.r.le) || a.i - b.i)
    .map(({ r }) => r)
    .slice(0, NEUVES_PAR_LECON);
  const dues = toutes
    .filter((r) => c(r) && due(c(r), maintenant))
    .sort((a, b) => nets(c(a)) - nets(c(b)) || (c(a).fsrs.last_review ?? '').localeCompare(c(b).fsrs.last_review ?? ''));
  // Une place reste toujours au neuf, sinon les dernières phrases du cours n'arrivent jamais.
  const place = TAILLE_REDITES - Math.min(1, neuves.length);
  const reprises = dues.slice(0, place);
  return [...reprises, ...neuves.slice(0, TAILLE_REDITES - reprises.length)];
}

/** Ce qu'on demande : la phrase de Riho tant qu'elle n'est pas sue, puis la même tournure avec une autre idée. */
export function demandeDe(r: Redite, c: EtatCarte | undefined): Phrase3 & { variante: boolean } {
  const n = nets(c);
  const v = n >= 1 ? r.variantes[(n - 1) % Math.max(1, r.variantes.length)] : undefined;
  return v ? { ...v, variante: true } : { ja: r.ja, kana: r.kana, fr: r.fr, variante: false, ...(r.aussi ? { aussi: r.aussi } : {}) };
}

export interface ResultatRedite {
  id: string;
  juste: boolean;
  temps: number | null;
  /** Vue pour la première fois aujourd'hui : la réussir juste après l'avoir lue ne compte pas. */
  neuve: boolean;
}

export function noterRedites(cartes: Record<string, EtatCarte>, rs: ResultatRedite[], maintenant: Date): Record<string, EtatCarte> {
  const jour = cleJour(maintenant);
  const res: Record<string, EtatCarte> = {};
  for (const r of rs) {
    const k = cleRedite(r.id);
    const avant = cartes[k];
    const net = r.juste && !r.neuve && r.temps != null && r.temps < DELAI_REDITE;
    const js = net ? [...new Set([...(avant?.nets ?? []), jour])].sort() : avant?.nets;
    res[k] = {
      ...avant,
      fsrs: { ...(avant?.fsrs ?? {}), last_review: maintenant.toISOString(), reps: (avant?.fsrs?.reps ?? 0) + 1 } as EtatCarte['fsrs'],
      dernier: r.juste ? 'juste' : 'faux',
      ...(js?.length ? { nets: js } : {}),
    };
  }
  return res;
}
