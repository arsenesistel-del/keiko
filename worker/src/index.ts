// Le serveur de Keiko : il garde la clé Anthropic, vérifie la phrase secrète, tient le
// plafond de dépense du mois et demande à Claude de juger les réponses libres.
// DESIGN.md, section « IA ». Déployé par .github/workflows/serveur.yml.

import { CLE_KV, cleRecue, empreinteValide, RESULTATS_KV, VU_KV } from './lecture';
import Anthropic from '@anthropic-ai/sdk';
import { estIdVideo, sousTitres } from './video';
import { abonner, clesVapid, desabonner, envoyer, estAbonnement, rappelDuSoir } from './push';
import { analyserSaga } from './saga';
import { kumite, lireKumite } from './kumite';
import { AUDIO_MAX, bilanCours, lancer, lireTours, PRIX_HEURE, suivre } from './cours';
import { cleTemporaire } from './micro';
import { bilanRecit, lireRecit } from './recit';
import { lireDemandeVoix, listerVoix, PLAFOND_CARACTERES, syntheser } from './voix';
import { analyserArticle, estUrlArticle, extraireTexte, lireFlux, nettoyerColle, SITE } from './article';

export interface Env {
  ANTHROPIC_API_KEY: string;
  /** Soniox : la transcription des cours enregistrés (facultatif). */
  SONIOX_API_KEY?: string;
  /** ElevenLabs : les voix naturelles de Riho et Haruto (facultatif). */
  ELEVENLABS_API_KEY?: string;
  /** Caractères ElevenLabs par mois (facultatif). */
  VOIX_PLAFOND?: string;
  KEIKO: KVNamespace;
  /** Origines autorisées, séparées par des virgules. */
  ORIGINES: string;
  /** Plafond de dépense par mois, en dollars. */
  PLAFOND_USD: string;
}

const MODELE = 'claude-haiku-5-5';
/** Prix par million de jetons, entrée et sortie (Haiku 5.5, invite de moins de 100 000 jetons). */
const PRIX = { entree: 0.1, sortie: 0.5 };
/** Les conversations, plus délicates : Sonnet 5.5. */
const MODELE_CONVERSATION = 'claude-sonnet-5-5';
const PRIX_CONVERSATION = { entree: 2, sortie: 10 };

const enJson = (corps: unknown, statut = 200, entetes: HeadersInit = {}) =>
  new Response(JSON.stringify(corps), { status: statut, headers: { 'content-type': 'application/json', ...entetes } });

async function empreinte(texte: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Taille maximale de la sauvegarde partagée. */
const SAUVEGARDE_MAX = 8 * 1024 * 1024;

const mois = () => new Date().toISOString().slice(0, 7);

async function depense(env: Env): Promise<number> {
  return Number((await env.KEIKO.get(`depense:${mois()}`)) ?? 0);
}

async function ajouterDepense(env: Env, usd: number) {
  const cle = `depense:${mois()}`;
  const avant = Number((await env.KEIKO.get(cle)) ?? 0);
  await env.KEIKO.put(cle, String(avant + usd), { expirationTtl: 60 * 60 * 24 * 400 });
}

/** La phrase secrète : réclamée une fois, puis vérifiée à chaque appel. */
async function autorise(req: Request, env: Env): Promise<boolean> {
  const attendue = await env.KEIKO.get('phrase');
  const brute = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!attendue || !brute) return false;
  // Le client encode la phrase (accents) : encodeURIComponent.
  let donnee: string;
  try {
    donnee = decodeURIComponent(brute);
  } catch {
    return false;
  }
  return (await empreinte(donnee)) === attendue;
}

export interface DemandeJuger {
  /** Identifiant de l'exercice, pour le cache. */
  id: string;
  kata: { ja: string; sens: string; jointures: string[] };
  /** L'idée en français à mettre en japonais. */
  idee: string;
  /** Réponses connues comme justes. */
  attendues: string[];
  reponse: string;
  /** Dit au micro : la réponse est une transcription automatique, avec sa lecture en kana. */
  oral?: { lecture: string };
  /** Aucune structure imposée (article de Riho, Saga, kit Japon) : toute phrase juste qui dit l'idée compte. */
  libre?: boolean;
  /** L'espagnol (sinon le japonais). */
  langue?: 'es';
}

export interface Jugement {
  verdict: 'juste' | 'presque' | 'faux';
  /** La réponse corrigée, au plus près de ce qui a été écrit. */
  correction: string;
  /** Une ou deux phrases en français, au tutoiement. */
  explication: string;
  /** La structure demandée est-elle employée ? */
  structure: boolean;
  /** Le genre de la faute principale. */
  categorie: (typeof CATEGORIES)[number];
}

const CATEGORIES = [
  'jointure',
  'particule',
  'conjugaison',
  'registre',
  'vocabulaire',
  'ordre',
  'sens',
  'structure',
  'prononciation',
  'aucune',
] as const;

const SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['juste', 'presque', 'faux'] },
    correction: { type: 'string' },
    explication: { type: 'string' },
    structure: { type: 'boolean' },
    categorie: { type: 'string', enum: CATEGORIES },
  },
  required: ['verdict', 'correction', 'explication', 'structure', 'categorie'],
  additionalProperties: false,
} as const;

