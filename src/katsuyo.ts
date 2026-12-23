// 活用 L'échauffement : un verbe, une intention (« si je… », « je peux… »), et la forme sort de
// la bouche. Ce sont les règles simples qu'on connaît en lisant et qui coincent en parlant : on
// ne les rend automatiques qu'en les disant beaucoup, vite, sur des verbes toujours différents.
// Tout se juge sur place, au son, pendant qu'il parle : dès que la forme est là, on enchaîne.
// Ne jamais renommer une forme (les cartes « forme:<id> » en dépendent).

import { normaliser } from './kana';
import { deplier, etatRegles, type EtatRegle } from './kihon';
import type { Reponse } from './kata/juge';
import { hache, type EtatCarte } from './srs';
import type { Donnees } from './stockage';
import { cleJour } from './temps';

// ——— Les verbes ———

/** u : godan ; ru : ichidan ; suru et kuru : les deux irréguliers. */
type Groupe = 'u' | 'ru' | 'suru' | 'kuru';

export interface Verbe {
  id: string;
  /** Ce qui vient avant, avec sa particule : 友達[ともだち]に */
  avant: string;
  /** Le verbe, neutre : 会[あ]う */
  verbe: string;
  groupe: Groupe;
  fr: string;
}

const v = (id: string, avant: string, verbe: string, fr: string, groupe: Groupe = 'u'): Verbe => ({ id, avant, verbe, groupe, fr });

export const VERBES: Verbe[] = [
  v('au', '友達[ともだち]に', '会[あ]う', 'voir un ami'),
  v('kau', '切符[きっぷ]を', '買[か]う', 'acheter un billet'),
  v('utau', '歌[うた]を', '歌[うた]う', 'chanter une chanson'),
  v('kaku', '手紙[てがみ]を', '書[か]く', 'écrire une lettre'),
  v('kiku', '音楽[おんがく]を', '聞[き]く', 'écouter de la musique'),
  v('aruku', '駅[えき]まで', '歩[ある]く', 'marcher jusqu’à la gare'),
  v('iku', '京都[きょうと]に', '行[い]く', 'aller à Kyoto'),
  v('oyogu', '海[うみ]で', '泳[およ]ぐ', 'nager dans la mer'),
  v('nugu', '靴[くつ]を', '脱[ぬ]ぐ', 'enlever ses chaussures'),
  v('hanasu', '日本語[にほんご]で', '話[はな]す', 'parler en japonais'),
  v('sagasu', '鍵[かぎ]を', '探[さが]す', 'chercher ses clés'),
  v('kesu', '電気[でんき]を', '消[け]す', 'éteindre la lumière'),
  v('matsu', 'バスを', '待[ま]つ', 'attendre le bus'),
  v('motsu', '荷物[にもつ]を', '持[も]つ', 'porter les bagages'),
  v('asobu', '友達[ともだち]と', '遊[あそ]ぶ', 's’amuser avec un ami'),
  v('yobu', 'タクシーを', '呼[よ]ぶ', 'appeler un taxi'),
  v('erabu', '服[ふく]を', '選[えら]ぶ', 'choisir un vêtement'),
  v('nomu', '水[みず]を', '飲[の]む', 'boire de l’eau'),
  v('yomu', '本[ほん]を', '読[よ]む', 'lire un livre'),
  v('yasumu', '家[いえ]で', '休[やす]む', 'se reposer à la maison'),
  v('kaeru', '家[いえ]に', '帰[かえ]る', 'rentrer à la maison'),
  v('toru', '写真[しゃしん]を', '撮[と]る', 'prendre une photo'),
  v('noru', '電車[でんしゃ]に', '乗[の]る', 'prendre le train'),
  v('hairu', '部屋[へや]に', '入[はい]る', 'entrer dans la chambre'),
  v('tsukuru', 'サラダを', '作[つく]る', 'préparer une salade'),
  v('taberu', '朝[あさ]ご飯[はん]を', '食[た]べる', 'prendre le petit déjeuner', 'ru'),
  v('miru', '映画[えいが]を', '見[み]る', 'regarder un film', 'ru'),
  v('okiru', '早[はや]く', '起[お]きる', 'se lever tôt', 'ru'),
  v('neru', '早[はや]く', '寝[ね]る', 'se coucher tôt', 'ru'),
  v('akeru', '窓[まど]を', '開[あ]ける', 'ouvrir la fenêtre', 'ru'),
  v('deru', '部屋[へや]を', '出[で]る', 'sortir de la chambre', 'ru'),
  v('kakeru', '電話[でんわ]を', 'かける', 'passer un coup de fil', 'ru'),
  v('oshieru', '日本語[にほんご]を', '教[おし]える', 'enseigner le japonais', 'ru'),
  v('kimeru', '予定[よてい]を', '決[き]める', 'décider du programme', 'ru'),
  v('suru', '宿題[しゅくだい]を', 'する', 'faire ses devoirs', 'suru'),
  v('ryouri', '料理[りょうり]を', 'する', 'faire la cuisine', 'suru'),
  v('kuru', 'ここに', '来[く]る', 'venir ici', 'kuru'),
];

