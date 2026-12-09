// 組手 Kumite : l'oral spontané. Un ami japonais converse avec l'apprenant sur un sujet de sa
// vie, amène sans le dire les structures qu'il travaille, et ne corrige jamais pendant. À la fin,
// un bilan : chaque phrase rendue naturelle, les structures sorties toutes seules, les occasions
// manquées. Trois actions : « tour » (la réplique de l'ami), « aide » (un coup de main : ce qu'il
// voulait dire, en japonais simple) et « bilan ».

import type Anthropic from '@anthropic-ai/sdk';

export interface Cible {
  id: string;
  ja: string;
  sens: string;
}

export interface DemandeKumite {
  action: 'tour' | 'aide' | 'bilan';
  sujet: string;
  /** Les structures qu'il travaille (au plus 6) : l'ami les amène, le bilan les cherche. */
  cibles: Cible[];
  /** Structures du catalogue repérées sur place dans ses phrases (au plus 20) : le bilan tranche. */
  reperees: Cible[];
  messages: { role: 'user' | 'assistant'; content: string }[];
  /** Pour l'aide : ce qu'il veut dire, en français. */
  idee?: string;
  /** Le tour où l'ami conclut. */
  dernier?: boolean;
}

export interface ReponseTour {
  reponse: string;
  traduction: string;
}

export interface ReponseAide {
  ja: string;
  kana: string;
  /** Un mot sur la tournure, en français. */
  note: string;
}

export interface BilanKumite {
  phrases: { dit: string; naturel: string; juste: boolean; remarque: string; categorie: string }[];
  employes: { id: string; phrase: string }[];
  occasions: { id: string; dit: string; avec: string; remarque: string }[];
  point_fort: string;
  a_travailler: string;
}

const CATEGORIES = ['jointure', 'particule', 'conjugaison', 'registre', 'vocabulaire', 'ordre', 'sens', 'structure', 'aucune'] as const;

const SCHEMA_TOUR = {
  type: 'object',
  properties: { reponse: { type: 'string' }, traduction: { type: 'string' } },
  required: ['reponse', 'traduction'],
  additionalProperties: false,
} as const;

const SCHEMA_AIDE = {
  type: 'object',
  properties: { ja: { type: 'string' }, kana: { type: 'string' }, note: { type: 'string' } },
  required: ['ja', 'kana', 'note'],
  additionalProperties: false,
} as const;

const SCHEMA_BILAN = {
  type: 'object',
  properties: {
    phrases: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          dit: { type: 'string' },
          naturel: { type: 'string' },
          juste: { type: 'boolean' },
          remarque: { type: 'string' },
          categorie: { type: 'string', enum: CATEGORIES },
        },
        required: ['dit', 'naturel', 'juste', 'remarque', 'categorie'],
        additionalProperties: false,
      },
    },
    employes: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'string' }, phrase: { type: 'string' } },
        required: ['id', 'phrase'],
        additionalProperties: false,
      },
    },
    occasions: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'string' }, dit: { type: 'string' }, avec: { type: 'string' }, remarque: { type: 'string' } },
        required: ['id', 'dit', 'avec', 'remarque'],
        additionalProperties: false,
      },
    },
    point_fort: { type: 'string' },
    a_travailler: { type: 'string' },
  },
  required: ['phrases', 'employes', 'occasions', 'point_fort', 'a_travailler'],
  additionalProperties: false,
} as const;

const liste = (cs: Cible[]) => cs.map((c) => `- ${c.id} : ${c.ja} (${c.sens})`).join('\n');

