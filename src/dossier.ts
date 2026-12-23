// 準備 Le dossier de cours : quand l'article de Riho mérite mieux que la préparation automatique,
// on l'écrit à la main. Cinq étapes à l'oral : les mots et les questions du texte, ses tournures,
// les idées compliquées coupées en morceaux (là où l'on passe au français), la conversation avec
// ses relances, puis la répétition. Le texte de l'article vient toujours du serveur : le dépôt est
// public, on ne l'y recopie pas. L'avancée vit dans le suivi de l'article, donc se synchronise.

import type { Article } from './ia';
import type { Exercice } from './kata/moteur';
import { lireReponses } from './kata/juge';
import { OMISOKA } from './dossiers/omisoka';
import { nouveauSuivi, type SuiviArticle } from './riho';
import { cleJour } from './temps';

/** Une petite phrase à dire. `appui` : les mots qui aident, au format « 日本語（よみ）: sens ». */
export interface ADire {
  fr: string;
  /** « 日本語|にほんご / … », la première est le modèle. */
  rep: string;
  appui?: string[];
}
export interface CarteDire extends ADire {
  t: 'dire';
  id: string;
  note?: string;
  /** La tournure demandée : sans elle, la réponse ne compte pas. */
  forme?: string;
}
export interface CarteRegle {
  t: 'regle';
  id: string;
  forme: string;
  nom: string;
  dit: string;
  /** [faux, juste] ; avec `deuxSens`, deux phrases justes à ne pas confondre. */
  piege: [string, string];
  deuxSens?: boolean;
}
export interface CarteIdee {
  t: 'idee';
  id: string;
  /** L'idée comme elle vient en français, trop longue. */
  fr: string;
  morceaux: ADire[];
  /** Les morceaux enchaînés. */
  tout: string;
  /** Ce qui les relie. */
  lien: string;
}
export type Tour = Required<Article['questions'][number]>;
export interface CarteQuestion {
  t: 'question';
  id: string;
  /** La question, puis ses relances. */
  tours: Tour[];
}
export type Carte = CarteDire | CarteRegle | CarteIdee | CarteQuestion;

export interface Etape {
  id: string;
  ja: string;
  nom: string;
  dit: string;
  minutes: number;
  cartes: Carte[];
  /** Ce qui prolonge l'étape : lire l'article à voix haute, le raconter, ou la Riho virtuelle. */
  suite?: 'lire' | 'raconter' | 'riho';
}

export interface Dossier {
  id: string;
  url: string;
  /** Mots qui reconnaissent l'article dans un texte collé. */
  signes: string[];
  titre: string;
  titre_fr: string;
  /** Premier jour où il s'affiche, et jour du cours (AAAA-MM-JJ). */
  debut: string;
  cours: string;
  resume_fr: string;
  vocabulaire: Article['vocabulaire'];
  structures: Article['structures'];
  phrases: Article['phrases_cles'];
  trame: NonNullable<Article['trame']>;
  /** Pistes pour la Riho virtuelle, et son mot de la fin. */
  riho: string[];
  fin?: string;
  etapes: Etape[];
}

/** Ce qu'il a fait du dossier, dans le suivi de l'article. */
export interface AvanceeDossier {
  /** Étape finie : la date. */
  faites: Record<string, string>;
  /** Cartes ratées (`su: false`), à reprendre au début de l'étape suivante. */
  cartes: Record<string, { le: string; su: boolean }>;
  /** Ses réponses rendues naturelles, pour la feuille de poche : « carte.tour ». */
  reponses: Record<string, { le: string; ja: string }>;
}

export const DOSSIERS: Dossier[] = [OMISOKA];

