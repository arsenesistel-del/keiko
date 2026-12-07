import { describe, expect, it } from 'vitest';
import { abonner, abonnements, aParis, clesVapid, enteteVapid, rappelDuSoir } from './push';

function kv() {
  const m = new Map<string, string>();
  return { m, get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => void m.set(k, v) } as any;
}

const b64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0));

describe('rappel du soir', () => {
  it('crée les clés une fois et signe un en-tête VAPID vérifiable', async () => {
    const k = kv();
    const c = await clesVapid(k);
    expect((await clesVapid(k)).publique).toBe(c.publique);
    expect(b64(c.publique)).toHaveLength(65);
    const h = await enteteVapid('https://fcm.googleapis.com/fcm/send/abc', c);
    const [, t, cle] = h.match(/^vapid t=([^,]+), k=(.+)$/)!;
    expect(cle).toBe(c.publique);
    const [e, p, s] = t.split('.');
    expect(JSON.parse(new TextDecoder().decode(b64(p)))).toMatchObject({ aud: 'https://fcm.googleapis.com' });
    const pub = await crypto.subtle.importKey('raw', b64(c.publique), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, b64(s), new TextEncoder().encode(`${e}.${p}`))).toBe(true);
  });

  it('20 h à Paris, hiver comme été ; la journée commence à 4 h', () => {
    expect(aParis(new Date('2026-12-07T19:00:00Z'))).toEqual({ heure: 20, jour: '2026-12-07' });
    expect(aParis(new Date('2026-07-07T18:00:00Z'))).toEqual({ heure: 20, jour: '2026-07-07' });
    expect(aParis(new Date('2026-12-08T01:30:00Z')).jour).toBe('2026-12-07');
  });

  it('n’envoie qu’à 20 h, si rien n’est fait, et oublie les abonnements morts', async () => {
    const k = kv();
    await abonner(k, { endpoint: 'https://push.example/a' });
    await abonner(k, { endpoint: 'https://push.example/b' });
    await abonner(k, { endpoint: 'https://push.example/a' });
    expect(await abonnements(k)).toHaveLength(2);
    const vus: string[] = [];
    const recuperer = async (url: string) => {
      vus.push(url);
      return new Response(null, { status: url.endsWith('/b') ? 410 : 201 });
    };
    expect(await rappelDuSoir(k, new Date('2026-12-07T18:00:00Z'), recuperer)).toBe('pas-l-heure');
    k.m.set('sauvegarde', JSON.stringify({ journal: { '2026-12-07': { cartes: 12 } } }));
    expect(await rappelDuSoir(k, new Date('2026-12-07T19:00:00Z'), recuperer)).toBe('deja-fait');
    k.m.set('sauvegarde', JSON.stringify({ journal: { '2026-12-06': { cartes: 12 } } }));
    expect(await rappelDuSoir(k, new Date('2026-12-07T19:00:00Z'), recuperer)).toBe(1);
    expect(vus.sort()).toEqual(['https://push.example/a', 'https://push.example/b']);
    expect(await abonnements(k)).toEqual([{ endpoint: 'https://push.example/a' }]);
  });
});
