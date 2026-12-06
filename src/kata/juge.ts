// Le jugement d'une réponse à un kata, en kana : chaque bloc de kanji accepté en kanji ou
// en kana, la ponctuation ignorée, plusieurs réponses justes possibles.
// Au palier 2 (phrase entière), une fin de la phrase attendue suffit si elle contient au
// moins un mot en kanji : 予約すればよかった pour チケットを予約すればよかった.
// Partout, le だ final est facultatif et ～てる vaut ～ている.

import { aligner, estJuste, motifDePaires, normaliser, type Paire } from '../kana';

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
