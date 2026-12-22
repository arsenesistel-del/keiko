// Rester en japonais. Son problème n°1 en cours avec Riho : dès qu'une idée est compliquée, il
// passe au français. Deux outils, glissés dans la leçon du jour et dans la répétition du cours :
//  - 逃げ道 Les phrases de secours : gagner du temps, demander, contourner, sans quitter le japonais.
//  - 言い換え Dire autrement : une idée de sa vie, trop dure en mots exacts, dite en japonais simple.
// Jugées « libres » par l'IA : toute phrase juste qui dit l'idée compte.
// Ne jamais retirer ni réordonner une phrase, seulement en ajouter (les ids en dépendent).

import type { Kata } from './kata/catalogue';
import type { Ex3 } from './kata/construire';
import { cleExercice, type Exercice } from './kata/moteur';
import type { EtatCarte } from './srs';

export const SECOURS: Ex3[] = [
  ['Attends, je réfléchis.', 'ちょっと待ってください|ちょっとまってください / ちょっと待って|ちょっとまって / ちょっと考えます|ちょっとかんがえます'],
  ['Comment dire…', '何て言えばいいかな|なんていえばいいかな / どう言えばいいかな|どういえばいいかな / 何て言うんだろう|なんていうんだろう'],
  [
    'Comment on dit ça en japonais ?',
    'これは日本語で何て言いますか|これはにほんごでなんていいますか / 日本語で何て言いますか|にほんごでなんていいますか',
  ],
  ['Autrement dit, …', 'つまり / 言い換えると|いいかえると'],
  ['Pour faire simple, …', '簡単に言うと|かんたんにいうと / 簡単に言えば|かんたんにいえば / つまり'],
  [
    'Vous pouvez répéter ?',
    'もう一度言ってもらえますか|もういちどいってもらえますか / もう一度お願いします|もういちどおねがいします / もう一回お願いします|もういっかいおねがいします',
  ],
  [
    'Vous pouvez parler un peu plus lentement ?',
    'もう少しゆっくり話してもらえますか|もうすこしゆっくりはなしてもらえますか / もう少しゆっくりお願いします|もうすこしゆっくりおねがいします',
  ],
  ['Ce mot, ça veut dire quoi ?', 'その言葉はどういう意味ですか|そのことばはどういういみですか / それはどういう意味ですか|それはどういういみですか'],
  [
    'Je ne sais pas bien le dire, mais…',
    'うまく言えないんですけど|うまくいえないんですけど / 言い方がわからないんですけど|いいかたがわからないんですけど',
  ],
  ['C’est un peu comme un jeu.', 'ゲームみたいな感じです|げーむみたいなかんじです / ゲームみたいなものです|げーむみたいなものです'],
  ['C’est le contraire.', '反対です|はんたいです / 逆です|ぎゃくです'],
  ['Ce que je voulais dire, c’est…', '言いたかったのは|いいたかったのは / 言いたいのは|いいたいのは'],
  [
    'Ce que je viens de dire, c’est correct ?',
    '今の言い方は合っていますか|いまのいいかたはあっていますか / 今の日本語は合っていますか|いまのにほんごはあっていますか / 今の合ってますか|いまのあってますか',
  ],
  ['Pas un jeu, un sport.', 'ゲームじゃなくて、スポーツです|げーむじゃなくてすぽーつです / ゲームではなくスポーツです|げーむではなくすぽーつです'],
  [
    'Vous pouvez le dire avec d’autres mots ?',
    '別の言い方で言ってもらえますか|べつのいいかたでいってもらえますか / 別の言葉で言ってもらえますか|べつのことばでいってもらえますか',
  ],
  ['C’est un endroit où on achète des médicaments.', '薬を買うところです|くすりをかうところです / 薬を買う場所です|くすりをかうばしょです'],
  ['C’est quelqu’un qui répare les voitures.', '車を直す人です|くるまをなおすひとです / 車を修理する人です|くるまをしゅうりするひとです'],
  [
    'C’est un truc qui sert à couper le papier.',
    '紙を切るときに使うものです|かみをきるときにつかうものです / 紙を切るのに使うものです|かみをきるのにつかうものです',
  ],
  ['Je vais essayer de le dire en japonais.', '日本語で言ってみます|にほんごでいってみます / 日本語で頑張ってみます|にほんごでがんばってみます'],
  ['Par exemple, …', '例えば|たとえば'],
];

