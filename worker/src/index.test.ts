import { describe, expect, it } from 'vitest';
import { extraireTexte, lireFlux, nettoyerColle } from './article';
import { juger, traiter, type Env } from './index';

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

  it('lit l’article de Riho : flux, page, analyse gardée', async () => {
    const e = env();
    await traiter(req('/reclamer', { phrase: 'une longue phrase' }), e);
    const flux = `<rss><channel><item><title>七夕そうめん | Tanabata</title><link>https://meikasensei.com/beginners/tanabata/</link><pubDate>Fri, 10 Jul 2026 12:53:31 +0000</pubDate></item>
      <item><title><![CDATA[七夕そうめん &#124; Tanabata]]></title><link>https://meikasensei.com/intermediate/tanabata-2/</link><pubDate>Fri, 10 Jul 2026 12:53:10 +0000</pubDate></item></channel></rss>`;
    const page = `<html><head><meta property="og:title" content="日本レコード大賞 | Japan Record Awards | Meika Sensei" /></head><body><nav>ホーム</nav>
      <div class="entry-content"><p>Furigana ON/OFF</p><p>みなさん、<ruby>日本<rt>にほん</rt></ruby>の「レコード<ruby>大賞<rp>(</rp><rt>たいしょう</rt><rp>)</rp></ruby>」を<ruby>知<rt>し</rt></ruby>っていますか。</p>
      <p>This is English.</p><p>${'とても有名な音楽の賞です。'.repeat(5)}</p></div><footer>コメント</footer></body></html>`;
    let pages = 0;
    const recuperer = async (url: string) => {
      pages++;
      return new Response(url.endsWith('/feed/') ? flux : page);
    };
    let recu: any;
    const article = { titre: 'T', paragraphes: ['p'], resume_fr: 'r', vocabulaire: [], phrases_cles: [], structures: [], questions: [] };
    const c = {
      messages: {
        create: async (p: any) => {
          recu = p;
          return { stop_reason: 'end_turn', usage: { input_tokens: 3000, output_tokens: 2000 }, content: [{ type: 'text', text: JSON.stringify(article) }] };
        },
      },
    } as any;
    const liste = await (await traiter(req('/articles', undefined, 'une longue phrase'), e, c, recuperer)).json();
    expect(liste).toEqual([{ titre: '七夕そうめん | Tanabata', url: 'https://meikasensei.com/intermediate/tanabata-2/', date: '2026-07-10' }]);
    const url = 'https://meikasensei.com/intermediate/japan-record-awards-2/';
    expect((await traiter(req('/article', { url: 'https://exemple.com/x' }, 'une longue phrase'), e, c, recuperer)).status).toBe(400);
    expect(await (await traiter(req('/article', { url }, 'une longue phrase'), e, c, recuperer)).json()).toMatchObject({ titre: 'T', url });
    expect(recu.messages[0].content).toContain('みなさん、日本の「レコード大賞」を知っていますか。');
    expect(recu.messages[0].content).not.toContain('にほん');
    await traiter(req('/article', { url }, 'une longue phrase'), e, c, recuperer);
    expect(pages).toBe(2);
  });

  it('prépare l’épisode de la Saga, une seule fois', async () => {
    const e = env();
    await traiter(req('/reclamer', { phrase: 'une longue phrase' }), e);
    const analyse = { tournures: [], phrases: [{ fr: 'f', ja: 'j', kana: 'k', forme: '～はずだ' }], questions: [], mots: [] };
    let appels = 0;
    const c = {
      messages: {
        create: async (p: any) => {
          appels++;
          expect(p.messages[0].content).toContain('冬至');
          return { stop_reason: 'end_turn', usage: { input_tokens: 3000, output_tokens: 1500 }, content: [{ type: 'text', text: JSON.stringify(analyse) }] };
        },
      },
    } as any;
    const texte = 'Saga 1 · Épisode 1 · 冬至\n明日は冬至です。';
    expect((await traiter(req('/saga', { texte }), e, c)).status).toBe(401);
    expect((await traiter(req('/saga', { texte: '' }, 'une longue phrase'), e, c)).status).toBe(400);
    expect(await (await traiter(req('/saga', { texte }, 'une longue phrase'), e, c)).json()).toEqual(analyse);
    await traiter(req('/saga', { texte }, 'une longue phrase'), e, c);
    expect(appels).toBe(1);
  });

  it('donne les sous-titres japonais d’une vidéo, et les garde', async () => {
    const e = env();
    await traiter(req('/reclamer', { phrase: 'une longue phrase' }), e);
    const appels: string[] = [];
    const recuperer = async (url: string) => {
      appels.push(url);
      if (url.includes('/player'))
        return Response.json({
          videoDetails: { title: 'カジュアルな日本語' },
          captions: { playerCaptionsTracklistRenderer: { captionTracks: [{ baseUrl: 'https://www.youtube.com/api/timedtext?v=A8GE2aUMzco&lang=en', languageCode: 'en' }, { baseUrl: 'https://www.youtube.com/api/timedtext?v=A8GE2aUMzco&lang=ja&kind=asr', languageCode: 'ja', kind: 'asr' }] } },
        });
      return Response.json({ events: [{ tStartMs: 0, dDurationMs: 4000, segs: [{ utf8: 'みなさん' }, { utf8: 'こんにちは' }] }, { tStartMs: 3000, segs: [{ utf8: '\n' }] }, { tStartMs: 3500, dDurationMs: 2000, segs: [{ utf8: '今日は' }] }] });
    };
    expect((await traiter(req('/sous-titres?v=court', undefined, 'une longue phrase'), e, undefined, recuperer)).status).toBe(400);
    const st = await (await traiter(req('/sous-titres?v=A8GE2aUMzco', undefined, 'une longue phrase'), e, undefined, recuperer)).json();
    expect(st).toMatchObject({ titre: 'カジュアルな日本語', auto: true, lignes: [{ debut: 0, fin: 3.5, texte: 'みなさんこんにちは' }, { debut: 3.5, fin: 5.5, texte: '今日は' }] });
    expect(appels[1]).toContain('lang=ja');
    expect(appels[1]).toContain('fmt=json3');
    await traiter(req('/sous-titres?v=A8GE2aUMzco', undefined, 'une longue phrase'), e, undefined, recuperer);
    expect(appels).toHaveLength(2);
    expect((await traiter(req('/sous-titres?v=A8GE2aUMzco'), env(), undefined, recuperer)).status).toBe(401);
  });

  it('extrait le texte sans furigana ni anglais', () => {
    const { titre, texte } = extraireTexte('<title>猫 | Cats | Meika Sensei</title><article><p><ruby>猫<rt>ねこ</rt></ruby>が<br>好き</p><p>Cats</p></article>');
    expect(titre).toBe('猫 | Cats');
    expect(texte).toBe('猫が\n好き');
    expect(lireFlux('<item><link>http://meikasensei.com/intermediate/x/</link></item>')).toEqual([]);
    const colle = `${'今日きょうは雨あめです。'.repeat(30)}\n\nmeikasensei.com\nスポンサーリンク\n- Thank you for sharing! -\nOTHER POSTS`;
    expect(nettoyerColle(colle)).toBe(`${'今日きょうは雨あめです。'.repeat(30)}\n\nmeikasensei.com`);
  });
});

