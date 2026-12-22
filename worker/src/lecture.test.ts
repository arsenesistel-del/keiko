import { describe, expect, it } from 'vitest';
import { traiter, type Env } from './index';

function kv() {
  const m = new Map<string, string>();
  return {
    get: async (k: string) => m.get(k) ?? null,
    put: async (k: string, v: string) => void m.set(k, v),
    delete: async (k: string) => void m.delete(k),
  } as unknown as KVNamespace;
}
const PHRASE = 'une longue phrase';
const CLE = 'keiko_0123456789abcdef0123456789abcdef';
const hex = async (t: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const req = (methode: string, chemin: string, cle?: string, corps?: unknown) =>
  new Request(`https://keiko.example${chemin}`, {
    method: methode,
    headers: cle ? { authorization: `Bearer ${encodeURIComponent(cle)}` } : {},
    body: corps === undefined ? undefined : JSON.stringify(corps),
  });

async function pret() {
  const e: Env = { ANTHROPIC_API_KEY: 'x', KEIKO: kv(), ORIGINES: '', PLAFOND_USD: '5' };
  await traiter(req('POST', '/reclamer', undefined, { phrase: PHRASE }), e);
  const f = (m: string, c: string, k?: string, b?: unknown) => traiter(req(m, c, k, b), e);
  return f;
}

describe('accès en lecture', () => {
  it('fermé au départ : rien ne se dépose, rien ne se lit', async () => {
    const f = await pret();
    expect((await f('PUT', '/resultats', PHRASE, { a: 1 })).status).toBe(409);
    expect((await f('GET', '/resultats', CLE)).status).toBe(401);
    expect((await f('PUT', '/lecture', undefined, { empreinte: await hex(CLE) })).status).toBe(401);
    expect((await f('PUT', '/lecture', PHRASE, { empreinte: 'court' })).status).toBe(400);
  });

  it('la clé ne lit que les résultats, et la phrase secrète ne la remplace pas', async () => {
    const f = await pret();
    await f('PUT', '/sauvegarde', PHRASE, { secret: 1 });
    expect(await (await f('PUT', '/lecture', PHRASE, { empreinte: await hex(CLE) })).json()).toEqual({ ouvert: true, vu: null });
    expect((await f('PUT', '/resultats', PHRASE, { a: 1 })).status).toBe(200);
    expect(await (await f('GET', '/resultats', CLE)).json()).toEqual({ a: 1 });
    expect(((await (await f('GET', '/lecture', PHRASE)).json()) as any).vu).toMatch(/^\d{4}-/);
    for (const [m, c, b] of [
      ['GET', '/sauvegarde'],
      ['PUT', '/sauvegarde', {}],
      ['PUT', '/resultats', {}],
      ['GET', '/lecture'],
      ['PUT', '/lecture', { empreinte: null }],
    ] as const)
      expect((await f(m, c, CLE, b)).status, `${m} ${c}`).toBe(401);
    expect((await f('GET', '/resultats', PHRASE)).status).toBe(401);
    expect((await f('GET', '/resultats', `${CLE}0`)).status).toBe(401);
  });

  it('fermer efface la clé et la copie', async () => {
    const f = await pret();
    await f('PUT', '/lecture', PHRASE, { empreinte: await hex(CLE) });
    await f('PUT', '/resultats', PHRASE, { a: 1 });
    expect(await (await f('PUT', '/lecture', PHRASE, { empreinte: null })).json()).toEqual({ ouvert: false, vu: null });
    expect((await f('GET', '/resultats', CLE)).status).toBe(401);
    await f('PUT', '/lecture', PHRASE, { empreinte: await hex(CLE) });
    expect(await (await f('GET', '/resultats', CLE)).json()).toBeNull();
  });
});
