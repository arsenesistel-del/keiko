// Comparaison en kana. Une réponse tapée est juste si elle dit la même chose que la phrase
// attendue, écrite en kanji, en kana ou en mélange : seule la lecture compte, pas l'écriture.
// Sans découpeur japonais (kuromoji arrive avec le micro), on aligne la phrase en kanji
// sur sa ligne en kana : chaque bloc de kanji reçoit sa lecture, et la réponse peut écrire
// chaque bloc soit en kanji soit en kana.

/** Katakana ramenés en hiragana (ー gardé ; ヵ et ヶ, compteurs, restent tels quels). */
export function versHiragana(s: string): string {
  return s.replace(/[ァ-ヴ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

// Ponctuation, espaces et symboles ignorés dans les comparaisons.
const PONCTUATION = /[\s　、。，．,.!?！？「」『』（）()［］[\]【】・…‥〜～~:：;；"'“”‘’〈〉《》\-–—/／]/g;

/** Forme de comparaison : NFKC, sans ponctuation ni espaces, katakana en hiragana. */
export function normaliser(s: string): string {
  return versHiragana(s.normalize('NFKC').replace(PONCTUATION, ''));
}

const KANA = /^[ぁ-ゖー]$/;
export const estKana = (c: string) => KANA.test(c);
/** Vrai si le texte (normalisé) ne contient que des kana. */
export const toutKana = (s: string) => [...normaliser(s)].every(estKana);

type Genre = 'kana' | 'ponct' | 'autre';

interface Bloc {
  texte: string;
  genre: Genre;
}

const UNE_PONCT = new RegExp(`^${PONCTUATION.source}$`);
const genre = (c: string): Genre => (estKana(c) ? 'kana' : UNE_PONCT.test(c) ? 'ponct' : 'autre');

function blocs(s: string): Bloc[] {
  const res: Bloc[] = [];
  for (const c of s) {
    const g = genre(c);
    const dernier = res[res.length - 1];
    if (dernier && dernier.genre === g) dernier.texte += c;
    else res.push({ texte: c, genre: g });
  }
  return res;
}

const echapper = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Un bloc aligné : son écriture et sa lecture (identiques pour les kana). */
export interface Paire {
  ecrit: string;
  lu: string;
}

/** NFKC, sans espaces, katakana en hiragana ; ponctuation gardée ou non. */
const preparer = (s: string, ponct: boolean) =>
  ponct ? versHiragana(s.normalize('NFKC').replace(/\s/g, '')) : normaliser(s);

function alignerAvec(ecrit: string, lecture: string, ponct: boolean): Paire[] | null {
  const e = preparer(ecrit, ponct);
  const l = preparer(lecture, ponct);
  if (!e || !l) return null;
  const bs = blocs(e);
  let res: Paire[];
  if (bs.every((b) => b.genre !== 'autre')) {
    if (e !== l) return null;
    res = bs.map((b) => ({ ecrit: b.texte, lu: b.texte }));
  } else {
    const motif = new RegExp(
      '^' + bs.map((b) => (b.genre === 'autre' ? '(.+?)' : echapper(b.texte))).join('') + '$',
      'u',
    );
    const m = motif.exec(l);
    if (!m) return null;
    let i = 1;
    res = bs.map((b) => (b.genre === 'autre' ? { ecrit: b.texte, lu: m[i++] } : { ecrit: b.texte, lu: b.texte }));
  }
  // La ponctuation sert de repère mais ne compte pas dans la réponse.
  return res
    .map((p) => ({ ecrit: normaliser(p.ecrit), lu: normaliser(p.lu) }))
    .filter((p) => p.ecrit !== '');
}

/**
 * Aligne une écriture (kanji et kana) sur sa lecture en kana.
 * Renvoie les blocs avec leur lecture, ou null si l'alignement échoue.
 * La ponctuation sert d'abord de repère ; si elle diffère entre les deux, on aligne sans.
 */
export function aligner(ecrit: string, lecture: string): Paire[] | null {
  return alignerAvec(ecrit, lecture, true) ?? alignerAvec(ecrit, lecture, false);
}

/** Motif qui accepte chaque bloc aligné en kanji ou en kana. */
export function motifDePaires(paires: Paire[]): RegExp {
  const corps = paires
    .map((p) => (p.ecrit === p.lu ? echapper(p.lu) : `(?:${echapper(p.ecrit)}|${echapper(p.lu)})`))
    .join('');
  return new RegExp(`^${corps}$`, 'u');
}

/** Motif qui accepte chaque bloc en kanji ou en kana. Null si l'alignement échoue. */
export function motifAccepte(ecrit: string, lecture: string): RegExp | null {
  const paires = aligner(ecrit, lecture);
  return paires && motifDePaires(paires);
}

/** Juge une réponse tapée face à l'écriture attendue et à sa lecture (si connue). */
export function estJuste(reponse: string, ecrit: string, lecture?: string): boolean {
  const r = normaliser(reponse);
  if (!r) return false;
  if (r === normaliser(ecrit)) return true;
  if (!lecture) return false;
  if (r === normaliser(lecture)) return true;
  return motifAccepte(ecrit, lecture)?.test(r) ?? false;
}

/**
 * Lecture d'une forme conjuguée à partir du lemme : 断る (ことわる) donne 断り → ことわり.
 * On retire l'okurigana commun à la fin du lemme et de sa lecture pour trouver le radical.
 */
export function lectureDepuisLemme(forme: string, lemme: string, lectureLemme: string): string | null {
  const f = normaliser(forme);
  let k = normaliser(lemme);
  let r = normaliser(lectureLemme);
  if (!f || !k || !r) return null;
  if (f === k) return r;
  while (k && r && estKana(k[k.length - 1]) && k[k.length - 1] === r[r.length - 1]) {
    k = k.slice(0, -1);
    r = r.slice(0, -1);
  }
  if (!k || !f.startsWith(k)) return null;
  const reste = f.slice(k.length);
  if (![...reste].every(estKana)) return null;
  return r + reste;
}

const PETITS = new Set([...'ぁぃぅぇぉゃゅょゎ']);

/** Découpe en mores : les petits kana (sauf っ) se collent au précédent. */
export function mores(kana: string): string[] {
  const res: string[] = [];
  for (const c of normaliser(kana)) {
    if (PETITS.has(c) && res.length) res[res.length - 1] += c;
    else res.push(c);
  }
  return res;
}

export type Morceau = { texte: string; etat: 'pareil' | 'manque' | 'enTrop' };

/** Différence caractère par caractère (plus longue sous-suite commune). */
export function difference(attendu: string, donne: string): Morceau[] {
  const a = [...attendu];
  const b = [...donne];
  const n = a.length;
  const m = b.length;
  const t: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const res: Morceau[] = [];
  const pousser = (c: string, etat: Morceau['etat']) => {
    const d = res[res.length - 1];
    if (d && d.etat === etat) d.texte += c;
    else res.push({ texte: c, etat });
  };
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      pousser(a[i++], 'pareil');
      j++;
    } else if (j < m && (i >= n || t[i][j + 1] >= t[i + 1][j])) pousser(b[j++], 'enTrop');
    else pousser(a[i++], 'manque');
  }
  return res;
}

/** Nombre de caractères japonais tapés (pour le compteur à vie). */
export const caracteresJaponais = (s: string) => [...normaliser(s)].filter((c) => /[぀-ヿ一-鿿]/.test(c)).length;
