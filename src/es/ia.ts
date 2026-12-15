// L'IA pour l'espagnol : même serveur, même phrase secrète, consigne de prof d'espagnol (langue « es »).

import { entetes, iaActive, SERVEUR, type Echec, type Jugement } from '../ia';
import type { EjercicioEs } from './moteur';
import { nettoyer } from './moteur';

const CLE_CACHE = 'keiko.es.jugements';

function cache(): Record<string, Jugement> {
  try {
    return JSON.parse(localStorage.getItem(CLE_CACHE) ?? '{}');
  } catch {
    return {};
  }
}

/** La consigne telle que l'élève l'a vue, pour l'IA. */
export function consigneEs(x: EjercicioEs): string {
  if (x.palier === 1) return `Compléter la phrase « ${x.phrase} » (indice : ${x.indice}). La réponse peut être la forme seule ou la phrase entière.`;
  if (x.palier === 2) return `Transformer « ${x.phrase} » : ${x.consigne}.`;
  return `Dire en espagnol : « ${x.fr} »`;
}

export async function jugerEsIA(x: EjercicioEs, reponse: string, oral = false): Promise<Jugement | Echec> {
  if (!iaActive()) return 'sans-ia';
  const cle = `${x.id}|${nettoyer(reponse)}${oral ? '|oral' : ''}`;
  const connus = cache();
  if (connus[cle]) return connus[cle];
  try {
    const r = await fetch(`${SERVEUR}/juger`, {
      method: 'POST',
      headers: entetes(),
      body: JSON.stringify({
        id: x.id,
        langue: 'es',
        kata: { ja: x.est.es.slice(0, 40), sens: x.est.sens, jointures: [x.est.formes.slice(0, 120)] },
        idee: consigneEs(x).slice(0, 400),
        attendues: x.reponses.slice(0, 8),
        reponse: reponse.slice(0, 300),
        ...(oral ? { oral: { lecture: reponse.slice(0, 300) } } : {}),
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (r.status === 429) return 'plafond';
    if (r.status === 401) return 'phrase';
    if (!r.ok) return 'reseau';
    const j = (await r.json()) as Jugement & { cache?: boolean };
    delete j.cache;
    const cles = Object.keys(connus);
    if (cles.length > 300) for (const k of cles.slice(0, 100)) delete connus[k];
    connus[cle] = j;
    localStorage.setItem(CLE_CACHE, JSON.stringify(connus));
    return j;
  } catch {
    return 'reseau';
  }
}
