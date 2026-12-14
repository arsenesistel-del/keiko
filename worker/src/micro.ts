// Le micro des séances : la reconnaissance vocale passe par Soniox (temps réel, japonais et
// français). La vraie clé reste ici ; le navigateur reçoit une clé temporaire, valable quelques
// minutes et seulement pour écouter (transcribe_websocket).

import { SONIOX } from './cours';

type Recuperer = (url: string, init?: RequestInit) => Promise<Response>;

/** Durée de vie d'une clé temporaire : de quoi enchaîner les « Parler » d'un exercice à l'autre. */
export const DUREE_CLE_S = 600;
/** Une écoute ne dure jamais plus que ça (une phrase, un speech, un trajet mains libres). */
export const ECOUTE_MAX_S = 900;

export async function cleTemporaire(cle: string, recuperer: Recuperer): Promise<{ cle: string; expire: string }> {
  const r = await recuperer(`${SONIOX}/v1/auth/temporary-api-key`, {
    method: 'POST',
    headers: { authorization: `Bearer ${cle}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      usage_type: 'transcribe_websocket',
      expires_in_seconds: DUREE_CLE_S,
      max_session_duration_seconds: ECOUTE_MAX_S,
      client_reference_id: 'keiko-micro',
    }),
  });
  if (!r.ok) throw new Error(`soniox ${r.status} ${(await r.text().catch(() => '')).slice(0, 200)}`);
  const j = (await r.json()) as { api_key?: unknown; expires_at?: unknown };
  if (typeof j.api_key !== 'string') throw new Error('soniox : pas de clé');
  return { cle: j.api_key, expire: typeof j.expires_at === 'string' ? j.expires_at : new Date(Date.now() + DUREE_CLE_S * 1000).toISOString() };
}