const CONSIGNE = `Tu es professeur de japonais. Un apprenant francophone de niveau N3 met en japonais une idée donnée en français, en employant une structure imposée. Tu juges sa phrase.

- "juste" : la phrase est grammaticale, naturelle pour un Japonais, dit bien l'idée et emploie la structure imposée. Forme neutre ou polie, kanji ou kana, petites variantes de vocabulaire ou d'ordre des mots : tout cela est juste. Les réponses connues ne sont que des exemples, une autre formulation peut être juste.
- "presque" : une seule petite faute (particule, conjugaison, mot voisin) ou une tournure peu naturelle, et l'idée est là.
- "faux" : la structure imposée manque, le sens n'est pas le bon, ou il y a plusieurs fautes.

"correction" : la phrase de l'apprenant corrigée en changeant le moins possible, en japonais. Si elle est juste, recopie-la.
"explication" : en français, au tutoiement, une ou deux phrases courtes. Nomme la faute et la règle, sans compliment ni formule. Si c'est juste, dis seulement ce qui mérite d'être remarqué, ou laisse vide. Toujours en français, même pour citer du japonais.
"categorie" : le genre de la faute principale. "jointure" pour une faute dans la façon d'attacher la structure (forme du verbe ou de l'adjectif devant elle, な ou の oublié ou en trop), "particule", "conjugaison" (ailleurs que dans la jointure), "registre", "vocabulaire", "ordre" des mots, "sens" quand l'idée n'est pas la bonne, "structure" quand la structure imposée manque, "prononciation" (à l'oral seulement) quand un mot a été mal prononcé ou mal reconnu. "aucune" si c'est juste.`;

/** Sans structure imposée : l'idée seule compte, la tournure de l'article n'est qu'une piste. */
const CONSIGNE_LIBRE = `Tu es professeur de japonais. Un apprenant francophone de niveau N3 met en japonais une idée donnée en français. AUCUNE STRUCTURE N'EST IMPOSÉE. Tu juges sa phrase.

- "juste" : la phrase est grammaticale, naturelle pour un Japonais et dit bien l'idée, quelle que soit la tournure choisie. Forme neutre ou polie, kanji ou kana, autre vocabulaire, autre ordre, autre structure : tout cela est juste. Les réponses connues ne sont que des exemples. Ne reproche JAMAIS de ne pas avoir employé la tournure des réponses connues.
- "presque" : une seule petite faute (particule, conjugaison, mot voisin) ou une tournure peu naturelle, et l'idée est là.
- "faux" : le sens n'est pas le bon, la phrase est incompréhensible, ou il y a plusieurs fautes.

"structure" : toujours vrai.
"correction" : la phrase de l'apprenant corrigée en changeant le moins possible, en japonais, en gardant SA tournure. Si elle est juste, recopie-la.
"explication" : en français, au tutoiement, une ou deux phrases courtes. Nomme la faute et la règle, sans compliment ni formule. Si c'est juste et que la réponse connue emploie une tournure intéressante qu'il n'a pas prise, tu peux la signaler comme une autre façon de dire, sans en faire un reproche ; sinon laisse vide. Toujours en français, même pour citer du japonais.
"categorie" : le genre de la faute principale : "particule", "conjugaison", "registre", "vocabulaire", "ordre" des mots, "sens" quand l'idée n'est pas la bonne, "prononciation" (à l'oral seulement). Jamais "structure" ni "jointure". "aucune" si c'est juste.`;

/** À l'oral, la phrase vient de la reconnaissance vocale : seul le son compte. */
const CONSIGNE_ORAL = `

LA PHRASE A ÉTÉ DITE À VOIX HAUTE. Elle t'arrive par la reconnaissance vocale de Chrome, avec sa lecture en kana.
- L'écriture n'a aucune importance : kanji, kana ou katakana, homophone ou kanji différent choisi par la reconnaissance (ゆずゆ pour ゆず湯, 合う pour 会う) ne sont jamais des fautes. Ne dis jamais « s'écrit ». Compare les sons, d'après la lecture en kana.
- Un mot qui n'existe pas ou qui ne colle pas au sens mais sonne proche du bon mot (ドリオ pour 同僚 どうりょう, コイ pour コーヒー) vient d'une prononciation imprécise ou d'une erreur de reconnaissance. Ne le compte pas comme une faute de vocabulaire : si le reste est juste, le verdict est "juste" ou "presque" et la catégorie "prononciation". Dans l'explication, dis quel son travailler, en kana et en romaji (どうりょう dōryō : un o long, puis ryo en une seule syllabe), et précise que la reconnaissance a pu se tromper.
- Les voyelles parasites ou avalées sont un accent, pas une faute : un う ou un い en trop (です prononcé « desu-u », した « shita-i ») ou en moins (す, し dévoisés), qui font parfois choisir à la reconnaissance un autre mot ou d'autres kanji. Si en les retirant ou en les ajoutant la phrase est la bonne, le verdict est "juste", catégorie "prononciation", et l'explication dit quel son a été entendu en trop ou en moins.
- N'invente rien : ne juge que d'après la lecture en kana donnée ; si la transcription est incohérente au point qu'on ne peut rien conclure, dis que la reconnaissance a sans doute mal entendu et propose de redire.
- Les vraies fautes (forme du verbe, particule, structure, sens) restent des fautes.
- "correction" : la phrase juste, écrite normalement (kanji usuels).`;

/** L'espagnol : un francophone qui reprend ses bases (B1 scolaire, oublié). */
const CONSIGNE_ES = `Tu es professeur d'espagnol. Un apprenant francophone reprend l'espagnol après des années sans pratiquer (bases du collège et du lycée, à retrouver). On lui donne une consigne (compléter une phrase, la transformer, ou dire une idée en espagnol) autour d'une structure. Tu juges sa réponse.

- "juste" : la réponse fait ce que demande la consigne, est grammaticale et naturelle pour un hispanophone. Espagnol d'Espagne ou d'Amérique, sujet exprimé ou non, autre vocabulaire, autre ordre des mots : tout cela est juste. Les réponses connues ne sont que des exemples. Un accent écrit oublié n'est pas une faute (signale-le seulement dans l'explication).
- "presque" : une seule petite faute (accord, article, préposition, une terminaison) et l'idée est là.
- "faux" : la consigne n'est pas respectée (mauvais temps, structure absente), le sens n'est pas le bon, ou plusieurs fautes.

"structure" : vrai si la structure travaillée est employée correctement, ou si la consigne n'en exige pas d'autre.
"correction" : la réponse corrigée en changeant le moins possible, en espagnol. Si elle est juste, recopie-la.
"explication" : en français, au tutoiement, une ou deux phrases courtes. Nomme la faute et la règle (« estar pour un état passager », « au passé : trabajé »), sans compliment ni formule. Si c'est juste, laisse vide ou signale un accent. Toujours en français.
"categorie" : "conjugaison", "vocabulaire", "ordre" des mots, "sens", "structure" quand la structure demandée manque, "particule" pour un article ou une préposition, "registre" (tú / usted), "prononciation" (à l'oral seulement). Jamais "jointure". "aucune" si c'est juste.`;