export const IIKAE: Ex3[] = [
  [
    'L’alternance : une semaine je travaille dans une entreprise, la suivante je vais à l’école.',
    '一週間は会社で働いて、次の一週間は学校に行きます|いっしゅうかんはかいしゃではたらいてつぎのいっしゅうかんはがっこうにいきます',
  ],
  ['Valorant : un jeu où deux équipes de cinq se battent.', '五人のチームが二つで戦うゲームです|ごにんのちーむがふたつでたたかうげーむです'],
  [
    'Je suis crevé à cause du trajet en train, trop long.',
    '電車に乗る時間が長いので、とても疲れています|でんしゃにのるじかんがながいのでとてもつかれています',
  ],
  ['Anki : une appli de cartes pour retenir les mots.', '言葉を覚えるためのカードのアプリです|ことばをおぼえるためのかーどのあぷりです'],
  ['J’ai procrastiné toute la semaine.', 'やることをずっと後にしてしまいました|やることをずっとあとにしてしまいました'],
  ['Le scénario est prévisible.', '次に何が起こるか、すぐわかります|つぎになにがおこるかすぐわかります'],
  ['Je suis rouillé à l’oral.', '最近あまり話していないので、うまく話せません|さいきんあまりはなしていないのでうまくはなせません'],
  ['Mon chef m’a confié plus de responsabilités.', '上司が前より大事な仕事をくれました|じょうしがまえよりだいじなしごとをくれました'],
  [
    'Un gacha : un jeu où on paie pour tirer des personnages au hasard.',
    'お金を使って、ランダムでキャラクターをもらうゲームです|おかねをつかってらんだむできゃらくたーをもらうげーむです',
  ],
  ['Mon rythme de sommeil est complètement décalé.', '寝る時間がいつも遅くて、朝起きられません|ねるじかんがいつもおそくてあさおきられません'],
  ['Je suis plus à l’aise à l’écrit qu’à l’oral.', '話すより書くほうが楽です|はなすよりかくほうがらくです'],
  ['Le Havre : une ville au bord de la mer, avec un grand port.', '海の近くの、大きい港がある町です|うみのちかくのおおきいみなとがあるまちです'],
  ['J’ai raté la montée de rang à un match près.', 'あと一回勝てば、ランクが上がるところでした|あといっかいかてばらんくがあがるところでした'],
  ['Un dictaphone : une machine qui enregistre la voix.', '声を録音する機械です|こえをろくおんするきかいです'],
  ['Je bloque quand l’idée est trop compliquée.', '考えが難しいと、言葉が出てきません|かんがえがむずかしいとことばがでてきません'],
  [
    'Cette série m’a déçu : la fin était bâclée.',
    'このドラマの最後はちょっと適当で、がっかりしました|このどらまのさいごはちょっとてきとうでがっかりしました',
  ],
  ['Je fais des efforts, mais je ne vois pas encore le résultat.', '頑張っているけど、まだ結果が見えません|がんばっているけどまだけっかがみえません'],
  [
    'Mes collègues sont sympas, mais l’ambiance est un peu tendue en ce moment.',
    '同僚は優しいけど、最近はちょっと雰囲気が悪いです|どうりょうはやさしいけどさいきんはちょっとふんいきがわるいです',
  ],
];

const pseudo = (id: string, ja: string, sens: string, jointure: string): Kata => ({
  id,
  ja,
  famille: 'rapporter',
  sens,
  jointures: [jointure],
  exemple: ['', ''],
  cherche: [],
  p1: [],
  p2: [],
  etiquette: ja,
});

