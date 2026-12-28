// 姿 silhouettes, 後光 auras, 気 traînées et 景 décors de la machine.

import type { Aura, Decor, Particule, SilhouetteLot, Trainee } from '../garde-robe';
import { enMachine, type Rarete } from './type';

const l = (rarete: Rarete, id: string, ja: string, lu: string, nom: string, dit: string) => ({ rarete, id, ja, lu, nom, dit });
const t = (rarete: Rarete, id: NonNullable<Particule>, ja: string, lu: string, nom: string, dit: string) => ({
  ...l(rarete, id, ja, lu, nom, dit),
  particule: id,
});

export const SILHOUETTES_GACHA: SilhouetteLot[] = enMachine('s', [
  l(2, 'shiba', '柴犬', 'しばいぬ', 'Shiba', 'La queue en escargot, les sourcils blancs, l’air très satisfait.'),
  l(2, 'neko', '猫', 'ねこ', 'Chat', 'Moustaches et longue queue fine. Il fait semblant de ne pas t’entendre.'),
  l(2, 'usagi', '兎', 'うさぎ', 'Lapin', 'De très longues oreilles et un pompon. Il saute encore plus volontiers.'),
  l(2, 'tanuki', '狸', 'たぬき', 'Tanuki', 'L’éternel rival du renard : 狐七化け、狸八化け, sept métamorphoses contre huit.'),
  l(2, 'risu', '栗鼠', 'りす', 'Écureuil', 'Une queue plus grosse que lui, et les joues pleines de glands.'),
  l(2, 'panda', 'パンダ', 'パンダ', 'Panda', 'Deux taches d’encre autour des yeux, et une tige de bambou qu’il ne partage pas.'),
  l(
    2,
    'ressa',
    'レッサーパンダ',
    'レッサーパンダ',
    'Petit panda',
    'Le panda roux, celui qui portait le nom en premier. Il lève les bras pour faire peur.',
  ),
  l(2, 'harinezumi', '針鼠', 'はりねずみ', 'Hérisson', 'Des piquants plein le dos. Ils se dressent quand tu rates une particule.'),
  l(2, 'ushi', '牛', 'うし', 'Vache', 'Une cloche au cou, un museau rose. 牛歩, le pas du bœuf : lentement, mais sûrement.'),
  l(3, 'tora', '虎', 'とら', 'Tigre', 'Le caractère 王, le roi, écrit au milieu du front.'),
  l(3, 'shika', '鹿', 'しか', 'Cerf de Nara', 'Des cerisiers fleurissent sur ses bois. Il s’incline pour avoir un biscuit.'),
  l(3, 'uupa', 'ウーパールーパー', 'ウーパールーパー', 'Axolotl', 'Des branchies en plumes et un sourire qui ne s’arrête jamais.'),
  l(3, 'shachi', '鯱', 'しゃち', 'Orque', 'L’aileron au vent. Toutes les quatre secondes, il souffle son petit jet d’eau.'),
  l(3, 'komainu', '狛犬', 'こまいぬ', 'Lion gardien', 'Le lion de pierre devant les sanctuaires. L’un dit 阿, l’autre 吽.'),
  l(3, 'kuma', '熊', 'くま', 'Ours', 'Rond, costaud, amateur de miel et de saumon d’Hokkaidō.'),
  l(3, 'fennec', 'フェネック', 'フェネック', 'Fennec', 'Le renard des sables. Des oreilles pareilles, il entend tes particules de travers.'),
  l(3, 'hitsuji', '羊', 'ひつじ', 'Mouton', '羊が一匹、羊が二匹… Tu dors déjà ?'),
  l(3, 'ookami', '狼', 'おおかみ', 'Loup', 'Crinière et crocs. 大神, le grand dieu des montagnes, se lit pareil.'),
  l(3, 'nuigurumi', 'ぬいぐるみ', 'ぬいぐるみ', 'Peluche', 'Des yeux en boutons, une pièce recousue sur la joue. On l’a beaucoup aimé.'),
  l(3, 'yuurei', '幽霊', 'ゆうれい', 'Fantôme', 'Au Japon, les fantômes n’ont pas de pieds. Il flotte, et il en est ravi.'),
  l(4, 'tenma', '天馬', 'てんま', 'Cheval céleste', 'Des ailes à trois rangs de plumes, une crinière de nuage, des sabots d’or.'),
  l(4, 'houou', '鳳凰', 'ほうおう', 'Phénix', 'L’oiseau de feu en haut du pavillon d’or. Sa queue a des yeux comme celle d’un paon.'),
  l(4, 'gaikotsu', '骸骨', 'がいこつ', 'Squelette', 'Rien que des os, et une âme verte qui brûle entre les côtes. Il va très bien.'),
  l(4, 'kishin', '機神', 'きしん', 'Dieu mécanique', 'Blindage, visière, deux réacteurs aux épaules. Le V d’or est de rigueur.'),
  l(4, 'keruberosu', 'ケルベロス', 'ケルベロス', 'Cerbère', 'Trois têtes, et chacune veut répondre à la question avant les deux autres.'),
  l(4, 'karakuri', 'からくり', 'からくり', 'Automate', 'Un renard mécanique d’Edo, une clé dans le dos. Remonte-le doucement.'),
  l(4, 'kirin', '麒麟', 'きりん', 'Kirin', 'La bête sacrée qui n’apparaît que sous un bon roi. Une corne, une crinière de feu.'),
  l(4, 'ryuuko', '龍の子', 'りゅうのこ', 'Petit dragon', 'Des bois, des moustaches, une crête. Une carpe qui a remonté la cascade.'),
]);