const chemin = (u: string) =>
  u
    .replace(/^https?:\/\/(www\.)?/, '')
    .replace(/[?#].*$/, '')
    .replace(/\/+$/, '');

/** Le dossier écrit pour cet article, s'il y en a un (par son lien, ou par son texte s'il a été collé). */
export function dossierDe(a: Pick<Article, 'url' | 'titre' | 'paragraphes'> | undefined): Dossier | undefined {
  if (!a) return undefined;
  const texte = a.paragraphes.join('');
  return DOSSIERS.find((d) => (a.url ? chemin(a.url) === chemin(d.url) : d.signes.every((s) => texte.includes(s))));
}

/** Ses questions, dans l'ordre du cours. */
const questionsDe = (d: Dossier): Tour[] => d.etapes.flatMap((e) => e.cartes.flatMap((c) => (c.t === 'question' ? c.tours : [])));

/** L'article tel que le dossier le connaît, avec le texte s'il est arrivé. */
export function articleDuDossier(d: Dossier, paragraphes: string[] = []): Article {
  return {
    titre: d.titre,
    url: d.url,
    paragraphes,
    resume_fr: d.resume_fr,
    vocabulaire: d.vocabulaire,
    phrases_cles: d.phrases,
    structures: d.structures,
    questions: questionsDe(d),
    trame: d.trame,
  };
}

/** Un article préparé par le serveur : le dossier écrit à la main remplace tout, sauf le texte. */
export function enrichir(a: Article): Article {
  const d = dossierDe(a);
  return d ? articleDuDossier(d, a.paragraphes) : a;
}

const jourSuivant = (jour: string) => {
  const d = new Date(`${jour}T12:00:00`);
  d.setDate(d.getDate() + 1);
  return cleJour(d);
};

/** Le dossier de la semaine : de son arrivée au lendemain du cours. */
export const dossierDuMoment = (m: Date): Dossier | undefined => {
  const j = cleJour(m);
  return DOSSIERS.find((d) => j >= d.debut && j <= jourSuivant(d.cours));
};

/** Jours avant le cours (0 : aujourd'hui, négatif : passé). */
export const joursAvant = (d: Dossier, m: Date) =>
  Math.round((new Date(`${d.cours}T12:00:00`).getTime() - new Date(`${cleJour(m)}T12:00:00`).getTime()) / 86400_000);

/** Pose le dossier de la semaine parmi les articles, une seule fois. Rend la liste telle quelle s'il y est. */
export function poserDossier(riho: SuiviArticle[], m: Date): SuiviArticle[] {
  const d = dossierDuMoment(m);
  if (!d || riho.some((s) => dossierDe(s.article) === d)) return riho;
  return [...riho, { ...nouveauSuivi(articleDuDossier(d)), ajoute: m.toISOString() }];
}

export const suiviDuDossier = (riho: SuiviArticle[], d: Dossier) => riho.find((s) => dossierDe(s.article) === d);

export const avanceeVide = (): AvanceeDossier => ({ faites: {}, cartes: {}, reponses: {} });

/** Fusion de deux avancées : la plus récente l'emporte, carte par carte. */
export function fusionnerAvancee(a: AvanceeDossier | undefined, b: AvanceeDossier | undefined): AvanceeDossier | undefined {
  if (!a || !b) return a ?? b;
  const recent = <T extends { le: string }>(x: Record<string, T>, y: Record<string, T>) => {
    const r = { ...x };
    for (const [k, v] of Object.entries(y)) if (!r[k] || r[k].le < v.le) r[k] = v;
    return r;
  };
  const faites = { ...a.faites };
  for (const [k, v] of Object.entries(b.faites)) if (!faites[k] || faites[k] < v) faites[k] = v;
  return { faites, cartes: recent(a.cartes, b.cartes), reponses: recent(a.reponses, b.reponses) };
}

/** L'étape à faire maintenant ; rien quand tout est fait. */
export const prochaineEtape = (d: Dossier, a: AvanceeDossier | undefined) => d.etapes.find((e) => !a?.faites[e.id]);

/** L'article a été lu en entier : la première chose à faire, avant les étapes (et sans compter comme l'une d'elles). */
export const articleLu = (a: AvanceeDossier | undefined) => !!a?.faites.lecture;

export const REPRISES_MAX = 4;

const toutes = (d: Dossier) => d.etapes.flatMap((e) => e.cartes);
export const carteDe = (d: Dossier, id: string) => toutes(d).find((c) => c.id === id);

/** Les cartes d'une étape : d'abord les phrases ratées aux étapes d'avant, puis les siennes. */
export function composerEtape(d: Dossier, e: Etape, a: AvanceeDossier | undefined): string[] {
  const siennes = new Set(e.cartes.map((c) => c.id));
  const reprises = toutes(d)
    .filter((c) => c.t === 'dire' && !siennes.has(c.id) && a?.cartes[c.id]?.su === false)
    .slice(0, REPRISES_MAX)
    .map((c) => c.id);
  return [...reprises, ...siennes];
}

/** Une phrase à dire, comme un exercice : pour le jugement par l'IA. Sans tournure imposée, toute phrase juste compte. */
export function exerciceDe(d: Dossier, id: string, p: ADire & { forme?: string }): Exercice {
  return {
    id: `dossier.${d.id}.${id}`,
    kata: {
      id: 'riho',
      ja: p.forme ?? '読',
      famille: 'rapporter',
      sens: d.structures.find((s) => p.forme && s.forme.includes(p.forme))?.sens ?? 'Phrase pour le cours de conversation',
      jointures: [],
      exemple: ['', ''],
      cherche: [],
      p1: [],
      p2: [],
    },
    palier: 3,
    fr: p.fr,
    reponses: lireReponses(p.rep),
  };
}

export const modele = (p: ADire) => lireReponses(p.rep)[0].ja;

/** « 迎える（むかえる）: accueillir » → ses trois morceaux. */
export function lireAppui(s: string): { ja: string; kana?: string; fr?: string } {
  const m = s.match(/^([^（:]+)(?:（([^）]+)）)?\s*(.*)$/);
  if (!m) return { ja: s };
  return { ja: m[1].trim(), kana: m[2], fr: m[3].replace(/^:\s*/, '') || undefined };
}

/** Ce que la Riho virtuelle doit savoir en plus : les pistes à suivre. */
export const pistesRiho = (d: Dossier) => `Pistes de questions, une par étape : ${d.riho.join(' ; ')}.`;
