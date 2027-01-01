// 箱庭 Le petit monde qui écoute : les mots qu'il connaît. Peu de mots, mais toutes leurs formes :
// chaque verbe est conjugué ici, juste et faux, pour comprendre ce qu'il dit et nommer l'erreur.

import { normaliser } from '../kana';
import { bases, enKana, sansLecture, type Bases, type Verbe } from '../katsuyo';

export type Etre = 'kitsune' | 'neko' | 'inu' | 'tanuki' | 'tori' | 'usagi' | 'kame';
export type Chose = 'sakana' | 'ringo' | 'onigiri' | 'kasa' | 'boru' | 'taiko' | 'ocha' | 'hon' | 'yukidaruma';
export type Lieu =
  'niwa' | 'ie' | 'ie-devant' | 'toit' | 'ki' | 'ki-haut' | 'ike' | 'ike-bord' | 'hashi' | 'iwa' | 'hako' | 'hako-haut' | 'onsen' | 'torii';
/** Le décor qui agit tout seul : la porte s'ouvre, la pluie tombe… */
export type Nature =
  'doa' | 'akari' | 'hana' | 'ame' | 'yuki' | 'kaze' | 'yoru' | 'asa' | 'hakofuta' | 'hanabi' | 'niji' | 'tsuki' | 'hoshi' | 'kaminari';
export type Id = Etre | Chose | Nature;

export interface Nom {
  id: Id | LieuNom;
  genre: 'etre' | 'chose' | 'lieu' | 'nature';
  /** L'écriture qu'on montre. */
  ja: string;
  fr: string;
}
/** Un nom de lieu, avant de savoir si on parle de dedans, dessus ou à côté. */
export type LieuNom =
  'l-ie' | 'l-ki' | 'l-ike' | 'l-hashi' | 'l-iwa' | 'l-hako' | 'l-niwa' | 'l-toit' | 'l-dedans' | 'l-onsen' | 'l-torii' | 'l-ciel';

const n = (id: Nom['id'], genre: Nom['genre'], ja: string, fr: string, ...formes: string[]): [Nom, string[]] => [
  { id, genre, ja, fr },
  [ja, ...formes],
];

