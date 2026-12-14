import { describe, expect, it } from 'vitest';
import { traiter, type Env } from './index';

function kv() {
  const m = new Map<string, string>();
  return { get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => void m.set(k, v), m } as unknown as KVNamespace;
}
const ORIGINE = 'https://arsenesistel-del.github.io';
const PHRASE = 'une longue phrase';
const env = (cle = 'sx'): Env => ({ ANTHROPIC_API_KEY: 'x', SONIOX_API_KEY: cle || undefined, KEIKO: kv(), ORIGINES: ORIGINE, PLAFOND_USD: '5' });
const auth = { origin: ORIGINE, authorization: `Bearer ${encodeURIComponent(PHRASE)}` };
const brancher = (e: Env) =>
  traiter(
    new Request('https://k.example/reclamer', {
      method: 'POST',
      headers: { origin: ORIGINE, 'content-type': 'application/json' },
      body: JSON.stringify({ phrase: PHRASE }),
    }),
    e,
  );
const demander = (e: Env, entetes: Record<string, string>, sx?: (u: string, i?: RequestInit) => Promise<Response>) =>
  traiter(new Request('https://k.example/micro/cle', { method: 'POST', headers: entetes }), e, undefined, sx);

describe('micro : clé Soniox temporaire', () => {
  it('donne une clé temporaire, la vraie ne sort pas', async () => {
    const e = env();
    await brancher(e);
    let corps: any;
    const sx = async (url: string, init?: RequestInit) => {
      expect(url).toBe('https://api.soniox.com/v1/auth/temporary-api-key');
      expect((init?.headers as any).authorization).toBe('Bearer sx');
      corps = JSON.parse(init!.body as string);
      return Response.json({ api_key: 'snx_temp_abc', expires_at: '2026-12-15T00:10:00Z' }, { status: 201 });
    };
    const r = await demander(e, auth, sx);
    expect(r.status).toBe(200);
    const j = await r.json();
    expect(j).toEqual({ cle: 'snx_temp_abc', expire: '2026-12-15T00:10:00Z' });
    expect(JSON.stringify(j)).not.toContain('"sx"');
    expect(corps.usage_type).toBe('transcribe_websocket');
    expect(r.headers.get('access-control-allow-origin')).toBe(ORIGINE);
  });

  it('refuse sans la phrase secrète', async () => {
    const e = env();
    await brancher(e);
    const r = await demander(e, { origin: ORIGINE });
    expect(r.status).toBe(401);
  });

  it('dit quand la clé Soniox manque ou quand Soniox refuse', async () => {
    const e = env('');
    await brancher(e);
    expect((await demander(e, auth)).status).toBe(503);
    const f = env();
    await brancher(f);
    expect((await demander(f, auth, async () => new Response('non', { status: 401 }))).status).toBe(502);
  });
});