// ——— La conjugaison ———

const LIGNES: Record<string, [a: string, i: string, e: string, o: string, te: string]> = {
  う: ['わ', 'い', 'え', 'お', 'って'],
  く: ['か', 'き', 'け', 'こ', 'いて'],
  ぐ: ['が', 'ぎ', 'げ', 'ご', 'いで'],
  す: ['さ', 'し', 'せ', 'そ', 'して'],
  つ: ['た', 'ち', 'て', 'と', 'って'],
  ぶ: ['ば', 'び', 'べ', 'ぼ', 'んで'],
  む: ['ま', 'み', 'め', 'も', 'んで'],
  る: ['ら', 'り', 'れ', 'ろ', 'って'],
};

export interface Bases {
  /** Devant ない, なければ. */
  a: string;
  /** Devant ます, たい. */
  i: string;
  ba: string;
  /** Potentiel, une ou deux façons ; toujours en る. */
  pot: string[];
  you: string;
  te: string;
}

export function bases({ verbe, groupe, id }: Verbe): Bases {
  if (groupe === 'suru') return { a: 'し', i: 'し', ba: 'すれば', pot: ['できる'], you: 'しよう', te: 'して' };
  if (groupe === 'kuru')
    return { a: '来[こ]', i: '来[き]', ba: '来[く]れば', pot: ['来[こ]られる', '来[こ]れる'], you: '来[こ]よう', te: '来[き]て' };
  const r = verbe.slice(0, -1);
  if (groupe === 'ru') return { a: r, i: r, ba: `${r}れば`, pot: [`${r}られる`, `${r}れる`], you: `${r}よう`, te: `${r}て` };
  const [a, i, e, o, te] = LIGNES[verbe.slice(-1)];
  return { a: r + a, i: r + i, ba: `${r}${e}ば`, pot: [`${r}${e}る`], you: `${r}${o}う`, te: r + (id === 'iku' ? 'って' : te) };
}

const passe = (te: string) => te.replace(/て$/, 'た').replace(/で$/, 'だ');

// ——— Les formes ———

export interface Forme {
  id: string;
  /** ～ば */
  ja: string;
  /** L'intention, ce qu'on lit au-dessus du verbe. */
  dis: string;
  nom: string;
  /** Les façons de la dire, la première sert de modèle. */
  faire: (b: Bases, verbe: string) => string[];
  /** La base que la forme demande, pour expliquer. */
  base: 'a' | 'i' | 'e' | 'o' | 'te';
  /** Ce qu'on ajoute après la base (godan). */
  fin: string;
  /** Ce qu'on ajoute à la place de る (ichidan). */
  finRu: string;
}

