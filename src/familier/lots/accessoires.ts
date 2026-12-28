// 装 Ce que la machine donne à porter : la tête, le visage, le cou, l'objet, et trois places nouvelles
// (le dos, les pattes, la queue). Leurs dessins sont dans parures-gacha.ts.

import type { Accessoire, Place } from '../garde-robe';
import { enMachine, type Rarete } from './type';

const a = (rarete: Rarete, place: Place, id: string, ja: string, lu: string, nom: string, dit: string) => ({ rarete, place, id, ja, lu, nom, dit });

export const ACCESSOIRES_GACHA: Accessoire[] = enMachine('a', [
  // ——— Tête ———
  a(1, 'tete', 'ribon', 'リボン', 'リボン', 'Ruban', 'Un gros nœud rouge entre les oreilles.'),
  a(1, 'tete', 'bere', 'ベレー帽', 'ベレーぼう', 'Béret', 'Au Japon, c’est le chapeau des mangakas. En France aussi, il paraît.'),
  a(1, 'tete', 'onigiri', 'おにぎり', 'おにぎり', 'Onigiri', 'Posé en équilibre sur la tête. Il est fourré à la prune.'),
  a(1, 'tete', 'gakuseibou', '学生帽', 'がくせいぼう', 'Casquette d’écolier', 'La casquette noire des lycéens d’autrefois, l’insigne bien astiqué.'),
  a(1, 'tete', 'happa', '葉っぱ', 'はっぱ', 'Feuille', 'Une feuille sur la tête et pouf : c’est comme ça que les renards se transforment.'),
  a(1, 'tete', 'purin', 'プリン', 'プリン', 'Flan', 'Un flan au caramel qui tremble à chaque pas.'),
  a(1, 'tete', 'mugiwara', '麦わら帽子', 'むぎわらぼうし', 'Chapeau de paille', 'Ruban rouge, larges bords. Il se verrait bien roi des pirates.'),
  a(2, 'tete', 'hiyoko', 'ひよこ', 'ひよこ', 'Poussin', 'Il s’est installé là un matin. Personne n’a osé le déranger.'),
  a(2, 'tete', 'kinoko', 'きのこ', 'きのこ', 'Champignon', 'Un chapeau rouge à pois. À ne pas manger.'),
  a(2, 'tete', 'kappa', '河童の皿', 'かっぱのさら', 'Coupelle de kappa', 'Si l’eau se renverse, le kappa perd ses forces. Pas de salto !'),
  a(2, 'tete', 'sugegasa', '菅笠', 'すげがさ', 'Chapeau de voyageur', 'Le grand chapeau de jonc des pèlerins, sur la route du Tōkaidō.'),
  a(2, 'tete', 'heddohon', 'ヘッドホン', 'ヘッドホン', 'Casque audio', 'Il écoute la vidéo du jour. En boucle.'),
  a(2, 'tete', 'hanakanmuri', '花冠', 'はなかんむり', 'Couronne de fleurs', 'Tressée dans un champ, un dimanche.'),
  a(3, 'tete', 'eboshi', '烏帽子', 'えぼし', 'Eboshi', 'Le haut bonnet noir des nobles de Heian et des prêtres shintō.'),
  a(3, 'tete', 'ryuunotsuno', '竜の角', 'りゅうのつの', 'Cornes de dragon', 'Deux bois dorés qui ont poussé pendant la nuit.'),
  a(3, 'tete', 'oukan', '王冠', 'おうかん', 'Couronne', 'Or et rubis. Il a demandé qu’on l’appelle Votre Majesté.'),
  a(4, 'tete', 'tenshinowa', '天使の輪', 'てんしのわ', 'Auréole', 'Elle flotte au-dessus de lui et s’allume quand tu réponds juste.'),
  a(4, 'tete', 'tenkan', '天冠', 'てんかん', 'Diadème céleste', 'Un soleil d’or et ses pampilles, comme les statues des temples.'),
  // ——— Visage ———
  a(1, 'visage', 'sangurasu', 'サングラス', 'サングラス', 'Lunettes de soleil', 'Incognito. Enfin, il croit.'),
  a(1, 'visage', 'hige', '付け髭', 'つけひげ', 'Fausse moustache', 'Très distingué. Personne ne l’a reconnu.'),
  a(1, 'visage', 'hoppe', 'ほっぺ', 'ほっぺ', 'Joues roses', 'Deux ronds roses, comme les poupées kokeshi.'),
  a(2, 'visage', 'gantai', '眼帯', 'がんたい', 'Cache-œil', 'Comme Date Masamune, le dragon borgne du Nord.'),
  a(2, 'visage', 'goguru', 'ゴーグル', 'ゴーグル', 'Lunettes d’aviateur', 'Relevées sur le front, prêtes au décollage.'),
  a(2, 'visage', 'katamegane', '片眼鏡', 'かためがね', 'Monocle', 'Pour lire les tout petits kanji.'),
  a(2, 'visage', 'hyottoko', 'ひょっとこ', 'ひょっとこ', 'Hyottoko', 'Le masque du souffleur de feu, foulard à pois. Il fait rire dans toutes les fêtes.'),
  a(3, 'visage', 'kumadori', '隈取', 'くまどり', 'Maquillage de kabuki', 'Des traits rouges de héros. Il prend la pose et le public crie son nom.'),
  a(3, 'visage', 'hannya', '般若', 'はんにゃ', 'Masque de hannya', 'Une femme devenue démon par jalousie. Vu de biais, le masque semble pleurer.'),
  // ——— Cou ———
  a(1, 'cou', 'bandana', '唐草の風呂敷', 'からくさのふろしき', 'Foulard karakusa', 'Vert à volutes blanches : le balluchon des voleurs de dessins animés.'),
  a(1, 'cou', 'nekutai', 'ネクタイ', 'ネクタイ', 'Cravate', 'Il est en retard au bureau.'),
  a(1, 'cou', 'chounekutai', '蝶ネクタイ', 'ちょうネクタイ', 'Nœud papillon', 'Rouge, comme celui d’un célèbre petit détective.'),
  a(2, 'cou', 'juzu', '数珠', 'じゅず', 'Chapelet', 'De grosses perles de bois de moine pèlerin.'),
  a(2, 'cou', 'koban', '小判', 'こばん', 'Pièce d’or', 'Le koban des chats porte-bonheur. Dix millions de ryō, d’après la gravure.'),
  a(2, 'cou', 'rei', 'レイ', 'レイ', 'Collier de fleurs', 'Des fleurs d’hibiscus. Il revient d’Okinawa.'),
  a(3, 'cou', 'magatama', '勾玉', 'まがたま', 'Magatama', 'Une perle de jade en virgule, l’un des trois trésors sacrés.'),
  a(3, 'cou', 'shimenawa', '注連縄', 'しめなわ', 'Shimenawa', 'La corde sacrée et ses éclairs de papier : ici commence un lieu divin.'),
  // ——— Objet ———
  a(1, 'objet', 'kazaguruma', '風車', 'かざぐるま', 'Moulinet', 'Un moulinet de papier. Il tourne plus vite quand il court.'),
  a(1, 'objet', 'ringoame', 'りんご飴', 'りんごあめ', 'Pomme d’amour', 'Rouge et brillante, achetée au stand de la fête.'),
  a(1, 'objet', 'wataame', '綿飴', 'わたあめ', 'Barbe à papa', 'Un nuage rose sur un bâton. Il en a déjà partout.'),
  a(1, 'objet', 'taiyaki', 'たい焼き', 'たいやき', 'Taiyaki', 'La gaufre en forme de daurade. Tête ou queue d’abord ? Grand débat.'),
  a(1, 'objet', 'uchiwa', '団扇', 'うちわ', 'Éventail d’été', 'On les distribue dans la rue dès juillet.'),
  a(1, 'objet', 'gemuki', 'ゲーム機', 'ゲームき', 'Console', 'Encore une partie. Une seule. Promis.'),
  a(2, 'objet', 'sensu', '扇子', 'せんす', 'Grand éventail', 'Un éventail d’or au soleil rouge, ouvert dans son dos.'),
  a(2, 'objet', 'shamisen', '三味線', 'しゃみせん', 'Shamisen', 'Trois cordes et le son d’Edo.'),
  a(2, 'objet', 'nobori', '幟', 'のぼり', 'Bannière de samouraï', 'Son blason flotte derrière lui, comme à la bataille.'),
  a(2, 'objet', 'gohei', '御幣', 'ごへい', 'Bâton sacré', 'Les bandes de papier plié avec lesquelles le prêtre purifie.'),
  a(3, 'objet', 'oofude', '大筆', 'おおふで', 'Pinceau géant', 'Pour calligraphier des kanji de trois mètres, il faut ce qu’il faut.'),
  a(3, 'objet', 'kitsunebi', '狐火', 'きつねび', 'Feux de renard', 'Trois flammes bleues le suivent. Elles ne brûlent pas.'),
  a(4, 'objet', 'ryuuju', '龍珠', 'りゅうじゅ', 'Perle du dragon', 'La perle qui exauce les vœux. Les dragons la gardent sous le menton.'),
  a(4, 'objet', 'maiken', '舞剣', 'まいけん', 'Lames dansantes', 'Cinq sabres tournent autour de lui, sans jamais se toucher.'),
  // ——— Dos ———
  a(1, 'dos', 'randoseru', 'ランドセル', 'ランドセル', 'Cartable', 'Le cartable rouge des écoliers. Il pèse trois kilos, comme tout le monde.'),
  a(1, 'dos', 'koura', '甲羅', 'こうら', 'Carapace', 'Une carapace de tortue. Dix mille ans de vie, dit le proverbe.'),
  a(1, 'dos', 'furoshiki', '風呂敷包み', 'ふろしきづつみ', 'Balluchon', 'Tout ce qu’il possède tient dans un tissu noué.'),
  a(2, 'dos', 'manto', 'マント', 'マント', 'Cape', 'Une cape rouge doublée d’or, qui claque quand il court.'),
  a(2, 'dos', 'koumori', '蝙蝠の羽', 'こうもりのはね', 'Ailes de chauve-souris', 'En Chine et au vieux Japon, la chauve-souris porte bonheur.'),
  a(2, 'dos', 'tonbo', '蜻蛉の羽', 'とんぼのはね', 'Ailes de libellule', 'La libellule n’avance jamais à reculons : l’insecte préféré des samouraïs.'),
  a(3, 'dos', 'chou', '蝶の羽', 'ちょうのはね', 'Ailes de papillon', 'Grandes, bleues, elles s’ouvrent et se ferment tout doucement.'),
  a(3, 'dos', 'jettopakku', 'ジェットパック', 'ジェットパック', 'Réacteur dorsal', 'Deux réservoirs, une flamme, aucune notice.'),
  a(3, 'dos', 'yoroi', '鎧', 'よろい', 'Armure', 'Des lamelles laquées lacées de soie rouge.'),
  a(3, 'dos', 'hagoromo', '羽衣', 'はごろも', 'Voile céleste', 'Le voile qui permet aux nymphes de remonter au ciel. Un pêcheur en a volé un, jadis.'),
  a(4, 'dos', 'tenshi', '天使の翼', 'てんしのつばさ', 'Ailes d’ange', 'Trois rangs de plumes blanches. Elles battent quand il saute.'),
  a(4, 'dos', 'hououyoku', '鳳凰の翼', 'ほうおうのつばさ', 'Ailes du phénix', 'Des ailes de feu qui ne consument rien.'),
  // ——— Pattes ———
  a(1, 'pattes', 'kutsushita', '靴下', 'くつした', 'Chaussettes', 'Rayées. Et il en a bien quatre, pas une ne s’est perdue.'),
  a(1, 'pattes', 'nagagutsu', '長靴', 'ながぐつ', 'Bottes de pluie', 'Jaunes. Il vise les flaques.'),
  a(1, 'pattes', 'tabi', '足袋', 'たび', 'Tabi', 'Les chaussettes à orteil séparé, blanches comme au théâtre.'),
  a(2, 'pattes', 'geta', '下駄', 'げた', 'Geta', 'カランコロン : on l’entend venir de loin.'),
  a(2, 'pattes', 'suniikaa', 'スニーカー', 'スニーカー', 'Baskets', 'Édition limitée. Quatre exemplaires, tous à ses pattes.'),
  a(3, 'pattes', 'honooashi', '炎の足', 'ほのおのあし', 'Pattes de feu', 'Il laisse des braises là où il marche.'),
  a(4, 'pattes', 'kintoun', '筋斗雲', 'きんとうん', 'Nuage magique', 'Le nuage doré de Son Gokū, l’original : le roi des singes.'),
  // ——— Queue ———
  a(1, 'queue', 'shippuribon', '尻尾のリボン', 'しっぽのリボン', 'Nœud de queue', 'Un nœud rose, bien serré.'),
  a(2, 'queue', 'shippusuzu', '尻尾の鈴', 'しっぽのすず', 'Grelots de queue', 'Impossible de surprendre qui que ce soit, désormais.'),
  a(2, 'queue', 'kinnowa', '金の輪', 'きんのわ', 'Anneaux d’or', 'Deux anneaux gravés, serrés à la base.'),
  a(3, 'queue', 'shippuhoshi', '尻尾の星', 'しっぽのほし', 'Étoile de queue', 'Une étoile tourne au bout, comme une veilleuse.'),
]);
