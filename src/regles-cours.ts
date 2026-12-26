// 決まり Les règles, une par jour : le contenu, écrit à la main. Chacune s'explique en deux ou
// trois pages, se vérifie du doigt, puis se dit. Le déroulé et la progression sont dans regles.ts.
// Ne jamais renommer une règle (les cartes « regle:<id> » en dépendent) ; l'ordre, lui, peut changer.
// Une phrase se note 漢字[かんじ], {neutre|poli}, « / » entre deux façons de la dire (kihon.ts, deplier).

import type { Ligne } from './fiches';

export interface PageRegle {
  titre: string;
  dit: string;
  lignes?: Ligne[];
  /** Beaucoup de lignes très courtes : deux colonnes. */
  grille?: boolean;
  /** Japonais, français. */
  exemple?: [string, string];
}

/** Une question du doigt : ce qu'on voit, les choix, le bon (à partir de 0), et pourquoi. */
export type Tri = [vu: string, choix: string[], bon: number, pourquoi: string];

/** Une question à voix haute : l'intention, ce qu'on lit en grand, les réponses, la règle sur ce cas. */
export interface Dire {
  haut: string;
  grand: string;
  /** Sous le grand texte : le sens, quand on part d'un verbe japonais. */
  sous?: string;
  rep: string;
  regle: string;
}

export interface CoursRegle {
  id: string;
  ja: string;
  nom: string;
  /** Pourquoi elle compte pour parler, en une phrase. */
  pourquoi: string;
  pages: PageRegle[];
  tri: Tri[];
  dire: Dire[];
  /** Ses propres phrases : une consigne sur sa vie, un exemple. */
  toi: { consigne: string; exemple: [string, string] }[];
  /** Ce que l'IA vérifie dans ses phrases. */
  juge: { sens: string; jointures: string[] };
}

const l = (quand: string, a: string, de?: string): Ligne => ({ quand, a, ...(de ? { de } : {}) });
const d = (haut: string, grand: string, rep: string, regle: string, sous?: string): Dire => ({ haut, grand, rep, regle, ...(sous ? { sous } : {}) });

const G = ['Groupe 1', 'Groupe 2', 'À part'];
const COURTE = 'La forme courte';
const NAI = 'Je ne… pas, forme courte';
const TE = 'La forme en て';

