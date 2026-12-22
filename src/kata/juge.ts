// Le jugement d'une réponse à un kata, en kana : chaque bloc de kanji accepté en kanji ou
// en kana, la ponctuation ignorée, plusieurs réponses justes possibles.
// Au palier 2 (phrase entière), une fin de la phrase attendue suffit si elle contient au
// moins un mot en kanji : 予約すればよかった pour チケットを予約すればよかった.
// Partout, le だ final est facultatif et ～てる vaut ～ている.

import { aligner, difference, estJuste, motifDePaires, normaliser, type Paire } from '../kana';

export interface Reponse {
  ja: string;
  kana?: string;
}

/** « 出ればよかった|でればよかった / 出なければ… » → liste de réponses. */
export function lireReponses(s: string): Reponse[] {
  return s
    .split(' / ')
    .map((r) => r.trim())
    .filter(Boolean)
    .map((r) => {
      const [ja, kana] = r.split('|');
      return kana ? { ja, kana } : { ja };
    });
}

/** Les fins acceptables d'une phrase alignée : elles commencent n'importe où mais gardent un kanji. */
function fins(paires: Paire[]): Paire[][] {
  const res: Paire[][] = [];
  for (let k = 1; k < paires.length; k++) {
    const reste = paires.slice(k);
    if (!reste.some((p) => p.ecrit !== p.lu)) break;
    res.push(reste);
    // Départ au milieu d'un bloc de kana (après une particule, par exemple).
    const p = paires[k - 1];
    if (p.ecrit === p.lu)
      for (let c = 1; c < [...p.lu].length; c++) {
        const bout = [...p.lu].slice(c).join('');
        res.push([{ ecrit: bout, lu: bout }, ...reste]);
      }
  }
  return res;
}

/** Variantes de la saisie : telle quelle, avec だ ajouté, てる → ている. */
function variantes(saisie: string): string[] {
  const r = normaliser(saisie);
  const vs = new Set([r]);
  for (const v of [...vs]) vs.add(v.replace(/([てで])る/g, '$1いる'));
  for (const v of [...vs]) vs.add(v + 'だ');
  return [...vs].filter(Boolean);
}

/** Vrai si la saisie dit l'une des réponses (ou, si `fin`, une fin d'une réponse). */
export function jugerKata(saisie: string, reponses: Reponse[], fin = false): boolean {
  const vs = variantes(saisie);
  if (!normaliser(saisie)) return false;
  for (const rep of reponses) {
    if (vs.some((v) => estJuste(v, rep.ja, rep.kana))) return true;
    if (!fin || !rep.kana) continue;
    const paires = aligner(rep.ja, rep.kana);
    if (!paires) continue;
    for (const f of fins(paires)) {
      const m = motifDePaires(f);
      if (vs.some((v) => m.test(v))) return true;
    }
  }
  return false;
}

/** Cible du palier 1 pour l'oral : sans le だ final, qui peut tomber. */
const sansDa = (s: string) => (s.length > 2 && s.endsWith('だ') ? s.slice(0, -1) : s);

/**
 * Juge ce que le micro a entendu. `cands` : la transcription de Chrome d'abord, puis ses variantes.
 * Chaque transcription est aussi relue en kana (Chrome choisit ses kanji). Au palier 1, il suffit
 * que la partie manquante soit dite, seule ou dans la phrase ; au palier 2, la phrase ou sa fin ;
 * au palier 3, la phrase entière. Toujours même précédée d'une hésitation.
 */
export function jugerDit(cands: string[], reponses: Reponse[], palier: 1 | 2 | 3 | 4, lire?: (s: string) => string): boolean {
  // Ce qui compte à l'oral, c'est le son : chaque réponse est aussi comparée par sa lecture
  // (celle du catalogue, ou celle du dictionnaire quand elle manque, phrases de Riho par exemple).
  // Un homophone écrit autrement par le micro (会う pour 合う) est donc juste.
  if (lire)
    reponses = [
      ...reponses,
      ...reponses.flatMap((r) => {
        const l = normaliser(r.kana ?? lire(r.ja));
        return l && l !== normaliser(r.ja) ? [{ ja: l }] : [];
      }),
    ];
  for (const c of cands) {
    const formes = [...new Set([normaliser(c), lire ? normaliser(lire(c)) : ''].filter(Boolean))];
    for (const f of formes) {
      // Paliers 1 et 4 : la réponse peut être entourée d'autre chose (« うん、… »).
      if (palier === 1 || palier === 4) {
        for (const r of reponses) {
          const cibles = [r.ja, r.kana].filter((x): x is string => !!x).map((x) => sansDa(normaliser(x)));
          if (cibles.some((x) => f.includes(x))) return true;
        }
      } else for (let i = 0; i < f.length; i++) if (jugerKata(f.slice(i), reponses, palier === 2)) return true;
    }
  }
  return false;
}

