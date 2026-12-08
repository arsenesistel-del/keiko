// L'article de Riho : il est publié sur meikasensei.com (section « For Intermediate »).
// Le serveur lit le flux RSS pour proposer les derniers, récupère la page, en tire le texte
// (sans les furigana), puis demande à Claude de préparer la semaine de cours.

import type Anthropic from '@anthropic-ai/sdk';

export const SITE = 'meikasensei.com';

export interface ArticleListe {
  titre: string;
  url: string;
  date: string;
}

const entites: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  '#8217': '’',
  '#8216': '‘',
  '#8211': '–',
  '#038': '&',
};
export const decoder = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (m, d) => entites[`#${d}`] ?? String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => entites[n] ?? m);

/** Les articles « intermediate » du flux, du plus récent au plus ancien. */
export function lireFlux(xml: string, max = 12): ArticleListe[] {
  const res: ArticleListe[] = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const champ = (n: string) => decoder(item.match(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`))?.[1] ?? '').trim();
    const url = champ('link');
    if (!estUrlArticle(url) || !url.includes('/intermediate/')) continue;
    const d = new Date(champ('pubDate'));
    res.push({ titre: champ('title'), url, date: isNaN(+d) ? '' : d.toISOString().slice(0, 10) });
    if (res.length >= max) break;
  }
  return res;
}

export function estUrlArticle(s: unknown): s is string {
  if (typeof s !== 'string' || s.length > 300) return false;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' && (u.hostname === SITE || u.hostname === `www.${SITE}`);
  } catch {
    return false;
  }
}

const JAPONAIS = /[぀-ヿ㐀-鿿]/;

/** Le texte de la page : sans furigana, sans balises, une ligne par bloc, seulement les lignes en japonais. */
export function extraireTexte(html: string): { titre: string; texte: string } {
  const titre = decoder(html.match(/<meta property="og:title" content="([^"]*)"/)?.[1] ?? html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '')
    .replace(/\s*[|｜]\s*Meika Sensei.*$/i, '')
    .trim();
  // Le corps de l'article (WordPress), sinon <article>, sinon toute la page.
  const debut = html.search(/<div[^>]+class="[^"]*(entry-content|post_content|article-body|entry-body)[^"]*"/);
  let corps = debut >= 0 ? html.slice(debut) : (html.match(/<article[\s\S]*?<\/article>/)?.[0] ?? html);
  const fin = corps.search(/<(footer|aside)\b|class="[^"]*(sharedaddy|share|related|comments?-area|comment-respond)[^"]*"/);
  if (fin > 200) corps = corps.slice(0, fin);
  const texte = decoder(
    corps
      .replace(/<(script|style|noscript|svg|iframe|rt|rp)\b[\s\S]*?<\/\1>/gi, '')
      .replace(/<(br|\/p|\/h[1-6]|\/li|\/div|\/blockquote|\/tr)\b[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 2 && JAPONAIS.test(l) && !/furigana/i.test(l));
  // Les doublons (menus répétés) ne servent à rien.
  return { titre, texte: [...new Set(texte)].join('\n').slice(0, 14000) };
}

const FIN_DE_PAGE = ['スポンサーリンク', 'Thank you for sharing', 'OTHER POSTS YOU MIGHT LIKE', 'Buy Me a Coffee', 'コメントを書き込む'];

/** Un texte copié depuis la page : on coupe le pied de page (articles liés, commentaires, menus). */
export function nettoyerColle(texte: string): string {
  let fin = texte.length;
  for (const m of FIN_DE_PAGE) {
    const i = texte.indexOf(m);
    if (i > 200 && i < fin) fin = i;
  }
  return texte.slice(0, fin).trim().slice(0, 14000);
}

export interface Article {
  titre: string;
  /** Le texte de l'article, mot pour mot, découpé en paragraphes. */
  paragraphes: string[];
  resume_fr: string;
  vocabulaire: { mot: string; lecture: string; sens: string }[];
  phrases_cles: { ja: string; fr: string; note: string }[];
  structures: { forme: string; sens: string; exemple: string }[];
  questions: { ja: string; fr: string; amorce: string; mots: string[]; exemple: string; exemple_fr: string }[];
  /** Le fil pour raconter l'article : 4 à 6 étapes, dans l'ordre. */
  trame: { ja: string; fr: string; mots: string[] }[];
}

const tableau = (props: Record<string, unknown>) => ({
  type: 'array',
  items: { type: 'object', properties: props, required: Object.keys(props), additionalProperties: false },
});
const S = { type: 'string' };

const SCHEMA_ARTICLE = {
  type: 'object',
  properties: {
    titre: S,
    paragraphes: { type: 'array', items: S },
    resume_fr: S,
    vocabulaire: tableau({ mot: S, lecture: S, sens: S }),
    phrases_cles: tableau({ ja: S, fr: S, note: S }),
    structures: tableau({ forme: S, sens: S, exemple: S }),
    questions: tableau({ ja: S, fr: S, amorce: S, mots: { type: 'array', items: S }, exemple: S, exemple_fr: S }),
    trame: tableau({ ja: S, fr: S, mots: { type: 'array', items: S } }),
  },
  required: ['titre', 'paragraphes', 'resume_fr', 'vocabulaire', 'phrases_cles', 'structures', 'questions', 'trame'],
  additionalProperties: false,
} as const;

const CONSIGNE_ARTICLE = `Tu prépares un apprenant francophone (niveau N3+, vise le N2) à son cours de conversation. Sa professeure, Riho, lui envoie un article de son blog ; au cours, il le lit à voix haute avec elle, puis elle lui pose des questions sur l'article et bifurque vite sur sa vie, ses goûts, ses avis.

Tu reçois le texte brut de la page (avec du bruit : menus, légendes, liens, parfois une traduction anglaise). Rends :
- "titre" : le titre japonais de l'article.
- "paragraphes" : le texte japonais de l'article, MOT POUR MOT, sans rien réécrire, découpé en paragraphes comme sur la page. Retire les lectures en kana (furigana) : entre parenthèses, ou collées juste après les kanji quand le texte a été copié depuis la page (今週末こんしゅうまつ → 今週末, 食たべる → 食べる, 私わたし → 私, 子こども → 子ども). Retire aussi les émojis. Rien d'autre que l'article : ni menus, ni liens vers d'autres articles, ni anglais, ni date, ni appels à commenter, ni pied de page.
- "resume_fr" : trois phrases en français.
- "vocabulaire" : 8 à 15 mots de l'article qu'il risque de ne pas connaître (niveau N2-N1 ou mots du sujet), avec leur lecture en hiragana et le sens en français, dans l'ordre du texte.
- "phrases_cles" : 6 à 8 phrases courtes et naturelles, à l'oral, qu'il devrait savoir dire pour parler de l'article (résumer, réagir, donner son avis). "fr" : leur sens ; "note" : en français, ce qu'elles font travailler (une structure, une tournure).
- "structures" : 3 à 5 structures grammaticales de l'article utiles au niveau N3-N2 ("forme" comme ～ばかりか, "sens" en français, "exemple" tiré de l'article).
- "questions" : 8 questions que Riho poserait, à l'oral et en forme polie : d'abord 3 sur l'article, puis 5 qui bifurquent vers lui (son expérience, son avis, la France, des comparaisons). "fr" : leur traduction. Il bloque souvent pour commencer à parler : donne-lui des béquilles. "amorce" : le début d'une réponse naturelle en japonais, à compléter, avec ～ là où il met sa part (ex. 「私は～と思います。というのは、～からです。」). "mots" : 3 ou 4 mots ou tournures utiles pour répondre, chacun sous la forme « 日本語（よみ）: sens en français ». "exemple" : une réponse modèle de deux phrases, simple, au niveau N3, à l'oral poli. "exemple_fr" : sa traduction.
- "trame" : le fil pour raconter l'article de mémoire, 4 à 6 étapes dans l'ordre du texte. "ja" : l'idée de l'étape en une phrase japonaise très courte et simple (N4-N3), "fr" : sa traduction, "mots" : 2 ou 3 mots-clés japonais de l'étape, tels qu'il les dira.`;

export async function analyserArticle(
  page: { titre: string; texte: string },
  client: Pick<Anthropic, 'messages'>,
  modele: string,
): Promise<{ article: Article; entree: number; sortie: number }> {
  const r = await client.messages.create({
    model: modele,
    max_tokens: 16000,
    system: CONSIGNE_ARTICLE,
    messages: [{ role: 'user', content: `Titre de la page : ${page.titre}\n\n${page.texte}` }],
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA_ARTICLE } },
  });
  if (r.stop_reason === 'refusal' || r.stop_reason === 'max_tokens') throw new Error(r.stop_reason);
  const bloc = r.content.find((b) => b.type === 'text');
  if (!bloc || bloc.type !== 'text') throw new Error('vide');
  return { article: JSON.parse(bloc.text) as Article, entree: r.usage.input_tokens, sortie: r.usage.output_tokens };
}