export const COURS_REGLES: CoursRegle[] = [
  {
    id: 'groupes',
    ja: '飲みます → 飲む',
    nom: 'Les trois groupes de verbes',
    pourquoi: 'ない, た, て, と思います : tout part de la forme courte. Et la forme courte dépend du groupe.',
    pages: [
      {
        titre: 'Il n’y en a que trois',
        dit: 'Tu parles en ます, c’est très bien. Dessous, chaque verbe a une forme courte, et il n’y a que trois façons de la retrouver.',
        lignes: [
          l('Groupe 1 : le « i » devient « u »', '飲む', '飲みます'),
          l('Groupe 2 : ます devient る', '食べる', '食べます'),
          l('À part, seulement deux', 'する', 'します'),
          l('', '来[く]る', '来[き]ます'),
        ],
      },
      {
        titre: 'Écoute le son avant ます',
        dit: 'Tu entends « e » : groupe 2, toujours. Tu entends « i » : groupe 1, presque toujours.',
        lignes: [
          l('e → groupe 2', '寝る', '寝ます'),
          l('e → groupe 2', '教える', '教えます'),
          l('i → groupe 1', '書く', '書きます'),
          l('i → groupe 1', '話す', '話します'),
          l('i → groupe 1', '帰る', '帰ります'),
        ],
      },
      {
        titre: 'Les exceptions, une poignée',
        dit: 'Ces verbes courants ont un « i » avant ます et sont quand même du groupe 2. Ceux-là s’apprennent.',
        lignes: [
          l('Voir', '見る', '見ます'),
          l('Être (quelqu’un)', 'いる', 'います'),
          l('Se lever', '起きる', '起きます'),
          l('Pouvoir', 'できる', 'できます'),
          l('Emprunter', '借りる', '借ります'),
          l('Descendre (du train)', '降りる', '降ります'),
        ],
      },
    ],
    tri: [
      ['書きます', G, 0, 'Le son « i » avant ます : groupe 1, 書く.'],
      ['寝ます', G, 1, 'Le son « e » avant ます : toujours groupe 2, 寝る.'],
      ['帰ります', G, 0, '帰る ressemble à 食べる, mais 帰ります a un « i » : groupe 1.'],
      ['見ます', G, 1, 'Une des exceptions : 見る.'],
      ['勉強します', G, 2, 'Tout ce qui finit par します est comme する.'],
      ['話します', G, 0, 'Un vrai verbe en し, pas します tout seul : 話す.'],
      ['起きます', G, 1, 'Une des exceptions : 起きる.'],
    ],
    dire: [
      d(COURTE, '飲みます', '飲[の]む', 'み, un son en « i » : il devient む.', 'boire'),
      d(COURTE, '食べます', '食[た]べる', 'べ, un son en « e » : ます devient る.', 'manger'),
      d(COURTE, '話します', '話[はな]す', 'し devient す.', 'parler'),
      d(COURTE, '見ます', '見[み]る', 'Une exception du groupe 2 : ます devient る.', 'voir'),
      d(COURTE, '帰ります', '帰[かえ]る', 'り devient る : groupe 1.', 'rentrer'),
      d(COURTE, '買います', '買[か]う', 'い devient う.', 'acheter'),
      d(COURTE, '起きます', '起[お]きる', 'Une exception du groupe 2 : 起きる.', 'se lever'),
      d(COURTE, '待ちます', '待[ま]つ', 'ち devient つ.', 'attendre'),
      d(COURTE, '勉強します', '勉強[べんきょう]する', 'します devient する.', 'étudier'),
      d(COURTE, '遊びます', '遊[あそ]ぶ', 'び devient ぶ.', 's’amuser'),
      d(COURTE, '来ます', '来[く]る', 'À part : きます devient くる.', 'venir'),
      d(COURTE, '寝ます', '寝[ね]る', 'ね, un son en « e » : ます devient る.', 'dormir'),
    ],
    toi: [
      { consigne: 'Dis une chose que tu aimes faire, avec ～のが好きです.', exemple: ['ゲームをするのが好きです。', 'J’aime jouer aux jeux vidéo.'] },
      {
        consigne: 'Dis une chose que tu trouves difficile à faire, avec ～のは難しいです.',
        exemple: ['朝早く起きるのは難しいです。', 'Se lever tôt le matin, c’est difficile.'],
      },
    ],
    juge: { sens: 'la forme du dictionnaire du verbe devant のが ou のは', jointures: ['V-る + のが好き', 'V-る + のは難しい'] },
  },
  {
    id: 'nai',
    ja: '飲まない',
    nom: 'Dire « je ne… pas » en court',
    pourquoi: 'C’est elle qui sert dans 行かないと思います, 行かなければ, 行かないで. ません ne peut pas y aller.',
    pages: [
      {
        titre: 'Le « u » devient « a »',
        dit: 'Pars de la forme courte. Groupe 1 : la dernière syllabe passe en « a », puis ない. Groupe 2 : る s’en va.',
        lignes: [
          l('Groupe 1', '飲まない', '飲む'),
          l('Groupe 1', '行かない', '行く'),
          l('Groupe 1', '帰らない', '帰る'),
          l('Groupe 2', '食べない', '食べる'),
          l('Groupe 2', '見ない', '見る'),
          l('À part', 'しない', 'する'),
          l('À part', '来[こ]ない', '来[く]る'),
        ],
      },
      {
        titre: 'Deux pièges',
        dit: 'Les verbes en う passent en わ, pas en あ. Et le contraire de ある, c’est ない tout court.',
        lignes: [l('う → わ', '買わない', '買う'), l('う → わ', '会わない', '会う'), l('ある', 'ない', 'ある')],
      },
      {
        titre: 'Le mot qui simplifie tout : あまり',
        dit: '« J’essaie d’éviter », « pas trop », « rarement » : plutôt que de traduire, dis あまり avec ない ou ません. C’est court, et ça se comprend.',
        exemple: ['お酒はあまり飲みません。', 'Je ne bois pas trop d’alcool.'],
      },
    ],
    tri: [
      ['買う → ?', ['買あない', '買わない'], 1, 'う devient わ.'],
      ['帰る → ?', ['帰らない', '帰ない'], 0, '帰る est du groupe 1 : る devient ら.'],
      ['食べる → ?', ['食べらない', '食べない'], 1, 'Groupe 2 : る s’en va, c’est tout.'],
      ['待つ → ?', ['待たない', '待つない'], 0, 'つ devient た.'],
      ['来る → ?', ['来[き]ない', '来[こ]ない'], 1, 'À part : こない.'],
      ['話す → ?', ['話しない', '話さない'], 1, 'す devient さ.'],
    ],
    dire: [
      d(NAI, '飲む', '飲[の]まない', 'む devient ま, puis ない.', 'boire'),
      d(NAI, '行く', '行[い]かない', 'く devient か, puis ない.', 'aller'),
      d(NAI, '食べる', '食[た]べない', 'Groupe 2 : る s’en va, puis ない.', 'manger'),
      d(NAI, '買う', '買[か]わない', 'う devient わ, puis ない.', 'acheter'),
      d(NAI, '帰る', '帰[かえ]らない', 'Groupe 1 : る devient ら, puis ない.', 'rentrer'),
      d(NAI, 'する', 'しない', 'À part : しない.', 'faire'),
      d(NAI, '話す', '話[はな]さない', 'す devient さ, puis ない.', 'parler'),
      d(NAI, '見る', '見[み]ない', 'Groupe 2 : る s’en va, puis ない.', 'regarder'),
      d(NAI, '来る', '来[こ]ない', 'À part : こない.', 'venir'),
      d(NAI, '待つ', '待[ま]たない', 'つ devient た, puis ない.', 'attendre'),
      d(
        'En phrase',
        'Je ne mange pas trop de viande.',
        '肉[にく]{は|を}あまり食[た]べ{ません|ない|ないです}',
        'あまり, puis le verbe à la négation.',
      ),
      d('En phrase', 'Je ne regarde pas trop la télé.', 'テレビ{は|を}あまり見[み]{ません|ない|ないです}', 'あまり, puis le verbe à la négation.'),
    ],
    toi: [
      {
        consigne: 'Dis une chose que tu ne fais pas souvent, avec あまり.',
        exemple: ['テレビはあまり見ないです。', 'Je ne regarde pas trop la télé.'],
      },
      {
        consigne: 'Dis une chose que tu ne fais jamais, avec 全然[ぜんぜん].',
        exemple: ['コーヒーは全然飲まないです。', 'Je ne bois jamais de café.'],
      },
    ],
    juge: { sens: 'la négation du verbe avec あまり ou 全然', jointures: ['あまり + V-ない / V-ません', '全然 + V-ない / V-ません'] },
  },
  {
    id: 'toomou',
    ja: '～と思います',
    nom: 'Dire « je pense que »',
    pourquoi: 'Tu t’en sers tout le temps avec Riho. Une seule idée à retenir : devant と, toujours la forme courte.',
    pages: [
      {
        titre: 'Le verbe reste court',
        dit: 'La politesse est déjà dans 思います, à la fin. Jamais ます ni です juste devant と.',
        lignes: [
          l('Il va venir', '来[く]ると思います'),
          l('Il ne va pas venir', '来[こ]ないと思います'),
          l('Je vais étudier', '勉強すると思います'),
          l('Adjectif en い : rien', '高いと思います'),
        ],
      },
      {
        titre: 'Un nom, ou 静か : ajoute だ',
        dit: 'C’est です en forme courte. Sans lui, la phrase boite.',
        lignes: [l('Un nom', '明日だと思います', '明日'), l('Un lieu', '東京だと思います', '東京'), l('Comme 静か', '便利だと思います', '便利')],
      },
      {
        titre: '« Je ne pense pas que »',
        dit: 'En japonais, la négation se met plutôt sur le verbe : « je pense qu’il ne vient pas ».',
        exemple: ['来ないと思います。', 'Je ne pense pas qu’il vienne.'],
      },
    ],
    tri: [
      ['Je pense que c’est demain.', ['明日と思います', '明日だと思います'], 1, 'Un nom devant と : il faut だ.'],
      ['Je pense que c’est cher.', ['高いと思います', '高いだと思います'], 0, 'Un adjectif en い se colle tel quel.'],
      ['Je pense que je vais y aller.', ['行きますと思います', '行くと思います'], 1, 'Jamais ます devant と.'],
      ['Je pense que c’est calme.', ['静かだと思います', '静かなと思います'], 0, '静か prend だ devant と. な, c’est devant un nom.'],
      ['Je ne pense pas qu’il vienne.', ['来ないと思います', '来ませんと思います'], 0, 'La forme courte, négation comprise.'],
      ['Je pense que c’est bon.', ['おいしいだと思います', 'おいしいと思います'], 1, 'Adjectif en い : rien entre les deux.'],
    ],
    dire: [
      d('Je pense que…', 'Il va venir.', '{彼[かれ]は|彼[かれ]が|}来[く]ると思[おも]{います|う}', 'Verbe : la forme courte, 来る.'),
      d('Je pense que…', 'C’est demain.', '明日[あした]だと思[おも]{います|う}', '明日 est un nom : だ devant と.'),
      d('Je pense que…', 'C’est cher.', '高[たか]いと思[おも]{います|う}', 'Adjectif en い : directement と.'),
      d('Je pense que…', 'C’est pratique.', '便利[べんり]だと思[おも]{います|う}', '便利 est comme 静か : だ devant と.'),
      d('Je pense que…', 'Il ne va pas venir.', '{彼[かれ]は|}来[こ]ないと思[おも]{います|う}', 'La négation courte : 来ない.'),
      d('Je pense que…', 'C’est difficile.', '難[むずか]しいと思[おも]{います|う}', 'Adjectif en い : directement と.'),
      d(
        'Je pense que…',
        'Demain, je vais étudier.',
        '明日[あした]{は|、|}勉強[べんきょう]{を|}すると思[おも]{います|う}',
        'Verbe : la forme courte, 勉強する.',
      ),
      d('Je pense que…', 'C’est un ami.', '友達[ともだち]だと思[おも]{います|う}', '友達 est un nom : だ devant と.'),
      d(
        'Je pense que…',
        'C’est bon (à manger).',
        'おいしいと思[おも]{います|う} / 美味[おい]しいと思[おも]{います|う}',
        'Adjectif en い : directement と.',
      ),
      d('Je pense que…', 'C’est à Tokyo.', '東京[とうきょう]だと思[おも]{います|う}', '東京 est un nom : だ devant と.'),
      d(
        'Je pense que…',
        'Il ne boit pas d’alcool.',
        '{彼[かれ]は|}お酒[さけ]{を|は}飲[の]まないと思[おも]{います|う}',
        'La négation courte : 飲まない.',
      ),
      d('Je pense que…', 'Je vais dormir tôt.', '早[はや]く寝[ね]ると思[おも]{います|う}', 'Verbe : la forme courte, 寝る.'),
    ],
    toi: [
      {
        consigne: 'Donne ton avis sur un jeu ou une série, avec と思います.',
        exemple: ['このゲームは少し難しいと思います。', 'Je pense que ce jeu est un peu difficile.'],
      },
      {
        consigne: 'Dis ce que tu vas sans doute faire demain, avec と思います.',
        exemple: ['明日は家で日本語を勉強すると思います。', 'Demain, je pense que je vais étudier le japonais à la maison.'],
      },
    ],
    juge: { sens: 'penser que', jointures: ['V forme courte + と思います', 'adjectif en い + と思います', 'nom ou adjectif en な + だと思います'] },
  },
  {
    id: 'compter',
    ja: '一つ、二人',
    nom: 'Compter des choses et des gens',
    pourquoi: 'Tu connais ces mots en les lisant. Il faut qu’ils sortent sans calcul : deux séries suffisent pour presque tout.',
    pages: [
      {
        titre: 'つ, le compteur passe-partout',
        dit: 'Pour un objet, un plat, une idée : si le bon compteur ne vient pas, つ marche. Écoute-les, puis dis-les d’une traite.',
        grille: true,
        lignes: [
          l('1', 'ひとつ'),
          l('6', 'むっつ'),
          l('2', 'ふたつ'),
          l('7', 'ななつ'),
          l('3', 'みっつ'),
          l('8', 'やっつ'),
          l('4', 'よっつ'),
          l('9', 'ここのつ'),
          l('5', 'いつつ'),
          l('10', 'とお'),
        ],
      },
      {
        titre: 'Les gens : 人',
        dit: 'Seuls 1, 2 et 4 sont à part. Les autres : le chiffre, puis にん.',
        grille: true,
        lignes: [
          l('1', 'ひとり'),
          l('5', 'ごにん'),
          l('2', 'ふたり'),
          l('6', 'ろくにん'),
          l('3', 'さんにん'),
          l('7', 'ななにん'),
          l('4', 'よにん'),
          l('8', 'はちにん'),
        ],
      },
      {
        titre: 'Le nombre se met juste avant le verbe',
        dit: 'La chose et sa particule d’abord, puis le nombre, sans rien après.',
        exemple: ['卵を三つ食べました。', 'J’ai mangé trois œufs.'],
      },
    ],
    tri: [
      ['4 objets', ['よっつ', 'やっつ'], 0, 'よっつ, 4. やっつ, c’est 8.'],
      ['2 personnes', ['ににん', 'ふたり'], 1, 'À part : ひとり, ふたり.'],
      ['5 objets', ['ごつ', 'いつつ'], 1, 'Avec つ, 5 se dit いつ.'],
      ['4 personnes', ['よにん', 'よんにん'], 0, 'À part : よにん, sans ん.'],
      ['8 objets', ['やっつ', 'むっつ'], 0, 'やっつ, 8. むっつ, c’est 6.'],
      ['J’ai acheté six pommes.', ['六つをりんご買いました', 'りんごを六つ買いました'], 1, 'La chose et を, puis le nombre.'],
    ],
    dire: [
      d('Compte avec つ', '5', '五[いつ]つ', 'いつつ. Le même début que いつか, le 5 du mois.', 'objets'),
      d('Compte les gens', '2', '二人[ふたり]', 'À part : ふたり.', 'personnes'),
      d('Compte avec つ', '3', '三[みっ]つ', 'みっつ.', 'objets'),
      d('Compte les gens', '8', '八人[はちにん]', 'はち, puis にん.', 'personnes'),
      d('Compte avec つ', '8', '八[やっ]つ', 'やっつ.', 'objets'),
      d('Compte les gens', '4', '四人[よにん]', 'À part : よにん, sans ん.', 'personnes'),
      d('Compte avec つ', '6', '六[むっ]つ', 'むっつ.', 'objets'),
      d('En phrase', 'J’en ai mangé quatre.', '四[よっ]つ食[た]べ{ました|た}', 'よっつ, juste avant le verbe.', 'des gâteaux'),
      d('En phrase', 'On était cinq.', '五人[ごにん]{でした|だった|いました}', 'ご, puis にん.'),
      d('En phrase', 'Deux cafés, s’il vous plaît.', 'コーヒー{を|}二[ふた]つ{ください|お願[ねが]いします}', 'La chose et を, puis ふたつ.'),
      d('Compte les gens', '1', '一人[ひとり]', 'À part : ひとり.', 'personne'),
      d(
        'En phrase',
        'J’ai deux amis japonais.',
        '日本人[にほんじん]の友達[ともだち]が二人[ふたり]{います|いる}',
        'Des gens : ふたり, juste avant います.',
      ),
    ],
    toi: [
      { consigne: 'Dis combien vous étiez à un repas ou à une soirée récente.', exemple: ['クリスマスは六人でした。', 'À Noël, on était six.'] },
      {
        consigne: 'Dis une chose que tu as achetée ou mangée, et combien.',
        exemple: ['昨日、ケーキを二つ食べました。', 'Hier, j’ai mangé deux gâteaux.'],
      },
    ],
    juge: { sens: 'un nombre d’objets ou de personnes avec son compteur', jointures: ['N を + 二つ + verbe', '六人でした', '友達が二人います'] },
  },
  {
    id: 'dates',
    ja: '四月八日',
    nom: 'Dire une date',
    pourquoi: 'Riho demande toujours « quand ». Seuls les dix premiers jours du mois sont à part.',
    pages: [
      {
        titre: 'Du 1 au 10, une série à part',
        dit: 'Le même début que つ : みっつ, みっか. いつつ, いつか. むっつ, むいか.',
        grille: true,
        lignes: [
          l('1', 'ついたち'),
          l('6', 'むいか'),
          l('2', 'ふつか'),
          l('7', 'なのか'),
          l('3', 'みっか'),
          l('8', 'ようか'),
          l('4', 'よっか'),
          l('9', 'ここのか'),
          l('5', 'いつか'),
          l('10', 'とおか'),
        ],
      },
      {
        titre: 'Ensuite, le chiffre et にち',
        dit: 'Trois exceptions seulement : 14, 20 et 24.',
        lignes: [l('11', 'じゅういちにち'), l('14', 'じゅうよっか'), l('20', 'はつか'), l('24', 'にじゅうよっか'), l('29', 'にじゅうくにち')],
      },
      {
        titre: 'Le mois d’abord',
        dit: 'Le mois, le jour, puis に. Trois mois se prononcent autrement que leur chiffre : 4, 7 et 9.',
        lignes: [l('Avril', 'しがつ'), l('Juillet', 'しちがつ'), l('Septembre', 'くがつ'), l('Du… au…', '八月一日から十日まで')],
        exemple: ['五月三日に行きます。', 'J’y vais le 3 mai.'],
      },
    ],
    tri: [
      ['Le 8', ['ようか', 'よっか'], 0, 'ようか, le 8. よっか, c’est le 4.'],
      ['Le 6', ['ろくにち', 'むいか'], 1, 'Jusqu’à 10, la série à part : むいか.'],
      ['Le 20', ['はつか', 'にじゅうにち'], 0, 'Une des trois exceptions : はつか.'],
      ['Avril', ['よんがつ', 'しがつ'], 1, '四月 se lit しがつ.'],
      ['Le 1er', ['ついたち', 'いちにち'], 0, 'ついたち, la date. いちにち, c’est « un jour ».'],
      ['Septembre', ['くがつ', 'きゅうがつ'], 0, '九月 se lit くがつ.'],
      ['Le 3 mai', ['三日五月', '五月三日'], 1, 'Du plus grand au plus petit : le mois, puis le jour.'],
    ],
    dire: [
      d('Quelle date ?', 'le 6', '六日[むいか]', 'むいか, comme むっつ.'),
      d('Quelle date ?', 'le 4 avril', '四月四日[しがつよっか]', 'しがつ, puis よっか.'),
      d('Quelle date ?', 'le 20 juillet', '七月二十日[しちがつはつか]', 'しちがつ, puis はつか.'),
      d('Quelle date ?', 'le 1er janvier', '一月一日[いちがつついたち]', 'いちがつ, puis ついたち.'),
      d('Quelle date ?', 'le 8 août', '八月八日[はちがつようか]', 'はちがつ, puis ようか.'),
      d('Quelle date ?', 'le 26 mai', '五月二十六日[ごがつにじゅうろくにち]', 'Après 10 : le chiffre, puis にち.'),
      d('Quelle date ?', 'le 2', '二日[ふつか]', 'ふつか, comme ふたつ.'),
      d('Quelle date ?', 'le 9 septembre', '九月九日[くがつここのか]', 'くがつ, puis ここのか.'),
      d('En phrase', 'J’y vais le 3 juin.', '六月三日[ろくがつみっか]に行[い]{きます|く}', 'La date, puis に.'),
      d('En phrase', 'Jusqu’au 5.', '五日[いつか]まで{です|だ|}', 'いつか, puis まで.'),
      d('En phrase', 'À partir du 10 août.', '八月十日[はちがつとおか]から{です|だ|}', 'とおか, puis から.'),
      d('Quelle date ?', 'le 7', '七日[なのか]', 'なのか, comme ななつ.'),
    ],
    toi: [
      { consigne: 'Dis la date de ton anniversaire.', exemple: ['誕生日は十月二日です。', 'Mon anniversaire est le 2 octobre.'] },
      {
        consigne: 'Dis de quand à quand durent tes prochaines vacances ou un prochain voyage.',
        exemple: ['八月一日から八月二十日まで休みです。', 'Je suis en vacances du 1er au 20 août.'],
      },
    ],
    juge: { sens: 'une date : le mois puis le jour', jointures: ['五月三日に + verbe', '八月一日から十日まで', '誕生日は十月二日です'] },
  },
  {
    id: 'durees',
    ja: '二か月、五時間',
    nom: 'Dire combien de temps',
    pourquoi: '« Une heure » et « il est une heure », « février » et « deux mois » : un petit mot change tout.',
    pages: [
      {
        titre: '間, c’est la durée',
        dit: 'Sans 間, tu donnes l’heure. Avec, tu dis combien de temps ça dure.',
        lignes: [
          l('Il est une heure', '一時[いちじ]'),
          l('Une heure de temps', '一時間[いちじかん]'),
          l('Cinq heures de temps', '五時間[ごじかん]'),
          l('Vingt minutes', '二十分[にじゅっぷん]'),
          l('Une demi-heure', '三十分[さんじゅっぷん]'),
        ],
      },
      {
        titre: 'Jours, semaines, mois',
        dit: 'Le mois est le piège : 二月, c’est février. Deux mois, c’est 二か月, avec un petit か.',
        lignes: [
          l('Deux jours', '二日[ふつか]'),
          l('Une semaine', '一週間[いっしゅうかん]'),
          l('Trois semaines', '三週間[さんしゅうかん]'),
          l('Un mois', '一か月[いっかげつ]'),
          l('Deux mois', '二か月[にかげつ]'),
          l('Un an', '一年[いちねん]'),
        ],
      },
      {
        titre: 'Dans la phrase',
        dit: 'La durée se met juste avant le verbe, sans に. « Environ » se met après : ぐらい. « Ça prend » : かかります.',
        exemple: ['車で五時間ぐらいかかります。', 'En voiture, ça prend environ cinq heures.'],
      },
    ],
    tri: [
      ['Deux mois', ['二月', '二か月'], 1, '二月, c’est février.'],
      ['J’ai joué une heure.', ['一時間ゲームをしました', '一時ゲームをしました'], 0, 'Une durée : il faut 間.'],
      ['Une semaine', ['いちしゅうかん', 'いっしゅうかん'], 1, 'いち se resserre : いっしゅうかん.'],
      ['Je reste trois semaines.', ['三週間にいます', '三週間います'], 1, 'Pas de に après une durée.'],
      ['Il est 8 heures.', ['八時です', '八時間です'], 0, 'L’heure de l’horloge : sans 間.'],
      ['Environ vingt minutes', ['ぐらい二十分', '二十分ぐらい'], 1, 'ぐらい vient après.'],
    ],
    dire: [
      d('Combien de temps ?', 'deux mois', '二[に]か月[げつ]', 'に, か, げつ. 二月 serait février.'),
      d('Combien de temps ?', 'une heure', '一時間[いちじかん]', '間 à la fin : c’est une durée.'),
      d('Combien de temps ?', 'trois semaines', '三週間[さんしゅうかん]', 'さん, puis しゅうかん.'),
      d('Combien de temps ?', 'vingt minutes', '二十分[にじゅっぷん] / 二十分[にじっぷん]', 'にじゅっぷん.'),
      d('Combien de temps ?', 'cinq heures environ', '五時間[ごじかん]{ぐらい|くらい}', '五時間, puis ぐらい.'),
      d('Combien de temps ?', 'deux jours', '二日[ふつか]{|間[かん]}', 'ふつか : la durée se dit comme la date.'),
      d('Combien de temps ?', 'une semaine', '一週間[いっしゅうかん]', 'いっしゅうかん.'),
      d('Combien de temps ?', 'un mois', '一[いっ]か月[げつ]', 'いっかげつ.'),
      d('En phrase', 'J’ai dormi six heures.', '六時間[ろくじかん]寝[ね]{ました|た}', 'La durée, puis le verbe, sans に.'),
      d('En phrase', 'Ça prend une heure.', '一時間[いちじかん]かかり{ます} / 一時間[いちじかん]かかる', 'La durée, puis かかります.'),
      d('En phrase', 'J’y reste trois semaines.', '三週間[さんしゅうかん]い{ます|る}', 'La durée, puis います, sans に.'),
      d(
        'En phrase',
        'J’ai joué environ deux heures.',
        '二時間[にじかん]{ぐらい|くらい}{ゲームをし|遊[あそ]び}{ました} / 二時間[にじかん]{ぐらい|くらい}{ゲームをした|遊[あそ]んだ}',
        'La durée, ぐらい, puis le verbe.',
      ),
    ],
    toi: [
      {
        consigne: 'Dis combien de temps tu as joué, étudié ou dormi récemment.',
        exemple: ['昨日は七時間ぐらい寝ました。', 'Hier, j’ai dormi environ sept heures.'],
      },
      {
        consigne: 'Dis combien de temps prend un trajet que tu fais.',
        exemple: ['会社まで電車で一時間かかります。', 'Jusqu’au travail, ça prend une heure en train.'],
      },
    ],
    juge: { sens: 'une durée', jointures: ['二時間 + verbe', '三週間います', '一時間ぐらいかかります'] },
  },
  {
    id: 'te',
    ja: '飲んで',
    nom: 'La forme en て',
    pourquoi: 'Elle enchaîne deux actions, elle demande, elle dit « en train de ». Avec elle, une phrase d’un seul morceau en devient deux.',
    pages: [
      {
        titre: 'Groupe 1 : cinq sons',
        dit: 'C’est la dernière syllabe de la forme courte qui décide.',
        lignes: [
          l('う・つ・る → って', '買って', '買う'),
          l('む・ぶ・ぬ → んで', '飲んで', '飲む'),
          l('く → いて', '書いて', '書く'),
          l('ぐ → いで', '泳いで', '泳ぐ'),
          l('す → して', '話して', '話す'),
        ],
      },
      {
        titre: 'Le reste est facile',
        dit: 'Groupe 2 : る devient て. Trois verbes à part.',
        lignes: [
          l('Groupe 2', '食べて', '食べる'),
          l('Groupe 2', '見て', '見る'),
          l('À part', 'して', 'する'),
          l('À part', '来[き]て', '来[く]る'),
          l('À part', '行って', '行く'),
        ],
      },
      {
        titre: 'Pour allonger tes phrases',
        dit: 'Première action en て, deuxième au temps que tu veux. Une seule fin de phrase, à la fin.',
        exemple: ['家に帰って、ゲームをしました。', 'Je suis rentré et j’ai joué.'],
      },
    ],
    tri: [
      ['飲む → ?', ['飲って', '飲んで'], 1, 'む devient んで.'],
      ['帰る → ?', ['帰って', '帰て'], 0, 'Groupe 1 : る devient って.'],
      ['書く → ?', ['書いて', '書って'], 0, 'く devient いて.'],
      ['行く → ?', ['行いて', '行って'], 1, 'La seule exception en く.'],
      ['寝る → ?', ['寝て', '寝って'], 0, 'Groupe 2 : る devient て.'],
      ['話す → ?', ['話って', '話して'], 1, 'す devient して.'],
    ],
    dire: [
      d(TE, '飲む', '飲[の]んで', 'む devient んで.', 'boire'),
      d(TE, '買う', '買[か]って', 'う devient って.', 'acheter'),
      d(TE, '書く', '書[か]いて', 'く devient いて.', 'écrire'),
      d(TE, '食べる', '食[た]べて', 'Groupe 2 : る devient て.', 'manger'),
      d(TE, '帰る', '帰[かえ]って', 'Groupe 1 : る devient って.', 'rentrer'),
      d(TE, '話す', '話[はな]して', 'す devient して.', 'parler'),
      d(TE, '行く', '行[い]って', 'À part : 行って.', 'aller'),
      d(TE, '待つ', '待[ま]って', 'つ devient って.', 'attendre'),
      d(TE, '遊ぶ', '遊[あそ]んで', 'ぶ devient んで.', 's’amuser'),
      d('En phrase', 'Attendez un peu, s’il vous plaît.', '{ちょっと|少[すこ]し}待[ま]ってください', '待つ → 待って, puis ください.'),
      d('En phrase', 'J’ai mangé et j’ai dormi.', '食[た]べて{、|}寝[ね]{ました|た}', 'La première action en て.'),
      d('En phrase', 'Je suis rentré et j’ai étudié.', '帰[かえ]って{、|}勉強[べんきょう]{しました|した}', '帰る → 帰って.'),
    ],
    toi: [
      {
        consigne: 'Raconte deux choses que tu as faites aujourd’hui, en une phrase, avec て.',
        exemple: ['朝ご飯を食べて、日本語を勉強しました。', 'J’ai pris le petit déjeuner et j’ai étudié le japonais.'],
      },
      {
        consigne: 'Demande quelque chose à Riho, avec ～てください.',
        exemple: ['もう少しゆっくり話してください。', 'Parlez un peu plus lentement, s’il vous plaît.'],
      },
    ],
    juge: { sens: 'enchaîner deux actions, ou demander, avec la forme en て', jointures: ['V-て、V-ました', 'V-てください'] },
  },
  {
    id: 'ta',
    ja: '行った、行かなかった',
    nom: 'Le passé court',
    pourquoi: '« Je pense qu’il est parti », « j’ai déjà fait ça » : ました ne peut pas aller au milieu de la phrase.',
    pages: [
      {
        titre: 'Prends て, change la fin',
        dit: 'Le passé court suit exactement la forme en て : て devient た, で devient だ.',
        lignes: [l('Boire', '飲んだ', '飲んで'), l('Aller', '行った', '行って'), l('Manger', '食べた', '食べて'), l('Faire', 'した', 'して')],
      },
      {
        titre: 'Je n’ai pas… : なかった',
        dit: 'Pars de la négation courte : ない devient なかった.',
        lignes: [l('Boire', '飲まなかった', '飲まない'), l('Aller', '行かなかった', '行かない'), l('Voir', '見なかった', '見ない')],
      },
      {
        titre: '« J’ai déjà… » : たことがあります',
        dit: 'Le passé court, puis ことがあります. Pour « je n’ai jamais », la fin devient ことがありません.',
        lignes: [l('J’ai déjà travaillé', '働いたことがあります'), l('Je n’en ai jamais bu', '飲んだことがありません')],
      },
    ],
    tri: [
      ['飲む, au passé', ['飲んだ', '飲んた'], 0, 'で devient だ.'],
      ['Je n’y suis pas allé.', ['行かないだった', '行かなかった'], 1, 'ない devient なかった.'],
      ['J’ai déjà mangé des sushis.', ['すしを食べることがあります', 'すしを食べたことがあります'], 1, 'Le passé court devant ことがあります.'],
      ['帰る, au passé', ['帰った', '帰た'], 0, '帰って, donc 帰った.'],
      ['Je pense qu’il est parti.', ['帰りましたと思います', '帰ったと思います'], 1, 'Devant と, le passé court.'],
      ['話す, au passé', ['話した', '話すた'], 0, '話して, donc 話した.'],
    ],
    dire: [
      d('Au passé, forme courte', '行く', '行[い]った', '行って, donc 行った.', 'aller'),
      d('Au passé, forme courte', '飲む', '飲[の]んだ', '飲んで, donc 飲んだ.', 'boire'),
      d('Au passé, forme courte', '食べる', '食[た]べた', '食べて, donc 食べた.', 'manger'),
      d('Je n’ai pas…, forme courte', '行く', '行[い]かなかった', '行かない, donc 行かなかった.', 'aller'),
      d('Au passé, forme courte', '話す', '話[はな]した', '話して, donc 話した.', 'parler'),
      d('Je n’ai pas…, forme courte', '見る', '見[み]なかった', '見ない, donc 見なかった.', 'regarder'),
      d('Au passé, forme courte', '書く', '書[か]いた', '書いて, donc 書いた.', 'écrire'),
      d('Je n’ai pas…, forme courte', '買う', '買[か]わなかった', '買わない, donc 買わなかった.', 'acheter'),
      d('En phrase', 'Je pense qu’il est rentré.', '{彼[かれ]は|}{もう|}帰[かえ]ったと思[おも]{います|う}', 'Devant と : 帰った.'),
      d('En phrase', 'J’ai déjà mangé des sushis.', '{寿司[すし]|お寿司[すし]}を食[た]べたことがあ{ります|る}', '食べた, puis ことがあります.'),
      d(
        'En phrase',
        'Je n’ai jamais bu de saké.',
        '日本酒[にほんしゅ]{を|は}飲[の]んだことが{ありません|ない|ないです}',
        '飲んだ, puis ことがありません.',
      ),
      d('En phrase', 'J’ai déjà travaillé.', '働[はたら]いたことがあ{ります|る}', '働いた, puis ことがあります.'),
    ],
    toi: [
      {
        consigne: 'Dis une chose que tu as déjà faite dans ta vie, avec ～たことがあります.',
        exemple: ['日本のアニメを日本語で見たことがあります。', 'J’ai déjà regardé un anime en japonais.'],
      },
      {
        consigne: 'Dis une chose que tu n’as jamais faite, avec ～たことがありません.',
        exemple: ['富士山に登ったことがありません。', 'Je n’ai jamais gravi le mont Fuji.'],
      },
    ],
    juge: { sens: 'avoir déjà fait, ou n’avoir jamais fait', jointures: ['V-た + ことがあります', 'V-た + ことがありません'] },
  },
  {
    id: 'adj',
    ja: '高い車、静かな町',
    nom: 'Les deux familles d’adjectifs',
    pourquoi: 'Tout dépend de la famille : い ou な. Une fois qu’elle est claire, il n’y a plus rien à deviner.',
    pages: [
      {
        titre: 'い ou な ?',
        dit: 'Le mot finit par い : famille い. Sinon : famille な. Trois faux amis finissent par い et sont pourtant en な.',
        lignes: [l('Famille い', '高い・楽しい・難しい'), l('Famille な', '静か・便利・好き・大変'), l('Faux amis, en な', 'きれい・嫌い・有名')],
      },
      {
        titre: 'Devant un nom',
        dit: 'い se colle directement. な se montre.',
        lignes: [l('Une voiture chère', '高い車', '高い'), l('Une ville calme', '静かな町', '静か'), l('Une jolie ville', 'きれいな町', 'きれい')],
      },
      {
        titre: 'Ce n’est pas…',
        dit: 'Famille い : い devient くない. Famille な : le mot ne bouge pas, じゃない.',
        lignes: [l('Pas cher', '高くない', '高い'), l('Pas calme', '静かじゃない', '静か'), l('Pas bien', 'よくない', 'いい')],
      },
    ],
    tri: [
      ['便利', ['Famille い', 'Famille な'], 1, 'Pas de い à la fin.'],
      ['きれい', ['Famille い', 'Famille な'], 1, 'Un des faux amis : きれいな町.'],
      ['楽しい', ['Famille い', 'Famille な'], 0, '楽しい, 楽しくない.'],
      ['Une ville calme', ['静かな町', '静か町'], 0, 'Famille な : な devant le nom.'],
      ['Ce n’est pas cher.', ['高いじゃない', '高くない'], 1, 'Famille い : くない.'],
      ['Ce n’est pas pratique.', ['便利じゃない', '便利くない'], 0, 'Famille な : le mot ne bouge pas.'],
      ['Une personne connue', ['有名い人', '有名な人'], 1, '有名 est en な, même si on entend « i ».'],
    ],
    dire: [
      d('Un adjectif, un nom', 'une ville calme', '静[しず]かな町[まち] / 静[しず]かな街[まち]', 'Famille な : な devant le nom.'),
      d('Un adjectif, un nom', 'une voiture chère', '高[たか]い車[くるま]', 'Famille い : rien entre les deux.'),
      d('Ce n’est pas…', 'difficile', '難[むずか]しくない{|です} / 難[むずか]しくありません', 'Famille い : い devient くない.'),
      d('Ce n’est pas…', 'pratique', '便利[べんり]{じゃ|では}ない{|です} / 便利[べんり]{じゃ|では}ありません', 'Famille な : じゃない.'),
      d('Un adjectif, un nom', 'une jolie ville', 'きれいな{町[まち]|街[まち]}', 'きれい, faux ami : famille な.'),
      d('Un adjectif, un nom', 'un jeu amusant', '{楽[たの]しい|面白[おもしろ]い}ゲーム', 'Famille い : rien entre les deux.'),
      d('Ce n’est pas…', 'cher', '高[たか]くない{|です} / 高[たか]くありません', 'Famille い : い devient くない.'),
      d('Un adjectif, un nom', 'une personne connue', '有名[ゆうめい]な人[ひと]', '有名, faux ami : famille な.'),
      d('Ce n’est pas…', 'bon (à manger)', 'おいしくない{|です} / 美味[おい]しくない{|です} / おいしくありません', 'Famille い : い devient くない.'),
      d('Ce n’est pas…', 'calme', '静[しず]か{じゃ|では}ない{|です} / 静[しず]か{じゃ|では}ありません', 'Famille な : じゃない.'),
      d('En phrase', 'C’est un travail simple.', '簡単[かんたん]な仕事[しごと]{です|だ|}', '簡単 est en な.'),
      d(
        'En phrase',
        'Je n’aime pas trop.',
        'あまり好[す]き{じゃ|では}ない{|です} / あまり好[す]き{じゃ|では}ありません',
        '好き est en な : じゃない.',
      ),
    ],
    toi: [
      { consigne: 'Décris ta ville avec un adjectif devant 町[まち].', exemple: ['静かな町に住んでいます。', 'J’habite dans une ville calme.'] },
      {
        consigne: 'Dis ce que quelque chose n’est pas : un jeu, un plat, ton travail.',
        exemple: ['このゲームはあまり難しくないです。', 'Ce jeu n’est pas très difficile.'],
      },
    ],
    juge: {
      sens: 'un adjectif devant un nom, ou à la négation',
      jointures: ['adjectif en い + nom', 'adjectif + な + nom', '～くない', '～じゃない'],
    },
  },
  {
    id: 'adjpasse',
    ja: '楽しかった、静かでした',
    nom: '« C’était… »',
    pourquoi: 'Raconter ta semaine, c’est surtout dire comment c’était. La famille de l’adjectif décide encore.',
    pages: [
      {
        titre: 'C’était',
        dit: 'Famille い : い devient かった, et です peut suivre. Famille な et noms : でした.',
        lignes: [
          l('Amusant', '楽しかったです', '楽しい'),
          l('Bien', 'よかったです', 'いい'),
          l('Calme', '静かでした', '静か'),
          l('Un jour de repos', '休みでした', '休み'),
        ],
      },
      {
        titre: 'Ce n’était pas',
        dit: 'Toujours pareil : ない devient なかった.',
        lignes: [l('Cher', '高くなかったです', '高くない'), l('Calme', '静かじゃなかったです', '静かじゃない')],
      },
      {
        titre: 'Relier deux adjectifs',
        dit: 'い devient くて. Famille な : で. Une phrase de deux morceaux, sans effort.',
        exemple: ['安くて、おいしかったです。', 'C’était bon marché et délicieux.'],
      },
    ],
    tri: [
      ['C’était amusant.', ['楽しいでした', '楽しかったです'], 1, 'C’est l’adjectif qui change, pas です.'],
      ['C’était calme.', ['静かでした', '静かかったです'], 0, 'Famille な : でした.'],
      ['C’était bien.', ['いかったです', 'よかったです'], 1, 'いい devient よかった.'],
      ['Ce n’était pas cher.', ['高くなかったです', '高いじゃなかったです'], 0, '高くない, donc 高くなかった.'],
      ['C’était un jour de repos.', ['休みかったです', '休みでした'], 1, 'Un nom : でした.'],
      ['C’est bon marché et bon.', ['安くておいしい', '安いでおいしい'], 0, 'い devient くて.'],
    ],
    dire: [
      d('C’était…', 'amusant', '{楽[たの]しかった|面白[おもしろ]かった}{です|}', 'い devient かった.'),
      d('C’était…', 'calme', '静[しず]か{でした|だった}', 'Famille な : でした.'),
      d('C’était…', 'délicieux', '{おいしかった|美味[おい]しかった}{です|}', 'い devient かった.'),
      d('Ce n’était pas…', 'cher', '高[たか]くなかった{です|} / 高[たか]くありませんでした', '高くない, donc 高くなかった.'),
      d('C’était…', 'bien', '{よかった|良[よ]かった}{です|}', 'いい devient よかった.'),
      d(
        'Ce n’était pas…',
        'facile',
        '簡単[かんたん]{じゃ|では}なかった{です|} / 簡単[かんたん]{じゃ|では}ありませんでした',
        'Famille な : じゃなかった.',
      ),
      d('C’était…', 'long', '長[なが]かった{です|}', 'い devient かった.'),
      d('C’était…', 'un jour de repos', '休[やす]み{でした|だった}', 'Un nom : でした.'),
      d('Ce n’était pas…', 'intéressant', '面白[おもしろ]くなかった{です|} / 面白[おもしろ]くありませんでした', '面白くない, donc 面白くなかった.'),
      d('En phrase', 'La semaine dernière, j’étais occupé.', '先週[せんしゅう]は忙[いそが]しかった{です|}', 'い devient かった.'),
      d('En phrase', 'C’était bon marché et délicieux.', '安[やす]くて{、|}{おいしかった|美味[おい]しかった}{です|}', '安い devient 安くて.'),
      d('C’était…', 'difficile', '難[むずか]しかった{です|}', 'い devient かった.'),
    ],
    toi: [
      {
        consigne: 'Dis comment était ta journée d’hier.',
        exemple: ['昨日は忙しかったですが、楽しかったです。', 'Hier, c’était chargé, mais amusant.'],
      },
      {
        consigne: 'Dis comment était le dernier film, épisode ou jeu que tu as fini, avec deux adjectifs.',
        exemple: ['長くて、少し難しかったです。', 'C’était long et un peu difficile.'],
      },
    ],
    juge: {
      sens: 'un adjectif ou un nom au passé',
      jointures: ['adjectif en い : ～かったです', 'adjectif en な ou nom : ～でした', '～くて / ～で pour relier'],
    },
  },
  {
    id: 'ba',
    ja: '行けば',
    nom: 'La forme en ば',
    pourquoi: '« Si je… », « j’aurais dû » : une seule forme pour les deux, et tu l’as déjà bien commencée.',
    pages: [
      {
        titre: 'Le « u » devient « e », puis ば',
        dit: 'Groupe 1 : la dernière syllabe passe en « e ». Groupe 2 : る devient れば.',
        lignes: [
          l('Groupe 1', '行けば', '行く'),
          l('Groupe 1', '会えば', '会う'),
          l('Groupe 1', '読めば', '読む'),
          l('Groupe 2', '食べれば', '食べる'),
          l('À part', 'すれば', 'する'),
          l('À part', '来[く]れば', '来[く]る'),
        ],
      },
      {
        titre: 'Adjectifs et négation : ければ',
        dit: 'Tout ce qui finit par い, ない compris, fait ければ.',
        lignes: [
          l('Si c’est bon marché', '安ければ', '安い'),
          l('Si je n’y vais pas', '行かなければ', '行かない'),
          l('Si c’est bien', 'よければ', 'いい'),
        ],
      },
      {
        titre: '« J’aurais dû » : ばよかった',
        dit: 'Le regret, c’est la même forme, plus よかったです : « si j’avais fait ça, ç’aurait été bien ».',
        exemple: ['もっと早く寝ればよかったです。', 'J’aurais dû me coucher plus tôt.'],
      },
    ],
    tri: [
      ['会う → ?', ['会うば', '会えば'], 1, 'う devient え, puis ば.'],
      ['食べる → ?', ['食べれば', '食べば'], 0, 'Groupe 2 : る devient れば.'],
      ['安い → ?', ['安いば', '安ければ'], 1, 'い devient ければ.'],
      ['行かない → ?', ['行かなければ', '行かないば'], 0, 'ない devient なければ.'],
      ['J’aurais dû étudier.', ['勉強したばよかった', '勉強すればよかった'], 1, 'する devient すれば.'],
      ['待つ → ?', ['待てば', '待つれば'], 0, 'つ devient て, puis ば.'],
    ],
    dire: [
      d('Si je…', '行く', '行[い]けば', 'く devient け, puis ば.', 'aller'),
      d('Si je…', '会う', '会[あ]えば', 'う devient え, puis ば.', 'voir quelqu’un'),
      d('Si je…', '食べる', '食[た]べれば', 'Groupe 2 : る devient れば.', 'manger'),
      d('Si je…', '読む', '読[よ]めば', 'む devient め, puis ば.', 'lire'),
      d('Si c’est…', '安い', '安[やす]ければ', 'い devient ければ.', 'bon marché'),
      d('Si je…', '話す', '話[はな]せば', 'す devient せ, puis ば.', 'parler'),
      d('Si je…', 'する', 'すれば', 'À part : すれば.', 'faire'),
      d('Si je ne… pas', '行く', '行[い]かなければ', 'ない devient なければ.', 'aller'),
      d('J’aurais dû…', 'étudier davantage', 'もっと勉強[べんきょう]すればよかった{です|}', 'する devient すれば, puis よかった.'),
      d('J’aurais dû…', 'dormir', '寝[ね]ればよかった{です|}', '寝る devient 寝れば, puis よかった.'),
      d('J’aurais dû…', 'l’acheter', '買[か]えばよかった{です|}', '買う devient 買えば, puis よかった.'),
      d('En phrase', 'Qu’est-ce que je dois faire ?', 'どうすればいい{ですか|}', 'どう, すれば, いいですか.'),
    ],
    toi: [
      {
        consigne: 'Dis un regret de cette année, avec もっと ～ばよかったです.',
        exemple: ['もっと友達と遊べばよかったです。', 'J’aurais dû passer plus de temps avec mes amis.'],
      },
      { consigne: 'Complète avec ta vie : 時間があれば、…', exemple: ['時間があれば、ゲームをしたいです。', 'Si j’ai le temps, j’aimerais jouer.'] },
    ],
    juge: { sens: 'la condition en ば, ou le regret ～ばよかった', jointures: ['V-ば', 'adjectif : ～ければ', 'V-ばよかったです'] },
  },
  {
    id: 'pot',
    ja: '話せる',
    nom: 'Pouvoir, savoir faire',
    pourquoi: '« Je n’arrive pas à le dire », tu le dis en français à chaque blocage. En japonais, c’est un seul mot : 言えません.',
    pages: [
      {
        titre: 'Le « u » devient « eru »',
        dit: 'Le même « e » que pour ば. Groupe 2 : られる.',
        lignes: [
          l('Groupe 1', '話せる', '話す'),
          l('Groupe 1', '読める', '読む'),
          l('Groupe 1', '言える', '言う'),
          l('Groupe 2', '食べられる', '食べる'),
          l('À part', 'できる', 'する'),
          l('À part', '来[こ]られる', '来[く]る'),
        ],
      },
      {
        titre: 'Ensuite, c’est un verbe du groupe 2',
        dit: 'Ce qu’on sait faire prend plutôt が.',
        lignes: [
          l('Je sais lire les kanji', '漢字が読めます'),
          l('Je n’arrive pas à le dire', '言えません'),
          l('Je n’ai pas pu dormir', '寝られませんでした'),
        ],
      },
      {
        titre: '« J’y arrive maintenant » : ようになりました',
        dit: 'Le progrès : la forme « pouvoir », puis ようになりました.',
        exemple: ['日本語が少し話せるようになりました。', 'J’arrive maintenant à parler un peu japonais.'],
      },
    ],
    tri: [
      ['読む → pouvoir', ['読める', '読まれる'], 0, 'む devient め, puis る.'],
      ['食べる → pouvoir', ['食べえる', '食べられる'], 1, 'Groupe 2 : られる.'],
      ['Je n’arrive pas à le dire.', ['言いません', '言えません'], 1, '言いません : « je ne le dis pas ».'],
      ['Je sais lire les kanji.', ['漢字が読めます', '漢字に読めます'], 0, 'Ce qu’on sait faire prend が.'],
      ['する → pouvoir', ['できる', 'すれる'], 0, 'À part : できる.'],
      ['書く → pouvoir', ['書ける', '書きれる'], 0, 'く devient け, puis る.'],
    ],
    dire: [
      d('Je peux…', '話す', '話[はな]せ{る|ます}', 'す devient せ, puis る.', 'parler'),
      d('Je peux…', '読む', '読[よ]め{る|ます}', 'む devient め, puis る.', 'lire'),
      d('Je peux…', '食べる', '食[た]べ{られる|られます|れる|れます}', 'Groupe 2 : られる.', 'manger'),
      d('Je ne peux pas…', '行く', '行[い]け{ない|ません|ないです}', '行ける, donc 行けない.', 'aller'),
      d('Je peux…', 'する', 'でき{る|ます}', 'À part : できる.', 'faire'),
      d('Je ne peux pas…', '言う', '言[い]え{ない|ません|ないです}', '言える, donc 言えない.', 'dire'),
      d('Je peux…', '書く', '書[か]け{る|ます}', 'く devient け, puis る.', 'écrire'),
      d('Je peux…', '泳ぐ', '泳[およ]げ{る|ます}', 'ぐ devient げ, puis る.', 'nager'),
      d('En phrase', 'Je sais lire les kanji.', '漢字[かんじ]{が|を|は}読[よ]め{ます|る}', 'が, puis 読めます.'),
      d(
        'En phrase',
        'Hier, je n’ai pas pu dormir.',
        '昨日[きのう]{は|、|}{寝[ね]られ|寝[ね]れ|眠[ねむ]れ}{ませんでした|なかった|なかったです}',
        '寝られる, donc 寝られませんでした.',
      ),
      d('En phrase', 'Demain, je ne peux pas y aller.', '明日[あした]{は|、|}行[い]け{ません|ない|ないです}', '行ける, donc 行けません.'),
      d('En phrase', 'J’arrive maintenant à lire.', '読[よ]めるようにな{りました|った}', '読める, puis ようになりました.'),
    ],
    toi: [
      {
        consigne: 'Dis une chose que tu sais bien faire, avec la forme « pouvoir ».',
        exemple: ['日本語の記事が読めます。', 'Je sais lire des articles en japonais.'],
      },
      {
        consigne: 'Dis une chose que tu n’arrives pas encore à faire, avec まだ.',
        exemple: ['まだ日本語でうまく説明できません。', 'Je n’arrive pas encore à bien expliquer en japonais.'],
      },
    ],
    juge: { sens: 'pouvoir, savoir faire', jointures: ['V potentiel : 話せる, 食べられる, できる', 'まだ + V potentiel à la négation'] },
  },
];
