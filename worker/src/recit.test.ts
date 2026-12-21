import { describe, expect, it } from 'vitest';
import { traiter, type Env } from './index';
import { lireRecit } from './recit';

function kv() {
  const m = new Map<string, string>();
  return { get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => void m.set(k, v) } as unknown as KVNamespace;
}
const ORIGINE = 'https://arsenesistel-del.github.io';
const env = (): Env => ({ ANTHROPIC_API_KEY: 'x', KEIKO: kv(), ORIGINES: ORIGINE, PLAFOND_USD: '5' });
const req = (chemin: string, corps: unknown, phrase?: string) =>
  new Request(`https://keiko.example${chemin}`, {
    method: 'POST',
    headers: { origin: ORIGINE, 'content-type': 'application/json', ...(phrase ? { authorization: `Bearer ${encodeURIComponent(phrase)}` } : {}) },
    body: JSON.stringify(corps),
  });
const PHRASE = 'une longue phrase';

const sortie = {
  naturel: '週末は友達とヴァロラントをしました。',
  phrases: Array(6).fill({ dit: '友達とゲームした', naturel: '友達とゲームをしました', remarque: 'Particule を.' }),
  mots: [{ fr: 'classé', ja: 'ランク戦', kana: 'らんくせん' }],
  progres: 'Moins de français.',
  conseil: 'Enchaîne avec それで.',
};

describe('4・3・2', () => {
  it('valide la demande', () => {
    expect(lireRecit({ sujet: 'Ton week-end', versions: [{ texte: 'あ', secondes: 90 }] })).not.toBeNull();
    expect(lireRecit({ sujet: 'x', versions: [] })).toBeNull();
    expect(lireRecit({ sujet: 'x', versions: [{ texte: '', secondes: 90 }] })).toBeNull();
    expect(lireRecit({ sujet: 'x', versions: Array(4).fill({ texte: 'a', secondes: 1 }) })).toBeNull();
  });

  it('rend le bilan de Sonnet, borné', async () => {
    const e = env();
    await traiter(req('/reclamer', { phrase: PHRASE }), e);
    const vus: any[] = [];
    const client = {
      messages: {
        create: async (p: any) => {
          vus.push(p);
          return {
            stop_reason: 'end_turn',
            usage: { input_tokens: 1000, output_tokens: 500 },
            content: [{ type: 'text', text: JSON.stringify(sortie) }],
          };
        },
      },
    } as any;
    const r = await traiter(
      req(
        '/recit',
        {
          sujet: 'Ton week-end',
          versions: [
            { texte: '週末はえっと友達と', secondes: 90 },
            { texte: '週末は友達とゲーム', secondes: 60 },
            { texte: '週末は友達とゲームした', secondes: 45 },
          ],
        },
        PHRASE,
      ),
      e,
      client,
    );
    expect(r.status).toBe(200);
    const b = (await r.json()) as any;
    expect(b.phrases).toHaveLength(4);
    expect(vus[0].model).toBe('claude-sonnet-5-5');
    expect(vus[0].messages[0].content).toContain('Version 3 (45 s)');
  });

  it('sans phrase secrète : 401', async () => {
    const r = await traiter(req('/recit', { sujet: 'x', versions: [{ texte: 'a', secondes: 1 }] }), env());
    expect(r.status).toBe(401);
  });
});
