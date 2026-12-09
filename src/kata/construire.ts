// Palier 3, 組 Construire : une idée en français, à dire en japonais avec la structure.
// Pas de phrase de départ : on construit tout. Les réponses listées ne sont que des
// exemples ; quand la réponse n'y est pas, l'IA juge (serveur/), sinon on s'auto-évalue.
//
// Format des réponses : celui du catalogue (« écrit|lecture » séparés par « / »).
// Comme ailleurs : ne jamais retirer ni réordonner une idée, seulement en ajouter.

import { CONSTRUIRE_KIT } from '../japon/kit';
import { CONSTRUIRE_N3 } from './catalogue-n3';
import { CONSTRUIRE_N3B } from './catalogue-n3b';
import { CONSTRUIRE_N3C } from './catalogue-n3c';
import { CONSTRUIRE_N3D } from './catalogue-n3d';
import { CONSTRUIRE_N3E } from './catalogue-n3e';
import { CONSTRUIRE_N3F } from './catalogue-n3f';
import { CONSTRUIRE_N3G } from './catalogue-n3g';
import { CONSTRUIRE_N3H } from './catalogue-n3h';
import { CONSTRUIRE_N3I } from './catalogue-n3i';
import { CONSTRUIRE_N3J } from './catalogue-n3j';
import { CONSTRUIRE_N3K } from './catalogue-n3k';
import { CONSTRUIRE_N3L } from './catalogue-n3l';
import { CONSTRUIRE_N3M } from './catalogue-n3m';
import { CONSTRUIRE_N3N } from './catalogue-n3n';
import { CONSTRUIRE_N2A } from './catalogue-n2a';
import { CONSTRUIRE_N2B } from './catalogue-n2b';

/** [idée en français, réponses]. */
export type Ex3 = [string, string];