export const NOMS: [Nom, string[]][] = [
  n(
    'kitsune',
    'etre',
    'キツネ',
    'le renard',
    '狐',
    'キツネさん',
    '狐さん',
    'きつねちゃん',
    'コン',
    'コンちゃん',
    'あなた',
    '君',
    'きみ',
    '僕',
    'ぼく',
    '私',
    'わたし',
    '俺',
    'おれ',
    '彼',
    'かれ',
  ),
  n('neko', 'etre', '猫', 'le chat', 'ねこ', '猫ちゃん', '猫さん', 'ねこちゃん', 'ねこさん'),
  n('inu', 'etre', '犬', 'le chien', 'いぬ', '犬さん', '犬ちゃん', 'いぬさん', 'ワンちゃん'),
  n('tanuki', 'etre', 'タヌキ', 'le tanuki', '狸', 'タヌキさん', '狸さん'),
  n('tori', 'etre', '鳥', 'l’oiseau', 'とり', '鳥さん', '鳥ちゃん', '小鳥', 'ことり', 'とりさん', '取り'),
  n('usagi', 'etre', 'ウサギ', 'le lapin', '兎', 'うさぎ', 'ウサギさん', 'ウサギちゃん', '兎さん'),
  n('kame', 'etre', '亀', 'la tortue', 'かめ', '亀さん', 'かめさん', '亀ちゃん', '瓶'),
  n('sakana', 'chose', '魚', 'le poisson', 'さかな', 'お魚', 'おさかな'),
  n('ringo', 'chose', 'りんご', 'la pomme', '林檎'),
  n('onigiri', 'chose', 'おにぎり', 'l’onigiri', 'お握り', 'おむすび'),
  n('kasa', 'chose', '傘', 'le parapluie', 'かさ', '笠'),
  n('boru', 'chose', 'ボール', 'la balle', '玉', 'たま'),
  n('taiko', 'chose', '太鼓', 'le tambour', 'たいこ', '太古', '大鼓'),
  n('ocha', 'chose', 'お茶', 'le thé', '茶', 'おちゃ', 'お湯'),
  n('hon', 'chose', '本', 'le livre', 'ほん', '絵本', 'えほん'),
  n('yukidaruma', 'chose', '雪だるま', 'le bonhomme de neige', 'ゆきだるま', '雪達磨', '雪ダルマ'),
  n('doa', 'nature', 'ドア', 'la porte', '戸', '扉', 'とびら', '玄関'),
  n('akari', 'nature', '明かり', 'la lumière', 'あかり', '電気', 'でんき', '提灯', 'ちょうちん', 'ライト', '灯り', '灯籠', '灯篭', 'とうろう'),
  n('hana', 'nature', '花', 'les fleurs', 'はな', 'お花', '桜', 'さくら', '鼻'),
  n('hakofuta', 'nature', 'ふた', 'le couvercle', '蓋'),
  n('ame', 'nature', '雨', 'la pluie', 'あめ', '飴'),
  n('yuki', 'nature', '雪', 'la neige', 'ゆき'),
  n('kaze', 'nature', '風', 'le vent', 'かぜ', '風邪'),
  n('yoru', 'nature', '夜', 'la nuit', 'よる'),
  n('asa', 'nature', '朝', 'le matin', 'あさ'),
  n('hanabi', 'nature', '花火', 'le feu d’artifice', 'はなび'),
  n('niji', 'nature', '虹', 'l’arc-en-ciel', 'にじ'),
  n('tsuki', 'nature', '月', 'la lune', 'つき', 'お月様', 'お月さま', 'おつきさま', '満月'),
  n('hoshi', 'nature', '星', 'les étoiles', 'ほし', 'お星様', 'お星さま', '流れ星', 'ながれぼし'),
  n('kaminari', 'nature', '雷', 'le tonnerre', 'かみなり'),
  n('l-ie', 'lieu', '家', 'la maison', 'いえ', 'うち', 'お家', 'おうち', '部屋', 'へや', '小屋', 'こや'),
  n('l-ki', 'lieu', '木', 'l’arbre', 'き', '気'),
  n('l-ike', 'lieu', '池', 'l’étang', 'いけ', '水', 'みず'),
  n('l-hashi', 'lieu', '橋', 'le pont', 'はし', '箸', '端'),
  n('l-iwa', 'lieu', '石', 'le rocher', 'いし', '岩', 'いわ'),
  n('l-hako', 'lieu', '箱', 'la boîte', 'はこ'),
  n('l-niwa', 'lieu', '庭', 'le jardin', 'にわ', 'お庭', 'おにわ', 'ここ', 'こっち', '外', 'そと', '真ん中', 'まんなか', 'そこ', 'あそこ'),
  n('l-toit', 'lieu', '屋根', 'le toit', 'やね'),
  n('l-dedans', 'lieu', '中', 'dedans', 'なか'),
  n('l-onsen', 'lieu', '温泉', 'la source chaude', 'おんせん', 'お風呂', '風呂', 'おふろ'),
  n('l-torii', 'lieu', '鳥居', 'le portique', 'とりい'),
  n('l-ciel', 'lieu', '空', 'le ciel', 'そら'),
];

/** Les noms montrés au-dessus de chacun, avec leur lecture. */
export const LECTURES: Partial<Record<Id, string>> = {
  kitsune: 'キツネ',
  neko: '猫[ねこ]',
  inu: '犬[いぬ]',
  tanuki: 'タヌキ',
  tori: '鳥[とり]',
  usagi: 'ウサギ',
  kame: '亀[かめ]',
  sakana: '魚[さかな]',
  ringo: 'りんご',
  onigiri: 'おにぎり',
  kasa: '傘[かさ]',
  boru: 'ボール',
  taiko: '太鼓[たいこ]',
  ocha: 'お茶[ちゃ]',
  hon: '本[ほん]',
  yukidaruma: '雪[ゆき]だるま',
  doa: 'ドア',
  akari: '明[あ]かり',
  hana: '花[はな]',
  ame: '雨[あめ]',
  yuki: '雪[ゆき]',
  kaze: '風[かぜ]',
  yoru: '夜[よる]',
  asa: '朝[あさ]',
};
/** Leurs petits noms : on peut les appeler ainsi aussi. */
export const PETITS_NOMS: Record<Etre, string> = {
  kitsune: 'コン',
  neko: 'トラ',
  inu: 'ポチ',
  tanuki: 'ポンタ',
  tori: 'ピッピ',
  usagi: 'ミミ',
  kame: 'カメ吉',
};
const AUSSI_ECRITS: Partial<Record<Etre, string[]>> = { neko: ['虎'], kame: ['亀吉', 'かめきち'], tanuki: ['ぽん太'] };
for (const [x, formes] of NOMS)
  if (x.genre === 'etre')
    for (const s of [PETITS_NOMS[x.id as Etre], ...(AUSSI_ECRITS[x.id as Etre] ?? [])])
      formes.push(s, `${s}ちゃん`, `${s}くん`, `${s}君`, `${s}さん`);

export const NOM = new Map(NOMS.map(([x]) => [x.id, x]));