export const FORMES: Forme[] = [
  { id: 'ba', ja: '～ば', dis: 'Si je… (ば)', nom: 'La condition en ば', base: 'e', fin: 'ば', finRu: 'れば', faire: (b) => [b.ba] },
  {
    id: 'te',
    ja: '～て',
    dis: 'Demande-le',
    nom: 'La demande en て',
    base: 'te',
    fin: '',
    finRu: 'て',
    faire: (b) => [`${b.te}ください`, b.te, `${b.te}くれる`, `${b.te}くれませんか`, `${b.te}くれますか`, `${b.te}ほしい`, `${b.te}もらえますか`],
  },
  {
    id: 'nai',
    ja: '～ない',
    dis: 'Je ne… pas',
    nom: 'La négation',
    base: 'a',
    fin: 'ない',
    finRu: 'ない',
    faire: (b) => [`${b.a}ない`, `${b.i}ません`, `${b.a}ないです`],
  },
  {
    id: 'pot',
    ja: '～える・～られる',
    dis: 'Je peux',
    nom: 'Pouvoir',
    base: 'e',
    fin: 'る',
    finRu: 'られる',
    faire: (b, verbe) => [...b.pot, ...b.pot.map((p) => p.replace(/る$/, 'ます')), `${verbe}ことができる`, `${verbe}ことができます`],
  },
  {
    id: 'must',
    ja: '～なきゃ・～なければ',
    dis: 'Je dois',
    nom: 'L’obligation',
    base: 'a',
    fin: 'なきゃ',
    finRu: 'なきゃ',
    faire: (b) => [
      `${b.a}なきゃ`,
      ...['なければ', 'なきゃ', 'なくては', 'なくちゃ', 'ないと'].flatMap((n) =>
        ['ならない', 'なりません', 'いけない', 'いけません', 'いけないです', 'ならないです', 'だめ', 'だめです'].map((x) => `${b.a}${n}${x}`),
      ),
      `${b.a}ないと`,
      `${b.a}なくちゃ`,
    ],
  },
  {
    id: 'tara',
    ja: '～たら',
    dis: 'Une fois que… (たら)',
    nom: 'Une fois que',
    base: 'te',
    fin: 'ら',
    finRu: 'たら',
    faire: (b) => [`${passe(b.te)}ら`],
  },
  {
    id: 'nakatta',
    ja: '～なかった',
    dis: 'Hier, pas fait',
    nom: 'Le passé négatif',
    base: 'a',
    fin: 'なかった',
    finRu: 'なかった',
    faire: (b) => [`${b.a}なかった`, `${b.i}ませんでした`, `${b.a}なかったです`],
  },
  {
    id: 'tai',
    ja: '～たい',
    dis: 'J’ai envie de',
    nom: 'L’envie',
    base: 'i',
    fin: 'たい',
    finRu: 'たい',
    faire: (b) => [`${b.i}たい`, `${b.i}たいです`],
  },
  {
    id: 'you',
    ja: '～よう・～おう',
    dis: 'Et si on… ?',
    nom: 'La proposition',
    base: 'o',
    fin: 'う',
    finRu: 'よう',
    faire: (b) => [b.you, `${b.you}か`, `${b.i}ましょう`, `${b.i}ましょうか`, `${b.i}ませんか`, `${b.a}ない`],
  },
  {
    id: 'ta',
    ja: '～た',
    dis: 'Hier, fait',
    nom: 'Le passé',
    base: 'te',
    fin: '',
    finRu: 'た',
    faire: (b) => [passe(b.te), `${b.i}ました`],
  },
  {
    id: 'naide',
    ja: '～ないで',
    dis: 'Demande de ne pas',
    nom: 'La demande négative',
    base: 'a',
    fin: 'ないで',
    finRu: 'ないで',
    faire: (b) => [`${b.a}ないでください`, `${b.a}ないで`, `${b.a}ないでほしい`],
  },
  {
    id: 'teiru',
    ja: '～ている',
    dis: 'En ce moment',
    nom: 'L’action en cours',
    base: 'te',
    fin: 'いる',
    finRu: 'ている',
    faire: (b) => [`${b.te}いる`, `${b.te}います`, `${b.te}る`, `${b.te}ます`],
  },
];

