// La Saga en relais : il colle l'épisode du jour (exporté par son projet Saga, en-tête
// « Saga 5 · Épisode 9 · titre · date », texte brut, puis parfois les mots et tournures
// nouveaux). L'IA en tire les tournures, cinq phrases à construire et trois questions, qui
// entrent dans le 稽古 du jour comme exercices des paliers 3 et 4. DESIGN.md, section 12.
// Le texte reste sur l'appareil et dans la copie commune du serveur, jamais dans le dépôt.

import { aligner, normaliser } from './kana';
import { CATALOGUE, type Kata } from './kata/catalogue';
import type { Reponse } from './kata/juge';
import type { Exercice } from './kata/moteur';

export interface AnalyseSaga {
  tournures: { forme: string; sens: string; exemple: string }[];
  phrases: { fr: string; ja: string; kana: string; forme: string }[];
  questions: { ja: string; fr: string; consigne: string; reponse: string; kana: string }[];
  mots: { mot: string; lecture: string; sens: string; phrase: string }[];
}

export interface EpisodeSaga {
  /** « s5e9 », ou « texte:<début> » sans en-tête. */
  cle: string;
  ajoute: string;
  saga?: number;
  numero?: number;
  titre: string;
  date?: string;
  /** Le texte de l'épisode, sans l'en-tête ni les listes de fin. */
  texte: string;
  /** Les lignes des listes de fin (mots et tournures nouveaux), telles quelles. */
  nouveautes: string[];
  analyse?: AnalyseSaga;
}

export const EPISODES_MAX = 10;

