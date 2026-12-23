// 基本 Kihon : les règles simples qu'il connaît en lisant mais qui ne sortent pas encore toutes
// seules à l'oral (forme en て, な ou の devant un nom, に ou で…). Keiko les repère dans ses
// fautes, quelle que soit la structure travaillée ce jour-là, et la rafale de la leçon les fait
// dire dans de vraies phrases courtes jusqu'à ce qu'elles tiennent plusieurs jours de suite.
// Ne jamais retirer ni réordonner une phrase, seulement en ajouter (les ids en dépendent).

import { difference } from './kana';
import type { Kata } from './kata/catalogue';
import type { Reponse } from './kata/juge';
import { enregistrer, type Exercice } from './kata/moteur';
import type { EtatCarte } from './srs';
import { hache } from './srs';
import type { Donnees, Faute } from './stockage';
import { cleJour } from './temps';

export interface Regle {
  id: string;
  /** Ce qu'on voit en grand : 食べて, 静かな町… */
  ja: string;
  nom: string;
  /** La règle, en une ou deux phrases courtes. */
  dit: string;
  /** Faux → juste, le piège type. */
  piege: [string, string];
  /** [français, réponses] : kanji[lecture], {neutre|poli}, « / » entre deux façons de le dire. */
  phrases: [string, string][];
}