export const FORME = new Map(FORMES.map((f) => [f.id, f]));
const VERBE = new Map(VERBES.map((x) => [x.id, x]));

export const sansLecture = (s: string) => s.replace(/\[[^\]]*\]/g, '');
export const enKana = (s: string) => s.replace(/[一-鿿々]+\[([^\]]*)\]/g, '$1');

/** Un tir de l'échauffement, tel qu'il est gardé avec la séance. */
export interface Tir {
  forme: string;
  verbe: string;
}

export interface Question {
  forme: Forme;
  verbe: Verbe;
  /** Le verbe conjugué : 飲めば. */
  mots: Reponse[];
  /** Ce qui le précède : 水を. */
  avant: Reponse;
  /** La phrase modèle : 水を飲めば. */
  modele: Reponse;
}

export function question(t: Tir): Question | null {
  const forme = FORME.get(t.forme);
  const verbe = VERBE.get(t.verbe);
  if (!forme || !verbe) return null;
  const mots = forme.faire(bases(verbe), verbe.verbe).flatMap(deplier);
  // « Je peux » se dit plutôt avec が : 水が飲める, 宿題ができる.
  const devant = forme.id === 'pot' ? verbe.avant.replace(/を$/, 'が') : verbe.avant;
  const avant = { ja: sansLecture(devant), kana: enKana(devant) };
  return { forme, verbe, mots, avant, modele: { ja: avant.ja + mots[0].ja, kana: avant.kana + mots[0].kana } };
}

// ——— Le jugement, pendant qu'il parle ———

export interface VerdictForme {
  juste: boolean;
  /** La forme est là, mais la particule d'avant a changé : 友達を会えば. */
  particule?: string;
}

/**
 * La forme est juste dès que ce qui a été dit finit par elle, seule ou dans la phrase. Un ね, un よ
 * ou un だ ajouté ne gêne pas. La particule est regardée à part : ce n'est pas elle qu'on travaille.
 */
export function jugerForme(q: Question, dits: string[], lire?: (s: string) => string): VerdictForme {
  for (const dit of dits) {
    const lus = [...new Set([normaliser(dit), lire ? normaliser(lire(dit)) : ''])]
      .filter(Boolean)
      .map((x) => x.replace(/(?:よね|よ|ね|な)$/, (m) => (m === 'な' ? m : '')));
    for (const lu of lus)
      for (const m of q.mots)
        for (const cible of [m.ja, m.kana!].map(normaliser)) {
          if (!lu.endsWith(cible)) continue;
          const reste = lu.slice(0, -cible.length);
          // 飲む se finit comme 読む en kana : un autre verbe ne passe pas.
          const nom = [q.avant.ja, q.avant.kana!].map((x) => normaliser(x));
          if (!reste || nom.some((n) => reste.endsWith(n))) return { juste: true };
          // Le même complément, avec une autre particule (et rien d'autre entre lui et le verbe).
          const sansParticule = nom
            .map((n) => n.slice(0, -1))
            .some((n) => n && reste.includes(n) && /^[をにでとがはもへ]{0,2}$/.test(reste.slice(reste.lastIndexOf(n) + n.length)));
          if (sansParticule) return { juste: true, ...(q.forme.id === 'pot' && /を$/.test(reste) ? {} : { particule: q.avant.ja }) };
          // Une hésitation, ou un complément qu'on n'a pas bien entendu : c'est la forme qui compte.
          if (/[をにでとがはもへ、っ]$|^(?:えっと|えーと|えと|あの|うん|じゃ|じゃあ)/.test(reste)) return { juste: true };
        }
  }
  return { juste: false };
}

