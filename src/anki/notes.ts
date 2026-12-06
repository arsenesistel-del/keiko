// Lecture des notes Anki d'Arsène (type Basique, Recto / Verso en HTML) en phrases Keiko.
// Formats reconnus (voir l'analyse de la séance 0) :
// - vocabulaire et immersion : recto = phrase avec <b>cible</b>, <br>, ligne en kana (parfois absente) ;
//   verso = <b>lemme (lecture)</b>, sens, <i>Traduction :</i> … ;
// - grammaire : recto = phrase avec <b>{......}</b>, ligne en kana, <i>Indice :</i> … ;
//   verso = <b>réponse (lecture)</b>, <i>Traduction :</i> … ;
// - test production : recto en français, verso = <b>phrase</b>, <br>, kana.

import { aligner, lectureDepuisLemme, toutKana } from '../kana';

export interface Segment {
  ja: string;
  kana?: string;
  cible: boolean;
}

export interface Phrase {
  /** Identifiant de la note Anki. */
  id: string;
  paquet: string;
  /** La phrase découpée : morceaux ordinaires et mots cibles. */
  segments: Segment[];
  /** Lecture complète en kana, si la carte l'a. */
  kana?: string;
  /** Traduction française de la phrase. */
  fr?: string;
  /** Mot cible sous sa forme du dictionnaire, tel qu'au verso. */
  lemme?: string;
  sens?: string;
  /** Indice de grammaire (cartes seidoku grammaire). */
  indice?: string;
  note?: string;
  /** Stabilité FSRS dans Anki au moment de l'import, en jours. */
  stabilite: number;
  /** Carte faite pour le sens français → japonais seulement. */
  sensInverse?: boolean;
}

/** Seuil d'entrée décidé en séance 0 : stabilité FSRS d'au moins 30 jours. */
export const SEUIL_STABILITE = 30;

const JAPONAIS = /[぀-ヿ一-鿿]/;
const TROU = /^\{\.+\}$/;

