// La Saga en relais : Arsène colle l'épisode du jour de sa lecture extensive (feuilleton écrit
// pour lui). Claude en tire les tournures, cinq phrases à construire, trois questions à l'oral
// et les mots nouveaux, pour que la lecture devienne de la production.

import type Anthropic from '@anthropic-ai/sdk';

export interface AnalyseSaga {
  tournures: { forme: string; sens: string; exemple: string }[];
  phrases: { fr: string; ja: string; kana: string; forme: string }[];
  questions: { ja: string; fr: string; consigne: string; reponse: string; kana: string }[];
  mots: { mot: string; lecture: string; sens: string; phrase: string }[];
}

const tableau = (props: Record<string, unknown>) => ({
  type: 'array',
  items: { type: 'object', properties: props, required: Object.keys(props), additionalProperties: false },
});
const S = { type: 'string' };

const SCHEMA_SAGA = {
  type: 'object',
  properties: {
    tournures: tableau({ forme: S, sens: S, exemple: S }),
    phrases: tableau({ fr: S, ja: S, kana: S, forme: S }),
    questions: tableau({ ja: S, fr: S, consigne: S, reponse: S, kana: S }),
    mots: tableau({ mot: S, lecture: S, sens: S, phrase: S }),
  },
  required: ['tournures', 'phrases', 'questions', 'mots'],
  additionalProperties: false,
} as const;

const CONSIGNE_SAGA = `Tu aides un apprenant francophone (niveau N3+, vise le N2) à passer de la lecture à la production. Chaque jour, il lit un épisode d'un feuilleton japonais écrit pour lui (la « Saga »), sans exercice. Tu reçois l'épisode du jour (en-tête, texte brut, parfois une liste de mots et de tournures nouveaux à la fin). Il l'a déjà lu : ne résume rien.

Rends :
- "tournures" : 3 à 5 tournures grammaticales de l'épisode utiles à produire au niveau N3-N2, en priorité celles de la liste de fin s'il y en a une. "forme" en japonais avec ～ (par exemple ～てあげる, ～はずだ, ～ことにする), "sens" en français, "exemple" : la phrase de l'épisode, mot pour mot.
- "phrases" : exactement 5 idées à mettre en japonais. Chacune réemploie une des tournures ("forme", recopiée telle quelle depuis "tournures") et un ou deux mots de l'épisode, dans l'univers de l'histoire mais avec une phrase NOUVELLE (pas copiée du texte), courte (moins de 30 caractères), naturelle à l'oral. "fr" : l'idée en français, assez précise pour qu'il n'y ait qu'une bonne façon de la dire. "ja" : la phrase attendue. "kana" : sa lecture complète en hiragana (katakana compris, transcrits en hiragana, ー gardé), avec la même ponctuation.
- "questions" : exactement 3 questions courtes, à l'oral et en japonais simple, sur l'épisode (ce qu'un personnage a fait, pourquoi, ce qu'il en pense). "fr" : leur traduction. "consigne" : en français, ce qu'il doit répondre (court, pour guider). "reponse" : une réponse attendue, une phrase courte et naturelle. "kana" : sa lecture en hiragana.
- "mots" : 8 à 15 mots de l'épisode qu'il risque de ne pas connaître, d'abord ceux de la liste de fin s'il y en a une. "mot" tel qu'écrit dans le texte (forme du dictionnaire), "lecture" en hiragana, "sens" en français, "phrase" : la phrase de l'épisode où il apparaît, mot pour mot.`;

export async function analyserSaga(
  texte: string,
  client: Pick<Anthropic, 'messages'>,
  modele: string,
): Promise<{ analyse: AnalyseSaga; entree: number; sortie: number }> {
  const r = await client.messages.create({
    model: modele,
    max_tokens: 8000,
    system: CONSIGNE_SAGA,
    messages: [{ role: 'user', content: texte }],
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA_SAGA } },
  });
  if (r.stop_reason === 'refusal' || r.stop_reason === 'max_tokens') throw new Error(r.stop_reason);
  const bloc = r.content.find((b) => b.type === 'text');
  if (!bloc || bloc.type !== 'text') throw new Error('vide');
  return { analyse: JSON.parse(bloc.text) as AnalyseSaga, entree: r.usage.input_tokens, sortie: r.usage.output_tokens };
}
