// Palier 4, 答 Répondre : une question entendue, à laquelle on répond avec la structure.
// La question est lue à voix haute ; la consigne dit en français ce qu'on veut répondre.
// Les réponses listées ne sont que des exemples : le plus souvent, l'IA juge.
//
// Format des réponses : celui du catalogue (« écrit|lecture » séparés par « / »).
// Ne jamais retirer ni réordonner une question, seulement en ajouter.

import { REPONDRE_N3 } from './catalogue-n3';
import { REPONDRE_N3B } from './catalogue-n3b';
import { REPONDRE_N3C } from './catalogue-n3c';
import { REPONDRE_N3D } from './catalogue-n3d';
import { REPONDRE_N3E } from './catalogue-n3e';
import { REPONDRE_N3F } from './catalogue-n3f';
import { REPONDRE_N3G } from './catalogue-n3g';
import { REPONDRE_N3H } from './catalogue-n3h';
import { REPONDRE_N3I } from './catalogue-n3i';
import { REPONDRE_N3J } from './catalogue-n3j';
import { REPONDRE_N3K } from './catalogue-n3k';
import { REPONDRE_N3L } from './catalogue-n3l';
import { REPONDRE_N3M } from './catalogue-n3m';
import { REPONDRE_N3N } from './catalogue-n3n';
import { REPONDRE_N2A } from './catalogue-n2a';
import { REPONDRE_N2B } from './catalogue-n2b';

/** [question en japonais, sa traduction, ce qu'on veut répondre, réponses]. */
export type Ex4 = [string, string, string, string];