export const KATA_SECOURS = pseudo(
  'secours',
  '逃げ道',
  'Phrase de secours : rester en japonais quand ça coince',
  'Gagner du temps, demander, contourner, sans repasser au français',
);
export const KATA_IIKAE = pseudo(
  'iikae',
  '言い換え',
  'Dire autrement : pas le mot exact ? Dis l’idée en japonais simple',
  'Pas besoin du mot difficile : 〜するところ, 〜する人, 〜みたいな, 〜ために使うもの',
);

const exercices = (k: Kata, liste: Ex3[]): Exercice[] =>
  liste.map(([fr, rep], i) => ({
    id: `aisance.${k.id}.3.${i}`,
    kata: k,
    palier: 3 as const,
    fr,
    reponses: rep.split(' / ').map((r) => {
      const [ja, kana] = r.split('|');
      return kana ? { ja, kana } : { ja };
    }),
  }));

export const EXERCICES_SECOURS = exercices(KATA_SECOURS, SECOURS);
export const EXERCICES_IIKAE = exercices(KATA_IIKAE, IIKAE);
export const EXERCICES_AISANCE = [...EXERCICES_SECOURS, ...EXERCICES_IIKAE];

/** Tant que deux phrases d'une famille ne sont jamais sorties justes, on n'en ajoute pas une troisième. */
const EN_ATTENTE_MAX = 2;
/** 言い換え demande de construire une phrase longue : avant l'étape 2 de la voie, il n'a pas encore les formes. */
export const ETAPE_IIKAE = 2;
export const tropTot = (e: Exercice, etape: number) => e.kata.id === 'iikae' && etape < ETAPE_IIKAE;

/** Dans une leçon : une phrase de secours et une idée à dire autrement, de neuves en alternance. */
export const AISANCE_PAR_SEANCE = 2;
export function exercicesAisance(cartes: Record<string, EtatCarte> = {}, etape = ETAPE_IIKAE): Exercice[] {
  const res: Exercice[] = [];
  const etat = (e: Exercice) => cartes[cleExercice(e.id, 'oral')] ?? cartes[cleExercice(e.id, 'ecrit')];
  const pleine = (t: Exercice[]) => t.filter((e) => etat(e) && !etat(e).nets?.length).length >= EN_ATTENTE_MAX;
  const secours = pleine(EXERCICES_SECOURS) ? [] : EXERCICES_SECOURS;
  const iikae = etape < ETAPE_IIKAE || pleine(EXERCICES_IIKAE) ? [] : EXERCICES_IIKAE;
  const n = Math.max(secours.length, iikae.length);
  for (let i = 0; i < n; i++) {
    if (secours[i]) res.push(secours[i]);
    if (iikae[i]) res.push(iikae[i]);
  }
  return res;
}

/** Part de français dans une phrase dite (lettres latines contre caractères japonais), de 0 à 1. */
export function partFrancais(s: string): number {
  const lat = (s.match(/[a-zA-ZÀ-ÿœŒ]/g) ?? []).length;
  const ja = (s.match(/[぀-ヿ一-鿿]/g) ?? []).length;
  // Un caractère japonais porte à peu près autant qu'un mot de deux ou trois lettres.
  const poidsJa = ja * 2.5;
  return lat + poidsJa ? lat / (lat + poidsJa) : 0;
}

/**
 * La phrase repasse au français : deux mots latins d'affilée (un nom de jeu seul ne compte pas)
 * et une part notable, ou presque tout en français.
 */
export const passeAuFrancais = (s: string) => (/[a-zA-ZÀ-ÿ]{2,}[ ,'’]+[a-zA-ZÀ-ÿ]{2,}/.test(s) && partFrancais(s) >= 0.2) || partFrancais(s) >= 0.6;

/** Le morceau en français d'une phrase mélangée, pour le mettre dans le coup de main. */
export const morceauFrancais = (s: string) => (s.match(/[a-zA-ZÀ-ÿœŒ][a-zA-ZÀ-ÿœŒ' ,’-]*[a-zA-ZÀ-ÿœŒ]/g) ?? []).join(' … ').trim() || s;

/** L'objectif avec Riho : moins de 10 % de français dans ce qu'il dit. */
export const OBJECTIF_FRANCAIS = 0.1;
