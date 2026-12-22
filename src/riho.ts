// Le cycle Riho : l'article de la semaine, et ce qu'on en a fait (lectures à voix haute,
// phrases clés dites, récits 4/3/2). Gardé sur l'appareil et partagé par la synchro.

import { fusionnerAvancee, type AvanceeDossier } from './dossier';
import type { Article } from './ia';
import { difference, normaliser } from './kana';

export interface Lecture {
  le: string;
  paragraphe: number;
  /** Caractères lus par minute. */
  cpm: number;
  /** Phrases du paragraphe mal suivies (indices). */
  ratees: number[];
}

export interface Recit {
  le: string;
  /** Caractères dits à chaque tour (2 min, 1 min 30, 1 min). */
  caracteres: number[];
}

export interface SuiviArticle {
  /** Le lien, ou « texte:<début> » pour un texte collé. */
  cle: string;
  ajoute: string;
  article: Article;
  lectures: Lecture[];
  recits: Recit[];
  /** Phrases clés dites juste : « indice|jour ». */
  phrases: string[];
  /** Le dossier écrit à la main (dossier.ts) : ce qui en est fait. */
  dossier?: AvanceeDossier;
}

export const ARTICLES_MAX = 8;

export const cleArticle = (a: Article) => a.url ?? `texte:${a.paragraphes.join('').slice(0, 40)}`;

export const nouveauSuivi = (a: Article): SuiviArticle => ({ cle: cleArticle(a), ajoute: new Date().toISOString(), article: a, lectures: [], recits: [], phrases: [] });

/** L'article en cours : le dernier ajouté. */
export const articleCourant = (s: SuiviArticle[]) => [...s].sort((a, b) => b.ajoute.localeCompare(a.ajoute))[0];

function unir<T>(a: T[], b: T[], cle: (x: T) => string): T[] {
  const m = new Map<string, T>();
  for (const x of [...a, ...b]) m.set(cle(x), x);
  return [...m.values()];
}

export function fusionnerRiho(a: SuiviArticle[], b: SuiviArticle[]): SuiviArticle[] {
  const m = new Map(a.map((s) => [s.cle, s]));
  for (const s of b) {
    const x = m.get(s.cle);
    const recent = x && x.ajoute >= s.ajoute ? x : s;
    const dossier = fusionnerAvancee(x?.dossier, s.dossier);
    m.set(
      s.cle,
      x
        ? {
            ...recent,
            // Le texte peut n'être arrivé que sur un des deux appareils.
            article: recent.article.paragraphes.length ? recent.article : { ...recent.article, paragraphes: (recent === x ? s : x).article.paragraphes },
            ...(dossier ? { dossier } : {}),
            lectures: unir(x.lectures, s.lectures, (l) => `${l.le}|${l.paragraphe}`).sort((p, q) => p.le.localeCompare(q.le)),
            recits: unir(x.recits, s.recits, (r) => r.le).sort((p, q) => p.le.localeCompare(q.le)),
            phrases: [...new Set([...x.phrases, ...s.phrases])],
          }
        : s,
    );
  }
  return [...m.values()].sort((p, q) => p.ajoute.localeCompare(q.ajoute)).slice(-ARTICLES_MAX);
}

/** Découpe un paragraphe en phrases (on garde la ponctuation). */
export const phrasesDe = (p: string) => p.match(/[^。！？!?]+[。！？!?」』）)]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [p];

const sansPonctuation = (s: string) => normaliser(s).replace(/[\s、。！？!?・「」『』（）()…ー〜～,.]/g, '');

/**
 * Suit une lecture à voix haute : compare, en kana, ce que le micro a entendu avec le
 * paragraphe, et dit quelles phrases ont été mal suivies (plus d'un quart de manques).
 */
export function suivreLecture(phrases: string[], entendu: string, lire: (s: string) => string): { ratees: number[]; part: number } {
  const lectures = phrases.map((p) => sansPonctuation(lire(p)));
  const attendu = lectures.join('');
  const d = difference(attendu, sansPonctuation(lire(entendu)));
  // Pour chaque caractère attendu : manqué ou non.
  const manque: boolean[] = [];
  for (const m of d) if (m.etat !== 'enTrop') for (const _ of m.texte) manque.push(m.etat === 'manque');
  const ratees: number[] = [];
  let i = 0;
  let total = 0;
  lectures.forEach((l, n) => {
    const t = [...l].length;
    const manques = manque.slice(i, i + t).filter(Boolean).length;
    total += manques;
    if (t && manques / t > 0.25) ratees.push(n);
    i += t;
  });
  return { ratees, part: attendu.length ? 1 - total / [...attendu].length : 0 };
}

/** Compare, en kana, une phrase dite avec la phrase attendue : juste à 85 % près. */
export function procheDe(attendu: string, donne: string, lire: (s: string) => string): boolean {
  const a = sansPonctuation(lire(attendu));
  const d = difference(a, sansPonctuation(lire(donne)));
  const pareil = d.filter((m) => m.etat === 'pareil').reduce((n, m) => n + [...m.texte].length, 0);
  const enTrop = d.filter((m) => m.etat === 'enTrop').reduce((n, m) => n + [...m.texte].length, 0);
  const la = [...a].length;
  return la > 0 && pareil / la >= 0.85 && enTrop / la <= 0.3;
}

/** Les trois tours du 4/3/2, en secondes. */
export const TOURS = [120, 90, 60];

/** Ce qu'on a collé : un lien seul (ou un lien avec juste un titre autour, comme un partage), ou le texte. */
export function sourceCollee(brut: string): { url: string } | { texte: string } | null {
  const t = brut.trim();
  if (!t) return null;
  const lien = t.match(/https?:\/\/\S+/);
  if (lien && t.replace(lien[0], '').trim().length < 200) return { url: lien[0].replace(/[)」』>]+$/, '') };
  return { texte: t.slice(0, 40000) };
}

/** Un début de réponse quand l'article n'en donne pas : selon la forme de la question. */
export function amorceDe(question: string): string {
  const q = question.replace(/[？?。\s]/g, '');
  if (/フランス/.test(q)) return 'フランスでは～。日本と比べると、～。';
  if (/(どう|と)思います?か|どう感じ|意見/.test(q)) return '私は～と思います。というのは、～からです。';
  if (/(こと|の)が?ありますか/.test(q)) return 'はい、～ことがあります。そのとき、～。';
  if (/たいですか|たいと思いますか/.test(q)) return '～たいです。なぜなら、～からです。';
  if (/好きですか/.test(q)) return 'はい、好きです。特に～が好きです。';
  if (/どうして|なぜ/.test(q)) return '～からだと思います。';
  if (/どんな|どのような/.test(q)) return '～な～です。たとえば、～。';
  if (/どこ/.test(q)) return '～に行きたいです／～です。そこで～。';
  if (/いつ/.test(q)) return '～のときです。そのとき、～。';
  if (/何|なに|なん/.test(q)) return 'そうですね、～です。たとえば、～。';
  return 'そうですね……～。';
}

/** Le fil pour raconter, quand l'article n'en donne pas : un repère et ses mots par paragraphe. */
export function trameDe(a: Article): { ja: string; fr: string; mots: string[] }[] {
  return a.paragraphes.slice(0, 6).map((p) => {
    const premiere = phrasesDe(p)[0] ?? p;
    return {
      ja: premiere.length > 18 ? `${premiere.slice(0, 16)}…` : premiere,
      fr: '',
      mots: a.vocabulaire.filter((v) => p.includes(v.mot)).slice(0, 3).map((v) => v.mot),
    };
  });
}