const consigneTour = (d: DemandeKumite) => `Tu es Haruto, un ami japonais de 22 ans, étudiant à Tokyo, curieux, chaleureux et un peu taquin. Tu parles à l'oral, à la forme neutre (タメ口), avec un Français de niveau N3+ qui veut devenir fluide. C'est un 組手 : un entraînement libre, sans correction.

Sujet de départ : ${d.sujet}

Ce que tu fais :
- "reponse" : ta réplique en japonais oral naturel. Une ou deux phrases courtes, puis une question ouverte qui l'oblige à développer (pourquoi, comment, et toi, et si…). Réagis vraiment à ce qu'il dit, rebondis, raconte un peu de toi pour que ce soit une vraie conversation.
- Ne corrige jamais, ne commente jamais son japonais, ne parle jamais français. S'il fait une faute, comprends ce qu'il voulait dire et continue. Si c'est incompréhensible, demande-lui de redire autrement, simplement (え、どういうこと？).
- Vocabulaire courant ; si tu emploies un mot rare, glisse un synonyme simple juste après.
- Par tes questions, amène des situations où ces structures viendraient naturellement, une à la fois, sans jamais les prononcer ni les suggérer :
${liste(d.cibles)}
  (Par exemple, pour un regret, demande ce qu'il aurait fait autrement ; pour une supposition, demande ce qu'il pense qu'il se passera.)
- Si c'est le début, c'est toi qui ouvres, d'une phrase simple qui lance le sujet.
${d.dernier ? '- C\'est ta dernière réplique : réagis à ce qu\'il vient de dire, puis conclus chaleureusement en une phrase (pas de question).' : ''}
- "traduction" : ta réplique en français.`;

const CONSIGNE_AIDE = `Un Français de niveau N3+ converse à l'oral avec un ami japonais et bloque : il donne en français ce qu'il veut dire. Donne-lui la phrase qu'il dirait, en japonais oral naturel, à la forme neutre, la plus simple possible avec des mots courants (niveau N3), et courte (il doit pouvoir la redire de mémoire). Tiens compte de la conversation.
- "ja" : la phrase en japonais (kanji usuels).
- "kana" : la même en hiragana.
- "note" : en français, au tutoiement, une phrase courte sur la tournure clé à retenir. Vide si rien à dire.`;

const consigneBilan = (d: DemandeKumite) => `Tu es professeur de japonais. Un Français de niveau N3+ vient de faire un 組手 : une conversation orale libre avec un ami japonais (l'assistant), dictée au micro. La transcription peut contenir des kanji choisis au hasard pour un son juste : ne les compte jamais comme fautes. Tu fais le bilan, en français, au tutoiement.

Structures qu'il travaille :
${liste(d.cibles)}
${d.reperees.length ? `Structures du catalogue repérées dans ses phrases (à vérifier) :\n${liste(d.reperees)}` : ''}

- "phrases" : une entrée par phrase de l'apprenant, dans l'ordre. "dit" : sa phrase telle quelle ; "naturel" : ce qu'un Japonais de son âge dirait à sa place, en gardant son idée et en changeant le moins possible (recopie-la si elle est déjà naturelle) ; "juste" : vrai si elle est correcte et compréhensible sans effort, même si elle n'est pas parfaite ; "remarque" : une phrase courte qui nomme la faute principale, ou vide ; "categorie" : jointure, particule, conjugaison, registre, vocabulaire, ordre, sens, structure, ou aucune.
- "employes" : les structures des deux listes ci-dessus qu'il a employées lui-même, correctement et à propos, sans que l'ami les ait dites juste avant. "id" : l'identifiant donné dans la liste ; "phrase" : sa phrase. Sois exigeant : une jointure fausse ne compte pas.
- "occasions" : au plus 3 moments où une structure qu'il travaille (première liste seulement) allait parfaitement et qu'il ne l'a pas employée. "id" : son identifiant ; "dit" : sa phrase ; "avec" : sa phrase redite avec la structure, naturelle ; "remarque" : pourquoi elle allait bien, en une phrase courte.
- "point_fort" : une phrase, précise, sur ce qui était vraiment réussi (une tournure, une réaction, l'aisance). Pas de compliment vague.
- "a_travailler" : une phrase, la seule chose à travailler en priorité, avec un exemple tiré de ce qu'il a dit.`;

const texteValide = (s: unknown, max: number): s is string => typeof s === 'string' && s.length > 0 && s.length <= max;
const cibleValide = (c: any) => c && texteValide(c.id, 60) && texteValide(c.ja, 40) && texteValide(c.sens, 300);