export const REGLES: Regle[] = [
  {
    id: 'te',
    ja: '～て / ～た',
    nom: 'La forme en て',
    dit: 'う・つ・る → って, む・ぶ・ぬ → んで, く → いて, ぐ → いで, す → して. Le passé suit pareil : って donne った. Une exception : 行く → 行って.',
    piege: ['飲みて', '飲んで'],
    phrases: [
      ['J’ai bu un café et je suis sorti.', 'コーヒーを飲[の]んで、出[で]かけ{た|ました}'],
      ['J’ai acheté du pain et je suis rentré.', 'パンを買[か]って、帰[かえ]{った|りました}'],
      ['Attends un peu.', 'ちょっと待[ま]って / ちょっと待[ま]ってください / 少[すこ]し待[ま]って'],
      ['J’ai écrit le message et je l’ai envoyé.', 'メッセージを書[か]いて、送[おく]{った|りました}'],
      ['Hier, j’ai parlé avec un ami.', '昨日[きのう]、友達[ともだち]と話[はな]{した|しました}'],
      ['Je suis allé à Kyoto et j’ai pris des photos.', '京都[きょうと]に行[い]って、写真[しゃしん]を撮[と]{った|りました}'],
      ['J’ai nagé et je suis fatigué.', '泳[およ]いで、疲[つか]れ{た|ました}'],
      ['J’ai lu le livre et j’ai dormi.', '本[ほん]を読[よ]んで、寝[ね]{た|ました}'],
    ],
  },
  {
    id: 'nai',
    ja: '～ない',
    nom: 'La forme en ない',
    dit: 'La fin en « u » passe en « a » : 書く → 書かない. う devient わ : 買う → 買わない. Les verbes comme 食べる perdent juste る : 食べない.',
    piege: ['買あない', '買わない'],
    phrases: [
      [
        'Aujourd’hui, je ne bois pas d’alcool.',
        '今日[きょう]{は|}お酒[さけ]を飲[の]{まない|みません} / 今日[きょう]{は|}お酒[さけ]は飲[の]{まない|みません}',
      ],
      ['Je n’achète rien.', '何[なに]も買[か]{わない|いません}'],
      ['Je n’ai pas compris.', 'わから{なかった|ない|なかったです|ないです} / わかりません{|でした}'],
      ['Je ne suis pas allé à l’école.', '学校[がっこう]に行[い]{かなかった|きませんでした}'],
      ['Ne parle pas en français.', 'フランス語[ご]で話[はな]さないで{|ください}'],
      [
        'Je dois rentrer.',
        '帰[かえ]らなければ{ならない|なりません|いけない|いけません} / 帰[かえ]らないと{|いけない|いけません} / 帰[かえ]らなきゃ{|いけない}',
      ],
      ['Je ne joue pas aux jeux vidéo ce soir.', '今夜[こんや]{は|}ゲームを{しない|しません} / 今晩[こんばん]{は|}ゲームを{しない|しません}'],
      ['Il n’est pas venu.', '{彼[かれ]は|}来[こ]なかった / {彼[かれ]は|}来[き]ませんでした'],
    ],
  },
  {
    id: 'neutre',
    ja: '行くと思う',
    nom: 'La forme neutre au milieu',
    dit: 'Au milieu d’une phrase (devant と思う, つもり, 前に, とき…), le verbe reste neutre : 行く, 行った, 行かない. です et ます ne vont qu’à la toute fin.',
    piege: ['行きますと思います', '行くと思います'],
    phrases: [
      ['Je pense qu’il va venir.', '{彼[かれ]は|彼[かれ]が|}来[く]ると思[おも]{う|います}'],
      ['Je pense qu’il est déjà rentré.', '{彼[かれ]は|}もう帰[かえ]ったと思[おも]{う|います}'],
      ['Avant de dormir, je lis un livre.', '寝[ね]る前[まえ]に本[ほん]を読[よ]{む|みます}'],
      ['J’ai l’intention d’aller au Japon.', '日本[にほん]に行[い]くつもり{だ|です|}'],
      ['Il a dit qu’il ne mangeait pas.', '{彼[かれ]は|}食[た]べないと言[い]{った|いました|っていた|っていました}'],
      ['Quand j’ai le temps, je joue à des jeux.', '時間[じかん]があるとき{は|に|}ゲームを{する|します}'],
      ['J’aime regarder des films.', '映画[えいが]を見[み]るのが好[す]き{だ|です|}'],
      [
        'Je peux lire le japonais, mais parler est difficile.',
        '日本語[にほんご]は読[よ]めるけど、話[はな]すのは難[むずか]しい{|です} / 日本語[にほんご]を読[よ]めるけど、話[はな]すのは難[むずか]しい{|です}',
      ],
    ],
  },
  {
    id: 'na',
    ja: '静かな町',
    nom: 'Le な des adjectifs',
    dit: 'Les adjectifs comme 静か, 好き, 大切, 便利 prennent な devant un nom, はず, のに ou ので. Les adjectifs en い ne prennent rien.',
    piege: ['静か町', '静かな町'],
    phrases: [
      ['C’est une ville calme.', '静[しず]かな町[まち]{だ|です|}'],
      [
        'Quel est ton jeu préféré ?',
        '好[す]きなゲームは何[なん]ですか / 好[す]きなゲームは何[なに] / 一番[いちばん]好[す]きなゲームは何[なん]ですか',
      ],
      ['C’est une appli pratique.', '便利[べんり]なアプリ{だ|です|}'],
      ['C’est quelqu’un d’important.', '大切[たいせつ]な人[ひと]{だ|です|} / 大事[だいじ]な人[ひと]{だ|です|}'],
      ['Comme c’est calme, je peux travailler.', '静[しず]かなので、仕事[しごと]が{できる|できます}'],
      ['J’ai mangé un plat bizarre.', '変[へん]な料理[りょうり]を食[た]べ{た|ました}'],
      ['C’est quelqu’un de gentil.', '親切[しんせつ]な人[ひと]{だ|です|} / 優[やさ]しい人[ひと]{だ|です|}'],
      ['Je cherche un travail simple.', '簡単[かんたん]な仕事[しごと]を探[さが]して{いる|います|る|ます}'],
    ],
  },
  {
    id: 'no',
    ja: '友達の車',
    nom: 'Le の entre deux noms',
    dit: 'Entre deux noms, の : 友達の車. Le mot qui précise vient toujours avant, à l’inverse du français.',
    piege: ['車の友達', '友達の車'],
    phrases: [
      ['C’est la voiture d’un ami.', '友達[ともだち]の車[くるま]{だ|です|}'],
      ['C’est un professeur de japonais.', '日本語[にほんご]の先生[せんせい]{だ|です|}'],
      ['Je suis allé chez un ami.', '友達[ともだち]の家[いえ]に行[い]{った|きました} / 友達[ともだち]のうちに行[い]{った|きました}'],
      ['Devant la gare, il y a un konbini.', '駅[えき]の前[まえ]にコンビニが{ある|あります}'],
      ['Le train de demain matin est à huit heures.', '明日[あした]の朝[あさ]の電車[でんしゃ]は八時[はちじ]{だ|です|}'],
      [
        'Après le travail, je suis fatigué.',
        '仕事[しごと]の後[あと]は疲[つか]れて{いる|います|る|ます} / 仕事[しごと]の後[あと]で疲[つか]れて{いる|います|る|ます}',
      ],
      ['C’est une entreprise française.', 'フランスの会社[かいしゃ]{だ|です|}'],
      ['J’ai perdu la clé de la maison.', '家[いえ]の鍵[かぎ]をなくし{た|ました} / 家[いえ]の鍵[かぎ]を失[な]くし{た|ました}'],
    ],
  },
  {
    id: 'da',
    ja: '学生だと思う',
    nom: 'Le だ devant と, から, けど',
    dit: 'Après un nom ou un adjectif comme 静か, il faut だ devant と思う, と言う, から, けど. Après un adjectif en い, jamais de だ : 高いと思う.',
    piege: ['便利と思う', '便利だと思う'],
    phrases: [
      ['Je pense que c’est pratique.', '便利[べんり]だと思[おも]{う|います}'],
      ['Je pense que c’est cher.', '高[たか]いと思[おも]{う|います}'],
      ['Je pense qu’il est étudiant.', '{彼[かれ]は|}学生[がくせい]だと思[おも]{う|います}'],
      ['C’est difficile, mais c’est amusant.', '難[むずか]しいけど{、|}楽[たの]しい{|です} / 難[むずか]しいけど{、|}面白[おもしろ]い{|です}'],
      [
        'Comme demain c’est jour de repos, je sors.',
        '明日[あした]は休[やす]みだから{、|}出[で]かけ{る|ます} / 明日[あした]は休[やす]みですから{、|}出[で]かけます',
      ],
      ['Je pense que c’est intéressant.', '面白[おもしろ]いと思[おも]{う|います}'],
      ['J’aime bien, mais c’est cher.', '好[す]きだけど{、|}高[たか]い{|です} / 好[す]きですけど{、|}高[たか]いです'],
      ['Il a dit que c’était un mensonge.', '{彼[かれ]は|}嘘[うそ]だと言[い]{った|いました|っていた|っていました}'],
    ],
  },
  {
    id: 'iadj',
    ja: '高かった / 高くない',
    nom: 'Les adjectifs en い',
    dit: 'C’est l’adjectif qui se conjugue : 高い → 高くない, 高かった, 高くなかった. Une exception : いい → よかった, よくない.',
    piege: ['高いでした', '高かったです'],
    phrases: [
      ['C’était amusant.', '楽[たの]しかった{|です} / 面白[おもしろ]かった{|です}'],
      ['Ce n’était pas cher.', '高[たか]くなかった{|です} / 高[たか]くありませんでした'],
      ['C’était bien.', 'よかった{|です}'],
      ['Hier, il faisait froid.', '昨日[きのう]は寒[さむ]かった{|です}'],
      ['Ce n’est pas bon (à manger).', 'おいしくない{|です} / 美味[おい]しくない{|です} / おいしくありません'],
      ['La semaine dernière, j’étais occupé.', '先週[せんしゅう]は忙[いそが]しかった{|です}'],
      ['Le film n’était pas intéressant.', '映画[えいが]は面白[おもしろ]くなかった{|です}'],
      ['C’est bon marché et délicieux.', '安[やす]くて{、|}おいしい{|です} / 安[やす]くて{、|}美味[おい]しい{|です}'],
    ],
  },
  {
    id: 'nomadj',
    ja: '静かだった / 学生じゃない',
    nom: 'Passé et négation avec だ',
    dit: 'Avec un nom ou un adjectif comme 静か, c’est だ qui change : だった, じゃない, じゃなかった. Jamais くない ni かった.',
    piege: ['静かくない', '静かじゃない'],
    phrases: [
      ['Ce n’est pas facile.', '簡単[かんたん]{じゃ|では}ない{|です} / 簡単[かんたん]{じゃ|では}ありません'],
      ['Je ne suis pas étudiant.', '{私[わたし]は|僕[ぼく]は|}学生[がくせい]{じゃ|では}ない{|です} / 学生[がくせい]{じゃ|では}ありません'],
      ['La ville était calme.', '町[まち]は静[しず]か{だった|でした} / 街[まち]は静[しず]か{だった|でした}'],
      ['Hier, c’était un jour de repos.', '昨日[きのう]は休[やす]み{だった|でした}'],
      ['Ce n’était pas un problème.', '問題[もんだい]{じゃ|では}なかった{|です} / 問題[もんだい]{じゃ|では}ありませんでした'],
      ['Avant, je n’aimais pas ça.', '前[まえ]は好[す]き{じゃ|では}なかった{|です} / 昔[むかし]は好[す]き{じゃ|では}なかった{|です}'],
      ['C’était pratique.', '便利[べんり]{だった|でした}'],
      [
        'Ce n’est pas mon sac.',
        '{私[わたし]|僕[ぼく]|俺[おれ]}のかばん{じゃ|では}ない{|です} / {私[わたし]|僕[ぼく]|俺[おれ]}の{カバン|バッグ|バッグ}{じゃ|では}ありません',
      ],
    ],
  },
  {
    id: 'ga',
    ja: '～が好き',
    nom: 'が avec 好き, わかる, できる, ほしい',
    dit: 'Ce qu’on aime, comprend, sait faire, veut ou possède prend が, pas を : 日本語がわかる, 車がほしい, 時間がある.',
    piege: ['猫を好き', '猫が好き'],
    phrases: [
      ['J’aime les chats.', '{私[わたし]は|僕[ぼく]は|}猫[ねこ]が好[す]き{だ|です|}'],
      ['Je comprends le japonais.', '日本語[にほんご]がわか{る|ります}'],
      ['Je veux un nouvel ordinateur.', '新[あたら]しいパソコンが欲[ほ]しい{|です}'],
      ['Je n’ai pas le temps.', '時間[じかん]が{ない|ないです|ありません}'],
      ['Il est bon en cuisine.', '彼[かれ]は料理[りょうり]が上手[じょうず]{だ|です|} / 料理[りょうり]が上手[じょうず]{だ|です|}'],
      ['Je sais conduire.', '運転[うんてん]が{できる|できます}'],
      ['J’ai besoin d’argent.', 'お金[かね]が必要[ひつよう]{だ|です|} / お金[かね]がいる / お金[かね]が要[い]{る|ります}'],
      ['Je déteste le matin.', '朝[あさ]が嫌[きら]い{だ|です|} / 朝[あさ]が大嫌[だいきら]い{だ|です|}'],
    ],
  },
  {
    id: 'nide',
    ja: 'に / で',
    nom: 'に ou で pour le lieu',
    dit: 'で : là où on fait quelque chose. に : là où on est, là où on va, là où on habite. 家で食べる, mais 家にいる.',
    piege: ['家に食べる', '家で食べる'],
    phrases: [
      ['Je mange à la maison.', '家[いえ]で食[た]べ{る|ます} / うちで食[た]べ{る|ます}'],
      ['Je suis à la maison.', '家[いえ]に{いる|います} / うちに{いる|います}'],
      ['Je travaille dans une entreprise.', '会社[かいしゃ]で働[はたら]いて{いる|います|る|ます} / 会社[かいしゃ]で働[はたら]{く|きます}'],
      ['J’habite en France.', 'フランスに住[す]んで{いる|います|る|ます}'],
      ['J’ai rencontré un ami à la gare.', '駅[えき]で友達[ともだち]に会[あ]{った|いました} / 駅[えき]で友達[ともだち]と会[あ]{った|いました}'],
      [
        'Le livre est sur la table.',
        '本[ほん]は{テーブル|机[つくえ]}の上[うえ]に{ある|あります} / 本[ほん]が{テーブル|机[つくえ]}の上[うえ]に{ある|あります}',
      ],
      ['J’ai lu dans le train.', '電車[でんしゃ]で{本[ほん]を|}読[よ]{んだ|みました} / 電車[でんしゃ]の中[なか]で{本[ほん]を|}読[よ]{んだ|みました}'],
      ['J’étudie au café.', 'カフェで勉強[べんきょう]{する|します|している|しています}'],
    ],
  },
  {
    id: 'ni',
    ja: '友達に会う',
    nom: 'Les verbes qui veulent に',
    dit: '会う, 乗る, なる, 聞く (demander), 答える, 入る prennent に, même quand le français ne met rien : 電車に乗る, 友達に会う.',
    piege: ['電車を乗る', '電車に乗る'],
    phrases: [
      ['Je prends le train.', '電車[でんしゃ]に乗[の]{る|ります}'],
      [
        'J’ai vu un ami hier (je l’ai rencontré).',
        '昨日[きのう]{、|}友達[ともだち]に会[あ]{った|いました} / 昨日[きのう]{、|}友達[ともだち]と会[あ]{った|いました}',
      ],
      ['J’ai demandé au professeur.', '先生[せんせい]に聞[き]{いた|きました}'],
      ['Je veux devenir ingénieur.', 'エンジニアになりたい{|です}'],
      ['Je suis entré dans le magasin.', '店[みせ]に入[はい]{った|りました} / お店[みせ]に入[はい]{った|りました}'],
      ['J’ai répondu à la question.', '質問[しつもん]に答[こた]え{た|ました}'],
      ['J’ai téléphoné à ma mère.', '母[はは]に電話[でんわ]{した|しました} / お母[かあ]さんに電話[でんわ]{した|しました}'],
      ['Je me suis habitué au travail.', '仕事[しごと]に慣[な]れ{た|ました}'],
    ],
  },
  {
    id: 'relative',
    ja: '昨日買った本',
    nom: '« Que », « qui » : rien entre les deux',
    dit: 'Le verbe se colle devant le nom, à la forme neutre, sans の et sans rien : 昨日買った本 (le livre que j’ai acheté hier).',
    piege: ['買ったの本', '買った本'],
    phrases: [
      ['C’est le livre que j’ai acheté hier.', '{これは|}昨日[きのう]買[か]った本[ほん]{だ|です|}'],
      ['C’est un ami qui habite au Japon.', '日本[にほん]に住[す]んで{いる|る}友達[ともだち]{だ|です|}'],
      ['Le jeu auquel je joue maintenant est difficile.', '今[いま]{やって|して}{いる|る}ゲームは難[むずか]しい{|です}'],
      ['La personne qui est là-bas, c’est qui ?', 'あそこにいる人[ひと]は{誰[だれ]|誰[だれ]ですか}'],
      ['Le plat que tu as fait était délicieux.', '{君[きみ]が|あなたが|}作[つく]った料理[りょうり]は{おいしかった|美味[おい]しかった}{|です}'],
      ['Il n’y a pas de mot que je ne comprends pas.', 'わからない言葉[ことば]は{ない|ありません} / 分[わ]からない言葉[ことば]は{ない|ありません}'],
      ['J’ai oublié le nom du film que j’ai vu.', '見[み]た映画[えいが]の名前[なまえ]を忘[わす]れ{た|ました}'],
      [
        'C’est quelqu’un qui parle beaucoup.',
        'よく話[はな]す人[ひと]{だ|です|} / よく喋[しゃべ]る人[ひと]{だ|です|} / たくさん話[はな]す人[ひと]{だ|です|}',
      ],
    ],
  },
  {
    id: 'pot',
    ja: '話せる',
    nom: 'Pouvoir : 話せる, 食べられる',
    dit: 'La fin en « u » passe en « eru » : 話す → 話せる. Les verbes comme 食べる : 食べられる. する → できる, 来る → 来られる.',
    piege: ['話すできる', '話せる'],
    phrases: [
      [
        'Je peux parler un peu japonais.',
        '日本語[にほんご]{が|を}少[すこ]し話[はな]せ{る|ます} / 少[すこ]し日本語[にほんご]{が|を}話[はな]せ{る|ます}',
      ],
      ['Je peux lire les kanji.', '漢字[かんじ]{が|を}読[よ]め{る|ます}'],
      ['Demain, je ne peux pas venir.', '明日[あした]は来[こ]{られない|られません|れない|れません} / 明日[あした]は行[い]け{ない|ません}'],
      [
        'Hier, je n’ai pas pu dormir.',
        '昨日[きのう]{は|}寝[ね]られ{なかった|ませんでした} / 昨日[きのう]{は|}眠[ねむ]れ{なかった|ませんでした} / 昨日[きのう]{は|}寝[ね]れなかった',
      ],
      ['Je peux manger du nattō.', '納豆[なっとう]{が|を}食[た]べ{られる|られます|れる|れます}'],
      ['Tu peux attendre un peu ?', '{ちょっと|少[すこ]し}待[ま]て{る|ます|ますか}'],
      ['Je n’arrive pas à le dire bien.', 'うまく言[い]え{ない|ません|ないです}'],
      ['On peut l’acheter au konbini.', 'コンビニで買[か]え{る|ます}'],
    ],
  },
  {
    id: 'ba',
    ja: '行けば',
    nom: 'La forme en ば',
    dit: 'La fin en « u » passe en « eba » : 行く → 行けば, 食べる → 食べれば. Adjectif en い : 高い → 高ければ. Négation : 行かなければ.',
    piege: ['安いば', '安ければ'],
    phrases: [
      ['Si c’est bon marché, je l’achète.', '安[やす]ければ買[か]{う|います}'],
      ['Si on se dépêche, on arrive à temps.', '急[いそ]げば間[ま]に合[あ]{う|います}'],
      ['Si j’ai le temps, j’y vais.', '時間[じかん]があれば行[い]{く|きます}'],
      ['Si tu ne comprends pas, demande.', 'わからなければ聞[き]いて{|ください} / 分[わ]からなければ聞[き]いて{|ください}'],
      ['Qu’est-ce que je dois faire ?', 'どうすればいい{|ですか}'],
      ['Si on lit tous les jours, on comprend.', '毎日[まいにち]読[よ]めばわか{る|ります}'],
      ['Si tu prends des médicaments, ça va guérir.', '薬[くすり]を飲[の]めば治[なお]{る|ります}'],
      ['Où faut-il aller ?', 'どこに行[い]けばいい{|ですか} / どこへ行[い]けばいい{|ですか}'],
    ],
  },
  {
    id: 'naru',
    ja: '高くなる / 静かになる',
    nom: 'Devenir : く ou に devant なる',
    dit: 'Adjectif en い : 高い → 高くなる. Nom ou adjectif comme 静か : に, 静かになる, 学生になる. Pareil devant les autres verbes : 早く起きる, 静かに話す.',
    piege: ['寒いになる', '寒くなる'],
    phrases: [
      ['Il a commencé à faire froid.', '寒[さむ]くな{った|りました|ってきた|ってきました}'],
      ['Mon japonais est devenu meilleur.', '日本語[にほんご]が上手[じょうず]にな{った|りました} / 日本語[にほんご]がうまくな{った|りました}'],
      ['Parle plus lentement, je veux dire : doucement, sans bruit.', '静[しず]かに話[はな]して{|ください}'],
      ['Je me suis levé tôt.', '早[はや]く起[お]き{た|ました}'],
      ['C’est devenu facile.', '簡単[かんたん]にな{った|りました}'],
      ['Je suis devenu occupé.', '忙[いそが]しくな{った|りました}'],
      ['C’est devenu un problème.', '問題[もんだい]にな{った|りました}'],
      ['C’est devenu amusant.', '楽[たの]しくな{った|りました} / 面白[おもしろ]くな{った|りました}'],
    ],
  },
  {
    id: 'teiru',
    ja: '～ている',
    nom: 'L’état en cours : ている',
    dit: 'Ce qui dure ou reste vrai prend ている : 住んでいる, 知っている, 結婚している. Le français met un simple présent, pas le japonais.',
    piege: ['東京に住む (j’habite)', '東京に住んでいる'],
    phrases: [
      ['Je connais cette personne.', '{その|この|あの}人[ひと]を知[し]って{いる|います|る|ます}'],
      ['Il est marié.', '{彼[かれ]は|}結婚[けっこん]して{いる|います|る|ます}'],
      ['En ce moment, je mange.', '今[いま]{、|}食[た]べて{いる|います|る|ます} / 今[いま]{、|}ご飯[はん]を食[た]べて{いる|います|る|ます}'],
      ['J’étudie le japonais tous les jours.', '毎日[まいにち]日本語[にほんご]を勉強[べんきょう]して{いる|います|る|ます}'],
      ['Il porte des lunettes.', '{彼[かれ]は|}眼鏡[めがね]をかけて{いる|います|る|ます}'],
      ['La porte est ouverte.', 'ドアが開[あ]いて{いる|います|る|ます}'],
      ['Où est-ce que tu travailles maintenant ?', '今[いま]{、|}どこで働[はたら]いて{いる|いますか|いるの|るの|ますか}'],
      ['Je n’ai pas encore mangé.', 'まだ食[た]べて{いない|いません|ない|ません}'],
    ],
  },
  {
    id: 'donner',
    ja: 'くれる / もらう',
    nom: 'Donner et recevoir',
    dit: 'あげる : je donne. くれる : on me donne. もらう : je reçois, et celui qui donne prend に. Pareil pour un service : 教えてくれた.',
    piege: ['友達が私にあげた', '友達がくれた'],
    phrases: [
      ['Un ami m’a donné ça.', '友達[ともだち]が{これを|}くれ{た|ました} / 友達[ともだち]に{これを|}もら{った|いました}'],
      ['J’ai donné un livre à un ami.', '友達[ともだち]に本[ほん]をあげ{た|ました}'],
      ['J’ai reçu un cadeau de ma mère.', '{母[はは]|お母[かあ]さん}{に|から}プレゼントをもら{った|いました}'],
      [
        'Le professeur m’a expliqué (il m’a appris).',
        '先生[せんせい]が教[おし]えてくれ{た|ました} / 先生[せんせい]に教[おし]えてもら{った|いました}',
      ],
      ['Tu peux m’aider ?', '手伝[てつだ]ってくれ{る|ます|ますか|ない} / 手伝[てつだ]ってもらえ{る|ます|ますか}'],
      [
        'J’ai prêté de l’argent à un ami (pour lui).',
        '友達[ともだち]にお金[かね]を貸[か]してあげ{た|ました} / 友達[ともだち]にお金[かね]を貸[か]{した|しました}',
      ],
      ['Un ami m’a attendu.', '友達[ともだち]が待[ま]ってくれ{た|ました} / 友達[ともだち]が待[ま]っていてくれ{た|ました}'],
      ['Je me suis fait corriger par le professeur.', '先生[せんせい]に直[なお]してもら{った|いました}'],
    ],
  },
  {
    id: 'temps',
    ja: '三時に / 明日',
    nom: 'に avec le temps',
    dit: 'Une heure, une date, un jour de la semaine prennent に : 三時に, 土曜日に. Ce qui dépend d’aujourd’hui ne prend rien : 明日, 今週, 去年, 毎日.',
    piege: ['明日に行く', '明日行く'],
    phrases: [
      ['Je me lève à sept heures.', '七時[しちじ]に起[お]き{る|ます}'],
      ['J’ai cours samedi.', '土曜日[どようび]に{授業[じゅぎょう]|レッスン}が{ある|あります}'],
      ['Demain, je vais à Paris.', '明日[あした]{、|は|}パリ{に|へ}行[い]{く|きます}'],
      ['L’année dernière, je suis allé au Japon.', '去年[きょねん]{、|は|}日本[にほん]{に|へ}行[い]{った|きました}'],
      ['Le film commence à neuf heures.', '映画[えいが]は九時[くじ]に始[はじ]ま{る|ります} / 映画[えいが]が九時[くじ]に始[はじ]ま{る|ります}'],
      [
        'Cette semaine, je ne travaille pas.',
        '今週[こんしゅう]{、|は|}働[はたら]{かない|きません} / 今週[こんしゅう]{、|は|}仕事[しごと]を{しない|しません} / 今週[こんしゅう]は仕事[しごと]が{ない|ありません}',
      ],
      ['Je joue avec mes amis tous les week-ends.', '毎週末[まいしゅうまつ]{、|}友達[ともだち]と遊[あそ]{ぶ|びます|んでいる|んでいます}'],
      ['On se voit lundi.', '月曜日[げつようび]に会[あ]{おう|いましょう|う|います}'],
    ],
  },
  {
    id: 'niqui',
    ja: '友達に～てほしい',
    nom: 'に pour celui qui le fera',
    dit: 'Avec ～てほしい, ～てもらう, 頼む, celui qui doit agir prend に, jamais は ni が : 友達に来てほしい (je voudrais que mon ami vienne).',
    piege: ['友達は来てほしい', '友達に来てほしい'],
    phrases: [
      ['Je voudrais que mon ami vienne.', '友達[ともだち]に来[き]てほしい{|です} / 友達[ともだち]に来[き]て欲[ほ]しい{|です}'],
      [
        'Je voudrais que mon frère fasse le ménage.',
        '{弟[おとうと]|兄[あに]}に掃除[そうじ]してほしい{|です} / {弟[おとうと]|兄[あに]}に掃除[そうじ]をしてほしい{|です}',
      ],
      ['Je me suis fait aider par un ami.', '友達[ともだち]に手伝[てつだ]ってもら{った|いました}'],
      ['Je voudrais que le professeur parle lentement.', '先生[せんせい]にゆっくり話[はな]してほしい{|です}'],
      ['J’ai demandé à un ami (un service).', '友達[ともだち]に頼[たの]{んだ|みました} / 友達[ともだち]にお願[ねが]い{した|しました}'],
      [
        'Je ne veux pas que ma mère s’inquiète.',
        '{母[はは]|お母[かあ]さん}に心配[しんぱい]しないでほしい{|です} / {母[はは]|お母[かあ]さん}に心配[しんぱい]してほしくない{|です}',
      ],
      ['Je me suis fait enseigner le japonais par un ami.', '友達[ともだち]に日本語[にほんご]を教[おし]えてもら{った|いました}'],
      [
        'Je voudrais que tout le monde lise ce livre.',
        'みんなにこの本[ほん]を読[よ]んでほしい{|です} / この本[ほん]をみんなに読[よ]んでほしい{|です}',
      ],
    ],
  },
];