export const CONSTRUIRE: Record<string, Ex3[]> = {
  ...CONSTRUIRE_N3,
  ...CONSTRUIRE_N3B,
  ...CONSTRUIRE_N3C,
  ...CONSTRUIRE_N3D,
  ...CONSTRUIRE_N3E,
  ...CONSTRUIRE_N3F,
  ...CONSTRUIRE_N3G,
  ...CONSTRUIRE_N3H,
  ...CONSTRUIRE_N3I,
  ...CONSTRUIRE_N3J,
  ...CONSTRUIRE_N3K,
  ...CONSTRUIRE_N3L,
  ...CONSTRUIRE_N3M,
  ...CONSTRUIRE_N3N,
  ...CONSTRUIRE_N2A,
  ...CONSTRUIRE_N2B,
  ...CONSTRUIRE_KIT,
  bayokatta: [
    [
      "J'aurais dû lui demander son numéro.",
      '番号を聞けばよかった|ばんごうをきけばよかった / 電話番号を聞けばよかった|でんわばんごうをきけばよかった',
    ],
    [
      "Je n'aurais pas dû acheter ce manteau.",
      'このコートを買わなければよかった|このこーとをかわなければよかった / あのコートを買わなければよかった|あのこーとをかわなければよかった',
    ],
    [
      "J'aurais dû commencer le japonais plus tôt.",
      'もっと早く日本語を始めればよかった|もっとはやくにほんごをはじめればよかった / もっと早く日本語を勉強すればよかった|もっとはやくにほんごをべんきょうすればよかった',
    ],
    [
      "J'aurais dû vérifier l'heure du train.",
      '電車の時間を確認すればよかった|でんしゃのじかんをかくにんすればよかった / 電車の時間を調べればよかった|でんしゃのじかんをしらべればよかった',
    ],
    ['Tu aurais dû venir avec nous, dommage.', '一緒に来ればよかったのに|いっしょにくればよかったのに'],
  ],
  tehoshii: [
    ["J'aimerais que tu m'attendes un peu.", 'ちょっと待ってほしい|ちょっとまってほしい / 少し待ってほしい|すこしまってほしい'],
    [
      "J'aimerais que tu ne sois pas en retard demain.",
      '明日は遅れないでほしい|あしたはおくれないでほしい / 明日は遅刻しないでほしい|あしたはちこくしないでほしい',
    ],
    [
      "J'aimerais que mon ami vienne au Japon.",
      '友達に日本に来てほしい|ともだちににほんにきてほしい / 友達に日本へ来てほしい|ともだちににほんへきてほしい',
    ],
    ["J'aimerais que tu m'apprennes cette chanson.", 'この歌を教えてほしい|このうたをおしえてほしい'],
    ["Je ne veux pas que tu t'inquiètes.", '心配しないでほしい|しんぱいしないでほしい'],
  ],
  hazu: [
    ['Le colis devrait arriver demain.', '荷物は明日届くはずだ|にもつはあしたとどくはずだ / 荷物は明日着くはずだ|にもつはあしたつくはずだ'],
    [
      'Il a vécu au Japon, il devrait parler japonais.',
      '日本に住んでいたから、日本語が話せるはずだ|にほんにすんでいたから、にほんごがはなせるはずだ / 日本に住んでいたので、日本語が話せるはずだ|にほんにすんでいたので、にほんごがはなせるはずだ / 日本に住んでいたから、日本語ができるはずだ|にほんにすんでいたから、にほんごができるはずだ',
    ],
    [
      "Impossible qu'il ait oublié.",
      '彼が忘れるはずがない|かれがわすれるはずがない / 忘れるはずがない|わすれるはずがない / 彼が忘れたはずがない|かれがわすれたはずがない',
    ],
    [
      "Le magasin devrait être ouvert aujourd'hui.",
      '今日は店が開いているはずだ|きょうはみせがあいているはずだ / 店は今日開いているはずだ|みせはきょうあいているはずだ',
    ],
    ['Normalement, la réunion est à trois heures.', '会議は三時のはずだ|かいぎはさんじのはずだ'],
  ],
  kamoshirenai: [
    [
      'Il va peut-être pleuvoir cet après-midi.',
      '午後は雨が降るかもしれない|ごごはあめがふるかもしれない / 午後、雨が降るかもしれない|ごご、あめがふるかもしれない',
    ],
    [
      'Je serai peut-être un peu en retard.',
      '少し遅れるかもしれない|すこしおくれるかもしれない / ちょっと遅れるかもしれない|ちょっとおくれるかもしれない',
    ],
    ["C'est peut-être faux.", '間違っているかもしれない|まちがっているかもしれない / それは間違いかもしれない|それはまちがいかもしれない'],
    ['Il ne viendra peut-être pas.', '彼は来ないかもしれない|かれはこないかもしれない / 来ないかもしれない|こないかもしれない'],
    [
      'Ce restaurant est peut-être cher.',
      'このレストランは高いかもしれない|このれすとらんはたかいかもしれない / あのレストランは高いかもしれない|あのれすとらんはたかいかもしれない',
    ],
  ],
  nichigainai: [
    ['Il est sûrement fatigué.', '彼は疲れているに違いない|かれはつかれているにちがいない / 疲れているに違いない|つかれているにちがいない'],
    ["C'est un mensonge, sans aucun doute.", 'それは嘘に違いない|それはうそにちがいない / 嘘に違いない|うそにちがいない'],
    [
      'Elle a sûrement entendu la nouvelle.',
      '彼女はそのニュースを聞いたに違いない|かのじょはそのにゅーすをきいたにちがいない / 彼女はその話を聞いたに違いない|かのじょはそのはなしをきいたにちがいない',
    ],
    [
      'Ce film va forcément avoir du succès.',
      'この映画は人気が出るに違いない|このえいがはにんきがでるにちがいない / この映画はヒットするに違いない|このえいがはひっとするにちがいない',
    ],
    [
      "Il y a sûrement quelqu'un dans la maison.",
      '家に誰かいるに違いない|いえにだれかいるにちがいない / 家の中に誰かいるに違いない|いえのなかにだれかいるにちがいない',
    ],
  ],
  kotonisuru: [
    ["J'ai décidé d'arrêter de fumer.", 'たばこをやめることにした / 禁煙することにした|きんえんすることにした'],
    [
      "J'ai décidé de ne plus boire d'alcool.",
      'もうお酒を飲まないことにした|もうおさけをのまないことにした / お酒をやめることにした|おさけをやめることにした',
    ],
    ['Je me suis fixé de courir tous les matins.', '毎朝走ることにしている|まいあさはしることにしている'],
    [
      "On a décidé d'aller au Japon en avril.",
      '四月に日本へ行くことにした|しがつににほんへいくことにした / 四月に日本に行くことにした|しがつににほんにいくことにした',
    ],
    ['J’ai décidé de ne rien dire.', '何も言わないことにした|なにもいわないことにした'],
  ],
  kotoninaru: [
    ['Je vais être muté à Osaka (ça a été décidé).', '大阪に転勤することになった|おおさかにてんきんすることになった'],
    [
      'Il a été décidé que la réunion aurait lieu vendredi.',
      '会議は金曜日にすることになった|かいぎはきんようびにすることになった / 会議は金曜日にやることになった|かいぎはきんようびにやることになった / 会議は金曜日に開くことになった|かいぎはきんようびにひらくことになった',
    ],
    ['Ici, on est censé enlever ses chaussures.', 'ここでは靴を脱ぐことになっている|ここではくつをぬぐことになっている'],
    ["C'est décidé : on se marie l'an prochain.", '来年結婚することになった|らいねんけっこんすることになった'],
    [
      "En classe, on n'est pas censé utiliser son téléphone.",
      '教室では携帯を使わないことになっている|きょうしつではけいたいをつかわないことになっている / 教室ではスマホを使わないことになっている|きょうしつではすまほをつかわないことになっている / 教室で携帯を使ってはいけないことになっている|きょうしつでけいたいをつかってはいけないことになっている',
    ],
  ],
  tsumori: [
    ["J'ai l'intention de vivre au Japon un jour.", 'いつか日本に住むつもりだ|いつかにほんにすむつもりだ'],
    [
      "Je n'ai pas l'intention de rentrer tôt ce soir.",
      '今夜は早く帰らないつもりだ|こんやははやくかえらないつもりだ / 今夜は早く帰るつもりはない|こんやははやくかえるつもりはない',
    ],
    [
      'Je croyais avoir fermé à clé.',
      '鍵をかけたつもりだった|かぎをかけたつもりだった / ドアに鍵をかけたつもりだった|どあにかぎをかけたつもりだった',
    ],
    ['Il se prend pour un professeur.', '彼は先生のつもりだ|かれはせんせいのつもりだ / 彼は先生のつもりでいる|かれはせんせいのつもりでいる'],
    ['Je compte lui en parler demain.', '明日彼に話すつもりだ|あしたかれにはなすつもりだ / 明日話すつもりだ|あしたはなすつもりだ'],
  ],
  youninaru: [
    ['Je suis devenu capable de lire les kanji.', '漢字が読めるようになった|かんじがよめるようになった'],
    ['Mon fils s’est mis à manger des légumes.', '息子は野菜を食べるようになった|むすこはやさいをたべるようになった'],
    [
      'Je comprends maintenant les films japonais sans sous-titres.',
      '字幕なしで日本の映画が分かるようになった|じまくなしでにほんのえいががわかるようになった / 字幕なしで日本映画が分かるようになった|じまくなしでにほんえいががわかるようになった',
    ],
    [
      "J'ai fini par ne plus boire de café.",
      'コーヒーを飲まなくなった|こーひーをのまなくなった / コーヒーを飲まないようになった|こーひーをのまないようになった',
    ],
    ['Je me suis mis à me lever tôt.', '早く起きるようになった|はやくおきるようになった / 朝早く起きるようになった|あさはやくおきるようになった'],
  ],
  younisuru: [
    ['Je fais en sorte de manger des légumes tous les jours.', '毎日野菜を食べるようにしている|まいにちやさいをたべるようにしている'],
    [
      'Je veille à ne pas me coucher tard.',
      '遅く寝ないようにしている|おそくねないようにしている / 夜更かししないようにしている|よふかししないようにしている',
    ],
    ['Veillez à ne rien oublier (consigne polie).', '忘れ物をしないようにしてください|わすれものをしないようにしてください'],
    ['Je vais faire en sorte de ne pas être en retard.', '遅れないようにする|おくれないようにする / 遅刻しないようにする|ちこくしないようにする'],
    ["J'essaie de parler japonais autant que possible.", 'できるだけ日本語を話すようにしている|できるだけにほんごをはなすようにしている'],
  ],
  'teiku-tekuru': [
    ['Il commence à faire froid.', '寒くなってきた|さむくなってきた'],
    [
      "Le nombre de touristes va continuer d'augmenter.",
      '観光客はこれからも増えていく|かんこうきゃくはこれからもふえていく / 観光客はこれから増えていく|かんこうきゃくはこれからふえていく',
    ],
    ["J'étudie le japonais depuis cinq ans (jusqu'à aujourd'hui).", '五年間日本語を勉強してきた|ごねんかんにほんごをべんきょうしてきた'],
    ['Je vais continuer à vivre ici.', 'これからもここに住んでいく|これからもここにすんでいく'],
    ['Je commence à comprendre.', '分かってきた|わかってきた / だんだん分かってきた|だんだんわかってきた'],
  ],
  tokoro: [
    [
      'Je suis sur le point de sortir.',
      '今から出かけるところだ|いまからでかけるところだ / 出かけるところだ|でかけるところだ / 今出るところだ|いまでるところだ',
    ],
    [
      'Je suis justement en train de préparer le dîner.',
      '今晩ご飯を作っているところだ|いまばんごはんをつくっているところだ / 今夕飯を作っているところだ|いまゆうはんをつくっているところだ',
    ],
    [
      'Je viens tout juste de rentrer.',
      '今帰ってきたところだ|いまかえってきたところだ / 帰ってきたところだ|かえってきたところだ / 今帰ったところだ|いまかえったところだ',
    ],
    [
      'Le film vient juste de commencer.',
      '映画は今始まったところだ|えいがはいまはじまったところだ / 映画が始まったところだ|えいががはじまったところだ',
    ],
    [
      "J'allais justement t'appeler.",
      'ちょうど電話するところだった|ちょうどでんわするところだった / 今電話するところだった|いまでんわするところだった',
    ],
  ],
  mama: [
    [
      'Je me suis endormi la télé allumée.',
      'テレビをつけたまま寝てしまった|てれびをつけたままねてしまった / テレビをつけたまま寝た|てれびをつけたままねた',
    ],
    [
      'Il est sorti en laissant la fenêtre ouverte.',
      '窓を開けたまま出かけた|まどをあけたままでかけた / 窓を開けたまま出かけてしまった|まどをあけたままでかけてしまった',
    ],
    ['Laisse ça tel quel.', 'そのままにしておいて / そのままにしておいてください'],
    [
      'Je suis entré dans la maison avec mes chaussures.',
      '靴を履いたまま家に入った|くつをはいたままいえにはいった / 靴のまま家に入った|くつのままいえにはいった',
    ],
    ["Elle n'a pas changé depuis le lycée.", '彼女は高校の時のままだ|かのじょはこうこうのときのままだ'],
  ],
  teoku: [
    [
      "Je vais réserver l'hôtel à l'avance.",
      'ホテルを予約しておく|ほてるをよやくしておく / 前もってホテルを予約しておく|まえもってほてるをよやくしておく',
    ],
    [
      'Achète des boissons avant la fête.',
      'パーティーの前に飲み物を買っておいて|ぱーてぃーのまえにのみものをかっておいて / パーティーの前に飲み物を買っておいてください|ぱーてぃーのまえにのみものをかっておいてください',
    ],
    ['Laisse la fenêtre ouverte.', '窓を開けておいて|まどをあけておいて / 窓を開けておいてください|まどをあけておいてください'],
    ["J'avais lu les documents avant la réunion.", '会議の前に資料を読んでおいた|かいぎのまえにしりょうをよんでおいた'],
    ['Je vais noter son adresse.', '住所をメモしておく|じゅうしょをめもしておく / 住所を書いておく|じゅうしょをかいておく'],
  ],
  temiru: [
    ["J'aimerais goûter les sushis de cette boutique.", 'この店の寿司を食べてみたい|このみせのすしをたべてみたい'],
    ["J'ai essayé d'écrire une lettre en japonais.", '日本語で手紙を書いてみた|にほんごでてがみをかいてみた'],
    ['Et si tu lui demandais ?', '聞いてみたら|きいてみたら / 彼に聞いてみたら|かれにきいてみたら / 聞いてみたらどう|きいてみたらどう'],
    ['Je vais essayer ce vêtement.', 'この服を着てみる|このふくをきてみる'],
    ["J'ai essayé, mais je n'y suis pas arrivé.", 'やってみたけど、できなかった / やってみたが、できなかった'],
  ],
  kadouka: [
    ["Je ne sais pas s'il viendra.", '彼が来るかどうか分からない|かれがくるかどうかわからない / 来るかどうか分からない|くるかどうかわからない'],
    [
      "Demande-lui si c'est vrai.",
      '本当かどうか聞いてみて|ほんとうかどうかきいてみて / 本当かどうか彼に聞いて|ほんとうかどうかかれにきいて / 本当かどうか聞いて|ほんとうかどうかきいて',
    ],
    [
      'Vérifie si le magasin est ouvert.',
      '店が開いているかどうか確認して|みせがあいているかどうかかくにんして / 店が開いているかどうか調べて|みせがあいているかどうかしらべて',
    ],
    ["Goûte pour voir si c'est bon.", 'おいしいかどうか食べてみて|おいしいかどうかたべてみて'],
    [
      "Je n'ai pas encore décidé si j'y vais.",
      '行くかどうかまだ決めていない|いくかどうかまだきめていない / まだ行くかどうか決めていない|まだいくかどうかきめていない',
    ],
  ],
  wakedewanai: [
    [
      "Ce n'est pas que je n'aime pas les légumes.",
      '野菜が嫌いなわけではない|やさいがきらいなわけではない / 野菜が嫌いなわけじゃない|やさいがきらいなわけじゃない',
    ],
    [
      "Ce n'est pas parce que c'est cher que c'est bon.",
      '高いからおいしいわけではない|たかいからおいしいわけではない / 高いからといっておいしいわけではない|たかいからといっておいしいわけではない',
    ],
    [
      'Je ne suis pas fâché, hein.',
      '怒っているわけではない|おこっているわけではない / 怒っているわけじゃない|おこっているわけじゃない / 怒ってるわけじゃない|おこってるわけじゃない',
    ],
    [
      'Les Japonais ne parlent pas tous anglais.',
      '日本人がみんな英語を話せるわけではない|にほんじんがみんなえいごをはなせるわけではない / 日本人がみんな英語を話すわけではない|にほんじんがみんなえいごをはなすわけではない',
    ],
    ["Ce n'est pas que je n'ai pas le temps.", '時間がないわけではない|じかんがないわけではない / 時間がないわけじゃない|じかんがないわけじゃない'],
  ],
  wakeganai: [
    [
      "Impossible qu'il ait fait une chose pareille.",
      '彼がそんなことをするわけがない|かれがそんなことをするわけがない / 彼がそんなことをしたわけがない|かれがそんなことをしたわけがない',
    ],
    ['Ça ne peut pas être aussi simple.', 'そんなに簡単なわけがない|そんなにかんたんなわけがない'],
    ['Je ne peux pas le battre, pas question.', '彼に勝てるわけがない|かれにかてるわけがない'],
    [
      'Impossible de comprendre ça en un jour.',
      '一日で分かるわけがない|いちにちでわかるわけがない / 一日で理解できるわけがない|いちにちでりかいできるわけがない',
    ],
    ['Comment pourrais-je oublier ça ?', '忘れるわけがない|わすれるわけがない / そんなこと、忘れるわけがない|そんなこと、わすれるわけがない'],
  ],
  noni: [
    [
      "J'ai bien révisé, et pourtant j'ai raté l'examen.",
      'ちゃんと勉強したのに、試験に落ちた|ちゃんとべんきょうしたのに、しけんにおちた / よく勉強したのに、試験に落ちた|よくべんきょうしたのに、しけんにおちた',
    ],
    [
      "C'est dimanche, et pourtant je travaille.",
      '日曜日なのに働いている|にちようびなのにはたらいている / 日曜日なのに仕事をしている|にちようびなのにしごとをしている / 日曜日なのに仕事だ|にちようびなのにしごとだ',
    ],
    ['Il fait froid alors qu’on est en mai.', '五月なのに寒い|ごがつなのにさむい'],
    ["Je l'ai invité, mais il n'est pas venu.", '誘ったのに来なかった|さそったのにこなかった / 招待したのに来なかった|しょうたいしたのにこなかった'],
    [
      'La météo annonçait la pluie, et pourtant il fait beau.',
      '雨の予報だったのに晴れた|あめのよほうだったのにはれた / 雨の予報だったのに天気がいい|あめのよほうだったのにてんきがいい',
    ],
  ],
  temo: [
    ["Même s'il pleut, j'irai.", '雨が降っても行く|あめがふってもいく'],
    ["Même si c'est cher, je l'achète.", '高くても買う|たかくてもかう'],
    [
      "J'ai beau réviser, je n'arrive pas à retenir les kanji.",
      'いくら勉強しても漢字が覚えられない|いくらべんきょうしてもかんじがおぼえられない / いくら勉強しても漢字を覚えられない|いくらべんきょうしてもかんじをおぼえられない',
    ],
    [
      'Même si tu es occupé, mange correctement.',
      '忙しくてもちゃんと食べて|いそがしくてもちゃんとたべて / 忙しくてもちゃんとご飯を食べて|いそがしくてもちゃんとごはんをたべて',
    ],
    ['Même un enfant comprendrait ça.', '子供でも分かる|こどもでもわかる / 子どもでも分かる|こどもでもわかる'],
  ],
};
