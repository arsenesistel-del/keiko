// Le catalogue des kata : les structures à produire, écrites à la main, sans rien de personnel.
// DESIGN.md, section 6. Paliers 1 (remettre la structure) et 2 (transformer) pour commencer.
//
// Réponses : « écrit|lecture » séparés par « / ». La lecture (en kana) est omise quand l'écrit
// n'a pas de kanji. Les réponses sont à la forme neutre (常体). Au palier 2, une fin de la
// phrase attendue est aussi acceptée si elle contient au moins un mot en kanji
// (voir juge.ts), et le だ final est facultatif.
//
// Les identifiants des exercices sont leur position : ne jamais retirer ni réordonner un
// exercice, seulement en ajouter à la fin.

import { KATA_KIT } from '../japon/kit';
import { KATA_N3 } from './catalogue-n3';
import { KATA_N3B } from './catalogue-n3b';
import { KATA_N3C } from './catalogue-n3c';
import { KATA_N3D } from './catalogue-n3d';
import { KATA_N3E } from './catalogue-n3e';
import { KATA_N3F } from './catalogue-n3f';
import { KATA_N3G } from './catalogue-n3g';
import { KATA_N3H } from './catalogue-n3h';
import { KATA_N3I } from './catalogue-n3i';
import { KATA_N3J } from './catalogue-n3j';
import { KATA_N3K } from './catalogue-n3k';
import { KATA_N3L } from './catalogue-n3l';
import { KATA_N3M } from './catalogue-n3m';
import { KATA_N3N } from './catalogue-n3n';
import { KATA_N2A } from './catalogue-n2a';
import { KATA_N2B } from './catalogue-n2b';

export type Famille = 'supposer' | 'regretter' | 'decider' | 'changer' | 'moment' | 'nuancer' | 'rapporter' | 'cause' | 'condition' | 'relation';

export const FAMILLES: { id: Famille; ja: string; fr: string }[] = [
  { id: 'regretter', ja: '後悔と願い', fr: 'Regretter, souhaiter' },
  { id: 'supposer', ja: '推量', fr: 'Supposer' },
  { id: 'decider', ja: '決定', fr: 'Décider' },
  { id: 'changer', ja: '変化', fr: 'Changer' },
  { id: 'moment', ja: '時と状態', fr: 'Moment et état' },
  { id: 'nuancer', ja: '否定と逆接', fr: 'Nuancer' },
  { id: 'rapporter', ja: '伝聞', fr: 'Rapporter' },
  { id: 'cause', ja: '原因と目的', fr: 'Cause et but' },
  { id: 'condition', ja: '条件', fr: 'Condition' },
  { id: 'relation', ja: '使役と受身', fr: 'Faire faire, subir, rendre service' },
];

/** Palier 1 : [avant, mot à conjuguer (indice), après, sens en français, réponses]. */
export type Ex1 = [string, string, string, string, string];
/** Palier 2 : [phrase de départ, consigne, réponses, sens de la réponse]. */
export type Ex2 = [string, string, string, string];

export interface Kata {
  id: string;
  ja: string;
  famille: Famille;
  sens: string;
  jointures: string[];
  exemple: [string, string];
  note?: string;
  /** Morceaux qui signalent la structure dans une phrase (pour retrouver ses phrases Anki). */
  cherche: string[];
  p1: Ex1[];
  p2: Ex2[];
  /** Situation du kit Japon : seulement des phrases à construire, hors carte des kata. */
  kit?: boolean;
  /** Phrase tirée d'un épisode de la Saga (son titre) : hors carte des kata, sans présentation. */
  saga?: string;
  /** Exercice venu d'ailleurs (Saga, article de Riho) : son étiquette (« 物 冬至 »), pas de présentation ni de béquilles. */
  etiquette?: string;
  /** Niveau JLPT quand ce n'est pas le N3 : les kata N2 viennent après tout le N3, à part sur la carte. */
  niveau?: 'N2';
}