export const REGLE = new Map(REGLES.map((r) => [r.id, r]));

/** « 食[た]べ{た|ました} » → toutes les réponses, écrites et lues. */
export function deplier(s: string): Reponse[] {
  const formes = (t: string): string[] => {
    const m = /\{([^{}]*)\}/.exec(t);
    if (!m) return [t];
    return m[1].split('|').flatMap((x) => formes(t.slice(0, m.index) + x + t.slice(m.index + m[0].length)));
  };
  const vues = new Map<string, Reponse>();
  for (const f of s.split(' / ').flatMap(formes)) {
    const ja = f.replace(/\[[^\]]*\]/g, '').trim();
    if (!vues.has(ja)) vues.set(ja, { ja, kana: f.replace(/[一-鿿々]+\[([^\]]*)\]/g, '$1').trim() });
  }
  return [...vues.values()];
}

const pseudoKata = (r: Regle): Kata => ({
  id: 'kihon',
  ja: r.ja,
  famille: 'nuancer',
  sens: r.nom,
  jointures: [r.dit],
  exemple: ['', ''],
  cherche: [],
  p1: [],
  p2: [],
  etiquette: `基本 ${r.nom}`,
});

export const EXERCICES_KIHON: Exercice[] = REGLES.flatMap((r) => {
  const kata = pseudoKata(r);
  return r.phrases.map(([fr, ja], i) => ({ id: `kihon.${r.id}.${i}`, kata, palier: 3 as const, fr, reponses: deplier(ja) }));
});
enregistrer(EXERCICES_KIHON);

