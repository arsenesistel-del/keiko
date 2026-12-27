// Ce que dit le renard : du japonais simple, sa traduction en touchant la bulle.

export type Replique = [string, string];
export const DIT: Record<string, Replique[]> = {
  juste: [
    ['いいね！', 'Bien !'],
    ['すごい！', 'Génial !'],
    ['その調子！', 'Continue comme ça !'],
    ['完璧！', 'Parfait !'],
    ['ナイス！', 'Joli !'],
    ['さすが！', 'Comme prévu, bravo !'],
  ],
  serie: [
    ['連続だ！', 'Une série !'],
    ['止まらない！', 'Plus rien ne t’arrête !'],
    ['燃えてる！', 'Tu es en feu !'],
  ],
  faux: [
    ['どんまい！', 'C’est rien !'],
    ['もう一回！', 'Encore une fois !'],
    ['惜しい！', 'Presque !'],
    ['大丈夫、大丈夫', 'Ça va, ça va'],
  ],
  palier: [
    ['強くなった！', 'Tu es devenu plus fort !'],
    ['新しい段階だ！', 'Un nouveau palier !'],
  ],
  evolution: [['進化した！', 'J’ai évolué !']],
  toucher: [
    ['なに？', 'Quoi ?'],
    ['くすぐったい！', 'Ça chatouille !'],
    ['へへっ', 'Héhé'],
    ['稽古しよう！', 'On s’entraîne ?'],
    ['がんばって！', 'Courage !'],
    ['お腹すいた…', 'J’ai faim…'],
    ['元気？', 'Ça va ?'],
    ['一緒にがんばろう！', 'On s’y met ensemble !'],
  ],
  agace: [
    ['もう、やめて！', 'Arrête, enfin !'],
    ['目が回る〜', 'J’ai la tête qui tourne…'],
  ],
  caresse: [
    ['気持ちいい…', 'Que c’est bon…'],
    ['もっと！', 'Encore !'],
    ['ふふっ', 'Hihi'],
  ],
  porte: [
    ['うわっ！', 'Ouah !'],
    ['高い高い！', 'Tout là-haut !'],
    ['どこ行くの？', 'On va où ?'],
  ],
  pose: [
    ['着いた！', 'Arrivé !'],
    ['ここ、いいね', 'On est bien, ici'],
    ['もう一回！', 'Encore !'],
  ],
  reveil: [['おはよう！稽古する？', 'Bonjour ! On s’entraîne ?']],
  ecoute: [['聞いてるよ', 'Je t’écoute']],
  anneau: [['おめでとう！', 'Félicitations !']],
  defi: [
    ['達成！', 'Défi relevé !'],
    ['やったね、今週も！', 'On l’a fait, cette semaine encore !'],
  ],
  fini: [['お疲れさま！', 'Beau travail !']],
  attrape: [
    ['捕まえた！', 'Attrapé !'],
    ['やった、ネズミだ！', 'Ouais, une souris !'],
  ],
  rate: [
    ['逃げられた…', 'Elle m’a échappé…'],
    ['あれ？いない…', 'Hein ? Plus rien…'],
  ],
  kon: [
    ['コンコン！', 'Kon kon ! (le cri du renard)'],
    ['コーン！', 'Kôn ! (il glapit)'],
  ],
  feu: [
    ['狐火だ！', 'Des feux de renard !'],
    ['燃えてきた！', 'Ça s’enflamme !'],
  ],
  eteint: [['あ、消えちゃった…', 'Oh, ils se sont éteints…']],
  rouleau: [
    ['巻物があるよ！型に届けよう！', 'J’ai un rouleau pour toi : un kata a gagné un palier. Retouche-moi, on va le poser au 型.'],
    ['この巻物、型に持っていこう', 'Ce rouleau est à déposer au 型. Retouche-moi et j’y cours.'],
  ],
  lance: [
    ['飛んだ〜！', 'J’ai volé !'],
    ['わーい！', 'Youhou !'],
    ['もっと高く！', 'Plus haut !'],
  ],
  appel: [
    ['来たよ！', 'Me voilà !'],
    ['呼んだ？', 'Tu m’as appelé ?'],
    ['はーい！', 'Oui, oui !'],
  ],
  calin: [
    ['ゴロゴロ…', 'Ronron…'],
    ['ずっとこうしてて…', 'Reste comme ça…'],
  ],
  livre: [
    ['届けたよ！', 'Je te l’ai apporté ! Un palier de plus sur ce kata.'],
    ['巻物、ここに置くね', 'Je pose le rouleau ici.'],
  ],
  filante: [
    ['流れ星だ！', 'Une étoile filante !'],
    ['願い事しよう！', 'Faisons un vœu !'],
  ],
  neige: [
    ['雪だ〜！', 'De la neige〜 !'],
    ['冷たい！', 'C’est froid !'],
  ],
  balle: [
    ['遊ぼう！', 'On joue !'],
    ['それっ！', 'Et hop !'],
  ],
  vertige: [['目が回る〜', 'La tête me tourne〜']],
  lit: [
    ['ふむふむ…', 'Hmm hmm…'],
    ['なるほど', 'Je vois'],
  ],
  nez: [
    ['はっくしょん！', 'Atchoum !'],
    ['鼻はダメ！', 'Pas le nez !'],
  ],
  queue: [
    ['しっぽはダメ！', 'Pas la queue !'],
    ['ひゃっ！', 'Hii !'],
  ],
  tete: [
    ['えへへ', 'Héhé'],
    ['なでて、なでて', 'Caresse, caresse'],
  ],
  ventre: [
    ['お腹はくすぐったい！', 'Pas le ventre, ça chatouille !'],
    ['まいった〜', 'Je me rends〜'],
  ],
  flocon: [
    ['ぱくっ', 'Gloup'],
    ['おいしい！', 'Délicieux !'],
  ],
  cachette: [
    ['じー…', '(il t’observe)'],
    ['いないいない…ばあ！', 'Coucou… me voilà !'],
  ],
  encourage: [
    ['次、いこう！', 'Allez, la suivante !'],
    ['できるよ！', 'Tu vas y arriver !'],
  ],
  // Dans le paysage.
  toit: [
    ['いい眺め！', 'Quelle belle vue !'],
    ['屋根の上、好き', 'J’aime bien être sur le toit.'],
  ],
  torii: [['おじゃまします', 'Je me permets de passer.']],
  tas: [
    ['ふかふか！', 'Tout moelleux !'],
    ['もう一回！', 'Encore une fois !'],
  ],
  lanterne: [
    ['狐火だよ', 'C’est mon feu follet.'],
    ['明るくなった！', 'Voilà, on y voit mieux !'],
  ],
  jizo: [['お地蔵さん、こんにちは', 'Bonjour, petit jizō.']],
  arbre: [['つめたっ！', 'Ça tombe !']],
  'feu-camp': [['あったかい…', 'Il fait bon…']],
  cloche: [['ゴーン…', 'Dong…']],
  etal: [
    ['お団子ください！', 'Un dango, s’il vous plaît !'],
    ['いい匂い…', 'Ça sent bon…'],
  ],
  echo: [['コーン… コーン…', 'L’écho répond.']],
  boule: [['ころころ…', 'Ça roule, ça roule…']],
  bonhomme: [['雪だるま、できた！', 'Le bonhomme de neige est fini !']],
  chat: [['猫さん、遊ぼう', 'Monsieur le chat, on joue ?']],
  lapin: [['うさぎさん、待って！', 'Attends, petit lapin !']],
  eau: [['魚、逃げた…', 'Le poisson s’est sauvé…']],
  dehors: [
    ['ちょっと行ってくる！', 'Je reviens, je vais faire un tour !'],
    ['散歩の時間！', 'C’est l’heure de la promenade !'],
  ],
  rentre: [['ただいま！', 'Me voilà !']],
  ancien: [['昔のわたしだ！', 'C’est moi, avant !']],
};
