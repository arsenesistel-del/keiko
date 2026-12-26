import { describe, expect, it } from 'vitest';
import { traiter, type Env } from './index';
import { enTexte, regrouper } from './cours';

function kv() {
  const m = new Map<string, string>();
  return { get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => void m.set(k, v), m } as unknown as KVNamespace;
}
const ORIGINE = 'https://arsenesistel-del.github.io';
const PHRASE = 'une longue phrase';
const env = (cle = 'sx'): Env => ({ ANTHROPIC_API_KEY: 'x', SONIOX_API_KEY: cle || undefined, KEIKO: kv(), ORIGINES: ORIGINE, PLAFOND_USD: '5' });
const auth = { origin: ORIGINE, authorization: `Bearer ${encodeURIComponent(PHRASE)}` };
const brancher = (e: Env) =>
  traiter(new Request('https://k.example/reclamer', { method: 'POST', headers: { origin: ORIGINE, 'content-type': 'application/json' }, body: JSON.stringify({ phrase: PHRASE }) }), e);

const jetons = [
  { text: 'こんにちは', start_ms: 0, end_ms: 800, speaker: '1', language: 'ja' },
  { text: '。', start_ms: 800, end_ms: 900, speaker: '1', language: 'ja' },
  { text: 'こんにちは', start_ms: 1200, end_ms: 2000, speaker: '2', language: 'ja' },
  { text: ' euh', start_ms: 2000, end_ms: 2300, speaker: '2', language: 'fr' },
  { text: ' comment dire', start_ms: 2300, end_ms: 3000, speaker: '2', language: 'fr' },
  { text: '週末', start_ms: 9000, end_ms: 9500, speaker: '2', language: 'ja' },
];

describe('cours enregistré', () => {
  it('regroupe les jetons en prises de parole, avec la part de chaque langue', () => {
    const t = regrouper(jetons);
    expect(t).toHaveLength(3); // le silence de 6 s coupe la voix 2
    expect(t[1]).toMatchObject({ qui: '2', texte: 'こんにちは euh comment dire', ja: 5, fr: 14 });
    expect(enTexte(t, '2')).toContain('[0:01] Élève : こんにちは euh');
  });

  it('envoie le fichier à Soniox, suit la transcription, efface tout une fois rendue', async () => {
    const e = env();
    await brancher(e);
    const vus: string[] = [];
    let statut = 'processing';
    const sx = async (url: string, init?: RequestInit) => {
      vus.push(`${init?.method ?? 'GET'} ${url.replace('https://api.soniox.com', '')}`);
      expect((init?.headers as any).authorization).toBe('Bearer sx');
      if (url.endsWith('/v1/files')) return Response.json({ id: 'f1' });
      if (url.endsWith('/v1/transcriptions')) {
        const b = JSON.parse(init!.body as string);
        expect(b).toMatchObject({ file_id: 'f1', enable_speaker_diarization: true, language_hints: ['ja', 'fr'] });
        return Response.json({ id: 't1' });
      }
      if (init?.method === 'DELETE') return new Response(null, { status: 204 });
      if (url.endsWith('/transcript')) return Response.json({ tokens: jetons });
      return Response.json({ status: statut });
    };
    const r = await traiter(
      new Request('https://k.example/cours/audio?nom=cours riho.m4a', { method: 'POST', headers: { ...auth, 'content-type': 'audio/mp4' }, body: new Uint8Array([1, 2, 3]) }),
      e,
      undefined,
      sx,
    );
    expect(await r.json()).toEqual({ id: 't1', fichier: 'f1' });
    const suivre = () => traiter(new Request('https://k.example/cours/suivre?id=t1&fichier=f1', { headers: auth }), e, undefined, sx);
    expect(await (await suivre()).json()).toEqual({ statut: 'attente' });
    statut = 'completed';
    const pret: any = await (await suivre()).json();
    expect(pret.statut).toBe('pret');
    expect(pret.duree).toBe(9500);
    expect(vus).toContain('DELETE /v1/files/f1');
    expect(vus).toContain('DELETE /v1/transcriptions/t1');
    // Ensuite, c'est le KV qui répond.
    const n = vus.length;
    expect(((await (await suivre()).json()) as any).statut).toBe('pret');
    expect(vus.length).toBe(n);
  });

  it('dit clairement quand la clé Soniox manque', async () => {
    const e = env('');
    await brancher(e);
    const r = await traiter(new Request('https://k.example/cours/audio', { method: 'POST', headers: auth, body: new Uint8Array([1]) }), e);
    expect(r.status).toBe(503);
  });

  it('fait le bilan avec Sonnet, en connaissant le point du cours précédent', async () => {
    const e = env();
    await brancher(e);
    const vus: any[] = [];
    const bilan = { resume: 'r', francais: [], fautes: [], reussites: [], a_travailler: 't', vocabulaire: [], a_preparer: ['p'], riho: [{ question: { ja: '', fr: '' }, ja: '元気です', kana: 'げんきです', fr: 'Ça va.', aussi: [], variantes: [] }] };
    const client = {
      messages: {
        create: async (p: any) => {
          vus.push(p);
          return { stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10 }, content: [{ type: 'text', text: JSON.stringify(bilan) }] };
        },
      },
    } as any;
    const corps = { tours: regrouper(jetons), eleve: '2', precedent: 'les particules' };
    const r = await traiter(
      new Request('https://k.example/cours/bilan', { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify(corps) }),
      e,
      client,
    );
    expect(await r.json()).toEqual(bilan);
    expect(vus[0].model).toBe('claude-sonnet-5-5');
    expect(vus[0].system).toContain('les particules');
    expect(vus[0].messages[0].content).toContain('Élève');
  });
});