export type Relation = 'dans' | 'sur' | 'sous' | 'pres';
const RELATIONS: [Relation, string[]][] = [
  ['dans', ['中', 'なか']],
  ['sur', ['上', 'うえ']],
  ['sous', ['下', 'した', '舌']],
  ['pres', ['前', 'まえ', '隣', 'となり', '横', 'よこ', 'そば', '近く', 'ちかく', 'ところ', '所', 'ほう', '方']],
];

/** Où l'on est vraiment quand on dit « 木の下 », « 家 », « 箱の上 »… */
export function placeDe(lieu: LieuNom, rel?: Relation): Lieu {
  switch (lieu) {
    case 'l-ie':
      return rel === 'sur' ? 'toit' : rel === 'pres' || rel === 'sous' ? 'ie-devant' : 'ie';
    case 'l-ki':
      return rel === 'sur' ? 'ki-haut' : 'ki';
    case 'l-ike':
      return rel === 'pres' ? 'ike-bord' : 'ike';
    case 'l-hashi':
      return rel === 'pres' || rel === 'sous' ? 'ike-bord' : 'hashi';
    case 'l-iwa':
      return 'iwa';
    case 'l-hako':
      return rel === 'sur' ? 'hako-haut' : rel === 'pres' || rel === 'sous' ? 'niwa' : 'hako';
    case 'l-toit':
      return 'toit';
    case 'l-dedans':
      return 'ie';
    case 'l-onsen':
      return 'onsen';
    case 'l-torii':
      return 'torii';
    case 'l-ciel':
      return 'ki-haut';
    default:
      return 'niwa';
  }
}

export const LIEUX_FR: Record<Lieu, string> = {
  niwa: 'au milieu du jardin',
  ie: 'dans la maison',
  'ie-devant': 'devant la maison',
  toit: 'sur le toit',
  ki: 'sous l’arbre',
  'ki-haut': 'en haut de l’arbre',
  ike: 'dans l’étang',
  'ike-bord': 'au bord de l’étang',
  hashi: 'sur le pont',
  iwa: 'sur le rocher',
  hako: 'dans la boîte',
  'hako-haut': 'sur la boîte',
  onsen: 'dans la source chaude',
  torii: 'sous le portique',
};

// ——— Les verbes ———

export interface VerbeMonde extends Verbe {
  /** Ce qu'il fait, en français : « mange {o} ». {o} l'objet, {a} à qui, {l} où. */
  il: string;
  /** Il prend un complément en を. */
  o?: boolean;
  /** Il lui faut une destination en に. */
  d?: 'requis' | 'possible';
  /** Il faut dire à qui, en に. */
  a?: boolean;
  /** Le chemin, en を : 橋を渡る. */
  p?: boolean;
  /** D'où l'on sort, en を ou から. */
  s?: boolean;
  /** Ça se fait tout seul : la porte s'ouvre, la pluie tombe. Le sujet est une chose. */
  seul?: Nature[];
  /** Le verbe où quelqu'un agit (pour « seul »), ou l'inverse. */
  paire?: string;
  /** Un phénomène du ciel peut aussi en être le sujet : 月が出る. */
  ciel?: Nature[];
  /** Autres écritures que la reconnaissance vocale peut choisir. */
  autres?: string[];
}

type Plus = Omit<Partial<VerbeMonde>, 'id' | 'verbe' | 'groupe' | 'il'>;
const v = (id: string, verbe: string, groupe: Verbe['groupe'], il: string, plus: Plus = {}): VerbeMonde => ({
  id,
  avant: '',
  verbe,
  groupe,
  fr: il,
  il,
  ...plus,
});