describe('juger à l’oral', () => {
  it('dit à l’IA que seul le son compte, et lui donne la lecture', async () => {
    const vus: any[] = [];
    const client = { messages: { create: async (x: any) => (vus.push(x), faux().messages.create()) } } as any;
    await juger({ ...demande, reponse: 'ドリオに', oral: { lecture: 'どりおに' } }, client);
    await juger(demande, client);
    expect(vus[0].system).toContain('DITE À VOIX HAUTE');
    expect(vus[0].messages[0].content).toContain('どりおに');
    expect(vus[1].system).not.toContain('DITE À VOIX HAUTE');
  });
});

describe('juger sans structure imposée', () => {
  it('ne reproche pas la tournure quand aucune n’est annoncée (article de Riho)', async () => {
    const vus: any[] = [];
    const client = { messages: { create: async (x: any) => (vus.push(x), faux().messages.create()) } } as any;
    await juger({ ...demande, libre: true }, client);
    await juger(demande, client);
    expect(vus[0].system).toContain('AUCUNE STRUCTURE');
    expect(vus[0].messages[0].content).toContain('Aucune structure imposée');
    expect(vus[0].messages[0].content).not.toContain('Structure imposée :');
    expect(vus[1].system).not.toContain('AUCUNE STRUCTURE');
  });
});