const CONSIGNE_ES_ORAL = `

LA RÉPONSE A ÉTÉ DITE À VOIX HAUTE et t'arrive par la reconnaissance vocale. Les accents écrits, la ponctuation et les majuscules n'ont aucune importance. Un mot qui sonne presque pareil (rr mal roulé, b / v, s final avalé) est une imprécision de prononciation ou de reconnaissance : si le reste est juste, verdict "juste" ou "presque", catégorie "prononciation", et l'explication dit quel son travailler.`;

export async function juger(d: DemandeJuger, client: Pick<Anthropic, 'messages'>): Promise<{ jugement: Jugement; usd: number }> {
  if (d.langue === 'es') {
    const r = await client.messages.create({
      model: MODELE,
      max_tokens: 2000,
      system: CONSIGNE_ES + (d.oral ? CONSIGNE_ES_ORAL : ''),
      messages: [
        {
          role: 'user',
          content: [
            `Structure travaillée : ${d.kata.ja} (${d.kata.sens}) Formes : ${d.kata.jointures.join(' ; ')}`,
            `Consigne : ${d.idee}`,
            `Réponses connues : ${d.attendues.join(' / ')}`,
            `Réponse de l'apprenant : ${d.reponse}`,
          ].join('\n'),
        },
      ],
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    });
    const usd = (r.usage.input_tokens * PRIX.entree + r.usage.output_tokens * PRIX.sortie) / 1e6;
    if (r.stop_reason === 'refusal') throw new Erreur(502, 'refus');
    const texte = r.content.find((b) => b.type === 'text');
    if (!texte || texte.type !== 'text' || r.stop_reason === 'max_tokens') throw new Erreur(502, 'reponse-incomplete');
    return { jugement: JSON.parse(texte.text) as Jugement, usd };
  }
  const demande = [
    d.libre
      ? `Aucune structure imposée.${d.kata.sens ? ` Piste donnée à l'apprenant (facultative) : ${d.kata.sens}` : ''}`
      : `Structure imposée : ${d.kata.ja} (${d.kata.sens}) Formes : ${d.kata.jointures.join(' ; ')}`,
    `Idée en français : ${d.idee}`,
    `Réponses connues : ${d.attendues.join(' / ')}`,
    `Phrase de l'apprenant : ${d.reponse}`,
    ...(d.oral ? [`Lecture en kana de ce que la reconnaissance a entendu : ${d.oral.lecture}`] : []),
  ].join('\n');
  const r = await client.messages.create({
    model: MODELE,
    max_tokens: 2000,
    system: (d.libre ? CONSIGNE_LIBRE : CONSIGNE) + (d.oral ? CONSIGNE_ORAL : ''),
    messages: [{ role: 'user', content: demande }],
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
  });
  const usd = (r.usage.input_tokens * PRIX.entree + r.usage.output_tokens * PRIX.sortie) / 1e6;
  if (r.stop_reason === 'refusal') throw new Erreur(502, 'refus');
  const texte = r.content.find((b) => b.type === 'text');
  if (!texte || texte.type !== 'text' || r.stop_reason === 'max_tokens') throw new Erreur(502, 'reponse-incomplete');
  return { jugement: JSON.parse(texte.text) as Jugement, usd };
}

export interface DemandeConverser {
  /** Qui l'IA joue, et la mission de l'apprenant, en français. */
  role: string;
  mission: string;
  /** Les répliques jusqu'ici ; la dernière est celle de l'apprenant (vide pour commencer). */
  messages: { role: 'user' | 'assistant'; content: string }[];
  /** Palier 5 : la structure que l'apprenant doit placer. */
  structure?: { ja: string; sens: string };
}

export interface Replique {
  /** Ce que dit le personnage, en japonais. */
  reponse: string;
  /** Sa traduction en français. */
  traduction: string;
  /** La dernière phrase de l'apprenant, en japonais naturel ; vide si elle l'était déjà. */
  correction: string;
  /** Une remarque courte en français sur la faute, ou vide. */
  remarque: string;
  /** Vrai quand tout ce que demande la mission a été fait. */
  mission_finie: boolean;
  /** Palier 5 : sa dernière phrase emploie la structure, correctement et à propos. */
  structure_placee: boolean;
}

const SCHEMA_REPLIQUE = {
  type: 'object',
  properties: {
    reponse: { type: 'string' },
    traduction: { type: 'string' },
    correction: { type: 'string' },
    remarque: { type: 'string' },
    mission_finie: { type: 'boolean' },
    structure_placee: { type: 'boolean' },
  },
  required: ['reponse', 'traduction', 'correction', 'remarque', 'mission_finie', 'structure_placee'],
  additionalProperties: false,
} as const;