export const VERBES_MONDE: VerbeMonde[] = [
  v('kuru', '来[く]る', 'kuru', 'vient', { d: 'possible' }),
  v('iku', '行[い]く', 'u', 'va {l}', { d: 'requis' }),
  v('hairu', '入[はい]る', 'u', 'entre {l}', { d: 'requis', paire: 'ireru' }),
  v('deru', '出[で]る', 'ru', 'sort', { s: true, d: 'possible', paire: 'dasu', ciel: ['tsuki', 'hoshi', 'niji'] }),
  v('kaeru', '帰[かえ]る', 'u', 'rentre à la maison', { d: 'possible' }),
  v('noru', '乗[の]る', 'u', 'monte {l}', { d: 'requis', autres: ['載る'] }),
  v('noboru', '登[のぼ]る', 'u', 'grimpe {l}', { d: 'requis', p: true, autres: ['上る', '昇る'] }),
  v('wataru', '渡[わた]る', 'u', 'traverse le pont', { p: true }),
  v('suwaru', '座[すわ]る', 'u', 's’assoit {l}', { d: 'possible' }),
  v('kakureru', '隠[かく]れる', 'ru', 'se cache {l}', { d: 'possible' }),
  v('aruku', '歩[ある]く', 'u', 'marche', { d: 'possible' }),
  v('hashiru', '走[はし]る', 'u', 'court'),
  v('tobu', '飛[と]ぶ', 'u', 's’envole', { autres: ['跳ぶ'] }),
  v('oyogu', '泳[およ]ぐ', 'u', 'nage dans l’étang'),
  v('neru', '寝[ね]る', 'ru', 'dort', { d: 'possible' }),
  v('okiru', '起[お]きる', 'ru', 'se réveille', { paire: 'okosu' }),
  v('odoru', '踊[おど]る', 'u', 'danse', { autres: ['躍る'] }),
  v('utau', '歌[うた]う', 'u', 'chante', { autres: ['唄う'] }),
  v('warau', '笑[わら]う', 'u', 'rit'),
  v('matsu', '待[ま]つ', 'u', 'attend'),
  v('asobu', '遊[あそ]ぶ', 'u', 'joue'),
  v('taberu', '食[た]べる', 'ru', 'mange {o}', { o: true }),
  v('toru', '取[と]る', 'u', 'prend {o}', { o: true, autres: ['撮る', '採る', '捕る'] }),
  v('motsu', '持[も]つ', 'u', 'prend {o}', { o: true }),
  v('mottekuru', '持[も]って来[く]る', 'kuru', 'apporte {o}', { o: true, d: 'possible' }),
  v('motteiku', '持[も]って行[い]く', 'u', 'emporte {o} {l}', { o: true, d: 'possible' }),
  v('ageru', 'あげる', 'ru', 'donne {o} {a}', { o: true, a: true, autres: ['上げる', '挙げる'] }),
  v('watasu', '渡[わた]す', 'u', 'donne {o} {a}', { o: true, a: true }),
  v('oku', '置[お]く', 'u', 'pose {o} {l}', { o: true, d: 'requis' }),
  v('nageru', '投[な]げる', 'ru', 'lance {o}', { o: true, d: 'possible' }),
  v('sasu', '差[さ]す', 'u', 'ouvre {o}', { o: true, autres: ['指す', '刺す', '挿す'] }),
  v('ireru', '入[い]れる', 'ru', 'met {o} {l}', { o: true, d: 'requis', paire: 'hairu' }),
  v('dasu', '出[だ]す', 'u', 'sort {o}', { o: true, s: true, paire: 'deru' }),
  v('okosu', '起[お]こす', 'u', 'réveille {o}', { o: true, paire: 'okiru' }),
  v('yobu', '呼[よ]ぶ', 'u', 'appelle {o}', { o: true }),
  v('akeru', '開[あ]ける', 'ru', 'ouvre {o}', { o: true, paire: 'aku', autres: ['空ける', '明ける'] }),
  v('aku', '開[あ]く', 'u', 's’ouvre', { seul: ['doa', 'hakofuta'], paire: 'akeru', autres: ['空く'] }),
  v('shimeru', '閉[し]める', 'ru', 'ferme {o}', { o: true, paire: 'shimaru', autres: ['締める', '占める'] }),
  v('shimaru', '閉[し]まる', 'u', 'se ferme', { seul: ['doa', 'hakofuta'], paire: 'shimeru', autres: ['締まる'] }),
  v('tsukeru', 'つける', 'ru', 'allume {o}', { o: true, paire: 'tsuku', autres: ['付ける', '点ける', '着ける'] }),
  v('tsuku', 'つく', 'u', 's’allume', { seul: ['akari'], paire: 'tsukeru', autres: ['付く', '点く', '着く'] }),
  v('kesu', '消[け]す', 'u', 'éteint {o}', { o: true, paire: 'kieru' }),
  v('kieru', '消[き]える', 'ru', 's’éteint', { seul: ['akari', 'niji'], paire: 'kesu' }),
  v('furu', '降[ふ]る', 'u', 'tombe', { seul: ['ame', 'yuki'], autres: ['振る'] }),
  v('yamu', '止[や]む', 'u', 's’arrête', { seul: ['ame', 'yuki', 'kaze'], autres: ['病む'] }),
  v('fuku', '吹[ふ]く', 'u', 'souffle', { seul: ['kaze'], autres: ['拭く'] }),
  v('saku', '咲[さ]く', 'u', 'fleurissent', { seul: ['hana'], autres: ['裂く', '割く'] }),
  v('naru', 'なる', 'u', 'tombe', { seul: ['yoru', 'asa', 'kaminari'], autres: ['成る', '鳴る'] }),
  v('nomu', '飲[の]む', 'u', 'boit {o}', { o: true, autres: ['呑む'] }),
  v('yomu', '読[よ]む', 'u', 'lit {o}', { o: true }),
  v('tataku', '叩[たた]く', 'u', 'tape sur {o}', { o: true }),
  v('tsukuru', '作[つく]る', 'u', 'fabrique {o}', { o: true, autres: ['造る', '創る'] }),
  v('miru', '見[み]る', 'ru', 'regarde {o}', { o: true, autres: ['観る', '診る'] }),
  v('oriru', '降[お]りる', 'ru', 'descend', { s: true, d: 'possible', autres: ['下りる'] }),
  v('modoru', '戻[もど]る', 'u', 'revient', { d: 'possible' }),
  v('bakeru', '化[ば]ける', 'ru', 'se change {a}', { a: true }),
  v('naku', '泣[な]く', 'u', 'pleure', { autres: ['鳴く'] }),
  v('agaru', '上[あ]がる', 'u', 'éclate dans le ciel', { seul: ['hanabi'], paire: 'uchiageru', autres: ['揚がる', '挙がる'] }),
  v('uchiageru', '打[う]ち上[あ]げる', 'ru', 'lance {o}', { o: true, paire: 'agaru' }),
  v('iru', 'いる', 'ru', 'est {l}', { d: 'possible', autres: ['居る'] }),
  v('aru', 'ある', 'u', 'est {l}', { d: 'possible', autres: ['有る'] }),
];
export const VERBE_MONDE = new Map(VERBES_MONDE.map((x) => [x.id, x]));

