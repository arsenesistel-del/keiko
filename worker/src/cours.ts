// 録 Le cours de Riho enregistré : le fichier audio part chez Soniox (transcription avec les
// voix séparées et la langue de chaque mot, japonais et français mêlés), puis Claude en fait le
// bilan : ce qu'il a dit en français et comment le dire en japonais, ses fautes, ce qui revient,
// ce qu'il faut préparer pour la prochaine fois. Les fichiers sont effacés chez Soniox dès que la
// transcription est rendue.

import type Anthropic from '@anthropic-ai/sdk';

export const SONIOX = 'https://api.soniox.com';
export const MODELE_SONIOX = 'stt-async-v6';
/** Prix approché de Soniox (transcription différée), en dollars par heure d'audio. */
export const PRIX_HEURE = 0.15;
/** Taille maximale d'un enregistrement (le Worker gratuit reçoit au plus 100 Mo). */
export const AUDIO_MAX = 95 * 1024 * 1024;

type Recuperer = (url: string, init?: RequestInit) => Promise<Response>;

export interface Jeton {
  text: string;
  start_ms?: number;
  end_ms?: number;
  speaker?: string | null;
  language?: string | null;
}

/** Une prise de parole : une voix, d'un seul tenant. */
export interface Tour {
  qui: string;
  texte: string;
  debut: number;
  fin: number;
  /** Caractères dits en japonais et en français dans ce tour. */
  ja: number;
  fr: number;
}

const compte = (s: string) => s.replace(/[\s、。！？!?.,…'"«»-]/g, '').length;

/** Regroupe les jetons en prises de parole (la voix change, ou un silence de plus de 4 s). */
export function regrouper(jetons: Jeton[]): Tour[] {
  const tours: Tour[] = [];
  for (const j of jetons) {
    const qui = j.speaker ?? '1';
    const t = tours[tours.length - 1];
    const debut = j.start_ms ?? t?.fin ?? 0;
    const langue = j.language === 'fr' ? 'fr' : j.language === 'ja' ? 'ja' : 'autre';
    if (t && t.qui === qui && debut - t.fin < 4000) {
      t.texte += j.text;
      t.fin = j.end_ms ?? t.fin;
      if (langue !== 'autre') t[langue] += compte(j.text);
    } else {
      const n: Tour = { qui, texte: j.text.trimStart(), debut, fin: j.end_ms ?? debut, ja: 0, fr: 0 };
      if (langue !== 'autre') n[langue] += compte(j.text);
      tours.push(n);
    }
  }
  return tours.map((t) => ({ ...t, texte: t.texte.trim() })).filter((t) => t.texte);
}

async function soniox(recuperer: Recuperer, cle: string, chemin: string, init: RequestInit = {}) {
  const r = await recuperer(`${SONIOX}${chemin}`, { ...init, headers: { authorization: `Bearer ${cle}`, ...(init.headers ?? {}) } });
  if (!r.ok) throw new Error(`soniox ${r.status} ${(await r.text().catch(() => '')).slice(0, 200)}`);
  return r.status === 204 ? null : r.json();
}

/** Envoie le fichier et lance la transcription. Rend l'identifiant de la transcription. */
export async function lancer(audio: Blob, nom: string, cle: string, recuperer: Recuperer): Promise<{ id: string; fichier: string }> {
  const f = new FormData();
  f.append('file', audio, nom);
  const fichier = (await soniox(recuperer, cle, '/v1/files', { method: 'POST', body: f })) as { id: string };
  const t = (await soniox(recuperer, cle, '/v1/transcriptions', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: MODELE_SONIOX,
      file_id: fichier.id,
      language_hints: ['ja', 'fr'],
      enable_speaker_diarization: true,
      enable_language_identification: true,
      client_reference_id: 'keiko-cours',
    }),
  })) as { id: string };
  return { id: t.id, fichier: fichier.id };
}

export type Etat = { statut: 'attente' } | { statut: 'erreur'; message: string } | { statut: 'pret'; duree: number; tours: Tour[] };