/** La règle d'une phrase de la rafale (« kihon.te.3 »), ou null. */
export const regleDeLExercice = (ex: string): string | null => {
  const [k, id] = ex.split('.');
  return k === 'kihon' && REGLE.has(id) ? id : null;
};

// ——— D'une faute à sa règle ———

/** Sans ponctuation ni espaces ; les katakana restent, ils disent où commence un nom. */
const propre = (s: string) => s.normalize('NFKC').replace(/[^\p{L}\p{N}ー々]/gu, '');

const NEUTRE_AVANT = '(?:と思|とおも|つもり|はず|かもしれ|前に|まえに|とき|時|こと|らしい|の[がはを])';
const VERBES_NI = /^(?:会|あ[いうわえっ]|乗|の[らりるっ]|な[りるっ]|聞|答|こたえ|入|はい|電話|慣|なれ)/;
const VEULENT_GA =
  /^(?:大?好き|すき|大?嫌い|きらい|上手|じょうず|下手|へた|苦手|にがて|得意|とくい|わか|分か|欲し|ほし|でき|出来|必要|ひつよう|あ[るり]|な[いか])/;

/** Un ば qui n'existe pas : 出てば, 呼ばよかった, 食べば pour 食べれば. */
const mauvaisBa = (d: string, c: string) => {
  if (/[てでうくすむぬぶぐるつ]ば(?!か|ん|ら)|[一-鿿]ば(?:よ|良|いい|$)/.test(d) || /ればなけれ/.test(d)) return true;
  const m = /([一-鿿])([べめけえせげてね])ば/.exec(d);
  return !!m && new RegExp(`${m[1]}${m[2]}(?:れば|なければ)`).test(c);
};