export const AURAS_GACHA: Aura[] = enMachine('o', [
  l(1, 'hamon', '波紋', 'はもん', 'Ronds dans l’eau', 'Le sol devient un étang sous ses pattes.'),
  l(1, 'soyokaze', 'そよ風', 'そよかぜ', 'Brise', 'Un filet de vent tourne autour de lui.'),
  l(2, 'hanawa', '花の輪', 'はなのわ', 'Ronde de pétales', 'Des pétales en cercle, comme une danse.'),
  l(2, 'mangetsu', '満月', 'まんげつ', 'Pleine lune', 'Une grande lune se lève derrière lui.'),
  l(2, 'onpu', '五線譜', 'ごせんふ', 'Portée', 'Une portée de musique et ses notes tournent autour de lui.'),
  l(3, 'nichirin', '日輪', 'にちりん', 'Disque solaire', 'Le soleil du drapeau, et ses rayons qui tournent.'),
  l(3, 'mizunowa', '水の輪', 'みずのわ', 'Anneau d’eau', 'Un ruban d’eau vive, comme un maître des éléments.'),
  l(3, 'seiza', '星座', 'せいざ', 'Constellation', 'La Grande Ourse le suit, étoile par étoile.'),
  l(3, 'mandara', '曼荼羅', 'まんだら', 'Mandala', 'Un cercle de lotus d’or qui s’ouvre et se referme.'),
  l(4, 'raiko', '雷太鼓', 'らいだいこ', 'Tambours du tonnerre', 'Les huit tambours de Raijin, en cercle dans son dos. Couvre-toi le nombril.'),
  l(4, 'karin', '火輪', 'かりん', 'Roue de feu', 'Un anneau de flammes, celui des gardiens des temples.'),
  l(4, 'ryuujin', '龍神', 'りゅうじん', 'Dieu dragon', 'Un dragon de lumière s’enroule autour de lui et ne le quitte plus.'),
]);

