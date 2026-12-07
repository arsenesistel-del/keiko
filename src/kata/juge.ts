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