const NOMBRE = /(\d+)/;
const FIN_DE_TEXTE = /^\s*[#*\-–—=]*\s*(mots?|vocabulaire|tournures?|structures?|grammaire|nouveaux|nouveautés|語彙|文法|単語)\b/i;

const DATE_JA = /^[〇一二三四五六七八九十\d０-９年月日火水木金土曜、,（）()\s]+$/;
/** Sans en-tête, le titre est le début du texte, passé la date (« 十二月二十一日、月曜日。 » ne dit rien). */
export function titreDuTexte(corps: string): string {
  const phrases = corps.split(/[。\n]/).map((s) => s.trim()).filter(Boolean);
  const p = [...(phrases.find((s) => !DATE_JA.test(s)) ?? phrases[0] ?? '')];
  return p.length > 12 ? `${p.slice(0, 11).join('')}…` : p.join('');
}
/** Le titre à montrer : les épisodes collés avant le 22/12 avaient parfois la date pour titre. */
export const titreEpisode = (e: Pick<EpisodeSaga, 'titre' | 'texte'>) =>
  e.titre && !DATE_JA.test(e.titre.replace(/。.*/, '')) ? e.titre : titreDuTexte(e.texte);

/** Lit ce qu'il a collé : l'en-tête, le texte, et les listes de fin. */
export function lireEpisode(brut: string): Omit<EpisodeSaga, 'ajoute' | 'analyse'> | null {
  const lignes = brut.replace(/\r/g, '').split('\n');
  while (lignes.length && !lignes[0].trim()) lignes.shift();
  if (!lignes.length) return null;

  let saga: number | undefined;
  let numero: number | undefined;
  let titre = '';
  let date: string | undefined;
  const tete = lignes[0];
  if (/saga/i.test(tete) && /([ée]pisode|ép\.?|ep\.?)\s*\d+/i.test(tete)) {
    lignes.shift();
    for (const part of tete.split(/\s*[·・|｜•]\s*|\s+[-–—]\s+/).map((s) => s.trim()).filter(Boolean)) {
      if (/^saga\b/i.test(part)) saga = Number(part.match(NOMBRE)?.[1]) || undefined;
      else if (/^([ée]pisode|ép\.?|ep\.?)\s*\d+/i.test(part)) numero = Number(part.match(NOMBRE)?.[1]) || undefined;
      else if (!titre && !/^\d{1,2}[\s/.-]|^\d{4}-|décembre|janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre/i.test(part)) titre = part;
      else if (!date) date = part;
    }
  }

  const fin = lignes.findIndex((l) => FIN_DE_TEXTE.test(l));
  const corps = (fin >= 0 ? lignes.slice(0, fin) : lignes).join('\n').trim();
  const nouveautes = fin >= 0 ? lignes.slice(fin).map((l) => l.trim()).filter(Boolean) : [];
  if (!/[぀-ヿ㐀-鿿]/.test(corps) || corps.length < 20) return null;
  const debut = corps.replace(/\s+/g, '').slice(0, 24);
  return {
    cle: saga && numero ? `s${saga}e${numero}` : `texte:${debut}`,
    saga,
    numero,
    titre: titre || titreDuTexte(corps),
    date,
    texte: corps.slice(0, 20000),
    nouveautes: nouveautes.slice(0, 80),
  };
}

/** « Saga 5 · Épisode 9 · 冬至 » */
export const nomEpisode = (e: Pick<EpisodeSaga, 'saga' | 'numero' | 'titre' | 'texte'>) =>
  [e.saga && `Saga ${e.saga}`, e.numero && `Épisode ${e.numero}`, titreEpisode(e)].filter(Boolean).join(' · ');

/** L'épisode en cours : le dernier ajouté. */
export const episodeCourant = (s: EpisodeSaga[]) => [...s].sort((a, b) => b.ajoute.localeCompare(a.ajoute))[0];

/** Les kata du catalogue qui apparaissent dans le texte, les plus présents d'abord. */
export function kataDuTexte(texte: string, max = 8): { kata: Kata; fois: number }[] {
  const t = texte.replace(/\s+/g, '');
  return CATALOGUE.map((kata) => ({
    kata,
    fois: kata.cherche.reduce((n, c) => n + (c ? t.split(c).length - 1 : 0), 0),
  }))
    .filter((x) => x.fois > 0)
    .sort((a, b) => b.fois - a.fois)
    .slice(0, max);
}

const formeNue = (f: string) => normaliser(f.replace(/[（(].*?[)）]/g, '')).replace(/[～〜~・\s]/g, '');

/** Le kata du catalogue qui porte exactement cette forme (～はずだ → はずだ). */
export function kataDeForme(forme: string): Kata | undefined {
  const f = formeNue(forme);
  if (!f) return undefined;
  return CATALOGUE.find((k) => k.ja.split('・').some((p) => formeNue(p) === f));
}

/** Une réponse de l'IA : avec sa lecture seulement si elle s'aligne sur l'écrit. */
function reponse(ja: string, kana: string): Reponse {
  const j = ja.trim();
  const k = normaliser(kana.trim());
  return k && aligner(j, k) ? { ja: j, kana: k } : { ja: j };
}

/** Le pseudo-kata d'une phrase de la Saga : la forme travaillée, et le kata du catalogue s'il existe. */
function pseudoKata(ep: EpisodeSaga, forme: string, sens: string): Kata {
  const k = kataDeForme(forme);
  return {
    id: 'saga',
    ja: (forme || 'サガ').slice(0, 40),
    famille: k?.famille ?? 'relation',
    sens: (k?.sens ?? (sens || `Phrase tirée de la Saga : ${nomEpisode(ep)}`)).slice(0, 300),
    jointures: (k?.jointures ?? []).slice(0, 6),
    // Le modèle sert de deuxième béquille : celui du kata, jamais une ligne vide.
    exemple: k?.exemple ?? ['', ''],
    cherche: [],
    p1: [],
    p2: [],
    saga: titreEpisode(ep),
    etiquette: `物 ${titreEpisode(ep)}`,
  };
}

/** Les exercices d'un épisode : cinq phrases à construire (palier 3), trois questions (palier 4). */
export function exercicesEpisode(ep: EpisodeSaga): Exercice[] {
  const a = ep.analyse;
  if (!a) return [];
  const sens = (forme: string) => a.tournures.find((t) => formeNue(t.forme) === formeNue(forme))?.sens ?? '';
  return [
    ...a.phrases
      .filter((p) => p.fr.trim() && p.ja.trim())
      .map((p, i) => ({
        id: `saga.${ep.cle}.3.${i}`,
        kata: pseudoKata(ep, p.forme, sens(p.forme)),
        palier: 3 as const,
        fr: p.fr,
        reponses: [reponse(p.ja, p.kana)],
      })),
    ...a.questions
      .filter((q) => q.ja.trim() && q.reponse.trim())
      .map((q, i) => ({
        id: `saga.${ep.cle}.4.${i}`,
        kata: pseudoKata(ep, '', ''),
        palier: 4 as const,
        base: q.ja,
        consigne: q.consigne,
        fr: q.fr,
        reponses: [reponse(q.reponse, q.kana)],
      })),
  ];
}

/** Les exercices de la Saga qui ne sont pas encore vus entrent dans le 稽古 : ceux des deux derniers épisodes. */
export const EPISODES_DANS_KEIKO = 2;
export const SAGA_PAR_SEANCE = 5;

export function exercicesRecents(s: EpisodeSaga[]): Exercice[] {
  return [...s]
    .sort((a, b) => b.ajoute.localeCompare(a.ajoute))
    .slice(0, EPISODES_DANS_KEIKO)
    .flatMap(exercicesEpisode)
    .sort((a, b) => a.palier - b.palier);
}

export function fusionnerSaga(a: EpisodeSaga[], b: EpisodeSaga[]): EpisodeSaga[] {
  const m = new Map(a.map((e) => [e.cle, e]));
  for (const e of b) {
    const x = m.get(e.cle);
    // On garde celui qui a l'analyse, sinon le plus récent.
    m.set(e.cle, !x ? e : x.analyse && !e.analyse ? x : e.analyse && !x.analyse ? e : x.ajoute >= e.ajoute ? x : e);
  }
  return [...m.values()].sort((p, q) => p.ajoute.localeCompare(q.ajoute)).slice(-EPISODES_MAX);
}

/** Pour Anki : une ligne par mot, séparée par des tabulations (mot, lecture, sens, phrase de l'épisode). */
export const lignesAnki = (a: AnalyseSaga, ep: EpisodeSaga) =>
  a.mots.map((m) => [m.mot, m.lecture, m.sens, m.phrase, nomEpisode(ep)].map((x) => x.replace(/[\t\n]/g, ' ')).join('\t')).join('\n');