/** La règle, sur ce verbe-là : « 飲む : む devient め, puis ば ». */
export function expliquer(q: Question): string {
  const { forme, verbe } = q;
  const nu = sansLecture(verbe.verbe);
  const but = q.mots[0].ja;
  if (verbe.groupe === 'suru' || verbe.groupe === 'kuru') return `${nu} est irrégulier : ${but}, à savoir par cœur.`;
  if (verbe.groupe === 'ru') return `${nu} perd son る, puis on ajoute ${forme.finRu} : ${nu.slice(0, -1)} + ${forme.finRu}.`;
  const fin = nu.slice(-1);
  const [a, i, e, o, te] = LIGNES[fin];
  const jointure = verbe.id === 'iku' ? 'って' : te;
  const faux = /[いえきけしじちてにねひへびべみめりれ]る$/.test(enKana(verbe.verbe)) ? ' (il ressemble à 食べる, mais se conjugue comme 作る)' : '';
  if (forme.base === 'te') {
    const j = ['ta', 'tara'].includes(forme.id) ? passe(jointure) : jointure;
    return `${nu} : ${fin} devient ${j}${forme.fin ? `, puis ${forme.fin}` : ''}${verbe.id === 'iku' ? ' (la seule exception en く)' : ''}${faux}.`;
  }
  return `${nu} : ${fin} devient ${{ a, i, e, o }[forme.base]}, puis ${forme.fin}${faux}.`;
}

// ——— Où en est chaque forme ———

export const cleForme = (id: string) => `forme:${id}`;
/** Une forme tient quand elle est sortie juste et vite trois jours différents. */
export const JOURS_FORME = 3;
/** Une forme tenue se revérifie après deux semaines. */
const REVOIR = 14 * 86400_000;

export interface EtatForme {
  forme: Forme;
  etat: 'neuve' | 'travail' | 'tenue';
  jours: number;
  /** À revérifier : elle tenait, mais on ne l'a pas entendue depuis longtemps, ou elle vient d'échapper. */
  aRevoir: boolean;
}

export function etatFormes(cartes: Record<string, EtatCarte>, maintenant: Date): EtatForme[] {
  return FORMES.map((forme) => {
    const c = cartes[cleForme(forme.id)];
    const jours = Math.min(JOURS_FORME, c?.nets?.length ?? 0);
    const etat = !c ? 'neuve' : jours >= JOURS_FORME ? 'tenue' : 'travail';
    const vu = c?.fsrs?.last_review ? new Date(c.fsrs.last_review).getTime() : 0;
    return { forme, etat, jours, aRevoir: etat === 'tenue' && (c.dernier === 'faux' || maintenant.getTime() - vu > REVOIR) };
  });
}

export const TAILLE_FORMES = 10;
/** Les règles de base repérées dans ses fautes qui désignent une forme. */
const PAR_REGLE: Record<string, string> = { ba: 'ba', te: 'te', nai: 'nai', pot: 'pot' };

/**
 * La série du jour : deux formes à installer (quatre et trois verbes), et trois autres pour ne pas
 * répondre machinalement. Une forme repérée dans ses fautes passe devant ; sinon l'ordre de la
 * liste, du plus gênant à l'oral au plus facile. Deux formes en travail au plus : on finit avant d'ouvrir.
 */