export const TRAINEES_GACHA: Trainee[] = enMachine('t', [
  t(1, 'confettis', '紙吹雪', 'かみふぶき', 'Confettis', 'Tous les jours sont une victoire.'),
  t(1, 'pixels', 'ドット', 'ドット', 'Pixels', 'Il perd des carrés. C’est normal, il est fait comme ça.'),
  t(1, 'kana', '仮名', 'かな', 'Hiragana', 'あ, ん, ぬ… Des lettres s’échappent de lui.'),
  t(1, 'sushi', '寿司', 'すし', 'Sushis', 'Thon, crevette, omelette. Et ça passe, et ça passe.'),
  t(1, 'plumes', '羽根', 'はね', 'Plumes', 'Des plumes blanches descendent en se balançant.'),
  t(2, 'papillons', '蝶々', 'ちょうちょう', 'Papillons', 'Ils le prennent pour une fleur.'),
  t(2, 'poissons', '金魚', 'きんぎょ', 'Poissons rouges', 'Échappés d’un stand de fête, ils nagent dans l’air.'),
  t(2, 'senko', '線香花火', 'せんこうはなび', 'Feux de Bengale', 'Les petits feux qu’on tient du bout des doigts, à la fin de l’été.'),
  t(2, 'koban', '小判', 'こばん', 'Pièces d’or', 'Il en sème partout. Impossible de les ramasser.'),
  t(2, 'lanternes', '灯籠', 'とうろう', 'Lanternes', 'De petites lanternes montent vers le ciel, comme à la fête des morts.'),
  t(3, 'kanji', '漢字', 'かんじ', 'Kanji', '夢, 道, 心… Des kanji d’or se dessinent et s’effacent.'),
  t(3, 'higanbana', '彼岸花', 'ひがんばな', 'Lycoris', 'Des fleurs rouges éclosent dans l’air et tombent en étincelles.'),
  t(3, 'onibi', '鬼火', 'おにび', 'Feux follets', 'De petites flammes bleues, surtout la nuit.'),
  t(3, 'filantes', '流れ星', 'ながれぼし', 'Étoiles filantes', 'Trois vœux par minute.'),
  t(4, 'plumesfeu', '火の羽', 'ひのはね', 'Plumes de feu', 'Des plumes de phénix, encore brûlantes.'),
  t(4, 'poussieres', '星屑', 'ほしくず', 'Poussière d’étoiles', 'Un ruban d’étoiles de toutes les couleurs.'),
]);

export const DECORS_GACHA: Decor[] = enMachine('d', [
  l(1, 'kyoushitsu', '教室', 'きょうしつ', 'La salle de classe', 'Le tableau vert, la place près de la fenêtre. Toujours celle-là.'),
  l(1, 'konbini', 'コンビニ', 'コンビニ', 'Le konbini', 'Ouvert à trois heures du matin, avec du poulet frit et de la lumière.'),
  l(1, 'himawari', '向日葵畑', 'ひまわりばたけ', 'Les tournesols', 'Un champ jusqu’à l’horizon, au plus fort de l’été.'),
  l(1, 'hamabe', '浜辺', 'はまべ', 'La plage', 'Le bruit des vagues, une pastèque quelque part.'),
  l(2, 'onsen', '温泉', 'おんせん', 'Les sources chaudes', 'La vapeur, les pierres, la montagne derrière.'),
  l(2, 'matsuri', '祭り', 'まつり', 'La fête d’été', 'Les stands, les lanternes, et le feu d’artifice qui éclate.'),
  l(2, 'eki', '駅', 'えき', 'Le quai', 'Le Shinkansen entre en gare. À l’heure, évidemment.'),
  l(2, 'kaitei', '海底', 'かいてい', 'Le fond de la mer', 'Des coraux, des bancs de poissons, le palais du roi dragon au loin.'),
  l(2, 'dotto', '8ビット', 'はちビット', 'Le vieux jeu vidéo', 'Des blocs, des tuyaux, un château au bout du monde 1.'),
  l(3, 'neon', 'ネオン街', 'ネオンがい', 'La rue aux néons', 'Tokyo sous la pluie, les enseignes qui se reflètent par terre.'),
  l(3, 'oshiro', 'お城', 'おしろ', 'Le château', 'Un donjon blanc au-dessus des pins, sous un grand ciel.'),
  l(3, 'kinkaku', '金閣', 'きんかく', 'Le pavillon d’or', 'Tout en or au bord de l’étang, et son double dans l’eau.'),
  l(3, 'umidensha', '海の電車', 'うみのでんしゃ', 'Le train sur la mer', 'Des rails sous l’eau plate, un train qui passe sans bruit.'),
  l(3, 'oorora', 'オーロラ', 'オーロラ', 'L’aurore boréale', 'Des sapins, de la neige, et le ciel de Laponie qui danse.'),
  l(4, 'uchuu', '宇宙', 'うちゅう', 'L’espace', 'La Terre se lève derrière lui. Il a un peu froid aux pattes.'),
  l(4, 'tenkuu', '天空の社', 'てんくうのやしろ', 'Le sanctuaire du ciel', 'Des îles qui flottent, des torii dans les nuages.'),
]);