export const CATALOGUE: Kata[] = [
  {
    id: 'bayokatta',
    ja: '～ばよかった',
    famille: 'regretter',
    sens: "J'aurais dû… : regretter ce qu'on a fait, ou pas fait.",
    jointures: ['V-ば + よかった', 'V-なければ + よかった (regretter de l’avoir fait)'],
    exemple: ['もっと早く寝ればよかった。', "J'aurais dû me coucher plus tôt."],
    note: 'Adressé à quelqu’un, avec のに, c’est un reproche : 言えばよかったのに (tu aurais dû le dire).',
    cherche: ['ばよかった', 'ばよかっ'],
    p1: [
      ['もっと早く', '出る', '。', "J'aurais dû partir plus tôt.", '出ればよかった|でればよかった'],
      [
        'あんなこと、',
        '言う',
        '。',
        "Je n'aurais pas dû dire une chose pareille.",
        '言わなければよかった|いわなければよかった / 言わなきゃよかった|いわなきゃよかった',
      ],
      [
        '傘を',
        '持ってくる',
        '。',
        "J'aurais dû prendre un parapluie.",
        '持ってくればよかった|もってくればよかった / 持って来ればよかった|もってくればよかった',
      ],
      ['昨日の夜、ちゃんと', '勉強する', 'なあ。', "J'aurais dû réviser sérieusement hier soir…", '勉強すればよかった|べんきょうすればよかった'],
      ['あの時、本当のことを', '話す', 'のに。', 'Tu aurais dû dire la vérité à ce moment-là.', '話せばよかった|はなせばよかった'],
    ],
    p2: [
      [
        '宿題をしなかった。',
        'Tu le regrettes.',
        '宿題をすればよかった|しゅくだいをすればよかった / 宿題をしておけばよかった|しゅくだいをしておけばよかった',
        "J'aurais dû faire mes devoirs.",
      ],
      [
        'ケーキを全部食べてしまった。',
        "Tu regrettes de l'avoir fait.",
        'ケーキを全部食べなければよかった|けーきをぜんぶたべなければよかった',
        "Je n'aurais pas dû manger tout le gâteau.",
      ],
      [
        '駅まで歩いた。',
        'Tu regrettes : tu aurais dû prendre un taxi.',
        'タクシーに乗ればよかった|たくしーにのればよかった / タクシーで行けばよかった|たくしーでいけばよかった / 駅までタクシーに乗ればよかった|えきまでたくしーにのればよかった',
        "J'aurais dû prendre un taxi.",
      ],
      [
        'チケットを予約しなかった。',
        'Tu le regrettes.',
        'チケットを予約すればよかった|ちけっとをよやくすればよかった / チケットを予約しておけばよかった|ちけっとをよやくしておけばよかった',
        "J'aurais dû réserver les billets.",
      ],
      [
        '夜遅くまでゲームをした。',
        "Tu regrettes de l'avoir fait.",
        '夜遅くまでゲームをしなければよかった|よるおそくまでげーむをしなければよかった / ゲームをしなければよかった|げーむをしなければよかった',
        "Je n'aurais pas dû jouer jusque tard.",
      ],
    ],
  },
  {
    id: 'tehoshii',
    ja: '～てほしい',
    famille: 'regretter',
    sens: "J'aimerais que quelqu'un fasse… : un souhait sur l'action d'un autre.",
    jointures: ['(人に) V-て + ほしい', 'V-ないで + ほしい'],
    exemple: ['もう少しゆっくり話してほしい。', "J'aimerais que tu parles un peu plus lentement."],
    note: 'La personne qui agit prend に : 友達に来てほしい. Avec ～たい, c’est soi qui agit.',
    cherche: ['てほしい', 'でほしい', 'てほしかった', 'でほしかった'],
    p1: [
      ['もう少しゆっくり', '話す', '。', "J'aimerais que tu parles un peu plus lentement.", '話してほしい|はなしてほしい'],
      ['この部屋でたばこを', '吸う', '。', "Je préférerais qu'on ne fume pas dans cette pièce.", '吸わないでほしい|すわないでほしい'],
      ['親には私の気持ちを', '分かる', '。', "J'aimerais que mes parents comprennent ce que je ressens.", '分かってほしい|わかってほしい'],
      ['このことは誰にも', '言う', '。', "J'aimerais que tu n'en parles à personne.", '言わないでほしい|いわないでほしい'],
      ['早く春が', '来る', 'なあ。', 'Vivement que le printemps arrive.', '来てほしい|きてほしい'],
    ],
    p2: [
      ['手伝って。', 'Dis-le comme un souhait (ほしい).', '手伝ってほしい|てつだってほしい', "J'aimerais que tu m'aides."],
      ['遅れないで。', 'Dis-le comme un souhait.', '遅れないでほしい|おくれないでほしい', "J'aimerais que tu ne sois pas en retard."],
      [
        '友達が駅まで迎えに来る。',
        'Tu le souhaites.',
        '友達に駅まで迎えに来てほしい|ともだちにえきまでむかえにきてほしい',
        "J'aimerais qu'un ami vienne me chercher à la gare.",
      ],
      [
        '先生がもう一度説明する。',
        'Tu le souhaites.',
        '先生にもう一度説明してほしい|せんせいにもういちどせつめいしてほしい',
        "J'aimerais que le prof explique encore une fois.",
      ],
      [
        '弟が私のパソコンを使う。',
        "Tu souhaites que ça n'arrive pas.",
        '弟に私のパソコンを使わないでほしい|おとうとにわたしのぱそこんをつかわないでほしい / パソコンを使わないでほしい|ぱそこんをつかわないでほしい',
        "J'aimerais que mon petit frère n'utilise pas mon ordi.",
      ],
    ],
  },
  {
    id: 'hazu',
    ja: '～はずだ',
    famille: 'supposer',
    sens: 'Normalement…, ça devrait… : une attente fondée sur une raison. はずがない : c’est impossible.',
    jointures: ['V / A-い (forme neutre) + はずだ', 'A-な + なはずだ', 'N + のはずだ', '～はずがない / ～はずはない'],
    exemple: ['荷物は今日届くはずだ。', 'Le colis devrait arriver aujourd’hui.'],
    note: 'はずなのに : « pourtant ça aurait dû » (入れたはずなのに、ない).',
    cherche: ['はずだ', 'はずが', 'はずは', 'はずな', 'はずの', 'はずです'],
    p1: [
      [
        '田中さんはもう家に',
        '着く',
        '。',
        'Tanaka devrait déjà être rentré chez lui.',
        '着いたはずだ|ついたはずだ / 着いているはずだ|ついているはずだ / 着いてるはずだ|ついてるはずだ',
      ],
      ['あの店は月曜日は', '休み', '。', 'Normalement, ce magasin est fermé le lundi.', '休みのはずだ|やすみのはずだ'],
      [
        '鍵はかばんに',
        '入れる',
        '、見つからない。',
        "J'avais pourtant mis la clé dans le sac, je ne la trouve pas.",
        '入れたはずなのに|いれたはずなのに',
      ],
      [
        '彼は真面目だから、そんなことをする',
        'はず : impossible',
        '。',
        'Il est sérieux, il est impossible qu’il fasse une chose pareille.',
        'はずがない / はずはない',
      ],
      ['授業で習ったから、この問題は', '分かる', '。', "On l'a vu en cours, tu devrais comprendre ce problème.", '分かるはずだ|わかるはずだ'],
    ],
    p2: [
      [
        '荷物は昨日送った。',
        "Déduis : il devrait arriver aujourd'hui (届く).",
        '今日届くはずだ|きょうとどくはずだ',
        "Il devrait arriver aujourd'hui.",
      ],
      [
        '彼がうそをつく。',
        "Dis que c'est impossible.",
        '彼がうそをつくはずがない|かれがうそをつくはずがない / 彼がうそをつくはずはない|かれがうそをつくはずはない / うそをつくはずがない / うそをつくはずはない',
        "Il est impossible qu'il mente.",
      ],
      [
        'この時間なら、店はまだ開いている。',
        'Fais-en une attente logique.',
        'この時間なら、店はまだ開いているはずだ|このじかんなら、みせはまだあいているはずだ',
        'À cette heure-ci, le magasin devrait encore être ouvert.',
      ],
      [
        '部長は会議に出ている。',
        "Tu le supposes d'après son agenda.",
        '部長は会議に出ているはずだ|ぶちょうはかいぎにでているはずだ',
        'Le chef devrait être en réunion.',
      ],
      [
        '十年も日本に住んでいたから、日本語が上手だ。',
        'Fais de la fin une déduction.',
        '十年も日本に住んでいたから、日本語が上手なはずだ|じゅうねんもにほんにすんでいたから、にほんごがじょうずなはずだ',
        'Il a vécu dix ans au Japon, il doit bien parler japonais.',
      ],
    ],
  },
  {
    id: 'kamoshirenai',
    ja: '～かもしれない',
    famille: 'supposer',
    sens: 'Peut-être que… : une possibilité, sans certitude.',
    jointures: ['V / A-い (forme neutre) + かもしれない', 'A-な / N + かもしれない (sans だ)'],
    exemple: ['明日は雨かもしれない。', 'Il pleuvra peut-être demain.'],
    note: 'Jamais だかもしれない. À l’oral : かも.',
    cherche: ['かもしれ', 'かも知れ'],
    p1: [
      ['午後から雨が', '降る', '。', 'Il va peut-être pleuvoir cet après-midi.', '降るかもしれない|ふるかもしれない'],
      ['彼はもう', '帰る', '。', 'Il est peut-être déjà rentré.', '帰ったかもしれない|かえったかもしれない'],
      ['この問題は少し', '難しい', '。', 'Ce problème est peut-être un peu difficile.', '難しいかもしれない|むずかしいかもしれない'],
      ['あの人は先生', 'だ', '。', 'Cette personne est peut-être prof.', 'かもしれない'],
      ['明日は', '暇', '。', 'Demain, je serai peut-être libre.', '暇かもしれない|ひまかもしれない'],
    ],
    p2: [
      ['電車が遅れる。', 'Dis que c’est possible.', '電車が遅れるかもしれない|でんしゃがおくれるかもしれない', 'Le train sera peut-être en retard.'],
      [
        '財布を家に忘れた。',
        'Tu n’en es pas sûr.',
        '財布を家に忘れたかもしれない|さいふをいえにわすれたかもしれない',
        "J'ai peut-être oublié mon portefeuille à la maison.",
      ],
      ['この店は静かだ。', 'Tu n’en es pas sûr.', 'この店は静かかもしれない|このみせはしずかかもしれない', 'Ce restaurant est peut-être calme.'],
      ['彼女は来ない。', 'Dis que c’est possible.', '彼女は来ないかもしれない|かのじょはこないかもしれない', 'Elle ne viendra peut-être pas.'],
      ['それは本当だ。', 'Tu admets que c’est possible.', 'それは本当かもしれない|それはほんとうかもしれない', "C'est peut-être vrai."],
    ],
  },
  {
    id: 'nichigainai',
    ja: '～に違いない',
    famille: 'supposer',
    sens: 'Sans aucun doute… : une conviction forte, plus forte que はず.',
    jointures: ['V / A-い (forme neutre) + に違いない', 'A-な / N + に違いない (sans だ)'],
    exemple: ['電気がついている。誰かいるに違いない。', "La lumière est allumée. Il y a sûrement quelqu'un."],
    note: 'Plutôt écrit. À l’oral : きっと～だと思う, ～に決まってる.',
    cherche: ['に違いな', 'にちがいな'],
    p1: [
      ['あんなに練習したんだから、', '勝つ', '。', "Avec tout cet entraînement, il va gagner, c'est sûr.", '勝つに違いない|かつにちがいない'],
      ['顔が赤い。熱が', 'ある', '。', 'Il a le visage rouge. Il a sûrement de la fièvre.', 'あるに違いない|あるにちがいない'],
      [
        'この字はきれいだ。書いたのは山田さん',
        'だ',
        '。',
        "Cette écriture est belle. C'est sûrement Yamada qui l'a écrit.",
        'に違いない|にちがいない',
      ],
      [
        '返事がない。彼は',
        '怒る',
        '。',
        'Pas de réponse. Il est sûrement fâché.',
        '怒っているに違いない|おこっているにちがいない / 怒ってるに違いない|おこってるにちがいない',
      ],
      ['あの店はいつも行列だから、', 'おいしい', '。', 'Il y a toujours la queue, ça doit être bon.', 'おいしいに違いない|おいしいにちがいない'],
    ],
    p2: [
      [
        '犯人はあの男だ。',
        'Exprime une conviction forte.',
        '犯人はあの男に違いない|はんにんはあのおとこにちがいない',
        "Le coupable, c'est sûrement cet homme.",
      ],
      [
        '彼はこのニュースを聞いて喜ぶ。',
        'Exprime une conviction forte.',
        '彼はこのニュースを聞いて喜ぶに違いない|かれはこのにゅーすをきいてよろこぶにちがいない',
        'Il sera sûrement content de cette nouvelle.',
      ],
      [
        'この計画は失敗する。',
        'Exprime une conviction forte.',
        'この計画は失敗するに違いない|このけいかくはしっぱいするにちがいない',
        'Ce projet va sûrement échouer.',
      ],
      [
        '彼女は疲れている。',
        'Exprime une conviction forte.',
        '彼女は疲れているに違いない|かのじょはつかれているにちがいない',
        'Elle est sûrement fatiguée.',
      ],
      ['それは高い。', 'Exprime une conviction forte.', 'それは高いに違いない|それはたかいにちがいない', 'Ça doit sûrement être cher.'],
    ],
  },
  {
    id: 'kotonisuru',
    ja: '～ことにする',
    famille: 'decider',
    sens: 'Décider de… (sa propre décision). ことにしている : une règle qu’on s’est fixée.',
    jointures: ['V-る / V-ない + ことにする', 'ことにした (c’est décidé)', 'ことにしている (habitude choisie)'],
    exemple: ['来年、日本に留学することにした。', "J'ai décidé de partir étudier au Japon l'an prochain."],
    note: 'ことになる : la décision vient d’ailleurs (voir ce kata).',
    cherche: ['ことにし', 'ことにする', '事にし'],
    p1: [
      ['今日から毎朝', '走る', '。', "J'ai décidé de courir tous les matins à partir d'aujourd'hui.", '走ることにした|はしることにした'],
      ['健康のために、お酒を', '飲む', '。', "Pour ma santé, j'ai décidé de ne plus boire d'alcool.", '飲まないことにした|のまないことにした'],
      [
        '寝る前にスマホを',
        '見る',
        '。',
        'Je me suis fixé de ne pas regarder mon téléphone avant de dormir.',
        '見ないことにしている|みないことにしている / 見ないことにしてる|みないことにしてる',
      ],
      [
        'いろいろ考えたけど、今の会社に',
        '残る',
        '。',
        "J'ai beaucoup réfléchi, j'ai décidé de rester dans mon entreprise.",
        '残ることにした|のこることにした',
      ],
      ['今夜は外で', '食べる', 'よ。', 'Ce soir, on a décidé de manger dehors.', '食べることにした|たべることにした'],
    ],
    p2: [
      [
        '来月引っ越す。',
        'Présente-le comme ta décision.',
        '来月引っ越すことにした|らいげつひっこすことにした',
        "J'ai décidé de déménager le mois prochain.",
      ],
      [
        'もうあの人に会わない。',
        'Présente-le comme ta décision.',
        'もうあの人に会わないことにした|もうあのひとにあわないことにした',
        "J'ai décidé de ne plus voir cette personne.",
      ],
      [
        '毎日日記を書く。',
        'Présente-le comme une règle que tu t’es fixée.',
        '毎日日記を書くことにしている|まいにちにっきをかくことにしている / 毎日日記を書くことにしてる|まいにちにっきをかくことにしてる',
        "Je me suis fixé d'écrire un journal tous les jours.",
      ],
      [
        '旅行は来年にする。',
        'Présente-le comme ta décision (延期する).',
        '旅行は来年に延期することにした|りょこうはらいねんにえんきすることにした',
        "J'ai décidé de reporter le voyage à l'an prochain.",
      ],
      [
        'この仕事を引き受ける。',
        'Présente-le comme ta décision.',
        'この仕事を引き受けることにした|このしごとをひきうけることにした',
        "J'ai décidé d'accepter ce travail.",
      ],
    ],
  },
  {
    id: 'kotoninaru',
    ja: '～ことになる',
    famille: 'decider',
    sens: 'Il a été décidé que… : une décision prise par d’autres ou par les circonstances. ことになっている : c’est la règle.',
    jointures: ['V-る / V-ない + ことになる', 'ことになった (annonce)', 'ことになっている (règle établie)'],
    exemple: ['来月から大阪で働くことになりました。', 'Il a été décidé que je travaillerai à Osaka à partir du mois prochain.'],
    note: 'Pratique pour annoncer une nouvelle sans se mettre en avant.',
    cherche: ['ことにな', '事にな'],
    p1: [
      [
        '来年から東京の本社で',
        '働く',
        '。',
        "Il a été décidé que je travaillerai au siège à Tokyo l'an prochain.",
        '働くことになった|はたらくことになった',
      ],
      [
        'この部屋では靴を',
        '脱ぐ',
        '。',
        'Dans cette pièce, la règle est d’enlever ses chaussures.',
        '脱ぐことになっている|ぬぐことになっている / 脱ぐことになってる|ぬぐことになってる',
      ],
      ['雨のため、試合は', '中止する', '。', 'À cause de la pluie, le match a été annulé.', '中止することになった|ちゅうしすることになった'],
      [
        'ここでは写真を',
        '撮る',
        '。',
        'Ici, il est interdit de prendre des photos (c’est la règle).',
        '撮らないことになっている|とらないことになっている / 撮らないことになってる|とらないことになってる',
      ],
      [
        '結局、私が会議で',
        '発表する',
        '。',
        "Finalement, c'est moi qui vais présenter à la réunion.",
        '発表することになった|はっぴょうすることになった',
      ],
    ],
    p2: [
      [
        '来月、結婚する。',
        'Annonce-le comme une nouvelle décidée.',
        '来月、結婚することになった|らいげつ、けっこんすることになった',
        'Je vais me marier le mois prochain (c’est décidé).',
      ],
      [
        '新しいプロジェクトを担当する。',
        'Annonce-le comme décidé par d’autres.',
        '新しいプロジェクトを担当することになった|あたらしいぷろじぇくとをたんとうすることになった',
        "On m'a confié le nouveau projet.",
      ],
      [
        '社員は九時までに来る。',
        'Présente-le comme la règle.',
        '社員は九時までに来ることになっている|しゃいんはくじまでにくることになっている / 社員は九時までに来ることになってる|しゃいんはくじまでにくることになってる',
        'Les employés doivent arriver avant 9 h (c’est la règle).',
      ],
      [
        '旅行は中止だ。',
        'Annonce-le comme décidé (中止する).',
        '旅行は中止することになった|りょこうはちゅうしすることになった / 旅行は中止になった|りょこうはちゅうしになった',
        'Le voyage a été annulé.',
      ],
      [
        '彼はフランスに帰る。',
        'Annonce-le comme décidé.',
        '彼はフランスに帰ることになった|かれはふらんすにかえることになった',
        "Il a été décidé qu'il rentre en France.",
      ],
    ],
  },
  {
    id: 'tsumori',
    ja: '～つもりだ',
    famille: 'decider',
    sens: 'Avoir l’intention de… ; avec た / ている : croire avoir fait, se croire.',
    jointures: ['V-る / V-ない + つもりだ', 'V-た + つもりだ (je croyais avoir…)', 'N の / V-ている + つもり (se prendre pour)'],
    exemple: ['夏休みは日本に行くつもりだ。', "J'ai l'intention d'aller au Japon cet été."],
    note: 'Avec un supérieur, préfère ～予定です ou ～と思っています.',
    cherche: ['つもり'],
    p1: [
      ['週末は家でゆっくり', '休む', '。', "Ce week-end, j'ai l'intention de me reposer tranquillement.", '休むつもりだ|やすむつもりだ'],
      [
        'もう二度とあの店には',
        '行く',
        '。',
        "Je n'ai pas l'intention de remettre les pieds dans ce restaurant.",
        '行かないつもりだ|いかないつもりだ',
      ],
      [
        'ちゃんと鍵を',
        '閉める',
        'けど、開いていた。',
        "Je croyais bien avoir fermé à clé, mais c'était ouvert.",
        '閉めたつもりだった|しめたつもりだった',
      ],
      ['卒業したら、何を', 'する', '？', 'Tu comptes faire quoi après ton diplôme ?', 'するつもり / するつもりだ / するつもりなの'],
      ['説明した', 'つもり + passé', 'けど、伝わっていなかった。', "Je croyais avoir expliqué, mais ça n'est pas passé.", 'つもりだった'],
    ],
    p2: [
      [
        '来年、N2を受ける。',
        'Dis que c’est ton intention.',
        '来年、N2を受けるつもりだ|らいねん、N2をうけるつもりだ',
        "J'ai l'intention de passer le N2 l'an prochain.",
      ],
      [
        '今年はタバコを吸わない。',
        'Dis que c’est ton intention.',
        '今年はタバコを吸わないつもりだ|ことしはたばこをすわないつもりだ',
        "J'ai l'intention de ne pas fumer cette année.",
      ],
      ['全部覚えた。', 'Tu le croyais, mais non.', '全部覚えたつもりだった|ぜんぶおぼえたつもりだった', 'Je croyais avoir tout retenu.'],
      [
        '彼は社長みたいに話す。',
        'Il se prend pour le patron (つもり).',
        '彼は社長のつもりで話している|かれはしゃちょうのつもりではなしている / 彼は社長のつもりだ|かれはしゃちょうのつもりだ',
        'Il parle comme s’il était le patron.',
      ],
      [
        'この夏、北海道を旅行する。',
        'Dis que c’est ton intention.',
        'この夏、北海道を旅行するつもりだ|このなつ、ほっかいどうをりょこうするつもりだ',
        "Cet été, j'ai l'intention de voyager à Hokkaidō.",
      ],
    ],
  },
  {
    id: 'youninaru',
    ja: '～ようになる',
    famille: 'changer',
    sens: 'Finir par…, devenir capable de… : un changement de capacité ou d’habitude.',
    jointures: ['V-る (potentiel) + ようになる', 'V-ない + ようになる / V-なくなる'],
    exemple: ['日本語のニュースが分かるようになった。', 'Je suis devenu capable de comprendre les infos en japonais.'],
    note: 'Pour un changement de capacité, le verbe est souvent au potentiel : 話せるようになった.',
    cherche: ['ようにな', 'ようになっ'],
    p1: [
      ['練習して、やっと自転車に', '乗れる', '。', "À force de m'entraîner, j'ai enfin su faire du vélo.", '乗れるようになった|のれるようになった'],
      [
        '日本に来てから、納豆を',
        '食べる',
        '。',
        'Depuis que je suis au Japon, je me suis mis à manger du nattō.',
        '食べるようになった|たべるようになった',
      ],
      ['最近、朝早く', '起きられる', '。', 'Ces derniers temps, j’arrive à me lever tôt.', '起きられるようになった|おきられるようになった'],
      ['子どもが野菜を', '食べる', '。', "L'enfant s'est mis à manger des légumes.", '食べるようになった|たべるようになった'],
      [
        'いつか日本語で冗談が',
        '言える',
        'たい。',
        "J'aimerais un jour arriver à faire des blagues en japonais.",
        '言えるようになり|いえるようになり',
      ],
    ],
    p2: [
      [
        '漢字が読める。',
        'C’est un progrès récent.',
        '漢字が読めるようになった|かんじがよめるようになった',
        'Je suis devenu capable de lire les kanji.',
      ],
      [
        '彼は毎日運動する。',
        'C’est une nouvelle habitude.',
        '彼は毎日運動するようになった|かれはまいにちうんどうするようになった',
        'Il s’est mis à faire du sport tous les jours.',
      ],
      [
        '日本語で夢を見る。',
        'C’est un changement récent.',
        '日本語で夢を見るようになった|にほんごでゆめをみるようになった',
        'Je me suis mis à rêver en japonais.',
      ],
      [
        'タバコを吸わない。',
        'C’est un changement (il fumait avant).',
        'タバコを吸わないようになった|たばこをすわないようになった / タバコを吸わなくなった|たばこをすわなくなった',
        'Il ne fume plus.',
      ],
      [
        '字幕なしでアニメが分かる。',
        'Tu souhaites y arriver un jour (たい).',
        '字幕なしでアニメが分かるようになりたい|じまくなしであにめがわかるようになりたい',
        "J'aimerais arriver à comprendre les animés sans sous-titres.",
      ],
    ],
  },
  {
    id: 'younisuru',
    ja: '～ようにする',
    famille: 'changer',
    sens: 'Faire en sorte de…, s’efforcer de… : un effort volontaire et continu.',
    jointures: ['V-る / V-ない + ようにする', 'ようにしている (je m’efforce, en général)', 'ようにしてください (merci de veiller à)'],
    exemple: ['毎日野菜を食べるようにしている。', 'Je fais en sorte de manger des légumes tous les jours.'],
    note: 'ことにする = décision ponctuelle ; ようにする = effort, sans garantie de résultat.',
    cherche: ['ようにし', 'ようにす'],
    p1: [
      [
        'できるだけ階段を',
        '使う',
        '。',
        'Je fais en sorte de prendre les escaliers autant que possible.',
        '使うようにしている|つかうようにしている / 使うようにしてる|つかうようにしてる',
      ],
      [
        '夜は甘いものを',
        '食べる',
        '。',
        'Le soir, je fais attention à ne pas manger de sucré.',
        '食べないようにしている|たべないようにしている / 食べないようにしてる|たべないようにしてる',
      ],
      ['明日は遅れない', 'する', 'ください。', 'Veillez à ne pas être en retard demain.', 'ようにして'],
      [
        '毎日少しでも日本語を',
        '話す',
        '。',
        "Je m'efforce de parler un peu japonais chaque jour.",
        '話すようにしている|はなすようにしている / 話すようにしてる|はなすようにしてる',
      ],
      ['これからは早く', '寝る', '。', 'À partir de maintenant, je vais faire en sorte de me coucher tôt.', '寝るようにする|ねるようにする'],
    ],
    p2: [
      [
        '毎朝ニュースを聞く。',
        'Présente-le comme un effort que tu fais.',
        '毎朝ニュースを聞くようにしている|まいあさにゅーすをきくようにしている / 毎朝ニュースを聞くようにしてる|まいあさにゅーすをきくようにしてる',
        "Je fais en sorte d'écouter les infos tous les matins.",
      ],
      [
        'お金を使いすぎない。',
        'Présente-le comme un effort.',
        'お金を使いすぎないようにしている|おかねをつかいすぎないようにしている / お金を使いすぎないようにしてる|おかねをつかいすぎないようにしてる',
        'Je fais attention à ne pas trop dépenser.',
      ],
      [
        '忘れ物をしない。',
        'Demande-le poliment à quelqu’un (ください).',
        '忘れ物をしないようにしてください|わすれものをしないようにしてください',
        'Veillez à ne rien oublier.',
      ],
      [
        '分からない言葉はすぐ調べる。',
        'Présente-le comme un effort.',
        '分からない言葉はすぐ調べるようにしている|わからないことばはすぐしらべるようにしている / 分からない言葉はすぐ調べるようにしてる|わからないことばはすぐしらべるようにしてる',
        'Je fais en sorte de chercher tout de suite les mots que je ne comprends pas.',
      ],
      [
        '同じミスをしない。',
        'Promets de faire attention (à l’avenir).',
        '同じミスをしないようにする|おなじみすをしないようにする / 同じミスをしないようにします|おなじみすをしないようにします',
        'Je ferai attention à ne pas refaire la même erreur.',
      ],
    ],
  },
  {
    id: 'teiku-tekuru',
    ja: '～ていく・～てくる',
    famille: 'changer',
    sens: 'Un changement dans le temps : jusqu’à maintenant (てくる), ou à partir de maintenant vers l’avenir (ていく).',
    jointures: ['V-て + くる (jusqu’ici)', 'V-て + いく (à partir de maintenant)'],
    exemple: ['だんだん寒くなってきた。これからもっと寒くなっていくだろう。', 'Il fait de plus en plus froid. Ça va continuer à se refroidir.'],
    note: 'Point faible connu. Repère : くる regarde vers soi (passé → maintenant), いく s’éloigne (maintenant → avenir).',
    cherche: ['てきた', 'てくる', 'ていく', 'ていった', 'できた', 'でくる', 'でいく'],
    p1: [
      ['最近、日本語が少しずつ分かって', 'くる ou いく', '。', 'Ces derniers temps, je commence petit à petit à comprendre le japonais.', 'きた'],
      ['これからも日本語の勉強を続けて', 'くる ou いく', 'つもりだ。', "J'ai l'intention de continuer à étudier le japonais.", 'いく'],
      ['雨が', '降る', '。傘を出そう。', 'Il commence à pleuvoir. Sortons le parapluie.', '降ってきた|ふってきた'],
      ['この町の人口は、これから', '減る', 'だろう。', 'La population de cette ville va continuer à baisser.', '減っていく|へっていく'],
      ['二十年間この店を', '守る', '。', "J'ai tenu cette boutique pendant vingt ans.", '守ってきた|まもってきた'],
    ],
    p2: [
      ['暑くなった。', 'Le changement arrive jusqu’à maintenant.', '暑くなってきた|あつくなってきた', 'Il commence à faire chaud.'],
      [
        '物価が上がる。',
        'Le changement va continuer à partir de maintenant.',
        '物価が上がっていく|ぶっかがあがっていく / 物価は上がっていく|ぶっかはあがっていく',
        'Les prix vont continuer à monter.',
      ],
      [
        '彼の気持ちが分かった。',
        'Ça s’est fait petit à petit, jusqu’à maintenant.',
        '彼の気持ちが分かってきた|かれのきもちがわかってきた',
        "J'ai fini par comprendre ce qu'il ressent.",
      ],
      [
        'おなかがすいた。',
        'Ça arrive maintenant, progressivement.',
        'おなかがすいてきた / お腹がすいてきた|おなかがすいてきた / お腹が空いてきた|おなかがすいてきた',
        'Je commence à avoir faim.',
      ],
      [
        'この伝統を守る。',
        'Engage-toi pour l’avenir.',
        'この伝統を守っていく|このでんとうをまもっていく / この伝統を守っていきたい|このでんとうをまもっていきたい',
        'Nous allons préserver cette tradition.',
      ],
    ],
  },
  {
    id: 'tokoro',
    ja: '～ところだ',
    famille: 'moment',
    sens: 'Le moment précis : sur le point de (る), en train de (ている), venir juste de (た).',
    jointures: ['V-る + ところだ (sur le point de)', 'V-ている + ところだ (en plein dedans)', 'V-た + ところだ (tout juste)'],
    exemple: ['今、駅に着いたところだ。', "Je viens d'arriver à la gare."],
    note: 'Vs たばかり : たところ = l’instant précis ; たばかり = récent, même il y a quelques jours.',
    cherche: ['ところだ', 'ところです', 'ところな'],
    p1: [
      ['ちょうど今、家を', '出る', '。', 'Je suis justement sur le point de partir de chez moi.', '出るところだ|でるところだ'],
      [
        '今、晩ご飯を',
        '作る',
        'から、ちょっと待って。',
        'Je suis en train de faire le dîner, attends un peu.',
        '作っているところだ|つくっているところだ / 作ってるところだ|つくってるところだ / 作っているところ|つくっているところ / 作ってるところ|つくってるところ',
      ],
      ['あ、今', '起きる', '。', 'Ah, je viens tout juste de me réveiller.', '起きたところだ|おきたところだ / 起きたところ|おきたところ'],
      ['電話しようと思っていた', 'le moment précis', 'よ。', "J'étais justement sur le point de t'appeler.", 'ところだ / ところだった'],
      [
        '今その問題について',
        '調べる',
        '。',
        'Je suis en train de me renseigner sur ce problème.',
        '調べているところだ|しらべているところだ / 調べてるところだ|しらべてるところだ',
      ],
    ],
    p2: [
      [
        '今、会議が終わった。',
        "Ça vient tout juste d'arriver.",
        '今、会議が終わったところだ|いま、かいぎがおわったところだ',
        'La réunion vient de se terminer.',
      ],
      [
        'これから出かける。',
        'Tu es sur le point de le faire.',
        'これから出かけるところだ|これからでかけるところだ',
        'Je suis sur le point de sortir.',
      ],
      [
        '今、レポートを書いている。',
        'Insiste : tu es en plein dedans.',
        '今、レポートを書いているところだ|いま、れぽーとをかいているところだ / 今、レポートを書いてるところだ|いま、れぽーとをかいてるところだ',
        'Je suis en plein dans la rédaction du rapport.',
      ],
      [
        'ちょうど今、ご飯を食べ終わった。',
        "Ça vient tout juste d'arriver.",
        'ちょうど今、ご飯を食べ終わったところだ|ちょうどいま、ごはんをたべおわったところだ',
        'Je viens tout juste de finir de manger.',
      ],
      ['今から寝る。', 'Tu es sur le point de le faire.', '今から寝るところだ|いまからねるところだ', "J'allais justement me coucher."],
    ],
  },
  {
    id: 'mama',
    ja: '～まま',
    famille: 'moment',
    sens: 'Tel quel, sans changer : un état qui reste alors qu’on s’attendrait à ce qu’il change.',
    jointures: ['V-た + まま', 'V-ない + まま', 'A-い / A-な + まま', 'N + の + まま'],
    exemple: ['電気をつけたまま寝てしまった。', 'Je me suis endormi avec la lumière allumée.'],
    note: 'Fautes fréquentes : la forme た (pas ている) et の après un nom.',
    cherche: ['まま'],
    p1: [
      ['窓を', '開ける', '出かけてしまった。', 'Je suis sorti en laissant la fenêtre ouverte.', '開けたまま|あけたまま'],
      ['靴を', '履く', '部屋に入らないでください。', "N'entrez pas dans la pièce avec vos chaussures.", '履いたまま|はいたまま'],
      ['この町は昔の', '姿', 'だ。', 'Cette ville est restée comme autrefois.', '姿のまま|すがたのまま'],
      ['彼は何も', '言う', '帰ってしまった。', 'Il est reparti sans rien dire.', '言わないまま|いわないまま'],
      ['野菜は', '生', '食べるのが好きだ。', "J'aime manger les légumes crus (tels quels).", '生のまま|なまのまま'],
    ],
    p2: [
      [
        'テレビをつけて寝た。',
        'La télé est restée allumée (まま).',
        'テレビをつけたまま寝た|てれびをつけたままねた / テレビをつけたまま寝てしまった|てれびをつけたままねてしまった',
        'Je me suis endormi la télé allumée.',
      ],
      [
        '眼鏡をかけてお風呂に入った。',
        'Les lunettes sont restées sur le nez (まま).',
        '眼鏡をかけたままお風呂に入った|めがねをかけたままおふろにはいった / めがねをかけたままおふろにはいった',
        'Je suis entré dans le bain avec mes lunettes.',
      ],
      [
        'この問題は解決していない。',
        'Ça reste en l’état (まま).',
        'この問題は解決しないままだ|このもんだいはかいけつしないままだ / この問題は解決されないままだ|このもんだいはかいけつされないままだ',
        'Ce problème reste non résolu.',
      ],
      [
        '彼女は昔と変わらず、きれいだ。',
        'Elle est restée telle qu’avant (昔のまま).',
        '彼女は昔のままきれいだ|かのじょはむかしのままきれいだ / 彼女は昔のままだ|かのじょはむかしのままだ',
        "Elle est toujours aussi belle qu'avant.",
      ],
      [
        'エアコンを消さないで出かけた。',
        'La clim est restée allumée (まま).',
        'エアコンをつけたまま出かけた|えあこんをつけたままでかけた / エアコンを消さないまま出かけた|えあこんをけさないままでかけた',
        'Je suis sorti en laissant la clim allumée.',
      ],
    ],
  },
  {
    id: 'teoku',
    ja: '～ておく',
    famille: 'moment',
    sens: 'Faire à l’avance, en prévision ; ou laisser tel quel exprès.',
    jointures: ['V-て + おく', 'À l’oral : ～とく (やっとく, 買っとく)'],
    exemple: ['旅行の前にホテルを予約しておいた。', "J'ai réservé l'hôtel avant le voyage (en prévision)."],
    note: 'ておく = préparation volontaire ; てある = l’état qui en résulte (窓が開けてある).',
    cherche: ['ておい', 'ておく', 'ておき', 'ておけ', 'でおい', 'でおく', 'とく', 'といた'],
    p1: [
      [
        'パーティーの前に飲み物を',
        '買う',
        '。',
        "J'ai acheté les boissons avant la fête (pour être prêt).",
        '買っておいた|かっておいた / 買っといた|かっといた',
      ],
      ['明日の会議の資料を', '読む', 'ください。', "Lisez les documents de la réunion de demain à l'avance.", '読んでおいて|よんでおいて'],
      ['使ったら、そのままに', 'する', 'いいよ。', "Une fois que tu l'as utilisé, tu peux le laisser tel quel.", 'しておいて|しておいて / しといて'],
      ['忘れないように、メモ', 'する', '。', 'Je vais le noter pour ne pas oublier.', 'しておこう / しとこう / しておく / しとく'],
      [
        '旅行の前に、少し日本語を',
        '勉強する',
        'ほうがいい。',
        'Avant le voyage, mieux vaut étudier un peu de japonais.',
        '勉強しておいた|べんきょうしておいた',
      ],
    ],
    p2: [
      [
        'ホテルを予約した。',
        'Tu l’as fait en prévision.',
        'ホテルを予約しておいた|ほてるをよやくしておいた / ホテルを予約しといた|ほてるをよやくしといた',
        "J'ai réservé l'hôtel à l'avance.",
      ],
      [
        '窓を開けて。',
        'Demande de le laisser ouvert (ておく).',
        '窓を開けておいて|まどをあけておいて / 窓を開けといて|まどをあけといて',
        'Laisse la fenêtre ouverte.',
      ],
      [
        'お皿を洗う。',
        'Propose de le faire maintenant, pour après (う形).',
        'お皿を洗っておこう|おさらをあらっておこう / お皿を洗っとこう|おさらをあらっとこう',
        'Je vais faire la vaisselle (comme ça c’est fait).',
      ],
      [
        '先生に連絡する。',
        'Dis que tu le feras à l’avance (oral).',
        '先生に連絡しとく|せんせいにれんらくしとく / 先生に連絡しておく|せんせいにれんらくしておく',
        'Je préviens le prof (à l’avance).',
      ],
      [
        'ビールを冷蔵庫に入れた。',
        'Tu l’as fait en prévision.',
        'ビールを冷蔵庫に入れておいた|びーるをれいぞうこにいれておいた / ビールを冷蔵庫に入れといた|びーるをれいぞうこにいれといた',
        "J'ai mis la bière au frigo (pour plus tard).",
      ],
    ],
  },
  {
    id: 'temiru',
    ja: '～てみる',
    famille: 'moment',
    sens: 'Essayer de faire, pour voir ce que ça donne.',
    jointures: ['V-て + みる', 'V-てみたい (j’aimerais essayer)', 'V-てみたら (et si tu essayais)'],
    exemple: ['この料理、一度食べてみたい。', "J'aimerais goûter ce plat une fois."],
    note: 'Pas « s’efforcer de » (ようとする) : てみる, c’est tester.',
    cherche: ['てみ', 'でみ'],
    p1: [
      ['このシャツ、', '着る', 'もいいですか。', 'Je peux essayer cette chemise ?', '着てみて|きてみて'],
      ['一度、富士山に', '登る', '。', "J'aimerais gravir le mont Fuji une fois.", '登ってみたい|のぼってみたい'],
      ['分からなかったら、先生に', '聞く', 'ら？', 'Si tu ne comprends pas, et si tu demandais au prof ?', '聞いてみた|きいてみた'],
      ['新しいレストランに', '行く', 'けど、普通だった。', "J'ai essayé le nouveau restaurant, mais c'était quelconque.", '行ってみた|いってみた'],
      ['とりあえず', 'やる', 'よう。', 'Essayons toujours de le faire.', 'やってみ'],
    ],
    p2: [
      ['納豆を食べた。', 'C’était pour essayer.', '納豆を食べてみた|なっとうをたべてみた', "J'ai goûté le nattō (pour voir)."],
      ['着物を着る。', 'Tu aimerais essayer.', '着物を着てみたい|きものをきてみたい', "J'aimerais essayer de porter un kimono."],
      [
        '彼に電話する。',
        'Propose-le à quelqu’un (たら).',
        '彼に電話してみたら|かれにでんわしてみたら / 電話してみたら|でんわしてみたら',
        "Et si tu l'appelais ?",
      ],
      ['この方法を使う。', 'Propose d’essayer ensemble (う形).', 'この方法を使ってみよう|このほうほうをつかってみよう', 'Essayons cette méthode.'],
      [
        '自分で考える。',
        'Encourage quelqu’un à essayer (て + ください).',
        '自分で考えてみてください|じぶんでかんがえてみてください',
        'Essaie de réfléchir par toi-même.',
      ],
    ],
  },
  {
    id: 'kadouka',
    ja: '～かどうか',
    famille: 'nuancer',
    sens: 'Si… ou non : une question fermée enchâssée dans une phrase.',
    jointures: ['V / A-い (forme neutre) + かどうか', 'A-な / N + かどうか (sans だ)', 'Question ouverte : mot interrogatif + か (何をするか)'],
    exemple: ['明日来られるかどうか、まだ分からない。', 'Je ne sais pas encore si je pourrai venir demain.'],
    note: 'Jamais だかどうか.',
    cherche: ['かどうか'],
    p1: [
      ['彼が来る', 'si… ou non', '分からない。', "Je ne sais pas s'il viendra.", 'かどうか'],
      ['この答えが', '正しい', '、確認してください。', 'Vérifiez si cette réponse est correcte.', '正しいかどうか|ただしいかどうか'],
      ['その話が', '本当', '、誰も知らない。', 'Personne ne sait si cette histoire est vraie.', '本当かどうか|ほんとうかどうか'],
      [
        '店が',
        '開く',
        '、電話で聞いてみよう。',
        'Appelons pour demander si le magasin est ouvert.',
        '開いているかどうか|あいているかどうか / 開いてるかどうか|あいてるかどうか',
      ],
      ['行く', 'si… ou non', '、まだ決めていない。', "Je n'ai pas encore décidé si j'y vais ou non.", 'かどうか'],
    ],
    p2: [
      [
        '彼女は結婚している？知らない。',
        'Fais-en une seule phrase (かどうか).',
        '彼女が結婚しているかどうか知らない|かのじょがけっこんしているかどうかしらない / 彼女が結婚しているかどうか分からない|かのじょがけっこんしているかどうかわからない / 彼女は結婚しているかどうか知らない|かのじょはけっこんしているかどうかしらない',
        'Je ne sais pas si elle est mariée.',
      ],
      [
        'この水は飲める？聞いてみる。',
        'Fais-en une seule phrase.',
        'この水が飲めるかどうか聞いてみる|このみずがのめるかどうかきいてみる / この水は飲めるかどうか聞いてみる|このみずはのめるかどうかきいてみる',
        'Je vais demander si cette eau est potable.',
      ],
      [
        '明日は晴れる？心配だ。',
        'Fais-en une seule phrase.',
        '明日晴れるかどうか心配だ|あしたはれるかどうかしんぱいだ / 明日は晴れるかどうか心配だ|あしたははれるかどうかしんぱいだ',
        "J'ai peur qu'il ne fasse pas beau demain (je me demande si…).",
      ],
      [
        'このやり方は正しい？分からない。',
        'Fais-en une seule phrase.',
        'このやり方が正しいかどうか分からない|このやりかたがただしいかどうかわからない / このやり方は正しいかどうか分からない|このやりかたはただしいかどうかわからない',
        'Je ne sais pas si cette méthode est la bonne.',
      ],
      [
        '彼は学生？覚えていない。',
        'Fais-en une seule phrase.',
        '彼が学生かどうか覚えていない|かれががくせいかどうかおぼえていない / 彼が学生だったかどうか覚えていない|かれががくせいだったかどうかおぼえていない',
        "Je ne me souviens pas s'il est étudiant.",
      ],
    ],
  },
  {
    id: 'wakedewanai',
    ja: '～わけではない',
    famille: 'nuancer',
    sens: 'Ce n’est pas que… : nier une conclusion qu’on pourrait tirer, sans tout nier.',
    jointures: ['V / A-い (forme neutre) + わけではない', 'A-な + なわけではない', 'À l’oral : わけじゃない'],
    exemple: ['嫌いなわけではないが、あまり食べない。', "Ce n'est pas que je n'aime pas, mais j'en mange peu."],
    note: 'Souvent avec 別に, 必ずしも, 全部.',
    cherche: ['わけではな', 'わけじゃな', '訳ではな'],
    p1: [
      [
        '日本語が',
        '話せる',
        'が、まだ下手だ。',
        "Ce n'est pas que je ne sais pas parler japonais, mais je suis encore mauvais.",
        '話せないわけではない|はなせないわけではない',
      ],
      ['高い料理がいつも', 'おいしい', '。', 'Les plats chers ne sont pas forcément bons.', 'おいしいわけではない / おいしいわけじゃない'],
      ['別に怒っている', 'わけ + négation', 'よ。', "Ce n'est pas que je suis fâché, hein.", 'わけじゃない / わけではない'],
      [
        '彼のことが',
        '嫌い',
        'けど、一緒にいると疲れる。',
        "Ce n'est pas que je le déteste, mais il me fatigue.",
        '嫌いなわけじゃない|きらいなわけじゃない / 嫌いなわけではない|きらいなわけではない',
      ],
      [
        '全部',
        '分かる',
        'けど、大体は理解できた。',
        "Je n'ai pas tout compris, mais j'ai saisi l'essentiel.",
        '分かったわけじゃない|わかったわけじゃない / 分かったわけではない|わかったわけではない',
      ],
    ],
    p2: [
      [
        '肉が嫌いだ。',
        'Nuance : ce n’est pas ça.',
        '肉が嫌いなわけではない|にくがきらいなわけではない / 肉が嫌いなわけじゃない|にくがきらいなわけじゃない',
        "Ce n'est pas que je n'aime pas la viande.",
      ],
      [
        'お金がない。',
        'Nuance : ce n’est pas ça (à l’oral).',
        'お金がないわけじゃない|おかねがないわけじゃない / お金がないわけではない|おかねがないわけではない',
        "Ce n'est pas que je n'ai pas d'argent.",
      ],
      [
        '日本人はみんな寿司が好きだ。',
        'Nie la généralisation.',
        '日本人がみんな寿司が好きなわけではない|にほんじんがみんなすしがすきなわけではない / 日本人はみんな寿司が好きなわけではない|にほんじんはみんなすしがすきなわけではない / 日本人はみんな寿司が好きなわけじゃない|にほんじんはみんなすしがすきなわけじゃない',
        "Tous les Japonais n'aiment pas forcément les sushis.",
      ],
      [
        '毎日勉強している。',
        'Nuance : pas tous les jours.',
        '毎日勉強しているわけではない|まいにちべんきょうしているわけではない / 毎日勉強しているわけじゃない|まいにちべんきょうしているわけじゃない / 毎日勉強してるわけじゃない|まいにちべんきょうしてるわけじゃない',
        "Ce n'est pas que j'étudie tous les jours.",
      ],
      [
        'あなたが悪い。',
        'Rassure : ce n’est pas ça.',
        'あなたが悪いわけではない|あなたがわるいわけではない / あなたが悪いわけじゃない|あなたがわるいわけじゃない',
        "Ce n'est pas que tu es en tort.",
      ],
    ],
  },
  {
    id: 'wakeganai',
    ja: '～わけがない',
    famille: 'nuancer',
    sens: 'Il est impossible que…, pas question que… : rejet fort, subjectif.',
    jointures: ['V / A-い (forme neutre) + わけがない', 'A-な + なわけがない', 'À l’oral : わけない'],
    exemple: ['こんな難しい問題、子どもに分かるわけがない。', "Un problème aussi dur, impossible qu'un enfant le comprenne."],
    note: 'Plus émotionnel que はずがない.',
    cherche: ['わけがな', 'わけな', '訳がな'],
    p1: [
      ['一日で漢字を千個', '覚えられる', '。', 'Impossible de retenir mille kanji en un jour.', '覚えられるわけがない|おぼえられるわけがない'],
      [
        'あんな高い車、私に',
        '買える',
        'でしょう。',
        'Une voiture aussi chère, je ne peux pas me la payer, voyons.',
        '買えるわけがない|かえるわけがない / 買えるわけない|かえるわけない',
      ],
      ['彼がそんなことを', '言う', '。', "Il n'a pas pu dire une chose pareille.", '言うわけがない|いうわけがない'],
      [
        '毎日練習しているんだから、',
        '下手',
        '。',
        "Il s'entraîne tous les jours, impossible qu'il soit mauvais.",
        '下手なわけがない|へたなわけがない',
      ],
      ['こんなに寒いのに、海で', '泳げる', '。', 'Avec ce froid, pas question de nager dans la mer.', '泳げるわけがない|およげるわけがない'],
    ],
    p2: [
      [
        'あの店がつぶれる。',
        'Rejette l’idée fermement.',
        'あの店がつぶれるわけがない|あのみせがつぶれるわけがない',
        'Impossible que ce magasin fasse faillite.',
      ],
      [
        '彼女が私を好きだ。',
        'Rejette l’idée fermement.',
        '彼女が私を好きなわけがない|かのじょがわたしをすきなわけがない / 彼女が私のことを好きなわけがない|かのじょがわたしのことをすきなわけがない',
        "Impossible qu'elle m'aime.",
      ],
      [
        '三日でN2に合格できる。',
        'Rejette l’idée fermement.',
        '三日でN2に合格できるわけがない|みっかでN2にごうかくできるわけがない',
        'Impossible de réussir le N2 en trois jours.',
      ],
      [
        'こんな安い時計が本物だ。',
        'Rejette l’idée fermement.',
        'こんな安い時計が本物なわけがない|こんなやすいとけいがほんものなわけがない / こんな安い時計が本物のわけがない|こんなやすいとけいがほんもののわけがない',
        'Une montre aussi bon marché ne peut pas être authentique.',
      ],
      [
        'あの人が負ける。',
        'Rejette l’idée (à l’oral).',
        'あの人が負けるわけない|あのひとがまけるわけない / あの人が負けるわけがない|あのひとがまけるわけがない',
        "Pas question qu'il perde.",
      ],
    ],
  },
  {
    id: 'noni',
    ja: '～のに',
    famille: 'nuancer',
    sens: 'Alors que…, pourtant… : un contraste avec une déception ou une surprise.',
    jointures: ['V / A-い (forme neutre) + のに', 'A-な / N + なのに'],
    exemple: ['薬を飲んだのに、まだ頭が痛い。', "J'ai pris un médicament, pourtant j'ai encore mal à la tête."],
    note: 'Vs けど : のに porte un sentiment (déception, reproche). En fin de phrase : regret (来ればよかったのに).',
    cherche: ['のに'],
    p1: [
      ['一生懸命', '勉強する', '、試験に落ちた。', "J'ai étudié dur, pourtant j'ai raté l'examen.", '勉強したのに|べんきょうしたのに'],
      ['日曜日', 'だ', '、仕事に行かなければならない。', "C'est dimanche, et pourtant je dois aller travailler.", 'なのに'],
      ['この店は', '安い', '、とてもおいしい。', "Ce restaurant n'est pas cher, et pourtant c'est très bon.", '安いのに|やすいのに'],
      ['約束', 'した', '、彼は来なかった。', "On s'était promis, pourtant il n'est pas venu.", 'したのに'],
      ['もう春', 'だ', '、まだ寒い。', "C'est déjà le printemps, pourtant il fait encore froid.", 'なのに'],
    ],
    p2: [
      [
        'たくさん寝た。でも、眠い。',
        'Fais-en une phrase avec のに.',
        'たくさん寝たのに、眠い|たくさんねたのに、ねむい / たくさん寝たのに、まだ眠い|たくさんねたのに、まだねむい',
        "J'ai beaucoup dormi, et pourtant j'ai sommeil.",
      ],
      [
        '静かだ。でも、集中できない。',
        'Fais-en une phrase avec のに.',
        '静かなのに、集中できない|しずかなのに、しゅうちゅうできない',
        "C'est calme, et pourtant je n'arrive pas à me concentrer.",
      ],
      [
        '雨だ。でも、彼は傘を持っていない。',
        'Fais-en une phrase avec のに.',
        '雨なのに、彼は傘を持っていない|あめなのに、かれはかさをもっていない / 雨なのに、傘を持っていない|あめなのに、かさをもっていない',
        "Il pleut, et pourtant il n'a pas de parapluie.",
      ],
      [
        '何度も説明した。でも、分かってくれない。',
        'Fais-en une phrase avec のに.',
        '何度も説明したのに、分かってくれない|なんどもせつめいしたのに、わかってくれない',
        "J'ai expliqué plusieurs fois, et pourtant il ne comprend pas.",
      ],
      [
        '言ってくれればよかった。',
        'Ajoute le reproche en fin de phrase.',
        '言ってくれればよかったのに|いってくれればよかったのに',
        'Tu aurais pu me le dire !',
      ],
    ],
  },
  {
    id: 'temo',
    ja: '～ても',
    famille: 'nuancer',
    sens: 'Même si…, même en… : la conséquence attendue n’arrive pas.',
    jointures: ['V-て + も', 'A-い → A-くても', 'A-な / N + でも', 'いくら / どんなに + ～ても'],
    exemple: ['いくら食べても太らない。', "J'ai beau manger, je ne grossis pas."],
    note: 'ても = hypothétique ou général ; のに = un fait réel et une déception.',
    cherche: ['ても', 'でも'],
    p1: [
      ['雨が', '降る', '、試合はある。', "Même s'il pleut, le match a lieu.", '降っても|ふっても'],
      ['いくら', '考える', '、答えが分からない。', "J'ai beau réfléchir, je ne trouve pas la réponse.", '考えても|かんがえても'],
      ['少し', '高い', '、いいものを買いたい。', "Même si c'est un peu cher, je veux acheter quelque chose de bien.", '高くても|たかくても'],
      ['日曜日', 'だ', '、店は開いている。', 'Même le dimanche, le magasin est ouvert.', 'でも'],
      [
        'どんなに',
        '忙しい',
        '、毎日日本語を勉強する。',
        "Aussi occupé que je sois, j'étudie le japonais tous les jours.",
        '忙しくても|いそがしくても',
      ],
    ],
    p2: [
      [
        '薬を飲む。治らない。',
        'Fais-en une phrase avec ても.',
        '薬を飲んでも治らない|くすりをのんでもなおらない',
        'Même en prenant des médicaments, ça ne guérit pas.',
      ],
      [
        '寒い。毎朝走る。',
        'Fais-en une phrase avec ても.',
        '寒くても毎朝走る|さむくてもまいあさはしる',
        "Même s'il fait froid, je cours tous les matins.",
      ],
      ['下手だ。楽しい。', 'Fais-en une phrase avec ても.', '下手でも楽しい|へたでもたのしい', "Même si je suis mauvais, c'est amusant."],
      [
        '何回聞く。覚えられない。',
        'Fais-en une phrase (何回～ても).',
        '何回聞いても覚えられない|なんかいきいてもおぼえられない',
        "J'ai beau l'entendre plusieurs fois, je n'arrive pas à le retenir.",
      ],
      [
        '失敗する。あきらめない。',
        'Fais-en une phrase avec ても.',
        '失敗してもあきらめない|しっぱいしてもあきらめない',
        "Même si j'échoue, je n'abandonne pas.",
      ],
    ],
  },
];

// Catalogue étendu vers le N3, à la suite.
CATALOGUE.push(
  ...KATA_N3,
  ...KATA_N3B,
  ...KATA_N3C,
  ...KATA_N3D,
  ...KATA_N3E,
  ...KATA_N3F,
  ...KATA_N3G,
  ...KATA_N3H,
  ...KATA_N3I,
  ...KATA_N3J,
  ...KATA_N3K,
  ...KATA_N3L,
  ...KATA_N3M,
  ...KATA_N3N,
  ...KATA_N2A,
  ...KATA_N2B,
);

export const kataParId = new Map([...CATALOGUE, ...KATA_KIT].map((k) => [k.id, k]));