const consigneConversation = (
  d: DemandeConverser,
) => `Tu joues un personnage au Japon : ${d.role}. En face de toi, un voyageur francophone de niveau N3 qui s'entraîne à parler japonais. Sa mission : ${d.mission}

- "reponse" : ta réplique, en japonais naturel, avec le registre que ton personnage aurait vraiment (keigo d'employé si c'est un employé). Une ou deux phrases courtes, comme dans la vraie vie. Reste dans ton rôle, ne parle jamais français, n'explique rien. Si c'est le début de la conversation, c'est toi qui ouvres (いらっしゃいませ, etc.). Fais avancer la scène pour qu'il puisse accomplir sa mission, sans la faire à sa place.
- "traduction" : ta réplique en français.
- "correction" : sa dernière phrase, telle qu'un Japonais la dirait dans cette situation, en changeant le moins possible. Laisse vide si elle était correcte et naturelle, ou si c'est le début.
- "remarque" : si tu as corrigé, une phrase courte en français, au tutoiement, qui nomme la faute. Sinon vide.
- "mission_finie" : vrai seulement quand il a fait tout ce que la mission demande.
Si sa phrase est incompréhensible, ton personnage le dit poliment en japonais et attend qu'il reformule.
${
  d.structure
    ? `- Il doit placer la structure ${d.structure.ja} (${d.structure.sens}). Amène la conversation, par tes questions, vers des sujets où elle vient naturellement, sans jamais la prononcer ni la suggérer. "structure_placee" : vrai si sa dernière phrase l'emploie, avec une jointure correcte et à propos ; une petite faute ailleurs n'empêche pas. Sinon faux.`
    : '- "structure_placee" : toujours faux.'
}`;

export async function converser(d: DemandeConverser, client: Pick<Anthropic, 'messages'>): Promise<{ replique: Replique; usd: number }> {
  // L'API veut un premier message de l'apprenant : au début, une indication de scène.
  const messages = d.messages.length && d.messages[0].role === 'user' ? d.messages : [{ role: 'user' as const, content: '（入店）' }, ...d.messages];
  const r = await client.messages.create({
    model: MODELE_CONVERSATION,
    max_tokens: 3000,
    system: consigneConversation(d),
    messages,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA_REPLIQUE } },
  });
  const usd = (r.usage.input_tokens * PRIX_CONVERSATION.entree + r.usage.output_tokens * PRIX_CONVERSATION.sortie) / 1e6;
  if (r.stop_reason === 'refusal') throw new Erreur(502, 'refus');
  const texte = r.content.find((b) => b.type === 'text');
  if (!texte || texte.type !== 'text' || r.stop_reason === 'max_tokens') throw new Erreur(502, 'reponse-incomplete');
  return { replique: JSON.parse(texte.text) as Replique, usd };
}

function lireConversation(x: any): DemandeConverser {
  const ok =
    x &&
    texteValide(x.role, 200) &&
    texteValide(x.mission, 500) &&
    Array.isArray(x.messages) &&
    x.messages.length <= 40 &&
    x.messages.every(
      (m: any, i: number) =>
        m && (m.role === 'user' || m.role === 'assistant') && texteValide(m.content, 600) && (i === 0 || m.role !== x.messages[i - 1].role),
    ) &&
    (x.messages.length === 0 || x.messages[x.messages.length - 1].role === 'user');
  if (!ok) throw new Erreur(400, 'demande-invalide');
  const structure =
    x.structure && texteValide(x.structure.ja, 40) && texteValide(x.structure.sens, 300) ? { ja: x.structure.ja, sens: x.structure.sens } : undefined;
  return { role: x.role, mission: x.mission, messages: x.messages.map((m: any) => ({ role: m.role, content: m.content })), structure };
}

export interface Journal {
  /** Le texte entier, réécrit comme un Japonais l'aurait dit, en gardant ses idées. */
  version_naturelle: string;
  corrections: { donne: string; correction: string; remarque: string; categorie: (typeof CATEGORIES)[number] }[];
  /** Un mot d'encouragement précis, en français, et une structure à essayer la prochaine fois. */
  commentaire: string;
}

const SCHEMA_JOURNAL = {
  type: 'object',
  properties: {
    version_naturelle: { type: 'string' },
    corrections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          donne: { type: 'string' },
          correction: { type: 'string' },
          remarque: { type: 'string' },
          categorie: { type: 'string', enum: CATEGORIES },
        },
        required: ['donne', 'correction', 'remarque', 'categorie'],
        additionalProperties: false,
      },
    },
    commentaire: { type: 'string' },
  },
  required: ['version_naturelle', 'corrections', 'commentaire'],
  additionalProperties: false,
} as const;

const CONSIGNE_JOURNAL = `Tu es professeur de japonais. Un apprenant francophone de niveau N3 raconte sa journée en japonais (tapé ou dicté au micro : la transcription peut contenir des kanji choisis au hasard pour un son juste, ne les compte pas comme fautes). Tu corriges.

- "version_naturelle" : tout son texte réécrit comme un Japonais de son âge le dirait à l'oral, en gardant ses idées et sa forme (neutre ou polie). Pas plus long que l'original.
- "corrections" : au plus 6, les plus utiles. "donne" : le morceau fautif tel qu'il l'a écrit ; "correction" : le morceau corrigé ; "remarque" : en français, au tutoiement, une phrase courte qui nomme la règle ; "categorie" : jointure, particule, conjugaison, registre, vocabulaire, ordre, sens ou structure.
- "commentaire" : en français, deux phrases au plus : ce qui était réussi, précisément, et une structure N3 qui aurait servi dans son texte, avec l'exemple tiré de son histoire.`;