/**
 * Nomme une faute de jointure quand la réponse ne diffère de l'attendu que par un petit morceau :
 * « Il manque な avant はず », « だ en trop avant かもしれない », « た au lieu de て ». Les deux en kana.
 */
export function diagnostic(attendu: string, donne: string): string | null {
  const a = normaliser(attendu);
  const d = normaliser(donne);
  if (!a || !d || a === d) return null;
  const ms = difference(a, d);
  const ecarts = ms.map((m, i) => [m, i] as const).filter(([m]) => m.etat !== 'pareil');
  const suite = (i: number) => {
    const s = ms.slice(i + 1).find((m) => m.etat === 'pareil');
    return s ? `avant ${[...s.texte].slice(0, 4).join('')}` : 'à la fin';
  };
  if (ecarts.length === 1) {
    const [m, i] = ecarts[0];
    if ([...m.texte].length > 2) return null;
    return m.etat === 'manque' ? `Il manque ${m.texte} ${suite(i)}.` : `${m.texte} en trop ${suite(i)}.`;
  }
  if (ecarts.length === 2 && ecarts[1][1] === ecarts[0][1] + 1) {
    const manque = ecarts.find(([m]) => m.etat === 'manque')?.[0].texte;
    const trop = ecarts.find(([m]) => m.etat === 'enTrop')?.[0].texte;
    if (manque && trop && [...manque].length <= 3 && [...trop].length <= 3) return `${trop} au lieu de ${manque}.`;
  }
  return null;
}

/** Sons faciles à confondre à l'oreille (ou pour le micro) : voyelle longue, っ, ん, dakuten, petits kana. */
const VOYELLES_LONGUES = new Set(['う', 'お', 'い', 'え', 'あ', 'ー']);
const DAKUTEN: Record<string, string> = {};
for (const [a, b] of [
  'かが',
  'きぎ',
  'くぐ',
  'けげ',
  'こご',
  'さざ',
  'しじ',
  'すず',
  'せぜ',
  'そぞ',
  'ただ',
  'ちぢ',
  'つづ',
  'てで',
  'とど',
  'はば',
  'ひび',
  'ふぶ',
  'へべ',
  'ほぼ',
  'ぱば',
  'ぴび',
  'ぷぶ',
  'ぺべ',
  'ぽぼ',
  'やゃ',
  'ゆゅ',
  'よょ',
  'つっ',
])
  ((DAKUTEN[a] = b), (DAKUTEN[b] = a));

export interface EcartOral {
  /** 'son' : un ou deux sons proches ; 'mot' : autre chose qu'un son. */
  genre: 'son' | 'mot';
  message: string;
}

/**
 * D'où vient l'écart entre ce qui était attendu et ce que le micro a entendu, les deux en kana.
 * Un son proche (voyelle longue, っ, dakuten…) peut venir de la prononciation comme du micro ;
 * plusieurs sons différents, c'est plutôt un autre mot ou une autre forme.
 */
export function ecartOral(attendu: string, entendu: string): EcartOral | null {
  const a = normaliser(attendu);
  const e = normaliser(entendu);
  if (!a || !e || a === e) return null;
  const ms = difference(a, e).filter((m) => m.etat !== 'pareil');
  const nb = ms.reduce((n, m) => n + [...m.texte].length, 0);
  const sons = ms.map((m) => m.texte);
  const proche =
    nb <= 3 &&
    ms.length <= 2 &&
    (ms.every((m) => [...m.texte].every((c) => VOYELLES_LONGUES.has(c) || c === 'っ' || c === 'ん')) ||
      (ms.length === 2 && [...ms[0].texte].length === 1 && DAKUTEN[ms[0].texte] === ms[1].texte));
  if (proche) {
    const quoi = sons.some((s) => s === 'っ')
      ? 'un petit っ (la pause avant la consonne)'
      : sons.some((s) => DAKUTEN[s])
        ? `${sons.join(' / ')} (son sourd ou sonore)`
        : sons.some((s) => s === 'ん')
          ? 'un ん'
          : `une voyelle longue (${sons.join(' / ')})`;
    return {
      genre: 'son',
      message: `Un seul son diffère : ${quoi}. Ça peut venir de ta prononciation comme du micro. Écoute le modèle ♪ et redis-la ; si tu es sûr de toi, « C'était juste ».`,
    };
  }
  if (nb <= 4) return { genre: 'mot', message: 'Quelques sons diffèrent : sans doute une forme ou une particule différente, pas juste le micro.' };
  return { genre: 'mot', message: 'Ce n’est pas la même phrase : regarde la différence ci-dessus.' };
}

