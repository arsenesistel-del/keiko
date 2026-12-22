// L'accès en lecture donné à Claude : une clé à part, créée dans Keiko, qui n'ouvre que
// GET /resultats. Le serveur n'en garde que l'empreinte. Les résultats sont déjà filtrés par
// l'appli (src/retour.ts, exporter) : ce que l'élève dit librement n'arrive jamais ici.

export const CLE_KV = 'lecture';
export const RESULTATS_KV = 'resultats';
export const VU_KV = 'lecture:vu';

export const empreinteValide = (x: unknown): x is string => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x);

/** La clé telle que le proxy de Claude la pose : « Bearer … », ou seule. */
export const cleRecue = (req: Request): string | null => {
  const h = req.headers.get('authorization') ?? req.headers.get('x-api-key');
  const c = h?.replace(/^Bearer\s+/i, '').trim();
  return c && c.length >= 20 && c.length <= 200 ? c : null;
};