/** Ce que l'IA écrit en français quand elle nomme la règle elle-même. */
const DITS: [RegExp, string][] = [
  [/relative/i, 'relative'],
  [/potentiel/i, 'pot'],
  [/forme (?:en )?(?:て|te\b|た|ta\b)/i, 'te'],
  [/forme (?:en )?(?:ない|nai\b)/i, 'nai'],
  [/forme (?:en )?(?:ば|ba\b)|conditionnel/i, 'ba'],
  [/forme (?:neutre|du dictionnaire|simple|plate)/i, 'neutre'],
  [/adjectifs? en な|(?:manque|ajoute|il faut) (?:un |le )?な/i, 'na'],
];

/**
 * La règle de base derrière une faute, quand la différence entre ce qu'il a dit et la bonne
 * phrase la désigne sans ambiguïté. Sinon null : mieux vaut ne rien dire que se tromper de règle.
 */
export function regleDeLaFaute(f: Pick<Faute, 'ex' | 'donne' | 'correction' | 'explication' | 'categorie'>): string | null {
  const directe = regleDeLExercice(f.ex);
  if (directe) return directe;
  // Au jardin, le monde a déjà nommé la règle.
  if (f.ex.startsWith('jardin:') && REGLES.some((r) => r.id === f.categorie)) return f.categorie!;
  const c = propre(f.correction);
  const d = propre(f.donne);
  if (!c || !d || c === d) return null;
  const ms = difference(c, d);
  const pareil = ms.filter((m) => m.etat === 'pareil').reduce((n, m) => n + m.texte.length, 0);
  // Une phrase refaite de fond en comble : la règle ne se lit pas dans l'écart.
  if (pareil * 3 >= c.length) {
    if (
      new RegExp(`(?:ます|です|ました|でした|ません)${NEUTRE_AVANT}`).test(d) &&
      !new RegExp(`(?:ます|です|ました|でした|ません)${NEUTRE_AVANT}`).test(c)
    )
      return 'neutre';
    if (/[てで]ください/.test(c) && /ください/.test(d) && !/[てで]ください/.test(d)) return 'te';
    if (/ば/.test(c) && mauvaisBa(d, c)) return 'ba';
    if (/はずなのに/.test(c) && /はず(?!な)/.test(d)) return 'na';
    if (/いでした|いだった/.test(d) && /かった/.test(c)) return 'iadj';
    if (/い(?:じゃ|では)な/.test(d) && /くな/.test(c)) return 'iadj';
    // 簡単くない, 静かかった : le même mot, conjugué comme un adjectif en い.
    const mot = /([^はがをにでもと]{1,4})(?:じゃな|ではな|だった|でした)/.exec(c)?.[1];
    if (mot && (d.includes(`${mot}くな`) || d.includes(`${mot}かった`))) return 'nomadj';
    if (/いにな/.test(d) && /くな/.test(c)) return 'naru';
    for (let i = 0; i < ms.length && pareil * 2 >= c.length; i++) {
      const m = ms[i];
      if (m.etat === 'pareil') continue;
      const autre = ms[i + 1] && ms[i + 1].etat !== 'pareil' ? ms[i + 1] : null;
      const manque = m.etat === 'manque' ? m.texte : (autre?.texte ?? '');
      const trop = m.etat === 'enTrop' ? m.texte : (autre?.texte ?? '');
      const avant = ms
        .slice(0, i)
        .filter((x) => x.etat === 'pareil')
        .map((x) => x.texte)
        .join('');
      const apres = ms
        .slice(i + (autre ? 2 : 1))
        .filter((x) => x.etat !== 'enTrop')
        .map((x) => x.texte)
        .join('');
      if (autre) i++;
      if (trop === 'の' && !manque && /[たるいぬむぶくぐすつう]$/.test(avant) && /^[一-鿿ァ-ヶ]/.test(apres)) return 'relative';
      if (manque === 'な' && (!trop || trop === 'の' || trop === 'だ') && /^(?:[一-鿿ァ-ヶ]|はず|の[にで]|ん)/.test(apres) && !/[のだ]$/.test(avant))
        return 'na';
      if (manque === 'だ' && (!trop || trop === 'な') && /^(?:と|から|けど|って|し)/.test(apres)) return 'da';
      if (trop === 'だ' && !manque && /い$/.test(avant) && /^(?:と|から|けど|って|し)/.test(apres)) return 'da';
      if (manque === 'の' && !trop && /[一-鿿ァ-ヶー]$/.test(avant) && /^[一-鿿ァ-ヶ]/.test(apres)) return 'no';
      if (manque === 'の' && !trop && /^(?:はず|ため|よう|まま)/.test(apres)) return 'no';
      if (manque === 'に' && /^[がはを]?$/.test(trop) && !d.includes('くれ') && /[てで](?:ほし|欲し|もら|くれるよう)/.test(apres)) return 'niqui';
      if (manque === 'が' && (!trop || trop === 'を') && VEULENT_GA.test(apres)) return 'ga';
      if (((manque === 'に' && trop === 'で') || (manque === 'で' && trop === 'に')) && !avant.endsWith('きっかけ')) return 'nide';
      if (manque === 'に' && (!trop || trop === 'を') && VERBES_NI.test(apres)) return 'ni';
      if (trop === 'に' && !manque && /(?:明日|あした|昨日|きのう|今日|きょう|今週|先週|来週|今年|去年|来年|毎日|毎週|今)$/.test(avant))
        return 'temps';
      if (manque === 'に' && !trop && /(?:時|時半|曜日|月|日)$/.test(avant)) return 'temps';
      // て / た : le son de la jointure (って, んで, いて, して) est à côté.
      // Seulement après le même radical : sinon c'est un autre verbe, pas une autre forme.
      const radical = /[^せてでりえけれめべだし]$/.test(avant);
      if (/^[っんいし]$/.test(manque) && trop.length <= 1 && radical && /^[てたでだ]/.test(apres)) return 'te';
      if (/^[っんいし][てたでだ]$/.test(manque) && trop.length <= 2 && radical && /[てたでだ]$/.test(trop)) return 'te';
      if (
        /^[わかがさたなばまら]$/.test(manque) &&
        trop.length <= 1 &&
        trop !== 'は' &&
        !/(?:はず|わけ|こと)$/.test(avant) &&
        /^な(?:い|か|け|く|き)/.test(apres)
      )
        return 'nai';
      if (d.includes('ば') && (/[えけげせてねべめれ]ば$|ければ$/.test(manque) || (/^[えけげせてねべめれ]$/.test(manque) && /^ば/.test(apres))))
        return 'ba';
      if (manque === 'く' && /^(?:い?に?)$/.test(trop) && /^な/.test(apres)) return 'naru';
    }
  }
  const e = f.explication ?? '';
  // L'explication ne compte que si l'IA a classé la faute dans la grammaire de base.
  if (['jointure', 'conjugaison', 'particule', 'structure'].includes(f.categorie ?? '')) for (const [r, id] of DITS) if (r.test(e)) return id;
  return null;
}

