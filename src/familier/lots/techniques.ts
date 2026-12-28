// 技 Les techniques de la machine : une ligne ici, sa mise en scène dans techniques.ts, sous le même nom.

import { enMachine, type EnMachine, type Rarete } from './type';

export interface TechniqueLot extends EnMachine {
  id: string;
  ja: string;
  nom: string;
  dit: string;
}
const l = (rarete: Rarete, id: string, ja: string, lu: string, nom: string, dit: string) => ({ rarete, id, ja, lu, nom, dit });

export const TECHNIQUES_GACHA: TechniqueLot[] = enMachine('w', [
  l(
    1,
    'kemuri',
    '煙玉',
    'けむりだま',
    'Bombe de fumée',
    'Une bille, un nuage, et plus de renard. Il revient toujours au même endroit, mais ne le lui dis pas.',
  ),
  l(1, 'hanafubuki', '花吹雪', 'はなふぶき', 'Tourbillon de pétales', 'Il danse, et tout un cerisier danse avec lui.'),
  l(1, 'shabondama', 'シャボン玉', 'シャボンだま', 'Bulles de savon', 'Il souffle sans se presser. Certaines montent plus haut que lui.'),
  l(1, 'koma', '独楽', 'こま', 'Toupie', 'Sept tours sur lui-même. Le huitième, c’est le monde qui le fait.'),
  l(2, 'bunshin', '分身', 'ぶんしん', 'Dédoublement', 'Cinq renards d’un coup. Un seul a faim, les autres font semblant.'),
  l(2, 'hanabi', '打ち上げ花火', 'うちあげはなび', 'Feu d’artifice', 'Il allume la mèche, il recule, il lève le nez.'),
  l(2, 'katon', '狐の火吹き', 'きつねのひふき', 'Souffle de feu', 'Une grande inspiration, et la nuit devient orange.'),
  l(2, 'naminori', '波乗り', 'なみのり', 'Sur la vague', 'La grande vague arrive de nulle part. Il l’attendait.'),
  l(2, 'shunkan', '瞬間移動', 'しゅんかんいどう', 'Téléportation', 'Ici, là, là-haut. Ne cligne pas des yeux.'),
  l(3, 'rakurai', '落雷', 'らくらい', 'Foudre', 'Il appelle l’orage, et l’orage répond. Il garde un peu d’électricité pour plus tard.'),
  l(3, 'iai', '居合', 'いあい', 'Coup d’éclair', 'Un seul pas, un seul trait. Les bambous mettent un moment à s’en rendre compte.'),
  l(3, 'tatsumaki', '竜巻', 'たつまき', 'Tornade', 'Il monte, il tourne, il adore ça. L’atterrissage est à revoir.'),
  l(3, 'ryuusei', '流星群', 'りゅうせいぐん', 'Pluie de météores', 'Il hurle au ciel, et le ciel lui tombe autour.'),
  l(3, 'kyodaika', '巨大化', 'きょだいか', 'Renard géant', 'ドン, ドン. Le sol tremble. Il est très fier.'),
  l(3, 'taisho', '大書', 'たいしょ', 'Le grand kanji', 'Il se sert de sa queue comme d’un pinceau, et signe de son nom : 狐.'),
  l(
    4,
    'shouryuu',
    '昇龍',
    'しょうりゅう',
    'Le dragon qui monte',
    'Un dragon de lumière sort de terre, s’enroule trois fois autour de lui et file au ciel.',
  ),
  l(4, 'kyuubi', '九尾', 'きゅうび', 'Les neuf queues de feu', 'Ce qu’il sera un jour, le temps de quelques secondes.'),
  l(4, 'getsuei', '月影', 'げつえい', 'L’ombre de la lune', 'La lune se lève pour lui seul. Une ombre, un cri, un croissant de lumière.'),
  l(
    4,
    'mankai',
    '満開',
    'まんかい',
    'Pleine floraison',
    'Un cerisier pousse en deux secondes, et fleurit d’un seul coup. Profites-en : ça ne dure jamais.',
  ),
  l(
    4,
    'oonami',
    '大波',
    'おおなみ',
    'La grande vague',
    'Une vague haute comme un temple lui tombe dessus. Il lève la patte, et elle s’ouvre en deux.',
  ),
  l(
    4,
    'raijin',
    '雷神',
    'らいじん',
    'Le dieu du tonnerre',
    'Le dieu se penche sur lui, ses tambours roulent, et trois éclairs tombent pile à côté. Le quatrième, non.',
  ),
  l(4, 'jikan', '時間停止', 'じかんていし', 'Le temps arrêté', 'Les pétales restent en l’air. Il en profite pour faire un tour.'),
  l(4, 'hinotori', '火の鳥', 'ひのとり', 'L’oiseau de feu', 'Il brûle, il s’envole, il revient. À peine décoiffé.'),
  l(
    4,
    'hyakki',
    '百鬼夜行',
    'ひゃっきやこう',
    'Le défilé des cent démons',
    'Lanternes à langue, parapluies à une jambe, chats à deux queues : ils le suivent tous, et le dernier est immense.',
  ),
]);
