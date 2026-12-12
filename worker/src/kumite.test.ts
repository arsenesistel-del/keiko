import { describe, expect, it } from 'vitest';
import { traiter, type Env } from './index';
import { lireKumite } from './kumite';

function kv() {
  const m = new Map<string, string>();
  return { get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => void m.set(k, v) } as unknown as KVNamespace;
}
const ORIGINE = 'https://arsenesistel-del.github.io';
const env = (): Env => ({ ANTHROPIC_API_KEY: 'x', KEIKO: kv(), ORIGINES: ORIGINE, PLAFOND_USD: '5' });
const req = (chemin: string, corps?: unknown, phrase?: string) =>
  new Request(`https://keiko.example${chemin}`, {
    method: corps ? 'POST' : 'GET',
    headers: { origin: ORIGINE, 'content-type': 'application/json', ...(phrase ? { authorization: `Bearer ${encodeURIComponent(phrase)}` } : {}) },
    body: corps ? JSON.stringify(corps) : undefined,
  });

const client = (sortie: unknown) => {
  const vus: any[] = [];
  return {
    vus,
    messages: {
      create: async (p: any) => {
        vus.push(p);
        return { stop_reason: 'end_turn', usage: { input_tokens: 1000, output_tokens: 200 }, content: [{ type: 'text', text: JSON.stringify(sortie) }] };
      },
    },
  } as any;
};

const cibles = [{ id: 'bayokatta', ja: '～ばよかった', sens: 'regretter' }];
const base = { sujet: 'Ta semaine', cibles, messages: [] as any[] };

async function brancher(e: Env) {
  await traiter(req('/reclamer', { phrase: 'une longue phrase' }), e);
}

describe('kumite', () => {
  it('valide les demandes', () => {
    expect(lireKumite({ ...base, action: 'tour' })).not.toBeNull();
    expect(lireKumite({ ...base, action: 'aide' })).toBeNull(); // pas d'idée
    expect(lireKumite({ ...base, action: 'bilan' })).toBeNull(); // rien dit
    expect(lireKumite({ ...base, action: 'tour', cibles: Array(7).fill(cibles[0]) })).toBeNull();
    expect(
      lireKumite({ ...base, action: 'tour', messages: [{ role: 'user', content: 'a' }, { role: 'user', content: 'b' }] }),
    ).toBeNull();
  });

  it("ouvre la conversation avec Haiku et l'indication de scène", async () => {
    const e = env();
    await brancher(e);
    const c = client({ reponse: 'やあ！', traduction: 'Salut !' });
    const r = await traiter(req('/kumite', { ...base, action: 'tour' }, 'une longue phrase'), e, c);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ reponse: 'やあ！', traduction: 'Salut !' });
    expect(c.vus[0].model).toBe('claude-haiku-5-5');
    expect(c.vus[0].messages[0].role).toBe('user');
    expect(c.vus[0].system).toContain('～ばよかった');
  });

  it('Riho virtuelle : la professeure, son étape et l’article', async () => {
    const e = env();
    await brancher(e);
    const c = client({ reponse: 'こんにちは！', traduction: 'Bonjour !' });
    const corps = { ...base, action: 'tour', role: 'riho', etape: 'Demande-lui comment s’est passée sa semaine.', article: 'Titre : 七夕そうめん' };
    const r = await traiter(req('/kumite', corps, 'une longue phrase'), e, c);
    expect(r.status).toBe(200);
    expect(c.vus[0].system).toContain('Riho');
    expect(c.vus[0].system).toContain('sa semaine');
    expect(c.vus[0].system).toContain('七夕そうめん');
    expect(c.vus[0].messages[0].content).toContain('レッスン');
    expect(lireKumite({ ...corps, role: 'autre' })).toBeNull();
    expect(lireKumite({ ...corps, article: 'x'.repeat(3001) })).toBeNull();
  });

  it('speech de départ : ses idées en phrases à apprendre, avec Sonnet', async () => {
    const e = env();
    await brancher(e);
    const c = client({ phrases: [{ ja: '来週は休みです。', kana: 'らいしゅうはやすみです。', fr: 'La semaine prochaine, je suis en vacances.' }] });
    const corps = { ...base, action: 'speech', idee: 'Je pars en Bretagne voir ma nièce.' };
    const r = await traiter(req('/kumite', corps, 'une longue phrase'), e, c);
    expect(r.status).toBe(200);
    expect(((await r.json()) as any).phrases).toHaveLength(1);
    expect(c.vus[0].model).toBe('claude-sonnet-5-5');
    expect(c.vus[0].messages[0].content).toContain('Bretagne');
    expect(lireKumite({ ...base, action: 'speech' })).toBeNull();
  });

  it('fait le bilan avec Sonnet et ne garde que les structures connues', async () => {
    const e = env();
    await brancher(e);
    const c = client({
      phrases: [{ dit: 'a', naturel: 'a', juste: true, remarque: '', categorie: 'aucune' }],
      employes: [{ id: 'bayokatta', phrase: 'a' }, { id: 'invente', phrase: 'a' }],
      occasions: [{ id: 'autre', dit: 'a', avec: 'b', remarque: 'c' }, { id: 'bayokatta', dit: 'a', avec: 'b', remarque: 'c' }],
      point_fort: 'p',
      a_travailler: 't',
    });
    const corps = { ...base, action: 'bilan', messages: [{ role: 'assistant', content: 'やあ' }, { role: 'user', content: 'a' }] };
    const r = await traiter(req('/kumite', corps, 'une longue phrase'), e, c);
    const b: any = await r.json();
    expect(c.vus[0].model).toBe('claude-sonnet-5-5');
    expect(b.employes.map((x: any) => x.id)).toEqual(['bayokatta']);
    expect(b.occasions.map((x: any) => x.id)).toEqual(['bayokatta']);
  });

  it('refuse sans phrase secrète', async () => {
    const e = env();
    await brancher(e);
    expect((await traiter(req('/kumite', { ...base, action: 'tour' }), e, client({}))).status).toBe(401);
  });
});