export async function corrigerJournal(
  texte: string,
  client: Pick<Anthropic, 'messages'>,
  contexte?: string,
): Promise<{ journal: Journal; usd: number }> {
  const r = await client.messages.create({
    model: MODELE_CONVERSATION,
    max_tokens: 4000,
    system: CONSIGNE_JOURNAL,
    messages: [{ role: 'user', content: contexte ? `Contexte : ${contexte}\n\nSon texte :\n${texte}` : texte }],
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA_JOURNAL } },
  });
  const usd = (r.usage.input_tokens * PRIX_CONVERSATION.entree + r.usage.output_tokens * PRIX_CONVERSATION.sortie) / 1e6;
  if (r.stop_reason === 'refusal') throw new Erreur(502, 'refus');
  const bloc = r.content.find((b) => b.type === 'text');
  if (!bloc || bloc.type !== 'text' || r.stop_reason === 'max_tokens') throw new Erreur(502, 'reponse-incomplete');
  return { journal: JSON.parse(bloc.text) as Journal, usd };
}

class Erreur extends Error {
  constructor(
    public statut: number,
    public code: string,
  ) {
    super(code);
  }
}

const texteValide = (s: unknown, max: number): s is string => typeof s === 'string' && s.length > 0 && s.length <= max;

function lireDemande(x: any): DemandeJuger {
  const ok =
    x &&
    texteValide(x.id, 100) &&
    texteValide(x.idee, 400) &&
    texteValide(x.reponse, 300) &&
    Array.isArray(x.attendues) &&
    x.attendues.length <= 8 &&
    x.attendues.every((a: unknown) => texteValide(a, 200)) &&
    x.kata &&
    texteValide(x.kata.ja, 40) &&
    texteValide(x.kata.sens, 300) &&
    Array.isArray(x.kata.jointures) &&
    x.kata.jointures.length <= 6 &&
    x.kata.jointures.every((j: unknown) => texteValide(j, 120));
  if (!ok) throw new Erreur(400, 'demande-invalide');
  return {
    id: x.id,
    idee: x.idee,
    reponse: x.reponse.trim(),
    attendues: x.attendues,
    kata: { ja: x.kata.ja, sens: x.kata.sens, jointures: x.kata.jointures },
    ...(x.oral && typeof x.oral.lecture === 'string' ? { oral: { lecture: x.oral.lecture.slice(0, 400) } } : {}),
    ...(x.libre === true ? { libre: true } : {}),
    ...(x.langue === 'es' ? { langue: 'es' as const } : {}),
  };
}

