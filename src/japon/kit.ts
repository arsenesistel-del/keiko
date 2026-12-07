// Le kit Japon : les phrases du voyage, par situation, à sortir vite (moins de 2 s au micro).
// Chaque situation devient un pseudo-kata (drapeau kit) dont les phrases sont des exercices
// du palier 3 : une idée en français, la phrase polie en japonais. DESIGN.md, section 8.
// Ne jamais retirer ni réordonner une phrase, seulement en ajouter.

import type { Kata } from '../kata/catalogue';
import type { Ex3 } from '../kata/construire';

interface Situation {
  id: string;
  ja: string;
  fr: string;
  /** Rôle que l'IA joue dans la conversation à mission. */
  role: string;
  /** Missions possibles, en français. */
  missions: string[];
  phrases: Ex3[];
}

export const SITUATIONS: Situation[] = [
  {
    id: 'konbini',
    ja: 'コンビニ',
    fr: 'Konbini',
    role: 'employé de konbini',
    missions: [
      'Achète un bentō, fais-le réchauffer, refuse le sac et paie par carte.',
      'Demande où sont les piles, puis demande si tu peux payer avec Suica.',
    ],
    phrases: [
      ["Un sac, s'il vous plaît.", '袋をください|ふくろをください / 袋をお願いします|ふくろをおねがいします / 袋お願いします|ふくろおねがいします'],
      ['Pas besoin de sac.', '袋はいりません|ふくろはいりません / 袋は大丈夫です|ふくろはだいじょうぶです'],
      ['Pouvez-vous le réchauffer ?', '温めてください|あたためてください / 温めてもらえますか|あたためてもらえますか'],
      ['Je paie par carte.', 'カードでお願いします|かーどでおねがいします / カードで払います|かーどではらいます'],
      ["Je n'ai pas de carte de fidélité.", 'ポイントカードはありません|ぽいんとかーどはありません / ポイントカードは持っていません|ぽいんとかーどはもっていません'],
      ["Des baguettes, s'il vous plaît.", 'お箸をください|おはしをください / お箸をお願いします|おはしをおねがいします / 箸をお願いします|はしをおねがいします'],
      ['Où sont les toilettes ?', 'トイレはどこですか|といれはどこですか'],
      ['Je cherche des piles.', '電池を探しています|でんちをさがしています / 電池はありますか|でんちはありますか'],
      ["Le reçu, ce n'est pas la peine.", 'レシートはいりません|れしーとはいりません / レシートは大丈夫です|れしーとはだいじょうぶです'],
      ['Je peux payer avec Suica ?', 'スイカで払えますか|すいかではらえますか / スイカは使えますか|すいかはつかえますか'],
    ],
  },
  {
    id: 'restaurant',
    ja: '飲食店',
    fr: 'Restaurant et izakaya',
    role: 'serveur ou serveuse d’un izakaya',
    missions: [
      'Entre à deux, demande la recommandation, commande deux bières, puis l’addition en payant séparément.',
      'Commande un plat en signalant que tu es allergique aux crevettes.',
    ],
    phrases: [
      ['Nous sommes deux.', '二人です|ふたりです / 二名です|にめいです'],
      ["Non-fumeur, s'il vous plaît.", '禁煙席をお願いします|きんえんせきをおねがいします / 禁煙でお願いします|きんえんでおねがいします'],
      ['Je peux avoir le menu ?', 'メニューをください|めにゅーをください / メニューをお願いします|めにゅーをおねがいします'],
      ["Qu'est-ce que vous recommandez ?", 'おすすめは何ですか|おすすめはなんですか / おすすめはありますか'],
      ['Je prends ça.', 'これをください / これにします / これをお願いします|これをおねがいします'],
      ["Une bière, s'il vous plaît.", 'ビールを一つください|びーるをひとつください / ビールをお願いします|びーるをおねがいします / 生ビールをください|なまびーるをください'],
      ['Je suis allergique aux crevettes.', 'えびのアレルギーがあります|えびのあれるぎーがあります / えびアレルギーです|えびあれるぎーです'],
      ["L'addition, s'il vous plaît.", 'お会計をお願いします|おかいけいをおねがいします / お会計お願いします|おかいけいおねがいします / お勘定をお願いします|おかんじょうをおねがいします'],
      ['On paie séparément.', '別々でお願いします|べつべつでおねがいします / 別々に払います|べつべつにはらいます'],
      ["C'était délicieux (en partant).", 'ごちそうさまでした / おいしかったです'],
    ],
  },
  {
    id: 'hotel',
    ja: 'ホテル',
    fr: 'Hôtel',
    role: 'réceptionniste d’un hôtel',
    missions: [
      'Fais ton check-in (réservation au nom de Dupont), demande si le petit-déjeuner est compris et à quelle heure est le check-out.',
      'La clim de ta chambre ne marche pas : signale-le et demande à changer de chambre.',
    ],
    phrases: [
      ["J'ai une réservation au nom de Dupont.", 'デュポンの名前で予約しています|でゅぽんのなまえでよやくしています / デュポンで予約しています|でゅぽんでよやくしています'],
      ['Je voudrais faire le check-in.', 'チェックインをお願いします|ちぇっくいんをおねがいします / チェックインしたいです|ちぇっくいんしたいです'],
      ['Le check-out, c’est à quelle heure ?', 'チェックアウトは何時ですか|ちぇっくあうとはなんじですか'],
      ['Le petit-déjeuner est compris ?', '朝食は付いていますか|ちょうしょくはついていますか / 朝ご飯は付いていますか|あさごはんはついていますか'],
      ['Pouvez-vous garder mes bagages ?', '荷物を預かってもらえますか|にもつをあずかってもらえますか / 荷物を預けてもいいですか|にもつをあずけてもいいですか'],
      ['Quel est le mot de passe du wifi ?', 'ワイファイのパスワードは何ですか|わいふぁいのぱすわーどはなんですか'],
      ['La clim ne marche pas.', 'エアコンが動きません|えあこんがうごきません / エアコンがつきません|えあこんがつきません'],
      ["J'ai perdu la clé de ma chambre.", '部屋の鍵をなくしました|へやのかぎをなくしました'],
      ['Je voudrais rester une nuit de plus.', 'もう一泊したいです|もういっぱくしたいです / もう一泊できますか|もういっぱくできますか'],
      ['Pouvez-vous m’appeler un taxi ?', 'タクシーを呼んでもらえますか|たくしーをよんでもらえますか / タクシーを呼んでください|たくしーをよんでください'],
    ],
  },
  {
    id: 'gare',
    ja: '駅',
    fr: 'Gare',
    role: 'employé au guichet d’une gare JR',
    missions: [
      'Achète un billet pour Kyôto en place réservée, côté fenêtre, et demande le quai.',
      'Tu as raté ton train : explique-le et demande le suivant.',
    ],
    phrases: [
      ["Un billet pour Kyôto, s'il vous plaît.", '京都までの切符をください|きょうとまでのきっぷをください / 京都まで一枚お願いします|きょうとまでいちまいおねがいします'],
      ["C'est quel quai pour Ôsaka ?", '大阪行きは何番線ですか|おおさかゆきはなんばんせんですか'],
      ['Ce train s’arrête à Shinjuku ?', 'この電車は新宿に止まりますか|このでんしゃはしんじゅくにとまりますか'],
      ['Le prochain train, c’est à quelle heure ?', '次の電車は何時ですか|つぎのでんしゃはなんじですか / 次の電車は何時に出ますか|つぎのでんしゃはなんじにでますか'],
      ["Une place réservée, s'il vous plaît.", '指定席をお願いします|していせきをおねがいします'],
      ["Côté fenêtre, s'il vous plaît.", '窓側の席をお願いします|まどがわのせきをおねがいします / 窓側でお願いします|まどがわでおねがいします'],
      ["J'ai raté mon train.", '電車に乗り遅れました|でんしゃにのりおくれました'],
      ['Où sont les consignes à bagages ?', 'コインロッカーはどこですか|こいんろっかーはどこですか'],
      ['Où est-ce que je change ?', 'どこで乗り換えますか|どこでのりかえますか / どの駅で乗り換えればいいですか|どのえきでのりかえればいいですか'],
      ['Il faut combien de temps jusqu’à Nara ?', '奈良までどのくらいかかりますか|ならまでどのくらいかかりますか'],
    ],
  },
  {
    id: 'chemin',
    ja: '道',
    fr: 'Demander son chemin',
    role: 'passant dans une rue de Tokyo',
    missions: ['Tu es perdu : demande où est la gare, si c’est loin et combien de minutes à pied.'],
    phrases: [
      ['Excusez-moi, la gare, c’est par où ?', 'すみません、駅はどこですか|すみません、えきはどこですか / すみません、駅はどちらですか|すみません、えきはどちらですか'],
      ["C'est loin d'ici ?", 'ここから遠いですか|ここからとおいですか'],
      ['On peut y aller à pied ?', '歩いて行けますか|あるいていけますか'],
      ['Je suis perdu.', '道に迷いました|みちにまよいました / 迷ってしまいました|まよってしまいました'],
      ['Vous pouvez me montrer sur la carte ?', '地図で教えてもらえますか|ちずでおしえてもらえますか / 地図で教えてください|ちずでおしえてください'],
      ['Je tourne à droite au feu ?', '信号を右に曲がりますか|しんごうをみぎにまがりますか'],
      ["Il y a un konbini près d'ici ?", 'この近くにコンビニはありますか|このちかくにこんびにはありますか'],
      ['Ça fait combien de minutes à pied ?', '歩いて何分ですか|あるいてなんぷんですか / 歩いて何分くらいですか|あるいてなんぷんくらいですか'],
      ['Vous pouvez répéter plus lentement ?', 'もう少しゆっくり言ってもらえますか|もうすこしゆっくりいってもらえますか / もう一度ゆっくりお願いします|もういちどゆっくりおねがいします'],
      ['Merci, vous m’avez bien aidé.', 'ありがとうございます、助かりました|ありがとうございます、たすかりました / 助かりました|たすかりました'],
    ],
  },
  {
    id: 'magasin',
    ja: '買い物',
    fr: 'Magasin',
    role: 'vendeur ou vendeuse dans un magasin de vêtements',
    missions: ['Essaie une veste, demande une taille au-dessus et une autre couleur, puis achète-la détaxée.'],
    phrases: [
      ['Je regarde juste, merci.', '見ているだけです|みているだけです'],
      ['Je peux l’essayer ?', '試着してもいいですか|しちゃくしてもいいですか / 試着できますか|しちゃくできますか'],
      ['Vous avez une taille au-dessus ?', 'もう少し大きいサイズはありますか|もうすこしおおきいさいずはありますか / ワンサイズ大きいのはありますか|わんさいずおおきいのはありますか'],
      ['Vous l’avez dans une autre couleur ?', 'ほかの色はありますか|ほかのいろはありますか / 違う色はありますか|ちがういろはありますか'],
      ["C'est combien ?", 'いくらですか'],
      ['Je peux l’avoir détaxé ?', '免税できますか|めんぜいできますか / 免税になりますか|めんぜいになりますか'],
      ['Vous pouvez faire un paquet cadeau ?', 'プレゼント用に包んでもらえますか|ぷれぜんとようにつつんでもらえますか / プレゼント用に包んでください|ぷれぜんとようにつつんでください'],
      ['Je le prends.', 'これにします / これをください / これを買います|これをかいます'],
      ["C'est un peu cher.", 'ちょっと高いですね|ちょっとたかいですね / 少し高いです|すこしたかいです'],
      ['Je vais réfléchir.', 'ちょっと考えます|ちょっとかんがえます / 少し考えます|すこしかんがえます'],
    ],
  },
  {
    id: 'pharmacie',
    ja: '薬局',
    fr: 'Pharmacie',
    role: 'pharmacien ou pharmacienne',
    missions: ['Tu as de la fièvre et tu tousses depuis hier : explique-le, demande un médicament et comment le prendre.'],
    phrases: [
      ["J'ai mal à la tête.", '頭が痛いです|あたまがいたいです'],
      ["J'ai de la fièvre.", '熱があります|ねつがあります'],
      ['Vous avez un médicament contre le rhume ?', '風邪薬はありますか|かぜぐすりはありますか'],
      ["J'ai mal au ventre.", 'お腹が痛いです|おなかがいたいです'],
      ['Je tousse depuis hier.', '昨日から咳が出ます|きのうからせきがでます'],
      ['Combien de fois par jour ?', '一日に何回飲みますか|いちにちになんかいのみますか / 一日何回ですか|いちにちなんかいですか'],
      ['Avant ou après le repas ?', '食前ですか、食後ですか|しょくぜんですか、しょくごですか'],
      ["Je suis allergique à l'aspirine.", 'アスピリンのアレルギーがあります|あすぴりんのあれるぎーがあります'],
      ['Ça fait dormir ?', '眠くなりますか|ねむくなりますか'],
      ["Où est l'hôpital le plus proche ?", 'いちばん近い病院はどこですか|いちばんちかいびょういんはどこですか / 一番近い病院はどこですか|いちばんちかいびょういんはどこですか'],
    ],
  },
  {
    id: 'probleme',
    ja: 'トラブル',
    fr: 'Problème',
    role: 'policier dans un kōban',
    missions: ['Tu as perdu ton portefeuille dans le train : explique ce qui s’est passé et demande quoi faire.'],
    phrases: [
      ["J'ai perdu mon portefeuille.", '財布をなくしました|さいふをなくしました'],
      ["On m'a volé mon sac.", 'かばんを盗まれました|かばんをぬすまれました'],
      ['Où est le poste de police ?', '交番はどこですか|こうばんはどこですか / 警察署はどこですか|けいさつしょはどこですか'],
      ['Appelez une ambulance !', '救急車を呼んでください|きゅうきゅうしゃをよんでください'],
      ["J'ai oublié mon parapluie dans le train.", '電車に傘を忘れました|でんしゃにかさをわすれました'],
      ['Je ne comprends pas bien le japonais.', '日本語がよく分かりません|にほんごがよくわかりません'],
      ['Vous parlez anglais ?', '英語を話せますか|えいごをはなせますか / 英語は大丈夫ですか|えいごはだいじょうぶですか'],
      ['Vous pouvez m’aider ?', '手伝ってもらえますか|てつだってもらえますか / 助けてください|たすけてください'],
      ['Mon téléphone n’a plus de batterie.', '携帯の充電が切れました|けいたいのじゅうでんがきれました / スマホの電池が切れました|すまほのでんちがきれました'],
      ["C'est une erreur, je n'ai pas commandé ça.", 'これは注文していません|これはちゅうもんしていません / これは頼んでいません|これはたのんでいません'],
    ],
  },
  {
    id: 'conversation',
    ja: '雑談',
    fr: 'Petite conversation',
    role: 'Japonais curieux rencontré dans un bar',
    missions: ['Présente-toi : d’où tu viens, depuis combien de temps tu es au Japon, comment tu as appris le japonais, puis propose d’échanger vos contacts.'],
    phrases: [
      ['Je viens de France.', 'フランスから来ました|ふらんすからきました'],
      ["C'est ma première fois au Japon.", '日本は初めてです|にほんははじめてです'],
      ["J'apprends le japonais tout seul.", '独学で日本語を勉強しています|どくがくでにほんごをべんきょうしています / 一人で日本語を勉強しています|ひとりでにほんごをべんきょうしています'],
      ['Je reste deux semaines.', '二週間います|にしゅうかんいます / 二週間滞在します|にしゅうかんたいざいします'],
      ['Vous avez un endroit à me conseiller ?', 'どこかおすすめの場所はありますか|どこかおすすめのばしょはありますか / おすすめの場所はどこですか|おすすめのばしょはどこですか'],
      ['Je suis étudiant.', '学生です|がくせいです'],
      ["J'adore la cuisine japonaise.", '日本料理が大好きです|にほんりょうりがだいすきです'],
      ['Vous pouvez nous prendre en photo ?', '写真を撮ってもらえますか|しゃしんをとってもらえますか'],
      ["Merci pour aujourd'hui.", '今日はありがとうございました|きょうはありがとうございました'],
      ['On échange nos contacts ?', '連絡先を交換しませんか|れんらくさきをこうかんしませんか / 連絡先を交換してもいいですか|れんらくさきをこうかんしてもいいですか'],
    ],
  },
];

/** Chaque situation, vue comme un kata du palier 3 (drapeau kit). */
export const KATA_KIT: Kata[] = SITUATIONS.map((s) => ({
  id: `kit-${s.id}`,
  ja: s.ja,
  famille: 'moment',
  sens: s.fr,
  jointures: ['Registre poli : です・ます, お願いします, ください'],
  exemple: [s.phrases[0][1].split(' / ')[0].split('|')[0], s.phrases[0][0]],
  cherche: [],
  p1: [],
  p2: [],
  kit: true,
}));

export const CONSTRUIRE_KIT: Record<string, Ex3[]> = Object.fromEntries(SITUATIONS.map((s) => [`kit-${s.id}`, s.phrases]));

export const situationDe = (kataId: string) => SITUATIONS.find((s) => `kit-${s.id}` === kataId);
