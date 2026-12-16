import { describe, expect, it } from 'vitest';
import { traiter, type Env } from './index';
import { lireDemandeVoix } from './voix';

function kv() {
  const m = new Map<string, unknown>();
  return {
    get: async (k: string) => (m.has(k) ? m.get(k) : null),
    put: async (k: string, v: unknown) => void m.set(k, v),
    m,
  } as unknown as KVNamespace & { m: Map<string, unknown> };
}
const ORIGINE = 'https://arsenesistel-del.github.io';
const PHRASE = 'une longue phrase';
const env = (cle = 'el'): Env => ({ ANTHROPIC_API_KEY: 'x', ELEVENLABS_API_KEY: cle || undefined, KEIKO: kv(), ORIGINES: ORIGINE, PLAFOND_USD: '5' });
const auth = { origin: ORIGINE, authorization: `Bearer ${encodeURIComponent(PHRASE)}`, 'content-type': 'application/json' };
const brancher = (e: Env) =>
  traiter(
    new Request('https://k.example/reclamer', {
      method: 'POST',
      headers: { origin: ORIGINE, 'content-type': 'application/json' },
      body: JSON.stringify({ phrase: PHRASE }),
    }),
    e,
  );
const voix = (e: Env, corps: unknown, el?: (u: string, i?: RequestInit) => Promise<Response>, entetes: Record<string, string> = auth) =>
  traiter(new Request('https://k.example/voix', { method: 'POST', headers: entetes, body: JSON.stringify(corps) }), e, undefined, el);

describe('voix ElevenLabs', () => {
  it('lit la demande et borne la vitesse', () => {
    expect(lireDemandeVoix({ texte: 'こんにちは', voix: 'abcDEF123456', vitesse: 3 })).toEqual({
      texte: 'こんにちは',
      voix: 'abcDEF123456',
      vitesse: 1.2,
    });
    expect(lireDemandeVoix({ texte: '', voix: 'abcDEF123456' })).toBeNull();
    expect(lireDemandeVoix({ texte: 'x', voix: '../etc' })).toBeNull();
  });

  it('rend le son, puis le reprend du cache sans rappeler ElevenLabs', async () => {
    const e = env();
    await brancher(e);
    let appels = 0;
    let corps: any;
    const el = async (url: string, init?: RequestInit) => {
      appels++;
      expect(url).toBe('https://api.elevenlabs.io/v1/text-to-speech/abcDEF123456?output_format=mp3_44100_64');
      expect((init?.headers as any)['xi-api-key']).toBe('el');
      corps = JSON.parse(init!.body as string);
      return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'audio/mpeg' } });
    };
    const d = { texte: 'おはよう', voix: 'abcDEF123456', vitesse: 0.9 };
    const r = await voix(e, d, el);
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toBe('audio/mpeg');
    expect([...new Uint8Array(await r.arrayBuffer())]).toEqual([1, 2, 3]);
    expect(corps.language_code).toBe('ja');
    expect(corps.voice_settings.speed).toBe(0.9);
    const r2 = await voix(e, d, el);
    expect(r2.status).toBe(200);
    expect(appels).toBe(1);
  });

  it('sans clé : 503, sans phrase : 401, au-delà du plafond : 429', async () => {
    const sans = env('');
    await brancher(sans);
    expect((await voix(sans, { texte: 'a', voix: 'abcDEF123456' })).status).toBe(503);
    const e = env();
    await brancher(e);
    expect((await voix(e, { texte: 'a', voix: 'abcDEF123456' }, undefined, { origin: ORIGINE })).status).toBe(401);
    e.VOIX_PLAFOND = '3';
    expect((await voix(e, { texte: 'あいうえお', voix: 'abcDEF123456' })).status).toBe(429);
  });

  it('liste les voix du compte, japonaises d\u2019abord', async () => {
    const e = env();
    await brancher(e);
    const el = async () =>
      Response.json({
        voices: [
          { voice_id: 'aaaaaaaaaa', name: 'Sarah', labels: { gender: 'female', accent: 'american' } },
          { voice_id: 'bbbbbbbbbb', name: 'Yuki', labels: { gender: 'female', language: 'ja' }, preview_url: 'https://x/p.mp3' },
          { voice_id: '../bad', name: 'X' },
        ],
      });
    const r = await traiter(new Request('https://k.example/voix/liste', { headers: auth }), e, undefined, el);
    const j = (await r.json()) as any;
    expect(j.voix.map((v: any) => v.id)).toEqual(['bbbbbbbbbb', 'aaaaaaaaaa']);
    expect(j.utilise).toBe(0);
  });
});