export function serieFormes(d: Pick<Donnees, 'cartes' | 'fautes'>, maintenant: Date, tour = 0): Tir[] {
  const jour = `${cleJour(maintenant)}${tour ? `+${tour}` : ''}`;
  const etats = etatFormes(d.cartes, maintenant);
  const gene = new Set(
    etatRegles(d, maintenant)
      .filter((r: EtatRegle) => r.etat === 'travail' && PAR_REGLE[r.regle.id])
      .map((r) => PAR_REGLE[r.regle.id]),
  );
  const fait = (id: string) => !!d.cartes[cleForme(id)]?.nets?.includes(cleJour(maintenant));
  const rang = (e: EtatForme) => (fait(e.forme.id) ? 100 : 0) + (e.etat === 'travail' ? 0 : e.aRevoir ? 10 : 20) + (gene.has(e.forme.id) ? -5 : 0);
  const file = etats.filter((e) => e.etat !== 'tenue' || e.aRevoir).sort((a, b) => rang(a) - rang(b));
  const reserve = etats.filter((e) => !file.includes(e)).sort((a, b) => hache(a.forme.id + jour) - hache(b.forme.id + jour));
  const [a, b] = [...file, ...reserve];
  const autres = etats.filter((e) => e !== a && e !== b).sort((x, y) => hache(`${jour}${x.forme.id}`) - hache(`${jour}${y.forme.id}`));
  const ordre = [a, b, a, autres[0], b, a, autres[1], b, a, autres[2]];
  // Les verbes tournent, et deux verbes de suite n'ont jamais la même terminaison.
  const verbes = [...VERBES].sort((x, y) => hache(jour + x.id) - hache(jour + y.id));
  const groupe = (x: Verbe) => (x.groupe === 'u' ? x.verbe.slice(-1) : x.groupe);
  const parForme = new Map<string, Set<string>>();
  let avant = '';
  return ordre.map(({ forme }) => {
    const vus = parForme.get(forme.id) ?? new Set<string>();
    parForme.set(forme.id, vus);
    const i = Math.max(
      0,
      verbes.findIndex((x) => groupe(x) !== avant && !vus.has(groupe(x)) && !(forme.id === 'teiru' && ETATS.has(x.id))),
    );
    const [x] = verbes.splice(i, 1);
    vus.add((avant = groupe(x)));
    return { forme: forme.id, verbe: x.id };
  });
}

export interface ResultatForme extends Tir {
  juste: boolean;
  dit: string;
  /** Temps avant le premier mot (ms). */
  temps: number | null;
}

/** Partir sans réfléchir : en moins de 3 secondes. */
export const DELAI_FORME = 3000;
/** 行っている, 出ている… disent un état, pas ce qu'on est en train de faire. */
const ETATS = new Set(['iku', 'kuru', 'deru', 'hairu', 'kaeru', 'okiru', 'noru', 'motsu']);
const vite = (r: ResultatForme) => r.juste && r.temps != null && r.temps < DELAI_FORME;

/** Ce que la série change. Une journée compte si la forme est sortie au moins trois fois, une faute au plus, la moitié sans réfléchir. */
export function noterFormes(cartes: Record<string, EtatCarte>, rs: ResultatForme[], maintenant: Date): Record<string, EtatCarte> {
  const res: Record<string, EtatCarte> = {};
  const jour = cleJour(maintenant);
  for (const id of new Set(rs.map((r) => r.forme))) {
    if (!FORME.has(id)) continue;
    const vus = rs.filter((r) => r.forme === id);
    const justes = vus.filter((r) => r.juste).length;
    const avant = cartes[cleForme(id)];
    const net = vus.length >= 3 && justes >= vus.length - 1 && vus.filter(vite).length * 2 >= vus.length;
    const nets = net ? [...new Set([...(avant?.nets ?? []), jour])].sort() : avant?.nets;
    res[cleForme(id)] = {
      ...avant,
      fsrs: { ...(avant?.fsrs ?? {}), last_review: maintenant.toISOString(), reps: (avant?.fsrs?.reps ?? 0) + 1 } as EtatCarte['fsrs'],
      dernier: justes >= vus.length - (vus.length >= 3 ? 1 : 0) ? 'juste' : 'faux',
      ...(nets?.length ? { nets } : {}),
    };
  }
  return res;
}

export function bilanFormes(rs: ResultatForme[]) {
  const temps = rs.filter((r) => r.juste && r.temps != null).map((r) => r.temps!);
  return {
    justes: rs.filter((r) => r.juste).length,
    reflexes: rs.filter(vite).length,
    moyenne: temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : null,
  };
}