// ——— Où en est chaque règle ———

export const cleRegle = (id: string) => `kihon:${id}`;
/** Elle tient quand la rafale l'a vue passer trois jours différents. */
export const JOURS_POUR_TENIR = 3;
/** Une faute plus vieille ne dit plus où il en est. */
const FENETRE = 30 * 86400_000;
/** Une seule faute peut venir du micro : il en faut deux. */
const FAUTES_POUR_TRAVAILLER = 2;

export interface EtatRegle {
  regle: Regle;
  /** neuve : jamais vue ; bien : passée sans souci ; travail : elle revient ; tenue : elle tient. */
  etat: 'neuve' | 'bien' | 'travail' | 'tenue';
  /** Les fautes récentes, la plus récente en dernier. */
  fautes: Faute[];
  jours: number;
}

/** L'état de toutes les règles un jour donné (les fautes et réussites d'après sont ignorées). */
export function etatRegles(d: Pick<Donnees, 'cartes' | 'fautes'>, maintenant: Date): EtatRegle[] {
  const parRegle = new Map<string, Faute[]>();
  const t = maintenant.getTime();
  const jour = cleJour(maintenant);
  for (const f of d.fautes) {
    const le = new Date(f.le).getTime();
    if (le > t || t - le > FENETRE) continue;
    const id = regleDeLaFaute(f);
    if (id) parRegle.set(id, [...(parRegle.get(id) ?? []), f]);
  }
  return REGLES.map((regle) => {
    const c = d.cartes[cleRegle(regle.id)] as EtatCarte | undefined;
    const nets = (c?.nets ?? []).filter((j) => j <= jour);
    const fautes = parRegle.get(regle.id) ?? [];
    const dernierNet = nets[nets.length - 1] ?? '';
    const depuis = fautes.filter((f) => cleJour(new Date(f.le)) > dernierNet).length;
    const acquise = nets.length >= JOURS_POUR_TENIR;
    const etat = acquise
      ? depuis >= FAUTES_POUR_TRAVAILLER
        ? 'travail'
        : 'tenue'
      : fautes.length >= FAUTES_POUR_TRAVAILLER || nets.length
        ? 'travail'
        : c || fautes.length
          ? 'bien'
          : 'neuve';
    return { regle, etat, fautes, jours: Math.min(nets.length, JOURS_POUR_TENIR) };
  });
}