/** Voyelles qu'un accent ajoute ou avale (です « desu-u », した « shta ») : la reconnaissance en change ses kanji. */
const PARASITE = /[うぅいぃー]/g;
const ecrase = (k: string) => k.replace(PARASITE, '');

/** Ce qui sépare attendu et entendu, si ce ne sont que des う / い en trop ou en moins (et pas trop). */
function parasites(attendu: string, entendu: string): string | null {
  if (attendu === entendu || ecrase(attendu) !== ecrase(entendu) || ecrase(attendu).length < 2) return null;
  const ms = difference(attendu, entendu);
  const ecarts = ms.map((m, i) => [m, i] as const).filter(([m]) => m.etat !== 'pareil');
  const nb = ecarts.reduce((n, [m]) => n + [...m.texte].length, 0);
  if (!ecarts.length || nb > Math.max(2, Math.floor([...attendu].length / 6))) return null;
  // À la toute fin, un い manquant ou en trop change la forme (ほしい / ほし…かった) : ce n'est plus un accent.
  const [dernier, iDernier] = ecarts[ecarts.length - 1];
  if (iDernier === ms.length - 1 && (dernier.etat === 'manque' || /[いぃ]/.test(dernier.texte))) return null;
  const dits = ecarts.slice(0, 2).map(([m, i]) => {
    const avant = ms
      .slice(0, i)
      .filter((x) => x.etat === 'pareil')
      .map((x) => x.texte)
      .join('');
    const ou = avant ? `après ${[...avant].slice(-2).join('')}` : 'au début';
    return m.etat === 'enTrop' ? `${m.texte} en trop ${ou}` : `${m.texte} avalé ${ou}`;
  });
  return `Entendu : ${dits.join(', ')}. C’est l’accent, compté juste. Écoute le modèle ♪.`;
}

/**
 * Deuxième chance à l'oral, quand `jugerDit` a refusé : la même comparaison au son, mais un う ou
 * un い en trop ou avalé ne casse pas le verdict. Rend le message sur la prononciation, ou null.
 */
export function jugerDitSouple(cands: string[], reponses: Reponse[], palier: 1 | 2 | 3 | 4, lire: (s: string) => string): string | null {
  const cibles = reponses.map((r) => normaliser(r.kana ?? lire(r.ja))).filter(Boolean);
  // Le h de ほしい, muet en français : le micro entend « でよし » ou « でおしい ».
  if (cibles.some((a) => a.includes('ほしい')))
    for (const c of cands) {
      const f = normaliser(lire(c));
      const redit = f.replace(/([てで])(?:よし|おし)い?/, '$1ほしい');
      if (redit !== f && jugerDit([redit], reponses, palier, lire))
        return 'Entendu « yoshi » au lieu de « hoshii ». Compté juste, mais souffle bien le h de ほしい : sans lui, on ne reconnaît pas le mot.';
    }
  for (const c of cands) {
    const f = normaliser(lire(c));
    if (!f) continue;
    for (const a0 of cibles) {
      const a = palier === 1 || palier === 4 ? sansDa(a0) : a0;
      // Une hésitation au début (« えっと ») ou, aux paliers 1 et 4, autre chose autour : on cherche la cible dans ce qui a été dit.
      for (let i = 0; i < f.length; i++)
        for (let j = f.length; j > i; j--) {
          const bout = f.slice(i, j);
          if (palier >= 2 && palier <= 3 && j !== f.length) break;
          if (Math.abs(bout.length - a.length) > 3) continue;
          const m = parasites(a, bout);
          if (m) return m;
        }
    }
  }
  return null;
}