export async function traiter(
  req: Request,
  env: Env,
  client?: Pick<Anthropic, 'messages'>,
  recuperer?: (url: string, init?: RequestInit) => Promise<Response>,
): Promise<Response> {
  const origine = req.headers.get('origin') ?? '';
  const permises = env.ORIGINES.split(',').map((s) => s.trim());
  const cors: Record<string, string> = permises.includes(origine)
    ? {
        'access-control-allow-origin': origine,
        'access-control-allow-headers': 'authorization, content-type',
        'access-control-allow-methods': 'GET, POST, PUT, OPTIONS',
        'access-control-max-age': '86400',
        vary: 'origin',
      }
    : {};
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const chemin = new URL(req.url).pathname;

  try {
    if (req.method === 'GET' && chemin === '/etat') {
      const reclame = !!(await env.KEIKO.get('phrase'));
      const ok = await autorise(req, env);
      return enJson({ reclame, ok, ...(ok ? { depense: await depense(env), plafond: Number(env.PLAFOND_USD) } : {}) }, 200, cors);
    }

    if (req.method === 'POST' && chemin === '/reclamer') {
      const { phrase } = (await req.json().catch(() => ({}))) as { phrase?: unknown };
      if (!texteValide(phrase, 200) || phrase.length < 8) throw new Erreur(400, 'phrase-trop-courte');
      if (await env.KEIKO.get('phrase')) {
        // Déjà réclamée : on dit seulement si c'est la bonne.
        const bonne = (await empreinte(phrase)) === (await env.KEIKO.get('phrase'));
        return enJson({ ok: bonne }, bonne ? 200 : 403, cors);
      }
      await env.KEIKO.put('phrase', await empreinte(phrase));
      return enJson({ ok: true, nouvelle: true }, 200, cors);
    }

    if (req.method === 'POST' && chemin === '/juger') {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      const d = lireDemande(await req.json().catch(() => null));
      const cle = `juge:${await empreinte(JSON.stringify(['v2', d.id, d.reponse, d.attendues, d.oral ? 'oral' : '', d.libre ? 'libre' : '', d.langue ?? '']))}`;
      const connu = await env.KEIKO.get(cle);
      if (connu) return enJson({ ...JSON.parse(connu), cache: true }, 200, cors);
      if ((await depense(env)) >= Number(env.PLAFOND_USD)) throw new Erreur(429, 'plafond');
      const { jugement, usd } = await juger(d, client ?? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }));
      await ajouterDepense(env, usd);
      await env.KEIKO.put(cle, JSON.stringify(jugement), { expirationTtl: 60 * 60 * 24 * 90 });
      return enJson(jugement, 200, cors);
    }

    if (req.method === 'POST' && chemin === '/converser') {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      const d = lireConversation(await req.json().catch(() => null));
      if ((await depense(env)) >= Number(env.PLAFOND_USD)) throw new Erreur(429, 'plafond');
      const { replique, usd } = await converser(d, client ?? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }));
      await ajouterDepense(env, usd);
      return enJson(replique, 200, cors);
    }

    if (req.method === 'POST' && chemin === '/kumite') {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      const d = lireKumite(await req.json().catch(() => null));
      if (!d) throw new Erreur(400, 'demande-invalide');
      if ((await depense(env)) >= Number(env.PLAFOND_USD)) throw new Erreur(429, 'plafond');
      // La réplique et le coup de main doivent venir vite (Haiku) ; le bilan, juste (Sonnet).
      const bilan = d.action === 'bilan' || d.action === 'speech';
      let k;
      try {
        k = await kumite(d, client ?? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }), bilan ? MODELE_CONVERSATION : MODELE);
      } catch (e) {
        if (e instanceof Anthropic.APIError) throw e;
        throw new Erreur(502, 'reponse-incomplete');
      }
      const prix = bilan ? PRIX_CONVERSATION : PRIX;
      await ajouterDepense(env, (k.entree * prix.entree + k.sortie * prix.sortie) / 1e6);
      return enJson(k.resultat, 200, cors);
    }

    if (req.method === 'POST' && chemin === '/recit') {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      const d = lireRecit(await req.json().catch(() => null));
      if (!d) throw new Erreur(400, 'demande-invalide');
      if ((await depense(env)) >= Number(env.PLAFOND_USD)) throw new Erreur(429, 'plafond');
      let b;
      try {
        b = await bilanRecit(d, client ?? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }), MODELE_CONVERSATION);
      } catch (e) {
        if (e instanceof Anthropic.APIError) throw e;
        throw new Erreur(502, 'reponse-incomplete');
      }
      await ajouterDepense(env, (b.entree * PRIX_CONVERSATION.entree + b.sortie * PRIX_CONVERSATION.sortie) / 1e6);
      return enJson(b.bilan, 200, cors);
    }

    if (req.method === 'POST' && chemin === '/journal') {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      const { texte, contexte } = ((await req.json().catch(() => ({}))) ?? {}) as { texte?: unknown; contexte?: unknown };
      if (!texteValide(texte, 3000)) throw new Erreur(400, 'demande-invalide');
      if (contexte !== undefined && !texteValide(contexte, 1500)) throw new Erreur(400, 'demande-invalide');
      if ((await depense(env)) >= Number(env.PLAFOND_USD)) throw new Erreur(429, 'plafond');
      const { journal, usd } = await corrigerJournal(texte, client ?? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }), contexte);
      await ajouterDepense(env, usd);
      return enJson(journal, 200, cors);
    }

    if (req.method === 'GET' && chemin === '/push/cle') {
      return enJson({ cle: (await clesVapid(env.KEIKO)).publique }, 200, cors);
    }

    if (req.method === 'POST' && (chemin === '/push/abonner' || chemin === '/push/desabonner' || chemin === '/push/essai')) {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      const d = ((await req.json().catch(() => ({}))) ?? {}) as { abonnement?: unknown };
      if (chemin === '/push/essai') return enJson({ envoyes: await envoyer(env.KEIKO, recuperer) }, 200, cors);
      if (!estAbonnement(d.abonnement)) throw new Erreur(400, 'demande-invalide');
      if (chemin === '/push/abonner') await abonner(env.KEIKO, d.abonnement);
      else await desabonner(env.KEIKO, d.abonnement.endpoint);
      return enJson({ ok: true }, 200, cors);
    }

    if (req.method === 'GET' && chemin === '/sous-titres') {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      const v = new URL(req.url).searchParams.get('v');
      if (!estIdVideo(v)) throw new Erreur(400, 'demande-invalide');
      const cle = `video:${v}`;
      const connu = await env.KEIKO.get(cle);
      if (connu) return new Response(connu, { headers: { 'content-type': 'application/json', ...cors } });
      const st = await sousTitres(v, recuperer ?? fetch).catch(() => null);
      if (!st) throw new Erreur(404, 'sans-sous-titres');
      const corps = JSON.stringify(st);
      await env.KEIKO.put(cle, corps, { expirationTtl: 60 * 60 * 24 * 60 });
      return new Response(corps, { headers: { 'content-type': 'application/json', ...cors } });
    }

    if (req.method === 'GET' && chemin === '/articles') {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      const connu = await env.KEIKO.get('flux');
      if (connu) return new Response(connu, { headers: { 'content-type': 'application/json', ...cors } });
      const r = await (recuperer ?? fetch)(`https://${SITE}/feed/`, { headers: { 'user-agent': 'Keiko (appli personnelle)' } });
      if (!r.ok) throw new Erreur(502, 'site');
      const liste = JSON.stringify(lireFlux(await r.text()));
      await env.KEIKO.put('flux', liste, { expirationTtl: 60 * 60 });
      return new Response(liste, { headers: { 'content-type': 'application/json', ...cors } });
    }

    if (req.method === 'POST' && chemin === '/article') {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      const { url, texte } = ((await req.json().catch(() => ({}))) ?? {}) as { url?: unknown; texte?: unknown };
      if (!estUrlArticle(url) && !texteValide(texte, 40000)) throw new Erreur(400, 'demande-invalide');
      const cle = `article2:${await empreinte(estUrlArticle(url) ? url.replace(/\/?$/, '/') : (texte as string))}`;
      const connu = await env.KEIKO.get(cle);
      if (connu) return new Response(connu, { headers: { 'content-type': 'application/json', ...cors } });
      if ((await depense(env)) >= Number(env.PLAFOND_USD)) throw new Erreur(429, 'plafond');
      let page: { titre: string; texte: string };
      if (estUrlArticle(url)) {
        const r = await (recuperer ?? fetch)(url, { headers: { 'user-agent': 'Keiko (appli personnelle)' } });
        if (!r.ok) throw new Erreur(502, 'site');
        page = extraireTexte(await r.text());
        if (page.texte.length < 80) throw new Erreur(422, 'article-illisible');
      } else page = { titre: '', texte: nettoyerColle(texte as string) };
      let a;
      try {
        a = await analyserArticle(page, client ?? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }), MODELE_CONVERSATION);
      } catch (e) {
        if (e instanceof Anthropic.APIError) throw e;
        throw new Erreur(502, 'reponse-incomplete');
      }
      await ajouterDepense(env, (a.entree * PRIX_CONVERSATION.entree + a.sortie * PRIX_CONVERSATION.sortie) / 1e6);
      const corps = JSON.stringify({ ...a.article, url: estUrlArticle(url) ? url : undefined });
      await env.KEIKO.put(cle, corps, { expirationTtl: 60 * 60 * 24 * 365 });
      return new Response(corps, { headers: { 'content-type': 'application/json', ...cors } });
    }

    // Les voix naturelles (ElevenLabs) : la liste du compte, puis le son d'une réplique.
    if (chemin === '/voix/liste' && req.method === 'GET') {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      if (!env.ELEVENLABS_API_KEY) throw new Erreur(503, 'sans-voix');
      let voix = JSON.parse((await env.KEIKO.get('voix:liste')) ?? 'null');
      if (!voix) {
        try {
          voix = await listerVoix(env.ELEVENLABS_API_KEY, recuperer ?? fetch);
        } catch (e) {
          console.error(e);
          throw new Erreur(502, 'voix');
        }
        await env.KEIKO.put('voix:liste', JSON.stringify(voix), { expirationTtl: 60 * 60 * 6 });
      }
      const utilise = Number((await env.KEIKO.get(`voix:car:${mois()}`)) ?? 0);
      return enJson({ voix, utilise, plafond: Number(env.VOIX_PLAFOND ?? PLAFOND_CARACTERES) }, 200, cors);
    }

    if (chemin === '/voix' && req.method === 'POST') {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      if (!env.ELEVENLABS_API_KEY) throw new Erreur(503, 'sans-voix');
      const d = lireDemandeVoix(await req.json().catch(() => null));
      if (!d) throw new Erreur(400, 'demande-invalide');
      const son = { 'content-type': 'audio/mpeg', 'cache-control': 'private, max-age=2592000', ...cors };
      const cle = `voix:son:${await empreinte(JSON.stringify([d.voix, d.vitesse, d.texte]))}`;
      const connu = await env.KEIKO.get(cle, 'arrayBuffer');
      if (connu) return new Response(connu, { headers: son });
      const compte = `voix:car:${mois()}`;
      const utilise = Number((await env.KEIKO.get(compte)) ?? 0);
      if (utilise + d.texte.length > Number(env.VOIX_PLAFOND ?? PLAFOND_CARACTERES)) throw new Erreur(429, 'plafond-voix');
      let audio: ArrayBuffer;
      try {
        audio = await syntheser(env.ELEVENLABS_API_KEY, d, recuperer ?? fetch);
      } catch (e) {
        console.error(e);
        throw new Erreur(502, 'voix');
      }
      await env.KEIKO.put(compte, String(utilise + d.texte.length), { expirationTtl: 60 * 60 * 24 * 400 });
      await env.KEIKO.put(cle, audio, { expirationTtl: 60 * 60 * 24 * 30 });
      return new Response(audio, { headers: son });
    }

    // Le micro des séances : une clé Soniox temporaire, la vraie ne quitte jamais le serveur.
    if (req.method === 'POST' && chemin === '/micro/cle') {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      if (!env.SONIOX_API_KEY) throw new Erreur(503, 'sans-transcription');
      try {
        return enJson(await cleTemporaire(env.SONIOX_API_KEY, recuperer ?? fetch), 200, { ...cors, 'cache-control': 'no-store' });
      } catch (e) {
        console.error(e);
        throw new Erreur(502, 'transcription');
      }
    }

    if (chemin.startsWith('/cours/')) {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      const ici = recuperer ?? fetch;
      if (req.method === 'POST' && chemin === '/cours/audio') {
        if (!env.SONIOX_API_KEY) throw new Erreur(503, 'sans-transcription');
        if ((await depense(env)) >= Number(env.PLAFOND_USD)) throw new Erreur(429, 'plafond');
        const taille = Number(req.headers.get('content-length') ?? 0);
        if (taille > AUDIO_MAX) throw new Erreur(413, 'trop-gros');
        const corps = await req.arrayBuffer();
        if (!corps.byteLength || corps.byteLength > AUDIO_MAX)
          throw new Erreur(corps.byteLength ? 413 : 400, corps.byteLength ? 'trop-gros' : 'demande-invalide');
        const nom = (new URL(req.url).searchParams.get('nom') ?? 'cours.m4a').replace(/[^\w.\-]/g, '_').slice(0, 80) || 'cours.m4a';
        const type = req.headers.get('content-type') ?? 'application/octet-stream';
        try {
          return enJson(await lancer(new Blob([corps], { type }), nom, env.SONIOX_API_KEY, ici), 200, cors);
        } catch (e) {
          console.error(e);
          throw new Erreur(502, 'transcription');
        }
      }
      if (req.method === 'GET' && chemin === '/cours/suivre') {
        if (!env.SONIOX_API_KEY) throw new Erreur(503, 'sans-transcription');
        const p = new URL(req.url).searchParams;
        const id = p.get('id') ?? '';
        if (!/^[\w-]{1,100}$/.test(id)) throw new Erreur(400, 'demande-invalide');
        const fichier = p.get('fichier');
        const cle = `cours:${id}`;
        const connu = await env.KEIKO.get(cle);
        if (connu) return new Response(connu, { headers: { 'content-type': 'application/json', ...cors } });
        let e;
        try {
          e = await suivre(id, fichier && /^[\w-]{1,100}$/.test(fichier) ? fichier : null, env.SONIOX_API_KEY, ici);
        } catch (x) {
          console.error(x);
          throw new Erreur(502, 'transcription');
        }
        if (e.statut === 'pret') {
          await ajouterDepense(env, (e.duree / 3_600_000) * PRIX_HEURE);
          const s = JSON.stringify(e);
          await env.KEIKO.put(cle, s, { expirationTtl: 60 * 60 * 24 * 30 });
          return new Response(s, { headers: { 'content-type': 'application/json', ...cors } });
        }
        return enJson(e, 200, cors);
      }
      if (req.method === 'POST' && chemin === '/cours/bilan') {
        const x = ((await req.json().catch(() => ({}))) ?? {}) as { tours?: unknown; eleve?: unknown; precedent?: unknown };
        const tours = lireTours(x.tours);
        if (!tours || !texteValide(x.eleve, 10) || (x.precedent !== undefined && !texteValide(x.precedent, 600)))
          throw new Erreur(400, 'demande-invalide');
        if ((await depense(env)) >= Number(env.PLAFOND_USD)) throw new Erreur(429, 'plafond');
        let b;
        try {
          b = await bilanCours(
            tours,
            x.eleve,
            x.precedent as string | undefined,
            client ?? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }),
            MODELE_CONVERSATION,
          );
        } catch (e) {
          if (e instanceof Anthropic.APIError) throw e;
          throw new Erreur(502, 'reponse-incomplete');
        }
        await ajouterDepense(env, (b.entree * PRIX_CONVERSATION.entree + b.sortie * PRIX_CONVERSATION.sortie) / 1e6);
        return enJson(b.bilan, 200, cors);
      }
      return enJson({ erreur: 'introuvable' }, 404, cors);
    }

    if (req.method === 'POST' && chemin === '/saga') {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      const { texte } = ((await req.json().catch(() => ({}))) ?? {}) as { texte?: unknown };
      if (!texteValide(texte, 30000)) throw new Erreur(400, 'demande-invalide');
      const cle = `saga:${await empreinte(texte)}`;
      const connu = await env.KEIKO.get(cle);
      if (connu) return new Response(connu, { headers: { 'content-type': 'application/json', ...cors } });
      if ((await depense(env)) >= Number(env.PLAFOND_USD)) throw new Erreur(429, 'plafond');
      let a;
      try {
        a = await analyserSaga(texte, client ?? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }), MODELE_CONVERSATION);
      } catch (e) {
        if (e instanceof Anthropic.APIError) throw e;
        throw new Erreur(502, 'reponse-incomplete');
      }
      await ajouterDepense(env, (a.entree * PRIX_CONVERSATION.entree + a.sortie * PRIX_CONVERSATION.sortie) / 1e6);
      const corps = JSON.stringify(a.analyse);
      await env.KEIKO.put(cle, corps, { expirationTtl: 60 * 60 * 24 * 365 });
      return new Response(corps, { headers: { 'content-type': 'application/json', ...cors } });
    }

    if (chemin === '/sauvegarde' && (req.method === 'GET' || req.method === 'PUT')) {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      if (req.method === 'GET') {
        const s = await env.KEIKO.get('sauvegarde');
        return s ? new Response(s, { headers: { 'content-type': 'application/json', ...cors } }) : enJson(null, 200, cors);
      }
      const corps = await req.text();
      if (corps.length > SAUVEGARDE_MAX) throw new Erreur(413, 'trop-gros');
      try {
        JSON.parse(corps);
      } catch {
        throw new Erreur(400, 'json');
      }
      await env.KEIKO.put('sauvegarde', corps);
      return enJson({ ok: true }, 200, cors);
    }

    // L'accès de Claude aux résultats : l'élève l'ouvre et le ferme avec sa phrase secrète.
    if (chemin === '/lecture' && (req.method === 'GET' || req.method === 'PUT')) {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      if (req.method === 'PUT') {
        const { empreinte: e } = (await req.json().catch(() => ({}))) as { empreinte?: unknown };
        if (e === null) {
          // Fermer efface aussi la copie : il ne reste rien à lire.
          await Promise.all([CLE_KV, RESULTATS_KV, VU_KV].map((k) => env.KEIKO.delete(k)));
        } else if (empreinteValide(e)) await env.KEIKO.put(CLE_KV, e);
        else throw new Erreur(400, 'demande-invalide');
      }
      return enJson({ ouvert: !!(await env.KEIKO.get(CLE_KV)), vu: await env.KEIKO.get(VU_KV) }, 200, cors);
    }

    if (chemin === '/resultats' && req.method === 'PUT') {
      if (!(await autorise(req, env))) throw new Erreur(401, 'phrase-secrete');
      if (!(await env.KEIKO.get(CLE_KV))) throw new Erreur(409, 'ferme');
      const corps = await req.text();
      if (corps.length > SAUVEGARDE_MAX) throw new Erreur(413, 'trop-gros');
      try {
        JSON.parse(corps);
      } catch {
        throw new Erreur(400, 'json');
      }
      await env.KEIKO.put(RESULTATS_KV, corps);
      return enJson({ ok: true }, 200, cors);
    }

    if (chemin === '/resultats' && req.method === 'GET') {
      const attendue = await env.KEIKO.get(CLE_KV);
      const cle = cleRecue(req);
      if (!attendue || !cle || (await empreinte(cle)) !== attendue) throw new Erreur(401, 'cle-de-lecture');
      await env.KEIKO.put(VU_KV, new Date().toISOString());
      const r = await env.KEIKO.get(RESULTATS_KV);
      return new Response(r ?? 'null', { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    }

    return enJson({ erreur: 'introuvable' }, 404, cors);
  } catch (e) {
    if (e instanceof Erreur) return enJson({ erreur: e.code }, e.statut, cors);
    if (e instanceof Anthropic.APIError) {
      console.error('anthropic', e.status, e.message);
      return enJson({ erreur: 'ia', statut: e.status }, 502, cors);
    }
    console.error(e);
    return enJson({ erreur: 'interne' }, 500, cors);
  }
}

export default {
  fetch: (req: Request, env: Env) => traiter(req, env),
  scheduled: async (_e, env, ctx) => ctx.waitUntil(rappelDuSoir(env.KEIKO, new Date()).then(() => undefined)),
} satisfies ExportedHandler<Env>;
