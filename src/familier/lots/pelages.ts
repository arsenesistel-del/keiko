// 毛並 Les pelages de la machine. Un pelage uni tient dans ses couleurs ; les autres ont un motif
// (motifs.ts), peint sur le volume du renard.

import type { Particule, Pelage } from '../garde-robe';
import { enMachine, type Rarete } from './type';

type C = Pelage['c'];
const hexa = (h: string, a: number) => `rgba(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',')},${a})`;

function p(
  rarete: Rarete,
  id: string,
  ja: string,
  lu: string,
  nom: string,
  dit: string,
  // Pelage, ombre, blanc, marques, yeux, truffe, flamme extérieure, cœur de flamme.
  [B, D, W, M, E, N, O, Y]: [string, string, string, string, string, string, string, string],
  particule: Particule = null,
  soir?: Partial<C>,
) {
  return {
    id,
    ja,
    lu,
    nom,
    dit,
    rarete,
    c: { B, D, W, M, E, N, O, Y },
    soir,
    contour: hexa(D, 0.65),
    particule,
    aura: [hexa(O, 0.55), hexa(Y, 0.55)] as [string, string],
  };
}

export const PELAGES_GACHA: Pelage[] = enMachine('p', [
  // ——— 並 ———
  p(1, 'shibainu', '柴色', 'しばいろ', 'Roux de shiba', 'Le roux doré d’un shiba qui attend devant la gare.', ['#d99a55', '#8a5426', '#fff6e6', '#b5682c', '#2b1c14', '#1a120c', '#ffb45a', '#ffe6a8']),
  p(1, 'mikan', '蜜柑', 'みかん', 'Mikan', 'La mandarine qu’on épluche sous le kotatsu, l’hiver.', ['#f59a2c', '#b85e10', '#fff4dc', '#5f9a3a', '#3a2410', '#3a2410', '#ffb347', '#fff0b0']),
  p(1, 'matcha', '抹茶', 'まっちゃ', 'Matcha', 'Le vert du thé battu, un peu de mousse au bout de la queue.', ['#a9bd6c', '#5e7434', '#f6f5dc', '#4c6328', '#2c3a16', '#2c3a16', '#c8e07a', '#f4ffd0']),
  p(1, 'azuki', '小豆', 'あずき', 'Azuki', 'Rouge sombre comme la pâte de haricots des dorayaki.', ['#7d3038', '#421319', '#f4dfd2', '#c96a6a', '#ffd9a0', '#260a0e', '#e07070', '#ffd9c8']),
  p(1, 'kuri', '栗', 'くり', 'Châtaigne', 'Brun châtaigne, le ventre clair. L’automne en personne.', ['#8a5230', '#4a2816', '#f3dfbd', '#5e341c', '#ffd98a', '#24120a', '#e09a50', '#ffe2a8']),
  p(1, 'sumire', '菫', 'すみれ', 'Violette', 'Violet doux des petites fleurs qui poussent entre les pavés.', ['#8a78c8', '#4a3a86', '#f6f0ff', '#ffe08a', '#2a1c54', '#2a1c54', '#b9a4ff', '#f0e8ff']),
  p(1, 'ramune', 'ラムネ', 'ラムネ', 'Ramune', 'Bleu limonade. La bille est restée coincée dans le goulot.', ['#8fd3e8', '#3f8aa8', '#ffffff', '#3fb0c8', '#1c4a5e', '#1c4a5e', '#a8ecff', '#ffffff'], 'bulles'),
  p(1, 'ginnezu', '銀鼠', 'ぎんねず', 'Gris argent', 'Le gris élégant des vieux kimonos.', ['#9aa0a8', '#565c66', '#f4f5f7', '#6c7480', '#24303c', '#24303c', '#c8d4e0', '#ffffff']),
  p(1, 'kinako', 'きな粉', 'きなこ', 'Kinako', 'Roulé dans la farine de soja grillée, comme un mochi.', ['#e3c48a', '#a8803e', '#fffaec', '#c49a50', '#4a3010', '#4a3010', '#ffe09a', '#fff8d8']),
  p(1, 'nasu', '茄子', 'なす', 'Aubergine', 'En rêver au Nouvel An porte bonheur. Alors en porter la couleur…', ['#4a2f66', '#22122f', '#efe6f6', '#7a9a4a', '#c8f08a', '#160a20', '#9a6ad0', '#e6ccff']),
  p(1, 'goma', '胡麻', 'ごま', 'Sésame', 'Crème, parsemé de graines noires.', ['#eadfc8', '#8f8268', '#fffdf6', '#2b2420', '#2b2420', '#2b2420', '#e0c890', '#fff6da']),
  p(1, 'ushi', '牛柄', 'うしがら', 'Vache', 'De grandes taches noires. Il ne dit pas « meuh », il dit « kon ».', ['#f6f2ea', '#2b2624', '#ffffff', '#ffb0b8', '#2b2624', '#f0909a', '#f0e0d0', '#ffffff']),
  p(1, 'sora', '青空', 'あおぞら', 'Ciel bleu', 'Un ciel d’été, avec ses petits nuages.', ['#6fb4ee', '#3470ae', '#ffffff', '#ffffff', '#16365a', '#16365a', '#a8d8ff', '#ffffff']),
  // ——— 上 ———
  p(2, 'mike', '三毛', 'みけ', 'Calico', 'Trois couleurs, comme les chats porte-bonheur.', ['#fbf4e8', '#5a463a', '#ffffff', '#e0893a', '#3a5a2a', '#e08a90', '#ffb060', '#fff0c8']),
  p(2, 'tora', '虎', 'とら', 'Tigre', 'Des rayures au pinceau. Il se prend très au sérieux.', ['#ef9a30', '#1f1712', '#fff6e2', '#1f1712', '#3f7a3a', '#c05a50', '#ffb03a', '#ffe890']),
  p(2, 'hyou', '豹', 'ひょう', 'Léopard', 'Des rosettes sur un poil d’or pâle.', ['#e6bd6e', '#6a4418', '#fff6de', '#3a2410', '#5a8a3a', '#3a2410', '#ffd070', '#fff2b8']),
  p(2, 'panda', '熊猫', 'パンダ', 'Panda', 'Noir, blanc, et une passion pour le bambou.', ['#faf8f2', '#1e1c20', '#ffffff', '#1e1c20', '#1e1c20', '#1e1c20', '#cfe8b0', '#ffffff']),
  p(2, 'ichimatsu', '市松', 'いちまつ', 'Damier', 'Le damier d’un acteur de kabuki devenu un motif de légende.', ['#2f7f73', '#123f3a', '#f4fff9', '#16201f', '#ffe08a', '#0c2623', '#6fe0c8', '#e0fff4']),
  p(2, 'asanoha', '麻の葉', 'あさのは', 'Feuilles de chanvre', 'On habillait les bébés de ce motif pour qu’ils poussent droit.', ['#e889a4', '#9a3a58', '#fff4f7', '#fff4f7', '#5a1c30', '#5a1c30', '#ffa8c0', '#ffe8f0']),
  p(2, 'seigaiha', '青海波', 'せいがいは', 'Vagues', 'Des vagues en éventail, à perte de vue. Un vœu de calme.', ['#2f6fb0', '#143a66', '#f2faff', '#d8efff', '#ffe08a', '#0c2440', '#7fc4ff', '#e8f8ff']),
  p(2, 'suika', '西瓜', 'すいか', 'Pastèque', 'Les yeux bandés, un bâton à la main : l’été à la plage.', ['#4f9a4a', '#1c4a26', '#ff6a6a', '#1c4a26', '#fff2c0', '#1a1412', '#ff8a7a', '#ffe0d0']),
  p(2, 'mizutama', '水玉', 'みずたま', 'Pois', 'Des pois blancs sur un rouge de petit chausson.', ['#dc4a4a', '#8a1f28', '#fff6f2', '#ffffff', '#3a0c10', '#3a0c10', '#ff8a80', '#ffe8e0']),
  p(2, 'ajisai', '紫陽花', 'あじさい', 'Hortensia', 'Bleu, mauve, rose : il change selon la pluie de juin.', ['#8f9ae0', '#4c4a9a', '#fbf6ff', '#e58ac0', '#2a2460', '#2a2460', '#c0a8ff', '#f8e8ff']),
  p(2, 'yuuyake', '夕焼け', 'ゆうやけ', 'Coucher de soleil', 'L’heure où les corbeaux rentrent, du rose à l’orange.', ['#f08a4a', '#7a2f5a', '#ffe9c8', '#ffd36a', '#3a1030', '#3a1030', '#ff9a5a', '#ffe8a0']),
  p(2, 'ichigo', '苺', 'いちご', 'Fraise', 'Avec ses graines, et juste ce qu’il faut de crème.', ['#e8374a', '#94152a', '#fffaf4', '#ffe68a', '#2f6a2a', '#5a0c1a', '#ff7a88', '#ffe8ec']),
  p(2, 'hotaru', '蛍', 'ほたる', 'Lucioles', 'Un sous-bois la nuit : de petites lumières respirent dans son poil.', ['#24382c', '#0f1c14', '#d8f0c0', '#e6ff7a', '#e6ff7a', '#0a140e', '#b8f05a', '#f4ffc0'], 'lucioles', { B: '#30493a' }),
  p(2, 'karakusa', '唐草', 'からくさ', 'Karakusa', 'Le tissu vert à volutes des voleurs de dessins animés.', ['#2f7a4a', '#134428', '#f2fff0', '#eaf7dc', '#ffe08a', '#0c2a18', '#7ae0a0', '#e8ffe8']),
  // ——— 特上 ———
  p(3, 'kintsugi', '金継ぎ', 'きんつぎ', 'Kintsugi', 'Cassé, puis réparé à l’or. Les fautes le rendent plus beau.', ['#f1ebe0', '#8f8676', '#ffffff', '#e0ac34', '#c98a1a', '#6a5a40', '#ffd76a', '#fffbe0'], 'paillettes'),
  p(3, 'makie', '蒔絵', 'まきえ', 'Laque et or', 'Laque noire, semée de poudre d’or qui coule quand il bouge.', ['#1c1418', '#080506', '#e8c060', '#e8b84a', '#ffd76a', '#080506', '#ffc850', '#fff2b0'], 'paillettes', { B: '#33262c' }),
  p(3, 'ryuusei', '流星', 'りゅうせい', 'Pluie d’étoiles', 'Des étoiles filantes traversent son dos. Fais un vœu, vite.', ['#20245c', '#0c0e30', '#dfe6ff', '#fff4c0', '#ffe27a', '#080a22', '#8fa8ff', '#ffffff'], 'etoiles', { B: '#2c3278' }),
  p(3, 'koori', '氷晶', 'ひょうしょう', 'Cristal de glace', 'Taillé dans la glace, à facettes. On voit presque à travers.', ['#a8dcf4', '#4a8ab8', '#f8feff', '#ffffff', '#2060a0', '#2a5a86', '#8fe0ff', '#ffffff'], 'neige'),
  p(3, 'yougan', '溶岩', 'ようがん', 'Lave', 'De la roche noire, et le feu qui luit dans les fissures.', ['#2a1c1c', '#120a0a', '#ff9a3a', '#ff5a1a', '#ffd23e', '#0a0505', '#ff6a1a', '#ffe070'], 'braises', { B: '#3e2a28' }),
  p(3, 'kokemori', '苔森', 'こけもり', 'Forêt de mousse', 'Si vieux et si calme que la mousse et les fleurs ont poussé dessus.', ['#5f8a48', '#2c4a26', '#efe8cc', '#ffffff', '#2a1c10', '#2a1c10', '#a8e070', '#f0ffd0'], 'papillons'),
  p(3, 'dennou', '電脳', 'でんのう', 'Cyber', 'Des circuits courent sous sa peau, à la vitesse de la lumière.', ['#141a2a', '#070a14', '#8ff4ff', '#28e0f0', '#ff4fc8', '#070a14', '#28e0f0', '#e0ffff'], 'pixels', { B: '#222c46' }),
  p(3, 'nishikigoi', '錦鯉', 'にしきごい', 'Carpe koï', 'Blanc, vermillon, encre : la carpe qui remonte la cascade.', ['#fdf8f0', '#c8432a', '#ffffff', '#1c1a22', '#1c1a22', '#e06a50', '#ff8a5a', '#fff0e0'], 'bulles'),
  p(3, 'garasu', '硝子', 'ガラス', 'Vitrail', 'Un vitrail de l’ère Taishō : la lumière change à chaque pas.', ['#4aa0c0', '#1c1a24', '#fff6e0', '#1c1a24', '#ffe08a', '#1c1a24', '#ffc070', '#ffffff']),
  p(3, 'shinkirou', '蜃気楼', 'しんきろう', 'Mirage', 'Ses couleurs ondulent comme l’air au-dessus d’une route en août.', ['#f0b8a0', '#a0607a', '#fff8f0', '#fff0c0', '#5a2a4a', '#5a2a4a', '#ffc0a0', '#fff0e0']),
  p(3, 'higan', '彼岸', 'ひがん', 'Lycoris', 'La fleur rouge qui pousse au bord de l’autre monde.', ['#1f1218', '#0c0508', '#ffe6e0', '#f02a3a', '#ff4a4a', '#0c0508', '#ff3a4a', '#ffc0b0'], 'higanbana', { B: '#38202a' }),
  // ——— 極 ———
  p(4, 'ginga', '銀河', 'ぎんが', 'Galaxie', 'Une galaxie entière tourne lentement dans son pelage.', ['#1a1040', '#080418', '#f0e0ff', '#ff9af0', '#8ff0ff', '#060312', '#c080ff', '#ffffff'], 'etoiles', { B: '#241858' }),
  p(4, 'kyokkou', '極光', 'きょっこう', 'Aurore boréale', 'Des rideaux de lumière verte et mauve. Un avant-goût de la Finlande.', ['#10283a', '#06121e', '#dffff4', '#5affb0', '#a8ffe0', '#040c14', '#5affc0', '#f0d0ff'], 'poussieres', { B: '#18384e' }),
  p(4, 'ryuurin', '龍鱗', 'りゅうりん', 'Écailles de dragon', 'Chaque écaille bordée d’or. Le ciel gronde quand il s’ébroue.', ['#157a72', '#07403e', '#fff2c0', '#f0c04a', '#ffdf5a', '#052a28', '#4af0d0', '#fff6c0'], 'eclairs'),
  p(4, 'houou', '鳳凰', 'ほうおう', 'Phénix', 'Des plumes de feu, du pourpre à l’or blanc. Il renaît à chaque leçon.', ['#e8482a', '#7a0f2a', '#fff0b0', '#ffd23e', '#ffffff', '#5a0818', '#ff8a2a', '#fffbd0'], 'plumesfeu'),
  p(4, 'hakumen', '白面金毛', 'はくめんきんもう', 'Tamamo', 'Visage blanc, fourrure d’or : la renarde de la légende, celle qui trompa un empereur.', ['#f0c860', '#a86a1a', '#ffffff', '#c4182a', '#c4182a', '#a02030', '#ffd76a', '#ffffff'], 'rayons'),
  p(4, 'mugen', '夢幻', 'むげん', 'Songe', 'Il n’est jamais deux fois de la même couleur. Tu es sûr d’être réveillé ?', ['#c8b0ff', '#6a5ab0', '#ffffff', '#ffffff', '#4a2a8a', '#4a3a8a', '#ffb0f0', '#e0ffff'], 'papillons'),
  p(4, 'suiboku', '水墨', 'すいぼく', 'Encre vivante', 'Du papier blanc, et l’encre qui s’étale, se retire, dessine des montagnes.', ['#f8f4ea', '#3a3836', '#ffffff', '#1a1816', '#c4391f', '#1a1816', '#8a8680', '#ffffff'], 'encre'),
]);