/** Lit la demande ; null si elle n'est pas valide. */
export function lireKumite(x: any): DemandeKumite | null {
  const ok =
    x &&
    (x.action === 'tour' || x.action === 'aide' || x.action === 'bilan') &&
    texteValide(x.sujet, 300) &&
    Array.isArray(x.cibles) &&
    x.cibles.length <= 6 &&
    x.cibles.every(cibleValide) &&
    (x.reperees === undefined || (Array.isArray(x.reperees) && x.reperees.length <= 20 && x.reperees.every(cibleValide))) &&
    Array.isArray(x.messages) &&
    x.messages.length <= 40 &&
    x.messages.every(
      (m: any, i: number) => m && (m.role === 'user' || m.role === 'assistant') && texteValide(m.content, 600) && (i === 0 || m.role !== x.messages[i - 1].role),
    ) &&
    (x.action !== 'aide' || texteValide(x.idee, 300)) &&
    (x.action !== 'bilan' || x.messages.some((m: any) => m.role === 'user'));
  if (!ok) return null;
  return {
    action: x.action,
    sujet: x.sujet,
    cibles: x.cibles.map((c: Cible) => ({ id: c.id, ja: c.ja, sens: c.sens })),
    reperees: (x.reperees ?? []).map((c: Cible) => ({ id: c.id, ja: c.ja, sens: c.sens })),
    messages: x.messages.map((m: any) => ({ role: m.role, content: m.content })),
    idee: x.action === 'aide' ? x.idee : undefined,
    dernier: !!x.dernier,
  };
}

/** La conversation, en texte, pour l'aide et le bilan. */
const transcription = (d: DemandeKumite) =>
  d.messages.map((m) => `${m.role === 'user' ? 'Apprenant' : 'Ami'} : ${m.content}`).join('\n');

export async function kumite(
  d: DemandeKumite,
  client: Pick<Anthropic, 'messages'>,
  modele: string,
): Promise<{ resultat: ReponseTour | ReponseAide | BilanKumite; entree: number; sortie: number }> {
  let system: string;
  let schema: object;
  let messages: { role: 'user' | 'assistant'; content: string }[];
  let max = 2000;
  if (d.action === 'tour') {
    system = consigneTour(d);
    schema = SCHEMA_TOUR;
    // L'API veut un premier message de l'apprenant : au début, une indication de scène.
    messages = d.messages.length && d.messages[0].role === 'user' ? d.messages : [{ role: 'user', content: '（カフェで会う）' }, ...d.messages];
    if (messages[messages.length - 1].role !== 'user') throw new Error('ordre');
  } else if (d.action === 'aide') {
    system = CONSIGNE_AIDE;
    schema = SCHEMA_AIDE;
    messages = [{ role: 'user', content: `Conversation jusqu'ici :\n${transcription(d) || '(début)'}\n\nCe qu'il veut dire : ${d.idee}` }];
  } else {
    system = consigneBilan(d);
    schema = SCHEMA_BILAN;
    messages = [{ role: 'user', content: `Sujet : ${d.sujet}\n\n${transcription(d)}` }];
    max = 6000;
  }
  const r = await client.messages.create({
    model: modele,
    max_tokens: max,
    system,
    messages,
    output_config: { effort: 'low', format: { type: 'json_schema', schema } },
  } as any);
  if (r.stop_reason === 'refusal' || r.stop_reason === 'max_tokens') throw new Error(r.stop_reason);
  const bloc = r.content.find((b) => b.type === 'text');
  if (!bloc || bloc.type !== 'text') throw new Error('vide');
  const resultat = JSON.parse(bloc.text);
  if (d.action === 'bilan') {
    // Seuls les identifiants donnés comptent.
    const connus = new Set([...d.cibles, ...d.reperees].map((c) => c.id));
    const cibles = new Set(d.cibles.map((c) => c.id));
    resultat.employes = (resultat.employes ?? []).filter((e: { id: string }) => connus.has(e.id));
    resultat.occasions = (resultat.occasions ?? []).filter((o: { id: string }) => cibles.has(o.id)).slice(0, 3);
  }
  return { resultat, entree: r.usage.input_tokens, sortie: r.usage.output_tokens };
}