// ——— Les formes ———

/**
 * demande : fais-le ; souhait : ～てほしい ; dit : ça se passe ; te : la suite arrive (ou c'est une
 * demande si la phrase s'arrête là) ; si : une condition ; interdit : ne le fais pas.
 */
export type Mode = 'demande' | 'souhait' | 'dit' | 'te' | 'si' | 'interdit' | 'envie';
export type FormeSi = 'ba' | 'tara' | 'to' | 'nara';

export interface VerbeDit {
  k: 'verbe';
  v: VerbeMonde;
  mode: Mode;
  neg?: boolean;
  /** ～ている : en train, ou resté dans cet état. */
  duree?: boolean;
  si?: FormeSi;
  /** Forme du dictionnaire (ou ～ない, ～ている, ～た) : peut se mettre devant はず, と, なら. */
  neutre?: boolean;
  /** Le potentiel : 泳げる, 入れない. */
  pot?: boolean;
  /** ら抜き : 食べれる, dit partout, écrit nulle part. */
  court?: boolean;
}
export interface FormeFausse {
  k: 'faute';
  v: VerbeMonde;
  forme: 'ba' | 'te' | 'nai' | 'pot';
  juste: string;
}

export type Jeton =
  | VerbeDit
  | FormeFausse
  | { k: 'nom'; nom: Nom }
  | { k: 'rel'; rel: Relation }
  | { k: 'part'; p: string }
  | { k: 'adj'; id: string; genre: 'na' | 'i'; neg?: boolean }
  | { k: 'hazu' }
  | { k: 'na' }
  | { k: 'da' }
  | { k: 'fin' }
  | { k: 'mot' }
  | { k: 'inconnu'; texte: string };

/** Les adjectifs utiles pour deviner : 静かなはず, 寒いはず, 空のはず. */
export const ADJECTIFS: { id: string; genre: 'na' | 'i'; ja: string; fr: string; formes: string[] }[] = [
  {
    id: 'shizuka',
    genre: 'na',
    ja: '静か',
    fr: 'calme',
    formes: ['静か', 'しずか'],
  },
  {
    id: 'genki',
    genre: 'na',
    ja: '元気',
    fr: 'en forme',
    formes: ['元気', 'げんき'],
  },
  { id: 'hima', genre: 'na', ja: '暇', fr: 'libre', formes: ['暇', 'ひま'] },
  {
    id: 'samui',
    genre: 'i',
    ja: '寒い',
    fr: 'gelé',
    formes: ['寒い', 'さむい'],
  },
  {
    id: 'nemui',
    genre: 'i',
    ja: '眠い',
    fr: 'fatigué',
    formes: ['眠い', 'ねむい'],
  },
  {
    id: 'kurai',
    genre: 'i',
    ja: '暗い',
    fr: 'sombre',
    formes: ['暗い', 'くらい', '位'],
  },
];

const passe = (te: string) => te.replace(/て$/, 'た').replace(/で$/, 'だ');

