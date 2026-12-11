// 芸 : les tours du familier. On les lui dit en japonais (au micro, ou tapés) et il obéit.
// Chaque tour s'ouvre avec le 絆. Ce qu'on dit est ramené en hiragana et comparé aux façons
// courantes de le dire (Chrome écrit souvent en kanji : 座って, 回って…).

import { normaliser } from '../kana';

export interface Tour {
  id: string;
  /** L'ordre, tel qu'on l'apprend. */
  ja: string;
  lu: string;
  fr: string;
  /** Niveau de 絆 qu'il faut. */
  niveau: number;
  /** Les façons de le dire (kana ou kanji). */
  dits: string[];
  /** Sa réponse. */
  reponse: [string, string];
}

export const TOURS: Tour[] = [
  {
    id: 'assis',
    ja: 'おすわり',
    lu: 'osuwari',
    fr: 'Assis !',
    niveau: 1,
    dits: ['おすわり', 'お座り', 'すわって', '座って', 'すわれ', '座れ'],
    reponse: ['はい！', 'Oui !'],
  },
  {
    id: 'saut',
    ja: 'ジャンプ',
    lu: 'janpu',
    fr: 'Saute !',
    niveau: 1,
    dits: ['ジャンプ', 'とんで', '跳んで', '飛んで', 'はねて', '跳ねて'],
    reponse: ['えいっ！', 'Hop !'],
  },
  {
    id: 'viens',
    ja: 'おいで',
    lu: 'oide',
    fr: 'Viens ici !',
    niveau: 1,
    dits: ['おいで', 'こっちおいで', 'きて', '来て', 'こっちきて', 'こっち来て'],
    reponse: ['いま行く！', 'J’arrive !'],
  },
  {
    id: 'dodo',
    ja: 'おやすみ',
    lu: 'oyasumi',
    fr: 'Bonne nuit',
    niveau: 1,
    dits: ['おやすみ', 'ねんね', 'ねて', '寝て', 'ねなさい', '寝なさい'],
    reponse: ['おやすみ…', 'Bonne nuit…'],
  },
  {
    id: 'tourne',
    ja: '回って',
    lu: 'mawatte',
    fr: 'Tourne !',
    niveau: 2,
    dits: ['まわって', '回って', 'まわれ', '回れ', 'くるっと'],
    reponse: ['くるくる〜', 'Je tourne〜'],
  },
  {
    id: 'patte',
    ja: 'お手',
    lu: 'ote',
    fr: 'Donne la patte !',
    niveau: 2,
    dits: ['おて', 'お手', 'てをだして', '手を出して'],
    reponse: ['はい、どうぞ！', 'Tiens !'],
  },
  {
    id: 'couche',
    ja: '伏せ',
    lu: 'fuse',
    fr: 'Couché !',
    niveau: 3,
    dits: ['ふせ', '伏せ', 'ふせて', '伏せて'],
    reponse: ['了解！', 'Reçu ! (りょうかい)'],
  },
  {
    id: 'kon',
    ja: '鳴いて',
    lu: 'naite',
    fr: 'Fais ton cri !',
    niveau: 3,
    dits: ['ないて', '鳴いて', 'なけ', '鳴け', 'こんこん', 'コンコン'],
    reponse: ['コンコン！', 'Kon kon !'],
  },
  {
    id: 'beau',
    ja: '立って',
    lu: 'tatte',
    fr: 'Debout ! (il fait le beau)',
    niveau: 4,
    dits: ['たって', '立って', 'たちあがって', '立ち上がって', 'おねだり'],
    reponse: ['どう？かっこいい？', 'Alors ? Je suis beau ?'],
  },
  {
    id: 'salto',
    ja: '宙返り',
    lu: 'chūgaeri',
    fr: 'Un salto !',
    niveau: 4,
    dits: ['ちゅうがえり', '宙返り', 'バクテン', 'ばくてん', 'バク転'],
    reponse: ['任せて！', 'Compte sur moi !'],
  },
  {
    id: 'danse',
    ja: '踊って',
    lu: 'odotte',
    fr: 'Danse !',
    niveau: 5,
    dits: ['おどって', '踊って', 'おどれ', '踊れ', 'ダンス'],
    reponse: ['ノリノリ！', 'Je suis dans le rythme !'],
  },
  {
    id: 'feu',
    ja: '狐火',
    lu: 'kitsunebi',
    fr: 'Des feux de renard !',
    niveau: 6,
    dits: ['きつねび', '狐火'],
    reponse: ['見てて！', 'Regarde bien !'],
  },
  {
    id: 'henge',
    ja: '化けて',
    lu: 'bakete',
    fr: 'Transforme-toi !',
    niveau: 7,
    dits: ['ばけて', '化けて', 'へんしん', '変身', 'どろん', 'ドロン', 'へんげ', '変化'],
    reponse: ['ドロン！', 'Pouf !'],
  },
];