/** Les règles à travailler, la plus gênante d'abord. */
export const aTravailler = (etats: EtatRegle[]) =>
  etats.filter((e) => e.etat === 'travail').sort((a, b) => b.fautes.length - a.fautes.length || b.jours - a.jours);

/** Phrases sur la règle visée ; les autres vérifient d'autres règles, pour ne pas répondre machinalement. */
export const PHRASES_CIBLE = 4;

export interface SerieKihon {
  /** La règle visée ; absente quand on fait le tour des bases. */
  cible?: string;
  exercices: Exercice[];
}

/** Un jour sur trois, la rafale ordinaire garde sa place : les structures déjà sues doivent aussi aller vite. */
const jourOrdinaire = (jour: string) => Math.round(new Date(`${jour}T12:00:00Z`).getTime() / 86400_000) % 3 === 0;

/**
 * La rafale du jour sur les bases, ou null si c'est le tour de la rafale ordinaire. D'abord la
 * règle qui lui échappe le plus ; sans règle connue, le tour de celles que Keiko n'a jamais vues.
 */
export function serieKihon(d: Pick<Donnees, 'cartes' | 'fautes'>, maintenant: Date, n = 6): SerieKihon | null {
  const etats = etatRegles(d, maintenant);
  const jour = cleJour(maintenant);
  const g = hache(jour);
  // Les phrases tournent d'un jour à l'autre, sans hasard : la leçon du jour reste la même si on la rouvre.
  const phrases = (id: string, combien: number) => {
    const toutes = EXERCICES_KIHON.filter((e) => e.id.startsWith(`kihon.${id}.`));
    const vu = (d.cartes[cleRegle(id)]?.fsrs?.reps ?? 0) * PHRASES_CIBLE;
    return Array.from({ length: Math.min(combien, toutes.length) }, (_, i) => toutes[(vu + i) % toutes.length]);
  };
  const neuves = etats.filter((e) => e.etat === 'neuve').map((e) => e.regle.id);
  const deja = (id: string) => d.cartes[cleRegle(id)]?.nets?.includes(jour);
  const cible = aTravailler(etats).find((e) => !deja(e.regle.id))?.regle.id;
  if (cible) {
    if (jourOrdinaire(jour) && !neuves.length) return null;
    const autres = [
      ...neuves,
      ...etats
        .filter((e) => e.etat !== 'neuve' && e.regle.id !== cible)
        .sort((a, b) => (hache(a.regle.id) ^ g) - (hache(b.regle.id) ^ g))
        .map((e) => e.regle.id),
    ];
    const visees = phrases(cible, PHRASES_CIBLE);
    const reste = autres.slice(0, n - visees.length).flatMap((id) => phrases(id, 1));
    // Entremêlées : la règle visée ne tombe pas à chaque fois.
    const ordre = [visees[0], visees[1], reste[0], visees[2], reste[1], visees[3], ...reste.slice(2)].filter(Boolean);
    return { cible, exercices: ordre };
  }
  if (neuves.length < 3) return null;
  return { exercices: neuves.slice(0, n).flatMap((id) => phrases(id, 1)) };
}

