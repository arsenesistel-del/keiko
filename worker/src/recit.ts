// 4・3・2 : la même histoire racontée trois fois, de plus en plus vite (90, 60, 45 s). On ne
// corrige rien pendant ; à la fin, Claude lit les trois versions et rend le récit naturel, les
// phrases à reprendre, les mots qui manquaient (ce qui est sorti en français) et le progrès.

import type Anthropic from '@anthropic-ai/sdk';

export interface DemandeRecit {
  sujet: string;
  versions: { texte: string; secondes: number }[];
}

export interface BilanRecit {
  naturel: string;
  phrases: { dit: string; naturel: string; remarque: string }[];
  mots: { fr: string; ja: string; kana: string }[];
  progres: string;
  conseil: string;
}

export function lireRecit(d: unknown): DemandeRecit | null {
  if (!d || typeof d !== 'object') return null;
  const { sujet, versions } = d as Record<string, unknown>;
  if (typeof sujet !== 'string' || !sujet.trim() || sujet.length > 300) return null;
  if (!Array.isArray(versions) || !versions.length || versions.length > 3) return null;
  const vs = versions.map((v) => {
    const { texte, secondes } = (v ?? {}) as Record<string, unknown>;
    return typeof texte === 'string' && texte.length <= 4000 && typeof secondes === 'number' && secondes >= 0 && secondes <= 600
      ? { texte: texte.trim(), secondes: Math.round(secondes) }
      : null;
  });
  if (vs.some((v) => !v) || !vs.some((v) => v!.texte)) return null;
  return { sujet: sujet.trim(), versions: vs as DemandeRecit['versions'] };
}

const SCHEMA = {
  type: 'object',
  properties: {
    naturel: { type: 'string' },
    phrases: {
      type: 'array',
      items: {
        type: 'object',
        properties: { dit: { type: 'string' }, naturel: { type: 'string' }, remarque: { type: 'string' } },
        required: ['dit', 'naturel', 'remarque'],
        additionalProperties: false,
      },
    },
    mots: {
      type: 'array',
      items: {
        type: 'object',
        properties: { fr: { type: 'string' }, ja: { type: 'string' }, kana: { type: 'string' } },
        required: ['fr', 'ja', 'kana'],
        additionalProperties: false,
      },
    },
    progres: { type: 'string' },
    conseil: { type: 'string' },
  },
  required: ['naturel', 'phrases', 'mots', 'progres', 'conseil'],
  additionalProperties: false,
} as const;

const CONSIGNE = `Tu es professeur de japonais. Un apprenant francophone (niveau N3, vise N2) fait l'exercice 4・3・2 : il raconte la même histoire trois fois à voix haute, en 90, puis 60, puis 45 secondes. Le but est la fluidité : dire plus, plus vite, avec moins d'hésitations et sans repasser au français. Tu reçois les trois transcriptions automatiques (reconnaissance vocale : des mots peuvent être mal reconnus, la ponctuation manque, des mots français peuvent apparaître quand il bloque).

Rends :
- "naturel" : son histoire, racontée comme un Japonais de son âge la dirait à l'oral, en reprenant SES idées (prends le meilleur des trois versions), au niveau N3 avec une ou deux tournures N2 au plus. Forme polie (です・ます) sauf si toutes ses versions sont en forme neutre. Quatre à huit phrases courtes, faciles à redire.
- "phrases" : au plus quatre phrases qu'il a dites (recopie-les telles quelles dans "dit"), les plus utiles à reprendre, avec la version naturelle et une remarque en français, au tutoiement, une phrase, qui nomme la règle. Ignore les fautes qui viennent visiblement de la reconnaissance vocale.
- "mots" : au plus cinq mots ou tournures qui lui ont manqué : ce qu'il a dit en français, ou contourné. "fr" le sens, "ja" le mot, "kana" sa lecture.
- "progres" : en français, une ou deux phrases sur ce qui a changé d'une version à l'autre (plus de contenu, moins de français, des phrases qui se mettent en place). Concret, sans compliment creux.
- "conseil" : en français, une seule chose à essayer la prochaine fois.
Tout le texte français au tutoiement, sans tirets longs.`;

export async function bilanRecit(d: DemandeRecit, client: Pick<Anthropic, 'messages'>, modele: string) {
  const versions = d.versions.map((v, i) => `Version ${i + 1} (${v.secondes} s) :\n${v.texte || '(rien)'}`).join('\n\n');
  const r = await client.messages.create({
    model: modele,
    max_tokens: 4000,
    system: CONSIGNE,
    messages: [{ role: 'user', content: `Sujet : ${d.sujet}\n\n${versions}` }],
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
  } as any);
  if (r.stop_reason === 'refusal' || r.stop_reason === 'max_tokens') throw new Error(r.stop_reason);
  const bloc = r.content.find((b) => b.type === 'text');
  if (!bloc || bloc.type !== 'text') throw new Error('vide');
  const b = JSON.parse(bloc.text) as BilanRecit;
  b.phrases = b.phrases.slice(0, 4);
  b.mots = b.mots.slice(0, 5);
  return { bilan: b, entree: r.usage.input_tokens, sortie: r.usage.output_tokens };
}