const DEMANDES = [
  'ください',
  '下さい',
  'くださいませんか',
  'くれ',
  'くれる',
  'くれない',
  'くれますか',
  'くれませんか',
  'ちょうだい',
  '頂戴',
  'もらえる',
  'もらえますか',
  'もらえませんか',
  'いただけますか',
  'みて',
  'みてください',
  'お願い',
  'お願いします',
  'おねがいします',
];
const SOUHAITS = ['', 'です', 'な', 'なあ', 'んだ', 'んです', 'んだけど', 'んですけど', 'んですが', 'なと思う', 'と思う', 'と思います'];

type Dit = [string, Omit<VerbeDit, 'k' | 'v'>];

/** Ce qu'on peut faire, et surtout ce qu'on ne peut pas : 泳げる, 食べられない, 見えない. */
function potentiels(x: VerbeMonde): { justes: Dit[]; fausses: [string, FormeFausse['forme'], string][] } {
  if (x.seul || x.id === 'aru' || x.id === 'iru') return { justes: [], fausses: [] };
  const compose = x.id === 'mottekuru' ? '持[も]って' : '';
  const b = bases(compose ? { ...x, verbe: '来[く]る' } : x);
  const radicaux = b.pot.map((p, i) => ({ r: compose + p.slice(0, -1), court: i > 0 }));
  if (x.id === 'miru') radicaux.unshift({ r: '見[み]え', court: false });
  const justes = radicaux.flatMap(({ r, court }): Dit[] => {
    const m = { pot: true, ...(court ? { court } : {}) };
    return [
      [`${r}る`, { mode: 'dit', neutre: true, ...m }],
      [`${r}ます`, { mode: 'dit', ...m }],
      [`${r}た`, { mode: 'dit', neutre: true, ...m }],
      [`${r}ました`, { mode: 'dit', ...m }],
      [`${r}て`, { mode: 'te', ...m }],
      ...['ない', 'なかった'].map((f): Dit => [r + f, { mode: 'dit', neg: true, neutre: true, ...m }]),
      ...['ません', 'ませんでした'].map((f): Dit => [r + f, { mode: 'dit', neg: true, ...m }]),
      [`${r}なくて`, { mode: 'te', neg: true, ...m }],
      [`${r}れば`, { mode: 'si', si: 'ba', ...m }],
      [`${r}たら`, { mode: 'si', si: 'tara', ...m }],
      [`${r}なければ`, { mode: 'si', si: 'ba', neg: true, ...m }],
      [`${r}なかったら`, { mode: 'si', si: 'tara', neg: true, ...m }],
    ];
  });
  // 泳ぐことができる : la même idée, en plus long.
  for (const [f, neg, neutre] of [
    ['る', false, true],
    ['ます', false, false],
    ['ない', true, true],
    ['ません', true, false],
  ] as const)
    justes.push([
      `${x.verbe}ことができ${f}`,
      {
        mode: 'dit',
        pot: true,
        ...(neg ? { neg } : {}),
        ...(neutre ? { neutre } : {}),
      },
    ]);
  const juste = compose + b.pot[0];
  const faux =
    x.groupe === 'u'
      ? [`${b.a}れる`, `${b.a}られる`, `${juste.slice(0, -1)}られる`, `${juste.slice(0, -1)}れる`, `${b.i}れる`]
      : x.groupe === 'ru'
        ? [`${b.a}える`, `${b.a}れられる`]
        : [];
  const fausses = faux.flatMap((f): [string, FormeFausse['forme'], string][] =>
    ['る', 'ない', 'ます', 'ません'].map((s) => [f.slice(0, -1) + s, 'pot', juste.slice(0, -1) + s]),
  );
  return { justes, fausses };
}