export interface ResultatKihon {
  ex: string;
  dit: string;
  juste: boolean;
  /** Personne n'a pu la juger (pas d'IA, pas de réponse à « C'était juste ? »). */
  incertain?: boolean;
  /** A commencé en moins de 3 s. */
  vite: boolean;
  correction?: string;
  note?: string;
}

/** Ce qu'une rafale change : l'état des règles vues, et les fautes au carnet. */
export function noterKihon(
  cartes: Record<string, EtatCarte>,
  rs: ResultatKihon[],
  maintenant: Date,
): { cartes: Record<string, EtatCarte>; fautes: Faute[] } {
  const res: Record<string, EtatCarte> = {};
  const parRegle = new Map<string, ResultatKihon[]>();
  for (const r of rs) {
    if (r.incertain) continue;
    const id = regleDeLExercice(r.ex);
    if (id) parRegle.set(id, [...(parRegle.get(id) ?? []), r]);
  }
  const jour = cleJour(maintenant);
  for (const [id, vus] of parRegle) {
    const k = cleRegle(id);
    const avant = cartes[k];
    const justes = vus.filter((r) => r.juste).length;
    // Une bonne journée : la règle visée, au plus une faute, et la moitié partie sans réfléchir.
    const net = vus.length >= 3 && justes >= vus.length - 1 && vus.filter((r) => r.juste && r.vite).length * 2 >= vus.length;
    const nets = net ? [...new Set([...(avant?.nets ?? []), jour])].sort() : avant?.nets;
    res[k] = {
      ...avant,
      // Même forme que les paliers sautés : une date pour la synchro, un compteur pour faire tourner les phrases.
      fsrs: { ...(avant?.fsrs ?? {}), last_review: maintenant.toISOString(), reps: (avant?.fsrs?.reps ?? 0) + 1 } as EtatCarte['fsrs'],
      dernier: justes === vus.length ? 'juste' : 'faux',
      ...(nets?.length ? { nets } : {}),
    };
  }
  const t = maintenant.getTime();
  const fautes = rs
    .filter((r) => regleDeLExercice(r.ex) && !r.juste && !r.incertain)
    .map((r, i) => ({
      ex: r.ex,
      le: new Date(t + i).toISOString(),
      donne: r.dit,
      correction: r.correction ?? EXERCICES_KIHON.find((e) => e.id === r.ex)!.reponses[0].ja,
      ...(r.note ? { explication: r.note } : {}),
    }));
  return { cartes: res, fautes };
}