/** Où en est la transcription ; une fois prête, on la rend et on efface tout chez Soniox. */
export async function suivre(id: string, fichier: string | null, cle: string, recuperer: Recuperer): Promise<Etat> {
  const t = (await soniox(recuperer, cle, `/v1/transcriptions/${encodeURIComponent(id)}`)) as { status: string; error_message?: string | null };
  if (t.status === 'queued' || t.status === 'processing') return { statut: 'attente' };
  const effacer = async () => {
    await soniox(recuperer, cle, `/v1/transcriptions/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => null);
    if (fichier) await soniox(recuperer, cle, `/v1/files/${encodeURIComponent(fichier)}`, { method: 'DELETE' }).catch(() => null);
  };
  if (t.status !== 'completed') {
    await effacer();
    return { statut: 'erreur', message: t.error_message ?? t.status };
  }
  const tr = (await soniox(recuperer, cle, `/v1/transcriptions/${encodeURIComponent(id)}/transcript`)) as { tokens: Jeton[] };
  await effacer();
  const tours = regrouper(tr.tokens ?? []);
  const duree = (tr.tokens ?? []).reduce((m, j) => Math.max(m, j.end_ms ?? 0), 0);
  return { statut: 'pret', duree, tours };
}

/* ——— Le bilan ——— */

export interface BilanCours {
  resume: string;
  francais: { dit: string; ja: string; kana: string }[];
  fautes: { dit: string; naturel: string; remarque: string; categorie: string }[];
  reussites: string[];
  a_travailler: string;
  vocabulaire: { mot: string; lecture: string; sens: string }[];
  a_preparer: string[];
  riho: {
    question: { ja: string; fr: string };
    ja: string;
    kana: string;
    fr: string;
    aussi: string[];
    variantes: { ja: string; kana: string; fr: string }[];
  }[];
}

const CATEGORIES = ['jointure', 'particule', 'conjugaison', 'registre', 'vocabulaire', 'ordre', 'sens', 'structure', 'prononciation', 'aucune'] as const;

const SCHEMA_PHRASE = { ja: { type: 'string' }, kana: { type: 'string' }, fr: { type: 'string' } } as const;

const SCHEMA_BILAN = {
  type: 'object',
  properties: {
    resume: { type: 'string' },
    francais: {
      type: 'array',
      items: {
        type: 'object',
        properties: { dit: { type: 'string' }, ja: { type: 'string' }, kana: { type: 'string' } },
        required: ['dit', 'ja', 'kana'],
        additionalProperties: false,
      },
    },
    fautes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          dit: { type: 'string' },
          naturel: { type: 'string' },
          remarque: { type: 'string' },
          categorie: { type: 'string', enum: CATEGORIES },
        },
        required: ['dit', 'naturel', 'remarque', 'categorie'],
        additionalProperties: false,
      },
    },
    reussites: { type: 'array', items: { type: 'string' } },
    a_travailler: { type: 'string' },
    vocabulaire: {
      type: 'array',
      items: {
        type: 'object',
        properties: { mot: { type: 'string' }, lecture: { type: 'string' }, sens: { type: 'string' } },
        required: ['mot', 'lecture', 'sens'],
        additionalProperties: false,
      },
    },
    a_preparer: { type: 'array', items: { type: 'string' } },
    riho: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'object', properties: { ja: { type: 'string' }, fr: { type: 'string' } }, required: ['ja', 'fr'], additionalProperties: false },
          ...SCHEMA_PHRASE,
          aussi: { type: 'array', items: { type: 'string' } },
          variantes: {
            type: 'array',
            items: { type: 'object', properties: SCHEMA_PHRASE, required: ['ja', 'kana', 'fr'], additionalProperties: false },
          },
        },
        required: ['question', 'ja', 'kana', 'fr', 'aussi', 'variantes'],
        additionalProperties: false,
      },
    },
  },
  required: ['resume', 'francais', 'fautes', 'reussites', 'a_travailler', 'vocabulaire', 'a_preparer', 'riho'],
  additionalProperties: false,
} as const;

const consigneBilan = (precedent?: string) => `Tu es professeur de japonais. Voici la transcription automatique d'un cours de conversation en visio entre Arsène (« Élève », Français de niveau N3) et sa professeure Riho (« Riho »), japonaise, bilingue. La transcription vient d'une machine : des mots peuvent être mal reconnus, et les voix peuvent être parfois mélangées. Ne reproche jamais ce qui ressemble à une erreur de transcription. Tu fais le bilan, en français, au tutoiement, pour l'aider à gagner en aisance à l'oral avec elle.

- "resume" : deux ou trois phrases, de quoi le cours a parlé.
- "francais" : au plus 10 moments où l'élève est passé au français (ou à l'anglais) alors qu'il aurait pu le dire en japonais. "dit" : ce qu'il a dit ; "ja" : comment le dire simplement en japonais poli oral, niveau N3 ; "kana" : la même en hiragana. Choisis les plus utiles, ceux qui reviendront.
- "fautes" : au plus 12 phrases japonaises de l'élève avec une vraie faute. "dit" : sa phrase ; "naturel" : la même, juste et naturelle, en changeant le moins possible ; "remarque" : la faute, en une phrase courte ; "categorie" : jointure, particule, conjugaison, registre, vocabulaire, ordre, sens, structure, prononciation, ou aucune. Privilégie les fautes qui reviennent.
- "reussites" : au plus 3 choses précises qu'il a bien faites (une tournure, une réaction, une phrase longue).
- "a_travailler" : la seule chose à travailler en priorité, avec un exemple tiré du cours.
- "vocabulaire" : au plus 10 mots que Riho a employés ou expliqués et qu'il ne semblait pas connaître.
- "a_preparer" : au plus 3 choses concrètes à préparer pour le prochain cours (une tournure à savoir dire, une réponse à avoir prête).
- "riho" : au plus 12 phrases que Riho lui a données pendant le cours : une phrase qu'elle lui a soufflée, reformulée ou fait répéter, et qui resservira à chaque conversation (santé, week-end, projets, goûts). Il les redira de mémoire les jours suivants. "ja" : la phrase, courte (une seule idée), en japonais poli oral ; "kana" : la même en hiragana, nombres compris ; "fr" : ce qu'elle veut dire, en français naturel, à la première personne si c'est lui qui parle ; "question" : la question de Riho à laquelle elle répond ("ja" et "fr"), ou deux textes vides s'il n'y en a pas ; "aussi" : au plus 4 autres façons justes et très proches de la dire (autre particule, autre fin) ; "variantes" : deux phrases avec exactement la même tournure mais une autre idée simple et courante. Ne garde rien de médical, d'intime ou sur une autre personne nommée.${precedent ? `\n\nAu cours précédent, le point à travailler était : ${precedent}. Dis dans "a_travailler" s'il a progressé là-dessus.` : ''}`;

const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;

/** La transcription en texte, pour Claude, bornée en taille. */
export function enTexte(tours: Tour[], eleve: string, max = 80000): string {
  let s = '';
  for (const t of tours) {
    const l = `[${mmss(t.debut)}] ${t.qui === eleve ? 'Élève' : 'Riho'} : ${t.texte}\n`;
    if (s.length + l.length > max) break;
    s += l;
  }
  return s;
}

export async function bilanCours(
  tours: Tour[],
  eleve: string,
  precedent: string | undefined,
  client: Pick<Anthropic, 'messages'>,
  modele: string,
): Promise<{ bilan: BilanCours; entree: number; sortie: number }> {
  const r = await client.messages.create({
    model: modele,
    max_tokens: 14000,
    system: consigneBilan(precedent),
    messages: [{ role: 'user', content: enTexte(tours, eleve) }],
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA_BILAN } },
  } as any);
  if (r.stop_reason === 'refusal' || r.stop_reason === 'max_tokens') throw new Error(r.stop_reason);
  const bloc = r.content.find((b) => b.type === 'text');
  if (!bloc || bloc.type !== 'text') throw new Error('vide');
  const b = JSON.parse(bloc.text) as BilanCours;
  return {
    bilan: {
      ...b,
      francais: b.francais.slice(0, 10),
      fautes: b.fautes.slice(0, 12),
      reussites: b.reussites.slice(0, 3),
      vocabulaire: b.vocabulaire.slice(0, 10),
      a_preparer: b.a_preparer.slice(0, 3),
      riho: (b.riho ?? []).slice(0, 12),
    },
    entree: r.usage.input_tokens,
    sortie: r.usage.output_tokens,
  };
}

/** Lit les tours envoyés pour le bilan ; null si invalides. */
export function lireTours(x: unknown): Tour[] | null {
  if (!Array.isArray(x) || x.length === 0 || x.length > 3000) return null;
  const ok = x.every(
    (t) =>
      t &&
      typeof t.qui === 'string' &&
      t.qui.length <= 10 &&
      typeof t.texte === 'string' &&
      t.texte.length <= 4000 &&
      Number.isFinite(t.debut) &&
      Number.isFinite(t.fin) &&
      Number.isFinite(t.ja) &&
      Number.isFinite(t.fr),
  );
  return ok ? x.map((t) => ({ qui: t.qui, texte: t.texte, debut: t.debut, fin: t.fin, ja: t.ja, fr: t.fr })) : null;
}