/** Les mots doux : pas des tours, mais il y répond (et ça compte pour le 絆). */
const PAROLES: { dits: string[]; reponse: [string, string]; joie: boolean }[] = [
  { dits: ['かわいい', '可愛い'], reponse: ['えへへ、ありがとう！', 'Héhé, merci !'], joie: true },
  { dits: ['だいすき', '大好き', 'すきだよ', '好きだよ'], reponse: ['ぼくも大好き！', 'Moi aussi je t’adore !'], joie: true },
  { dits: ['えらい', '偉い', 'いいこ', 'いい子', 'よしよし'], reponse: ['もっとほめて！', 'Encore des compliments !'], joie: true },
  { dits: ['すごい', '凄い', 'かっこいい', '格好いい'], reponse: ['でしょ？', 'N’est-ce pas ?'], joie: true },
  { dits: ['おはよう'], reponse: ['おはよう！今日もがんばろう！', 'Bonjour ! On s’y met aujourd’hui aussi !'], joie: false },
  { dits: ['こんにちは'], reponse: ['こんにちは！', 'Bonjour !'], joie: false },
  { dits: ['こんばんは'], reponse: ['こんばんは！', 'Bonsoir !'], joie: false },
  { dits: ['ありがとう'], reponse: ['どういたしまして！', 'De rien !'], joie: true },
  { dits: ['げんき', '元気'], reponse: ['元気だよ！きみは？', 'Je pète la forme ! Et toi ?'], joie: false },
  { dits: ['おなかすいた', 'お腹空いた', 'おなかすいてる', 'お腹すいた'], reponse: ['油揚げが食べたい！', 'Je veux du tofu frit !'], joie: false },
];

export type Compris =
  | { genre: 'tour'; tour: Tour; ouvert: boolean }
  | { genre: 'parole'; reponse: [string, string]; joie: boolean }
  | { genre: 'nom' }
  | { genre: 'rien' };

/** Ce qu'il comprend de ce qu'on lui a dit (le texte et les variantes proposées par le micro). */
export function comprendre(dits: string[], niveau: number, nom = ''): Compris {
  const ns = dits.map(normaliser).filter(Boolean);
  const contient = (v: string) => ns.some((n) => n.includes(normaliser(v)));
  // Le tour le plus long reconnu gagne (« こっちおいで » plutôt que rien).
  const tours = TOURS.map((t) => ({ t, l: Math.max(0, ...t.dits.filter(contient).map((d) => d.length)) })).filter((x) => x.l > 0);
  if (tours.length) {
    const t = tours.sort((a, b) => b.l - a.l)[0].t;
    return { genre: 'tour', tour: t, ouvert: niveau >= t.niveau };
  }
  const p = PAROLES.find((x) => x.dits.some(contient));
  if (p) return { genre: 'parole', reponse: p.reponse, joie: p.joie };
  if (nom && contient(nom)) return { genre: 'nom' };
  return { genre: 'rien' };
}
