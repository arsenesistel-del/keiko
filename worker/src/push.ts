// 鈴 Le rappel du soir : Web Push sans contenu (le service worker de Keiko écrit le message).
// La paire de clés VAPID est créée par le serveur lui-même et gardée dans KV : aucun secret à
// poser. Le cron passe à 18 h et 19 h UTC ; seul celui qui tombe à 20 h à Paris envoie, et
// seulement si la sauvegarde partagée ne montre aucun exercice aujourd'hui.

type KV = Pick<KVNamespace, 'get' | 'put'>;
type Recuperer = (url: string, init?: RequestInit) => Promise<Response>;

export interface Abonnement {
  endpoint: string;
  keys?: { p256dh?: string; auth?: string };
}

const b64url = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b instanceof Uint8Array ? b : new Uint8Array(b))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const ALGO = { name: 'ECDSA', namedCurve: 'P-256' } as const;
export const SUJET = 'https://arsenesistel-del.github.io/keiko/';
export const HEURE_RAPPEL = 20;
/** Comme dans l'appli : la journée commence à 4 h. */
const DEBUT_JOURNEE = 4;

/** Les clés VAPID : créées une fois, puis relues. */
export async function clesVapid(kv: KV): Promise<{ publique: string; privee: CryptoKey }> {
  const connu = await kv.get('vapid');
  if (connu) {
    const { publique, jwk } = JSON.parse(connu) as { publique: string; jwk: JsonWebKey };
    return { publique, privee: await crypto.subtle.importKey('jwk', jwk, ALGO, false, ['sign']) };
  }
  const paire = (await crypto.subtle.generateKey(ALGO, true, ['sign', 'verify'])) as CryptoKeyPair;
  const publique = b64url(await crypto.subtle.exportKey('raw', paire.publicKey) as ArrayBuffer);
  const jwk = await crypto.subtle.exportKey('jwk', paire.privateKey);
  await kv.put('vapid', JSON.stringify({ publique, jwk }));
  return { publique, privee: paire.privateKey };
}

/** L'en-tête Authorization VAPID (RFC 8292) pour un point d'envoi. */
export async function enteteVapid(endpoint: string, cles: { publique: string; privee: CryptoKey }, maintenant = Date.now()): Promise<string> {
  const enc = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const corps = `${enc({ typ: 'JWT', alg: 'ES256' })}.${enc({ aud: new URL(endpoint).origin, exp: Math.floor(maintenant / 1000) + 12 * 3600, sub: SUJET })}`;
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, cles.privee, new TextEncoder().encode(corps));
  return `vapid t=${corps}.${b64url(sig)}, k=${cles.publique}`;
}

export async function abonnements(kv: KV): Promise<Abonnement[]> {
  return JSON.parse((await kv.get('push:abonnements')) ?? '[]');
}

export async function abonner(kv: KV, a: Abonnement) {
  const autres = (await abonnements(kv)).filter((x) => x.endpoint !== a.endpoint);
  await kv.put('push:abonnements', JSON.stringify([...autres, { endpoint: a.endpoint }].slice(-6)));
}

export async function desabonner(kv: KV, endpoint: string) {
  await kv.put('push:abonnements', JSON.stringify((await abonnements(kv)).filter((x) => x.endpoint !== endpoint)));
}

export const estAbonnement = (a: unknown): a is Abonnement => {
  const e = (a as Abonnement | null)?.endpoint;
  return typeof e === 'string' && e.startsWith('https://') && e.length < 1000;
};

/** Envoie un rappel vide à chaque appareil ; oublie ceux que le service push ne connaît plus. */
export async function envoyer(kv: KV, recuperer: Recuperer = fetch): Promise<number> {
  const cles = await clesVapid(kv);
  let envoyes = 0;
  for (const a of await abonnements(kv)) {
    const r = await recuperer(a.endpoint, {
      method: 'POST',
      headers: { authorization: await enteteVapid(a.endpoint, cles), ttl: String(4 * 3600), urgency: 'normal', 'content-length': '0' },
    }).catch(() => null);
    if (r && (r.status === 404 || r.status === 410)) await desabonner(kv, a.endpoint);
    else if (r?.ok) envoyes++;
  }
  return envoyes;
}

/** Heure et jour (au sens de Keiko) à Paris. */
export function aParis(d: Date): { heure: number; jour: string } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  const heure = Number(p.hour);
  let jour = `${p.year}-${p.month}-${p.day}`;
  if (heure < DEBUT_JOURNEE) {
    const v = new Date(`${jour}T12:00:00Z`);
    v.setUTCDate(v.getUTCDate() - 1);
    jour = v.toISOString().slice(0, 10);
  }
  return { heure, jour };
}

/** Le passage du cron : à 20 h à Paris, si rien n'est fait aujourd'hui. */
export async function rappelDuSoir(kv: KV, maintenant: Date, recuperer?: Recuperer): Promise<'pas-l-heure' | 'deja-fait' | number> {
  const { heure, jour } = aParis(maintenant);
  if (heure !== HEURE_RAPPEL) return 'pas-l-heure';
  const s = JSON.parse((await kv.get('sauvegarde')) ?? 'null') as { journal?: Record<string, { cartes?: number }> } | null;
  if ((s?.journal?.[jour]?.cartes ?? 0) > 0) return 'deja-fait';
  return envoyer(kv, recuperer);
}