function formesDe(x: VerbeMonde): { justes: [string, Omit<VerbeDit, 'k' | 'v'>][]; fausses: [string, FormeFausse['forme'], string][] } {
  const dico = x.verbe;
  const compose = x.id === 'mottekuru' ? '持[も]って' : '';
  const nu: Verbe = compose ? { ...x, verbe: '来[く]る' } : x.id === 'motteiku' ? { ...x, id: 'iku' } : x;
  const crue = bases(nu);
  const b: Bases = compose
    ? { ...crue, a: compose + crue.a, i: compose + crue.i, ba: compose + crue.ba, you: compose + crue.you, te: compose + crue.te, pot: [] }
    : crue;
  const justes: [string, Omit<VerbeDit, 'k' | 'v'>][] = [
    [dico, { mode: 'dit', neutre: true }],
    [`${b.i}ます`, { mode: 'dit' }],
    [`${b.i}ました`, { mode: 'dit' }],
    [passe(b.te), { mode: 'dit', neutre: true }],
    [b.you, { mode: 'dit' }],
    [`${b.i}ましょう`, { mode: 'dit' }],
    [`${b.te}`, { mode: 'te' }],
    [`${b.te}から`, { mode: 'te' }],
    [`${b.te}、`, { mode: 'te' }],
    ...DEMANDES.map((d): [string, Omit<VerbeDit, 'k' | 'v'>] => [b.te + d, { mode: 'demande' }]),
    [`${b.i}なさい`, { mode: 'demande' }],
    ...['ほしい', '欲しい', 'もらいたい', '貰いたい', 'いただきたい'].flatMap((h) =>
      SOUHAITS.map((s): [string, Omit<VerbeDit, 'k' | 'v'>] => [b.te + h + s, { mode: 'souhait' }]),
    ),
    ...['いる', 'る', '居る'].map((s): [string, Omit<VerbeDit, 'k' | 'v'>] => [b.te + s, { mode: 'dit', duree: true, neutre: true }]),
    ...['います', 'ます', 'いた', 'いました'].map((s): [string, Omit<VerbeDit, 'k' | 'v'>] => [b.te + s, { mode: 'dit', duree: true }]),
    ...['いない', 'ない'].map((s): [string, Omit<VerbeDit, 'k' | 'v'>] => [b.te + s, { mode: 'dit', duree: true, neg: true, neutre: true }]),
    [b.ba, { mode: 'si', si: 'ba' }],
    [`${passe(b.te)}ら`, { mode: 'si', si: 'tara' }],
    [`${b.i}ましたら`, { mode: 'si', si: 'tara' }],
    [`${b.te}いれば`, { mode: 'si', si: 'ba', duree: true }],
    [`${b.te}いたら`, { mode: 'si', si: 'tara', duree: true }],
    ['ないで', 'ないでください', 'ないで下さい', 'ないでくれる', 'ないでくれ'].map((s) => [b.a + s, { mode: 'interdit' }]),
    [`${b.a}ないでほしい`, { mode: 'interdit' }],
    [`${b.a}ないでほしいです`, { mode: 'interdit' }],
    [`${b.a}ない`, { mode: 'dit', neg: true, neutre: true }],
    [`${b.i}ません`, { mode: 'dit', neg: true }],
    [`${b.a}なければ`, { mode: 'si', si: 'ba', neg: true }],
    [`${b.a}なかったら`, { mode: 'si', si: 'tara', neg: true }],
    [`${b.i}たい`, { mode: 'envie' }],
    [`${b.i}たいです`, { mode: 'envie' }],
  ].flatMap((l) => (Array.isArray(l[0]) ? (l as [string, Omit<VerbeDit, 'k' | 'v'>][]) : [l as [string, Omit<VerbeDit, 'k' | 'v'>]]));
  if (x.id === 'aru') for (const [f, m] of justes) if (/^あら/.test(f)) m.mode = 'envie';

  const r = dico.slice(0, -1);
  const ba = b.ba;
  const te = b.te;
  const nai = `${b.a}ない`;
  const fausses: [string, FormeFausse['forme'], string][] = [
    [`${dico}ば`, 'ba', ba],
    [`${b.te}ば`, 'ba', ba],
    [`${b.i}ば`, 'ba', ba],
    [`${b.a}ば`, 'ba', ba],
    [`${dico}ほしい`, 'te', `${te}ほしい`],
    [`${b.i}ほしい`, 'te', `${te}ほしい`],
    [`${dico}ください`, 'te', `${te}ください`],
    [`${b.i}ください`, 'te', `${te}ください`],
    [`${dico}ない`, 'nai', nai],
    [`${dico}ないで`, 'nai', `${nai}で`],
  ];
  const fauxTe = x.groupe === 'u' ? [`${b.i}て`, `${r}て`, `${r}って`, `${r}いて`, `${r}んで`] : [`${r}って`, `${r}りて`];
  for (const f of fauxTe) for (const s of ['', 'ください', 'ほしい']) fausses.push([f + s, 'te', te + s]);
  const fauxNai = x.groupe === 'u' ? [`${b.i}ない`, `${r}ない`] : [`${r}らない`];
  for (const f of fauxNai) for (const s of ['', 'で']) fausses.push([f + s, 'nai', nai + s]);
  if (x.groupe === 'ru') fausses.push([`${r}らば`, 'ba', ba]);
  return { justes, fausses };
}

// ——— La table : tout ce qui peut s'entendre ———

export const TABLE = new Map<string, Jeton[]>();
let plusLong = 0;
const mettre = (s: string, j: Jeton, seulementSiLibre = false) => {
  const k = normaliser(s);
  if (!k) return;
  const deja = TABLE.get(k);
  if (deja) {
    if (seulementSiLibre || deja.some((d) => d.k === j.k)) return;
    deja.push(j);
  } else TABLE.set(k, [j]);
  plusLong = Math.max(plusLong, k.length);
};
export const longueurMax = () => plusLong;