function decoder(s: string): string {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

/** Texte brut d'un morceau de HTML. */
export function texte(html: string): string {
  return decoder(html.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
}

/** Texte japonais : sans balises ni espaces (les espaces autour des <b> viennent de la mise en forme). */
const japonais = (html: string) => texte(html).replace(/\s/g, '');

/** Retire les restes de génération « [cite: 12] ». */
const sansCite = (s: string) => s.replace(/\s*\[cite[^\]]*\]/g, '');

/** Découpe une ligne en segments, les <b> étant les cibles. */
function decouper(ligne: string): { texte: string; cible: boolean }[] {
  const parts = ligne.split(/<b>([\s\S]*?)<\/b>/);
  return parts
    .map((p, i) => ({ texte: japonais(p), cible: i % 2 === 1 }))
    .filter((s) => s.texte !== '');
}

/** « 頻繁に (ひんぱんに) » ou « うれしそう (嬉しそう) » : forme écrite et lecture. */
export function lireLemme(lemme: string): { ecrit: string; lecture?: string } {
  const m = /^(.+?)\s*[(（](.+?)[)）]\s*$/.exec(lemme);
  if (!m) return { ecrit: lemme, lecture: toutKana(lemme) ? lemme : undefined };
  const [a, b] = [m[1].trim(), m[2].trim()];
  if (toutKana(b)) return { ecrit: a, lecture: b };
  if (toutKana(a)) return { ecrit: b, lecture: a };
  return { ecrit: a };
}

function champ(html: string, nom: string): string | undefined {
  const m = new RegExp(`<i>${nom}\\s*:</i>([\\s\\S]*?)(?:<br>|$)`).exec(html);
  const t = m ? texte(m[1]) : '';
  return t || undefined;
}

/** Transforme une note (champs séparés par \x1f) en phrase, ou null si le format n'est pas reconnu. */
export function lireNote(id: string, paquet: string, flds: string, stabilite: number): Phrase | null {
  const [rectoBrut = '', versoBrut = ''] = flds.split('\x1f');
  const recto = sansCite(rectoBrut);
  const verso = sansCite(versoBrut);
  const lignesR = recto.split(/<br\s*\/?>/);
  const lignesV = verso.split(/<br\s*\/?>/);
  const fr = champ(verso, 'Traduction');
  const note = champ(verso, 'Note');
  const base = { id, paquet, stabilite, note };

  // Sens inverse : le recto est en français.
  if (!JAPONAIS.test(texte(lignesR[0]))) {
    const ja = japonais(lignesV[0] ?? '');
    if (!JAPONAIS.test(ja)) return null;
    const ligneKana = lignesV[1] && !lignesV[1].startsWith('<i>') ? japonais(lignesV[1]) : '';
    const kana = ligneKana && toutKana(ligneKana) ? ligneKana : undefined;
    return { ...base, segments: [{ ja, kana, cible: true }], kana, fr: texte(lignesR[0]), sensInverse: true };
  }

  let phrase = decouper(lignesR[0]);
  const ligneKana = lignesR[1] && !lignesR[1].trim().startsWith('<i>') ? lignesR[1] : '';
  // Sans mot en gras, pas de trou possible : la phrase entière devient la cible, en sens inverse.
  if (!phrase.some((s) => s.cible)) {
    const ja = phrase.map((s) => s.texte).join('');
    const kana = ligneKana && toutKana(japonais(ligneKana)) ? japonais(ligneKana) : undefined;
    if (!fr) return null;
    return { ...base, segments: [{ ja, kana, cible: true }], kana, fr, lemme: texte(lignesV[0] ?? '') || undefined, sensInverse: true };
  }
  let kanaSegs = ligneKana ? decouper(ligneKana) : [];
  const indice = champ(recto, 'Indice');
  const lemme = texte(lignesV[0] ?? '') || undefined;
  const sensLigne = lignesV[1] && !lignesV[1].trim().startsWith('<i>') ? texte(lignesV[1]) : '';

  // Grammaire : le trou {......} est rempli par la réponse du verso.
  const estGrammaire = phrase.some((s) => s.cible && TROU.test(s.texte));
  if (estGrammaire) {
    if (!lemme) return null;
    const rep = lireLemme(lemme);
    const remplir = (segs: { texte: string; cible: boolean }[], par: string) =>
      segs.map((s) => (s.cible && TROU.test(s.texte) ? { ...s, texte: japonais(par) } : s));
    const rempli = remplir(phrase, rep.ecrit);
    kanaSegs = rep.lecture ? remplir(kanaSegs, rep.lecture) : [];
    return assembler(base, rempli, kanaSegs, { fr, indice, sens: sensLigne || undefined }, rep.lecture);
  }

  return assembler(base, phrase, kanaSegs, { fr, lemme, sens: sensLigne || undefined, indice });
}

function assembler(
  base: Pick<Phrase, 'id' | 'paquet' | 'stabilite' | 'note'>,
  phrase: { texte: string; cible: boolean }[],
  kanaSegs: { texte: string; cible: boolean }[],
  extra: Partial<Phrase>,
  lectureReponse?: string,
): Phrase {
  const kanaOk =
    kanaSegs.length > 0 &&
    toutKana(kanaSegs.map((s) => s.texte).join('')) &&
    kanaSegs.filter((s) => s.cible).length === phrase.filter((s) => s.cible).length;
  const kana = kanaSegs.length && toutKana(kanaSegs.map((s) => s.texte).join(''))
    ? kanaSegs.map((s) => s.texte).join('')
    : undefined;
  const ciblesKana = kanaOk ? kanaSegs.filter((s) => s.cible).map((s) => s.texte) : [];
  let k = 0;
  const segments: Segment[] = phrase.map((s) => {
    if (!s.cible) return { ja: s.texte, cible: false };
    let lecture: string | undefined = ciblesKana[k++];
    if (!lecture && toutKana(s.texte)) lecture = s.texte;
    if (!lecture && lectureReponse) lecture = lectureReponse;
    if (!lecture && extra.lemme) {
      // Le verso donne soit la lecture du lemme (断る (ことわる)), soit celle de la forme
      // de la phrase avec le lemme entre parenthèses (やみました (止む)).
      const l = lireLemme(extra.lemme);
      if (l.lecture && aligner(s.texte, l.lecture)) lecture = l.lecture;
      else if (l.lecture) lecture = lectureDepuisLemme(s.texte, l.ecrit, l.lecture) ?? undefined;
    }
    return { ja: s.texte, kana: lecture, cible: true };
  });
  const res: Phrase = { ...base, segments, kana };
  for (const [cle, val] of Object.entries(extra)) if (val) (res as unknown as Record<string, unknown>)[cle] = val;
  return res;
}

/** Phrase complète en japonais. */
export const phraseJa = (p: Phrase) => p.segments.map((s) => s.ja).join('');

/** Stabilité Anki d'une carte qui entre dans Keiko, ou null si elle n'entre pas. */
export function stabiliteEntree(queue: number, tags: string, data: string): number | null {
  if (queue === -1) return null; // suspendue (une carte enterrée reste connue)
  if (tags.toLowerCase().split(/\s+/).includes('leech')) return null;
  let s: unknown;
  try {
    s = data ? JSON.parse(data).s : undefined;
  } catch {
    return null;
  }
  return typeof s === 'number' && s >= SEUIL_STABILITE ? s : null;
}