export const REPONDRE: Record<string, Ex4[]> = {
  ...REPONDRE_N3,
  ...REPONDRE_N3B,
  ...REPONDRE_N3C,
  ...REPONDRE_N3D,
  ...REPONDRE_N3E,
  ...REPONDRE_N3F,
  ...REPONDRE_N3G,
  ...REPONDRE_N3H,
  ...REPONDRE_N3I,
  ...REPONDRE_N3J,
  ...REPONDRE_N3K,
  ...REPONDRE_N3L,
  ...REPONDRE_N3M,
  ...REPONDRE_N3N,
  ...REPONDRE_N2A,
  ...REPONDRE_N2B,
  bayokatta: [
    [
      '試験はどうだった？',
      "Comment s'est passé l'examen ?",
      'Mal : tu aurais dû réviser plus.',
      'もっと勉強すればよかった|もっとべんきょうすればよかった',
    ],
    [
      '昨日のパーティー、来なかったね。',
      "Tu n'es pas venu à la fête hier.",
      "C'était bien, paraît-il : tu aurais dû y aller.",
      '行けばよかった|いけばよかった / 行けばよかったな|いけばよかったな',
    ],
    [
      'その靴、買ったの？',
      'Tu as acheté ces chaussures ?',
      'Oui, mais tu regrettes : elles font mal aux pieds.',
      '買わなければよかった|かわなければよかった / 買わなきゃよかった|かわなきゃよかった',
    ],
    [
      '電車、間に合った？',
      'Tu as eu ton train ?',
      'Non : tu aurais dû partir plus tôt.',
      'もっと早く出ればよかった|もっとはやくでればよかった / 早く出ればよかった|はやくでればよかった',
    ],
    [
      'どうして元気がないの？',
      "Pourquoi tu as l'air abattu ?",
      'Tu as dit quelque chose de méchant à un ami, tu regrettes.',
      'あんなこと言わなければよかった|あんなこといわなければよかった / 友達にひどいことを言わなければよかった|ともだちにひどいことをいわなければよかった',
    ],
  ],
  tehoshii: [
    [
      '何か手伝おうか？',
      "Je peux t'aider ?",
      'Oui : tu aimerais que la personne porte ce sac.',
      'このかばんを持ってほしい|このかばんをもってほしい / かばんを持ってほしい|かばんをもってほしい',
    ],
    [
      '誕生日に何がほしい？',
      "Qu'est-ce que tu veux pour ton anniversaire ?",
      "Rien de spécial : tu aimerais qu'on fasse la cuisine pour toi.",
      '料理を作ってほしい|りょうりをつくってほしい / ご飯を作ってほしい|ごはんをつくってほしい',
    ],
    [
      'このこと、みんなに話してもいい？',
      'Je peux en parler à tout le monde ?',
      "Non : tu préférerais qu'il n'en parle à personne.",
      '誰にも言わないでほしい|だれにもいわないでほしい / 誰にも話さないでほしい|だれにもはなさないでほしい',
    ],
    [
      'お子さんにどんな人になってほしいですか。',
      'Quelle personne souhaitez-vous que votre enfant devienne ?',
      "Tu aimerais qu'il soit gentil avec les autres.",
      '人に優しくなってほしい|ひとにやさしくなってほしい / 優しい人になってほしい|やさしいひとになってほしい',
    ],
    [
      '彼に何か言いたいことある？',
      'Tu as quelque chose à lui dire ?',
      "Tu aimerais qu'il arrive à l'heure.",
      '時間を守ってほしい|じかんをまもってほしい / 遅れないでほしい|おくれないでほしい',
    ],
  ],
  hazu: [
    [
      '田中さん、まだ来てないね。',
      "Tanaka n'est pas encore arrivé.",
      'Il devrait arriver bientôt, il est parti tôt.',
      'もうすぐ来るはずだ|もうすぐくるはずだ / 早く出たから、もうすぐ来るはずだ|はやくでたから、もうすぐくるはずだ',
    ],
    [
      'この店、今日開いてる？',
      'Ce magasin est ouvert aujourd’hui ?',
      "Normalement oui, il n'est fermé que le lundi.",
      '開いているはずだ|あいているはずだ / 月曜日だけ休みだから、開いているはずだ|げつようびだけやすみだから、あいているはずだ',
    ],
    [
      '鍵、どこに置いた？',
      'Où as-tu posé la clé ?',
      'Normalement sur la table.',
      'テーブルの上にあるはずだ|てーぶるのうえにあるはずだ / テーブルの上に置いたはずだ|てーぶるのうえにおいたはずだ',
    ],
    [
      '彼が嘘をついたと思う？',
      "Tu crois qu'il a menti ?",
      "Impossible, c'est quelqu'un d'honnête.",
      '嘘をつくはずがない|うそをつくはずがない / 正直な人だから、嘘をつくはずがない|しょうじきなひとだから、うそをつくはずがない',
    ],
    [
      'あの映画、面白い？',
      'Ce film est bien ?',
      "Tu ne l'as pas vu, mais il devrait l'être : c'est le même réalisateur.",
      '面白いはずだ|おもしろいはずだ / 同じ監督だから、面白いはずだ|おなじかんとくだから、おもしろいはずだ',
    ],
  ],
  kamoshirenai: [
    [
      '明日のハイキング、行く？',
      'Tu viens à la randonnée demain ?',
      'Peut-être pas : il va peut-être pleuvoir.',
      '雨が降るかもしれない|あめがふるかもしれない / 雨かもしれない|あめかもしれない',
    ],
    [
      '今夜、何時に帰る？',
      'Tu rentres à quelle heure ce soir ?',
      'Tu seras peut-être en retard.',
      '遅くなるかもしれない|おそくなるかもしれない / 遅れるかもしれない|おくれるかもしれない',
    ],
    [
      '佐藤さん、どこにいるか知ってる？',
      'Tu sais où est Satô ?',
      'Peut-être à la bibliothèque.',
      '図書館にいるかもしれない|としょかんにいるかもしれない / 図書館かもしれない|としょかんかもしれない',
    ],
    ['顔色が悪いね。', "Tu n'as pas bonne mine.", 'Tu as peut-être de la fièvre.', '熱があるかもしれない|ねつがあるかもしれない'],
    [
      'この答え、合ってる？',
      'Cette réponse est juste ?',
      "Tu n'es pas sûr : elle est peut-être fausse.",
      '間違っているかもしれない|まちがっているかもしれない / 違うかもしれない|ちがうかもしれない',
    ],
  ],
  nichigainai: [
    [
      '山田さん、また会議で寝てたよ。',
      'Yamada dormait encore en réunion.',
      'Il est sûrement épuisé.',
      '疲れているに違いない|つかれているにちがいない',
    ],
    [
      'あのレストラン、いつも行列ができてるね。',
      'Il y a toujours la queue devant ce restaurant.',
      'Ça doit être délicieux, sans aucun doute.',
      'おいしいに違いない|おいしいにちがいない',
    ],
    [
      '部屋の電気がついてるよ。',
      'La lumière est allumée dans la chambre.',
      "Il y a sûrement quelqu'un.",
      '誰かいるに違いない|だれかいるにちがいない',
    ],
    [
      '彼女、急に泣き出したんだ。',
      'Elle s’est mise à pleurer tout à coup.',
      "Il s'est sûrement passé quelque chose.",
      '何かあったに違いない|なにかあったにちがいない',
    ],
    [
      'このメール、誰が送ったと思う？',
      'Qui a envoyé ce mail, à ton avis ?',
      "C'est forcément le chef.",
      '部長に違いない|ぶちょうにちがいない / 部長が送ったに違いない|ぶちょうがおくったにちがいない',
    ],
  ],
  kotonisuru: [
    [
      '夏休みはどうするの？',
      "Tu fais quoi pour les vacances d'été ?",
      "Tu as décidé d'aller à Okinawa.",
      '沖縄に行くことにした|おきなわにいくことにした',
    ],
    [
      '最近、お酒飲まないね。',
      'Tu ne bois plus d’alcool ces temps-ci.',
      "Tu as décidé d'arrêter pour ta santé.",
      '健康のためにやめることにした|けんこうのためにやめることにした / お酒をやめることにした|おさけをやめることにした',
    ],
    [
      '毎日運動してるの？',
      'Tu fais du sport tous les jours ?',
      "Oui, tu t'es fixé de marcher 30 minutes chaque jour.",
      '毎日三十分歩くことにしている|まいにちさんじゅっぷんあるくことにしている / 毎日歩くことにしている|まいにちあるくことにしている',
    ],
    [
      '結局、その仕事、受けたの？',
      'Finalement, tu as accepté ce travail ?',
      'Non, tu as décidé de refuser.',
      '断ることにした|ことわることにした / 受けないことにした|うけないことにした',
    ],
    [
      '車、買い替えるの？',
      'Tu changes de voiture ?',
      "Non, tu as décidé de garder l'ancienne encore un peu.",
      'もう少し今の車に乗ることにした|もうすこしいまのくるまにのることにした / 買い替えないことにした|かいかえないことにした',
    ],
  ],
  kotoninaru: [
    [
      '来月から何か変わるの？',
      'Quelque chose change le mois prochain ?',
      'Oui, tu vas être muté à Kyôto.',
      '京都に転勤することになった|きょうとにてんきんすることになった',
    ],
    [
      'ここでたばこ吸ってもいい？',
      'Je peux fumer ici ?',
      "Non, c'est la règle : on fume dehors.",
      '外で吸うことになっている|そとですうことになっている / ここでは吸わないことになっている|ここではすわないことになっている',
    ],
    [
      '結婚式はいつ？',
      'Le mariage, c’est quand ?',
      "C'est fixé : en juin de l'an prochain.",
      '来年の六月にすることになった|らいねんのろくがつにすることになった / 来年の六月に挙げることになった|らいねんのろくがつにあげることになった',
    ],
    [
      '会議、明日だよね？',
      'La réunion, c’est demain, non ?',
      'Non, il a été décidé de la repousser à la semaine prochaine.',
      '来週に延期することになった|らいしゅうにえんきすることになった / 来週になった|らいしゅうになった / 来週にすることになった|らいしゅうにすることになった',
    ],
    [
      'この会社、何時に始まりますか。',
      'Cette entreprise commence à quelle heure ?',
      'La règle, c’est 9 h.',
      '九時に始まることになっている|くじにはじまることになっている',
    ],
  ],
  tsumori: [
    [
      '卒業したら、どうするの？',
      'Tu fais quoi après le diplôme ?',
      "Tu as l'intention de travailler au Japon.",
      '日本で働くつもりだ|にほんではたらくつもりだ',
    ],
    [
      '今晩、飲みに行かない？',
      'On va boire un verre ce soir ?',
      "Tu comptais rentrer tôt aujourd'hui.",
      '今日は早く帰るつもりだ|きょうははやくかえるつもりだ / 早く帰るつもりだった|はやくかえるつもりだった',
    ],
    [
      'ドア、開いてたよ。',
      'La porte était ouverte.',
      'Pourtant tu croyais l’avoir fermée à clé.',
      '鍵をかけたつもりだった|かぎをかけたつもりだった / 閉めたつもりだった|しめたつもりだった',
    ],
    [
      '彼、謝った？',
      "Il s'est excusé ?",
      "Non, et il n'en a pas l'intention.",
      '謝るつもりはない|あやまるつもりはない / 謝らないつもりだ|あやまらないつもりだ',
    ],
    [
      'その本、もう読んだ？',
      'Tu as déjà lu ce livre ?',
      'Pas encore, tu comptes le lire ce week-end.',
      '週末に読むつもりだ|しゅうまつによむつもりだ',
    ],
  ],
  youninaru: [
    [
      '日本語、上手になったね。',
      'Ton japonais a progressé.',
      'Merci : tu arrives maintenant à lire le journal.',
      '新聞が読めるようになった|しんぶんがよめるようになった',
    ],
    [
      '最近、朝早いね。',
      'Tu te lèves tôt ces temps-ci.',
      "Oui, tu t'es mis à courir le matin.",
      '朝走るようになった|あさはしるようになった / 毎朝走るようになった|まいあさはしるようになった',
    ],
    [
      '納豆、食べられる？',
      'Tu arrives à manger du nattô ?',
      'Oui, tu as fini par pouvoir en manger.',
      '食べられるようになった|たべられるようになった',
    ],
    [
      'まだゲームしてる？',
      'Tu joues toujours aux jeux vidéo ?',
      'Non, tu as arrêté peu à peu.',
      'しなくなった|しなくなった / ゲームをしなくなった|げーむをしなくなった',
    ],
    [
      '息子さん、自転車乗れる？',
      'Votre fils sait faire du vélo ?',
      'Oui, il y arrive depuis cet été.',
      '今年の夏から乗れるようになった|ことしのなつからのれるようになった / 乗れるようになった|のれるようになった',
    ],
  ],
  younisuru: [
    [
      '健康のために何かしてる？',
      'Tu fais quelque chose pour ta santé ?',
      'Tu fais en sorte de manger des légumes chaque jour.',
      '毎日野菜を食べるようにしている|まいにちやさいをたべるようにしている',
    ],
    [
      'どうやって日本語の勉強を続けてるの？',
      'Comment tu tiens dans tes études de japonais ?',
      'Tu veilles à en faire un peu tous les jours.',
      '毎日少しでも勉強するようにしている|まいにちすこしでもべんきょうするようにしている / 毎日勉強するようにしている|まいにちべんきょうするようにしている',
    ],
    [
      'また遅刻？',
      'Encore en retard ?',
      "Désolé, tu feras en sorte de ne plus l'être.",
      '遅れないようにする|おくれないようにする / 遅刻しないようにする|ちこくしないようにする',
    ],
    [
      '夜、よく眠れてる？',
      'Tu dors bien la nuit ?',
      'Oui, tu évites de regarder ton téléphone avant de dormir.',
      '寝る前にスマホを見ないようにしている|ねるまえにすまほをみないようにしている',
    ],
    [
      '明日の試験、何に気をつければいい？',
      "À quoi faire attention pour l'examen demain ?",
      'Demande-lui (poliment) de veiller à ne pas oublier sa carte.',
      'カードを忘れないようにしてください|かーどをわすれないようにしてください / 受験票を忘れないようにしてください|じゅけんひょうをわすれないようにしてください',
    ],
  ],
  'teiku-tekuru': [
    [
      '最近、天気はどう？',
      'Comment est le temps ces jours-ci ?',
      'Il commence à faire chaud.',
      '暖かくなってきた|あたたかくなってきた / 暑くなってきた|あつくなってきた',
    ],
    [
      '日本語、分かるようになった？',
      'Tu comprends mieux le japonais ?',
      'Oui, petit à petit, tu commences à comprendre.',
      'だんだん分かってきた|だんだんわかってきた',
    ],
    [
      'この町はこれからどうなると思う？',
      'Comment va évoluer cette ville, à ton avis ?',
      'La population va continuer de baisser.',
      '人口が減っていく|じんこうがへっていく / 人が減っていく|ひとがへっていく',
    ],
    [
      'ずっとここに住んでるの？',
      'Tu as toujours vécu ici ?',
      'Oui, tu y vis depuis vingt ans (jusqu’ici).',
      '二十年ここに住んできた|にじゅうねんここにすんできた',
    ],
    [
      'これからも日本語を続ける？',
      'Tu vas continuer le japonais ?',
      'Oui, tu vas continuer à étudier.',
      'これからも勉強していく|これからもべんきょうしていく / 続けていく|つづけていく',
    ],
  ],
  tokoro: [
    [
      '今、電話大丈夫？',
      "Je peux t'appeler maintenant ?",
      'Tu es justement en train de manger.',
      '今ご飯を食べているところだ|いまごはんをたべているところだ / 食べているところだ|たべているところだ',
    ],
    [
      'もう出かけた？',
      'Tu es déjà parti ?',
      'Non, tu es sur le point de partir.',
      '今から出かけるところだ|いまからでかけるところだ / 出るところだ|でるところだ',
    ],
    ['いつ着いたの？', 'Tu es arrivé quand ?', 'À l’instant.', '今着いたところだ|いまついたところだ / 着いたところだ|ついたところだ'],
    [
      'レポート、終わった？',
      'Le rapport, c’est fini ?',
      'Tu es en plein dedans.',
      '今書いているところだ|いまかいているところだ / やっているところだ|やっているところだ',
    ],
    [
      'どうして私に連絡しなかったの？',
      'Pourquoi tu ne m’as pas contacté ?',
      'Tu allais justement le faire.',
      'ちょうど連絡するところだった|ちょうどれんらくするところだった / 今連絡するところだった|いまれんらくするところだった',
    ],
  ],
  mama: [
    [
      'どうして風邪ひいたの？',
      'Comment tu as attrapé froid ?',
      'Tu as dormi la fenêtre ouverte.',
      '窓を開けたまま寝た|まどをあけたままねた / 窓を開けたまま寝てしまった|まどをあけたままねてしまった',
    ],
    ['この服、洗う？', 'Je lave ce vêtement ?', 'Non, laisse-le tel quel.', 'そのままでいい / そのままにしておいて'],
    [
      '電気代、高くない？',
      "La facture d'électricité n'est pas chère ?",
      'Tu laisses toujours la clim allumée en partant.',
      'エアコンをつけたまま出かける|えあこんをつけたままでかける / エアコンをつけたまま出かけている|えあこんをつけたままでかけている',
    ],
    ['彼、変わった？', 'Il a changé ?', 'Non, il est resté comme avant.', '昔のままだ|むかしのままだ / 前のままだ|まえのままだ'],
    [
      'どうして床が汚いの？',
      'Pourquoi le sol est sale ?',
      "Quelqu'un est entré avec ses chaussures.",
      '誰かが靴のまま入った|だれかがくつのままはいった / 靴を履いたまま入った|くつをはいたままはいった',
    ],
  ],
  teoku: [
    [
      '旅行の準備、できた？',
      'Tu as fini de préparer le voyage ?',
      'Tu as déjà réservé l’hôtel.',
      'ホテルを予約しておいた|ほてるをよやくしておいた / もうホテルを予約しておいた|もうほてるをよやくしておいた',
    ],
    [
      'このコップ、片付けようか？',
      'Je range ces verres ?',
      'Non, laisse-les, tu vas encore t’en servir.',
      'そのままにしておいて / 置いておいて|おいておいて',
    ],
    ['明日、お客さんが来るよ。', 'Demain on a des invités.', 'Alors tu nettoies la chambre à l’avance.', '部屋を掃除しておく|へやをそうじしておく'],
    [
      '会議の前に何をすればいい？',
      'Je fais quoi avant la réunion ?',
      'Lis les documents à l’avance.',
      '資料を読んでおいて|しりょうをよんでおいて / 資料を読んでおいてください|しりょうをよんでおいてください',
    ],
    [
      'ビール、冷えてる？',
      'La bière est fraîche ?',
      'Oui, tu l’as mise au frigo à l’avance.',
      '冷蔵庫に入れておいた|れいぞうこにいれておいた / 冷やしておいた|ひやしておいた',
    ],
  ],
  temiru: [
    ['この料理、食べたことある？', 'Tu as déjà mangé ce plat ?', 'Non, mais tu aimerais essayer.', '食べてみたい|たべてみたい'],
    [
      'パソコンが動かないんだ。',
      'Mon ordinateur ne marche pas.',
      'Et si tu le redémarrais ?',
      '再起動してみたら|さいきどうしてみたら / 再起動してみたらどう|さいきどうしてみたらどう',
    ],
    ['その靴、サイズ合う？', 'Ces chaussures sont à ta taille ?', 'Tu ne sais pas, tu vas les essayer.', '履いてみる|はいてみる'],
    [
      '納豆、どうだった？',
      'Alors, ce nattô ?',
      "Tu as goûté, mais tu n'as pas aimé.",
      '食べてみたけど、だめだった|たべてみたけど、だめだった / 食べてみたけど、好きじゃなかった|たべてみたけど、すきじゃなかった',
    ],
    [
      '彼女の気持ち、分からないんだ。',
      "Je ne comprends pas ce qu'elle ressent.",
      'Et si tu lui demandais directement ?',
      '直接聞いてみたら|ちょくせつきいてみたら / 聞いてみたらどう|きいてみたらどう',
    ],
  ],
  kadouka: [
    ['鈴木さん、明日来る？', 'Suzuki vient demain ?', "Tu ne sais pas s'il viendra.", '来るかどうか分からない|くるかどうかわからない'],
    [
      'その話、本当？',
      "C'est vrai, cette histoire ?",
      "Tu ne sais pas si c'est vrai.",
      '本当かどうか分からない|ほんとうかどうかわからない / 本当かどうか知らない|ほんとうかどうかしらない',
    ],
    ['この服、似合う？', 'Ce vêtement me va ?', 'Essaie-le pour voir si ça te va.', '似合うかどうか着てみて|にあうかどうかきてみて'],
    [
      '留学、するの？',
      'Tu pars étudier à l’étranger ?',
      "Tu n'as pas encore décidé si tu le fais.",
      'するかどうかまだ決めていない|するかどうかまだきめていない / 留学するかどうかまだ決めていない|りゅうがくするかどうかまだきめていない',
    ],
    [
      'チケット、まだある？',
      'Il reste des billets ?',
      'Tu vas vérifier s’il en reste.',
      'まだあるかどうか確認する|まだあるかどうかかくにんする / あるかどうか調べてみる|あるかどうかしらべてみる',
    ],
  ],
  wakedewanai: [
    [
      '魚が嫌いなの？',
      "Tu n'aimes pas le poisson ?",
      "Ce n'est pas que tu ne l'aimes pas, tu n'as juste pas faim.",
      '嫌いなわけではない|きらいなわけではない / 嫌いなわけじゃない|きらいなわけじゃない',
    ],
    [
      '日本人だから、漢字は全部読めるでしょう？',
      'Tu es japonais, tu lis tous les kanji, non ?',
      "Ce n'est pas parce qu'on est japonais qu'on les lit tous.",
      '全部読めるわけではない|ぜんぶよめるわけではない / 全部読めるわけじゃない|ぜんぶよめるわけじゃない',
    ],
    [
      '怒ってる？',
      'Tu es fâché ?',
      "Ce n'est pas que tu sois fâché.",
      '怒っているわけではない|おこっているわけではない / 怒ってるわけじゃない|おこってるわけじゃない',
    ],
    [
      'お金持ちなんだね。',
      'Tu es riche, dis donc.',
      'Pas spécialement : tu as juste économisé.',
      'お金持ちなわけではない|おかねもちなわけではない / お金持ちなわけじゃない|おかねもちなわけじゃない',
    ],
    [
      'もう日本語の勉強、やめたの？',
      'Tu as arrêté le japonais ?',
      "Ce n'est pas que tu as arrêté, tu es juste très occupé.",
      'やめたわけではない|やめたわけではない / やめたわけじゃない|やめたわけじゃない',
    ],
  ],
  wakeganai: [
    [
      '彼がお金を盗んだって本当？',
      "C'est vrai qu'il a volé l'argent ?",
      'Impossible, pas lui.',
      '盗むわけがない|ぬすむわけがない / 彼が盗んだわけがない|かれがぬすんだわけがない',
    ],
    [
      '一週間で日本語ペラペラになれる？',
      'On peut parler couramment japonais en une semaine ?',
      'Impossible.',
      'なれるわけがない|なれるわけがない / ペラペラになれるわけがない|ぺらぺらになれるわけがない',
    ],
    ['あのプロの選手に勝てる？', 'Tu peux battre ce joueur pro ?', 'Pas question.', '勝てるわけがない|かてるわけがない'],
    [
      'この仕事、簡単でしょう？',
      'Ce travail est facile, non ?',
      'Pas du tout, impossible que ce soit facile.',
      '簡単なわけがない|かんたんなわけがない',
    ],
    ['私の誕生日、忘れてた？', 'Tu avais oublié mon anniversaire ?', 'Comment pourrais-tu l’oublier ?', '忘れるわけがない|わすれるわけがない'],
  ],
  noni: [
    [
      'どうしたの、怒って。',
      "Qu'est-ce qui t'arrive, tu es fâché ?",
      "Tu l'as attendu une heure, et pourtant il n'est pas venu.",
      '一時間待ったのに来なかった|いちじかんまったのにこなかった / 一時間も待ったのに来なかった|いちじかんもまったのにこなかった',
    ],
    [
      '試験、だめだったの？',
      "L'examen, c'était raté ?",
      'Oui, alors que tu avais tant révisé.',
      'あんなに勉強したのに|あんなにべんきょうしたのに / たくさん勉強したのに|たくさんべんきょうしたのに',
    ],
    [
      '今日も仕事？',
      'Tu travailles aujourd’hui aussi ?',
      "Oui, alors que c'est dimanche.",
      '日曜日なのに|にちようびなのに / 日曜日なのに仕事だ|にちようびなのにしごとだ',
    ],
    [
      '傘、持ってきた？',
      'Tu as pris un parapluie ?',
      'Oui, et pourtant il ne pleut pas.',
      '持ってきたのに降らない|もってきたのにふらない / 持ってきたのに雨が降らない|もってきたのにあめがふらない',
    ],
    [
      'なんで寝てないの？',
      'Pourquoi tu ne dors pas ?',
      "Tu es fatigué, et pourtant tu n'arrives pas à dormir.",
      '疲れているのに眠れない|つかれているのにねむれない',
    ],
  ],
  temo: [
    [
      '雨だけど、行く？',
      'Il pleut, tu y vas quand même ?',
      "Oui, même s'il pleut, tu y vas.",
      '雨が降っても行く|あめがふってもいく / 雨でも行く|あめでもいく',
    ],
    ['高いけど、買うの？', "C'est cher, tu l'achètes ?", "Oui, même cher, tu l'achètes.", '高くても買う|たかくてもかう'],
    [
      'あの人の名前、覚えてる？',
      'Tu te souviens de son nom ?',
      'Tu as beau y réfléchir, ça ne revient pas.',
      'いくら考えても思い出せない|いくらかんがえてもおもいだせない / 考えても思い出せない|かんがえてもおもいだせない',
    ],
    [
      '疲れてるでしょう。',
      'Tu dois être fatigué.',
      'Même fatigué, tu fais tes kanji chaque jour.',
      '疲れていても毎日漢字を勉強する|つかれていてもまいにちかんじをべんきょうする / 疲れていても漢字を勉強する|つかれていてもかんじをべんきょうする',
    ],
    ['これ、難しい？', "C'est difficile ?", 'Non, même un enfant peut le faire.', '子供でもできる|こどもでもできる'],
  ],
};