for (const [nom, formes] of NOMS) for (const f of formes) mettre(f, { k: 'nom', nom });
for (const [rel, formes] of RELATIONS) for (const f of formes) mettre(f, { k: 'rel', rel });
for (const p of ['が', 'を', 'に', 'へ', 'で', 'は', 'も', 'と', 'から', 'ので', 'ように', 'まで', 'の', 'には', 'では', 'にも', 'とは'])
  mettre(p, { k: 'part', p: p === 'ので' || p === 'ように' ? 'から' : p.length === 2 && /[はも]$/.test(p) ? p[0] : p });
for (const a of ADJECTIFS) for (const f of a.formes) mettre(f, { k: 'adj', id: a.id, genre: a.genre });
for (const f of ['はず', '筈']) mettre(f, { k: 'hazu' });
mettre('な', { k: 'na' });
for (const f of ['だ', 'です', 'だった', 'でした']) mettre(f, { k: 'da' });
mettre('なら', { k: 'part', p: 'なら' });
for (const f of [
  'ね',
  'よ',
  'よね',
  'なあ',
  'か',
  'でしょう',
  'だろう',
  'と思う',
  'と思います',
  'かな',
  'さ',
  'わ',
  'ぞ',
  'んだ',
  'んです',
  'んですか',
  'のかな',
  'けど',
  'けれど',
])
  mettre(f, { k: 'fin' });
for (const f of [
  'えっと',
  'ええと',
  'えーと',
  'えと',
  'あの',
  'あのー',
  'あのう',
  'ねえ',
  'ねぇ',
  'じゃ',
  'じゃあ',
  'はい',
  'ちょっと',
  '少し',
  'すこし',
  'もう',
  'まだ',
  '早く',
  '速く',
  'はやく',
  'ゆっくり',
  '一緒に',
  'いっしょに',
  'みんな',
  '今',
  'いま',
  'そして',
  'それから',
  'また',
  'すぐ',
  'すぐに',
  'もう一度',
  'もし',
  'もしも',
  'きっと',
  'たぶん',
  '多分',
  'この',
  'その',
  'あと',
  'うーん',
  'うん',
  'まず',
  '次に',
  'つぎに',
  'とても',
  '静かに',
  'しずかに',
  '元気に',
  '上手に',
  '遠くまで',
  '全然',
  'ぜんぜん',
  'でも',
  '大きく',
  '大きな',
  '大きい',
  'きれいな',
  'そう',
  '暗くて',
  'くらくて',
  '真っ暗で',
  'まっくらで',
  '真っ暗だから',
  '明るくて',
  '寒くて',
  '怖くて',
  'こわくて',
  '高くて',
  'だから',
  'なので',
])
  mettre(f, { k: 'mot' });

const ecritures = (f: string, x: VerbeMonde): string[] => {
  const kanji = sansLecture(f);
  const kana = enKana(f);
  const base = sansLecture(x.verbe);
  // 開く / 空く : mêmes sons, autre kanji choisi par le micro.
  const alias = (x.autres ?? [])
    .filter((a) => a[0] !== base[0])
    .map((a) => (/[一-鿿]/.test(base[0]) ? kanji.replace(base[0], a[0]) : kanji.replace(/^./, a[0])));
  // 持ってきて, 持っていって : la deuxième moitié s'écrit souvent en kana.
  if (x.id === 'mottekuru' || x.id === 'motteiku') return [kanji, kana, kana.replace('もって', '持って')];
  return [kanji, kana, ...alias];
};
const toutes = VERBES_MONDE.map((x) => ({ x, ...formesDe(x) }));
for (const { x, justes } of toutes) for (const [f, m] of justes) for (const e of ecritures(f, x)) mettre(e, { k: 'verbe', v: x, ...m });
// Le potentiel passe après : 入れる reste d'abord « mettre » (phrase.ts tranche selon les particules).
const peuvent = VERBES_MONDE.map((x) => ({ x, ...potentiels(x) }));
for (const { x, justes } of peuvent) for (const [f, m] of justes) for (const e of ecritures(f, x)) mettre(e, { k: 'verbe', v: x, ...m });
// 夜になる, 暗くなる se disent avec un mot de plus : voir phrase.ts. Les formes fausses passent en dernier.
const DES_JUSTES = new Set(TABLE.keys());
for (const { x, fausses } of [...toutes, ...peuvent])
  for (const [f, forme, juste] of fausses)
    for (const e of ecritures(f, x)) if (!DES_JUSTES.has(normaliser(e))) mettre(e, { k: 'faute', v: x, forme, juste: sansLecture(juste) }, true);
