import { describe, expect, it } from 'vitest';
import { traiter, type Env } from './index';

function kv() {
  const m = new Map<string, string>();
  return {
    get: async (k: string) => m.get(k) ?? null,
    put: async (k: string, v: string) => void m.set(k, v),
  } as unknown as KVNamespace;
}

const ORIGINE = 'https://arsenesistel-del.github.io';
const env = (): Env => ({ ANTHROPIC_API_KEY: 'x', KEIKO: kv(), ORIGINES: ORIGINE, PLAFOND_USD: '5' });

const faux = (verdict = 'juste') => {
  let appels = 0;
  return {
    get appels() {
      return appels;
    },
    messages: {
      create: async () => {
        appels++;
        return {
          stop_reason: 'end_turn',
          usage: { input_tokens: 1000, output_tokens: 200 },
          content: [{ type: 'text', text: JSON.stringify({ verdict, correction: 'c', explication: 'e', structure: true, categorie: 'aucune' }) }],
        };
      },
    },
  } as any;
};

const req = (chemin: string, corps?: unknown, phrase?: string) =>
  new Request(`https://keiko.example${chemin}`, {
    method: corps ? 'POST' : 'GET',
    headers: { origin: ORIGINE, 'content-type': 'application/json', ...(phrase ? { authorization: `Bearer ${encodeURIComponent(phrase)}` } : {}) },
    body: corps ? JSON.stringify(corps) : undefined,
  });

const demande = {
  id: 'hazu.3.0',
  kata: { ja: '～はずだ', sens: 'Normalement…', jointures: ['V + はずだ'] },
  idee: 'Il devrait arriver bientôt.',
  attendues: ['もうすぐ着くはずだ'],
  reponse: 'もうすぐ来るはずだ',
};

describe('serveur', () => {
  it('réclame la phrase une fois, puis la vérifie', async () => {
    const e = env();
    expect(await (await traiter(req('/etat'), e)).json()).toEqual({ reclame: false, ok: false });
    expect((await traiter(req('/reclamer', { phrase: 'court' }), e)).status).toBe(400);
    expect((await traiter(req('/reclamer', { phrase: 'une longue phrase' }), e)).status).toBe(200);
    expect((await traiter(req('/reclamer', { phrase: 'une autre phrase' }), e)).status).toBe(403);
    const etat = await (await traiter(req('/etat', undefined, 'une longue phrase'), e)).json();
    expect(etat).toMatchObject({ reclame: true, ok: true, depense: 0, plafond: 5 });
    const e2 = env();
    await traiter(req('/reclamer', { phrase: 'théière d’été' }), e2);
    expect(await (await traiter(req('/etat', undefined, 'théière d’été'), e2)).json()).toMatchObject({ ok: true });
  });

  it('juge, compte la dépense et garde le jugement', async () => {
    const e = env();
    await traiter(req('/reclamer', { phrase: 'une longue phrase' }), e);
    const c = faux();
    expect((await traiter(req('/juger', demande), e, c)).status).toBe(401);
    const r = await traiter(req('/juger', demande, 'une longue phrase'), e, c);
    expect(r.headers.get('access-control-allow-origin')).toBe(ORIGINE);
    expect(await r.json()).toMatchObject({ verdict: 'juste' });
    const r2 = await (await traiter(req('/juger', demande, 'une longue phrase'), e, c)).json();
    expect(r2).toMatchObject({ cache: true });
    expect(c.appels).toBe(1);
    const etat: any = await (await traiter(req('/etat', undefined, 'une longue phrase'), e)).json();
    expect(etat.depense).toBeCloseTo(0.0002);
  });

  it('s’arrête au plafond', async () => {
    const e = { ...env(), PLAFOND_USD: '0' };
    await traiter(req('/reclamer', { phrase: 'une longue phrase' }), e);
    expect((await traiter(req('/juger', demande, 'une longue phrase'), e, faux())).status).toBe(429);
  });

  it('refuse une demande mal formée', async () => {
    const e = env();
    await traiter(req('/reclamer', { phrase: 'une longue phrase' }), e);
    expect((await traiter(req('/juger', { ...demande, reponse: '' }, 'une longue phrase'), e, faux())).status).toBe(400);
  });

  it('garde la sauvegarde partagée', async () => {
    const e = env();
    await traiter(req('/reclamer', { phrase: 'une longue phrase' }), e);
    expect(await (await traiter(req('/sauvegarde', undefined, 'une longue phrase'), e)).json()).toBeNull();
    const put = new Request('https://keiko.example/sauvegarde', {
      method: 'PUT',
      headers: { origin: ORIGINE, authorization: 'Bearer une longue phrase' },
      body: JSON.stringify({ cartes: { a: 1 } }),
    });
    expect((await traiter(put, e)).status).toBe(200);
    expect(await (await traiter(req('/sauvegarde', undefined, 'une longue phrase'), e)).json()).toEqual({ cartes: { a: 1 } });
    expect((await traiter(req('/sauvegarde'), e)).status).toBe(401);
  });

  it('converse : première réplique, puis refuse un historique mal formé', async () => {
    const e = env();
    await traiter(req('/reclamer', { phrase: 'une longue phrase' }), e);
    let recu: any;
    const c = {
      messages: {
        create: async (p: any) => {
          recu = p;
          return {
            stop_reason: 'end_turn',
            usage: { input_tokens: 500, output_tokens: 100 },
            content: [{ type: 'text', text: JSON.stringify({ reponse: 'いらっしゃいませ', traduction: 'Bienvenue', correction: '', remarque: '', mission_finie: false, structure_placee: false }) }],
          };
        },
      },
    } as any;
    const corps = { role: 'employé de konbini', mission: 'Achète un bentō.', messages: [] };
    const r = await traiter(req('/converser', corps, 'une longue phrase'), e, c);
    expect(await r.json()).toMatchObject({ reponse: 'いらっしゃいませ' });
    expect(recu.model).toBe('claude-sonnet-5-5');
    expect(recu.messages[0].role).toBe('user');
    const mauvais = { ...corps, messages: [{ role: 'assistant', content: 'x' }] };
    expect((await traiter(req('/converser', mauvais, 'une longue phrase'), e, c)).status).toBe(400);
  });

  it('corrige le journal parlé', async () => {
    const e = env();
    await traiter(req('/reclamer', { phrase: 'une longue phrase' }), e);
    const c = {
      messages: {
        create: async () => ({
          stop_reason: 'end_turn',
          usage: { input_tokens: 800, output_tokens: 400 },
          content: [{ type: 'text', text: JSON.stringify({ version_naturelle: 'v', corrections: [], commentaire: 'c' }) }],
        }),
      },
    } as any;
    expect(await (await traiter(req('/journal', { texte: '今日は仕事に行った。' }, 'une longue phrase'), e, c)).json()).toMatchObject({ version_naturelle: 'v' });
    expect((await traiter(req('/journal', { texte: '' }, 'une longue phrase'), e, c)).status).toBe(400);
  });
});
