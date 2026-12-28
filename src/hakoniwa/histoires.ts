// 箱庭 物語 : de petites histoires. Quelqu'un a un souci et le dit tout haut ; lui le règle en parlant.
// Aucune phrase n'est attendue : le monde garde tout ce qui arrive, et seule compte la fin. Chaque
// histoire dit ce qui se passe selon l'état du monde, avec une idée de phrase pour avancer.

import { cleJour } from '../temps';
import type { EtatCarte } from '../srs';
import type { Etre, Id } from './lexique';
import { lieuDe, MONDE_VIDE, type Monde } from './monde';

/** Une situation : tant qu'elle dure, quelqu'un le dit, et voilà ce qui pourrait aider. */
export interface Situation {
  quand: (m: Monde) => boolean;
  qui: Etre;
  /** Ce qu'il dit, avec les lectures. */
  ja: string;
  fr: string;
  /** Un coup de pouce en français, puis une phrase qui marche. */
  piste: string;
  modele: string;
}
export interface Histoire {
  id: string;
  ja: string;
  nom: string;
  monde: Monde;
  situations: Situation[];
  fini: (m: Monde) => boolean;
  /** Le mot de la fin. */
  merci: { qui: Etre; ja: string; fr: string };
}

const la = (m: Monde, id: Id) => lieuDe(m, id);
const tient = (m: Monde, qui: Id, quoi: Id) => {
  const p = m.la[quoi];
  return typeof p === 'object' && p.tenu === qui;
};
const monde = (m: Partial<Monde>): Monde => ({ ...MONDE_VIDE, ...m });
const toujours = () => true;

export const HISTOIRES: Histoire[] = [
  {
    id: 'perche',
    ja: '降[お]りられない',
    nom: 'Le chat perché',
    monde: monde({ la: { kitsune: 'niwa', neko: 'ki-haut', inu: 'ki', boru: 'ie-devant' }, freins: ['neko-inu'] }),
    fini: (m) => la(m, 'neko') !== 'ki-haut',
    situations: [
      {
        quand: (m) => la(m, 'inu') === 'ki',
        qui: 'neko',
        ja: '犬[いぬ]がいるから、降[お]りられない！',
        fr: 'Il y a le chien, alors je ne peux pas descendre !',
        piste: 'Fais partir le chien : où pourrait-il aller ?',
        modele: '犬[いぬ]、家[いえ]に入[はい]って',
      },
      {
        quand: toujours,
        qui: 'neko',
        ja: '犬[いぬ]がいない！もう降[お]りられる？',
        fr: 'Le chien n’est plus là ! Je peux descendre maintenant ?',
        piste: 'Dis-lui de descendre.',
        modele: '猫[ねこ]、降[お]りて',
      },
    ],
    merci: { qui: 'neko', ja: 'やっと降[お]りられた！ありがとう！', fr: 'J’ai enfin pu descendre ! Merci !' },
  },
  {
    id: 'lecture',
    ja: '読[よ]めない本[ほん]',
    nom: 'Le livre de la tortue',
    monde: monde({ la: { kitsune: 'niwa', kame: 'ie', hon: 'toit', neko: 'iwa' }, nuit: true }),
    fini: (m) => tient(m, 'kame', 'hon') && m.lampe,
    situations: [
      {
        quand: (m) => !tient(m, 'kame', 'hon') && la(m, 'hon') === 'toit',
        qui: 'kame',
        ja: '本[ほん]が屋根[やね]の上[うえ]にある。高[たか]くて、取[と]れない……',
        fr: 'Le livre est sur le toit. C’est haut, je ne peux pas l’attraper…',
        piste: 'La tortue ne grimpe pas, mais le chat, oui. Fais-lui apporter le livre.',
        modele: '猫[ねこ]に本[ほん]を取[と]って、亀[かめ]にあげてほしい',
      },
      {
        quand: (m) => !tient(m, 'kame', 'hon'),
        qui: 'kame',
        ja: '本[ほん]はどこ？読[よ]みたいなあ。',
        fr: 'Il est où, le livre ? J’aimerais bien lire.',
        piste: 'Quelqu’un doit lui donner le livre.',
        modele: '亀[かめ]に本[ほん]をあげて',
      },
      {
        quand: toujours,
        qui: 'kame',
        ja: '本[ほん]はある。でも、暗[くら]くて読[よ]めない……',
        fr: 'J’ai le livre. Mais il fait trop sombre pour lire…',
        piste: 'Il manque de la lumière.',
        modele: '明[あ]かりをつけて',
      },
    ],
    merci: { qui: 'kame', ja: '明[あか]るい！これで読[よ]める。ありがとう。', fr: 'Quelle lumière ! Là, je peux lire. Merci.' },
  },
  {
    id: 'sommeil',
    ja: '寝[ね]られない',
    nom: 'Le tambour de minuit',
    monde: monde({ la: { kitsune: 'niwa', usagi: 'ie', inu: 'niwa', taiko: 'niwa' }, nuit: true, lampe: true, tambour: 'inu' }),
    fini: (m) => m.dort.includes('usagi'),
    situations: [
      {
        quand: (m) => !!m.tambour,
        qui: 'usagi',
        ja: '太鼓[たいこ]がうるさくて、寝[ね]られない！',
        fr: 'Le tambour fait trop de bruit, je ne peux pas dormir !',
        piste: 'Empêche le chien de taper sur le tambour.',
        modele: '犬[いぬ]、太鼓[たいこ]を叩[たた]かないで',
      },
      {
        quand: (m) => m.lampe,
        qui: 'usagi',
        ja: '静[しず]かになった。でも、まだ明[あか]るい……',
        fr: 'C’est devenu calme. Mais il y a encore de la lumière…',
        piste: 'Éteins.',
        modele: '明[あ]かりを消[け]して',
      },
      {
        quand: toujours,
        qui: 'usagi',
        ja: '暗[くら]くなった。これなら寝[ね]られる……',
        fr: 'Il fait noir. Comme ça, je peux dormir…',
        piste: 'Dis-lui de dormir.',
        modele: 'ウサギ、寝[ね]て',
      },
    ],
    merci: { qui: 'usagi', ja: 'おやすみ……', fr: 'Bonne nuit…' },
  },
  {
    id: 'pluie',
    ja: '橋[はし]を渡[わた]れない',
    nom: 'De l’autre côté du pont',
    monde: monde({ la: { kitsune: 'ie-devant', neko: 'ike-bord', tanuki: 'ki', kasa: 'ie-devant' }, pluie: true, freins: ['neko-pluie'] }),
    fini: (m) => ['ki', 'hashi', 'ki-haut'].includes(la(m, 'neko') ?? ''),
    situations: [
      {
        quand: (m) => m.pluie && m.abri !== 'neko' && !tient(m, 'neko', 'kasa'),
        qui: 'neko',
        ja: 'タヌキに会[あ]いたい。でも、雨[あめ]だから橋[はし]を渡[わた]れない……',
        fr: 'Je veux voir le tanuki. Mais avec cette pluie, je ne peux pas traverser le pont…',
        piste: 'Le chat ne veut pas se mouiller : donne-lui le parapluie, ou fais cesser la pluie.',
        modele: '猫[ねこ]に傘[かさ]をあげて',
      },
      {
        quand: (m) => m.pluie && m.abri !== 'neko',
        qui: 'neko',
        ja: '傘[かさ]だ！どうするの？',
        fr: 'Un parapluie ! J’en fais quoi ?',
        piste: 'Un parapluie, ça s’ouvre : 傘を差す.',
        modele: '猫[ねこ]、傘[かさ]を差[さ]して',
      },
      {
        quand: toujours,
        qui: 'neko',
        ja: 'これなら、濡[ぬ]れない。渡[わた]れるかな？',
        fr: 'Comme ça, je ne me mouille pas. Je peux traverser ?',
        piste: 'Dis-lui de traverser le pont.',
        modele: '猫[ねこ]、橋[はし]を渡[わた]って',
      },
    ],
    merci: { qui: 'neko', ja: '渡[わた]れた！タヌキ、久[ひさ]しぶり！', fr: 'J’ai pu traverser ! Tanuki, ça faisait longtemps !' },
  },
  {
    id: 'gouter',
    ja: '食[た]べられない魚[さかな]',
    nom: 'Le repas enfermé',
    monde: monde({ la: { kitsune: 'ike-bord', tanuki: 'niwa', sakana: 'hako', inu: 'iwa' }, boite: false }),
    fini: (m) => !m.la.sakana,
    situations: [
      {
        quand: (m) => la(m, 'sakana') === 'hako' && !m.boite,
        qui: 'tanuki',
        ja: 'お腹[なか]がすいた。でも、箱[はこ]が閉[し]まっていて、魚[さかな]が食[た]べられない。',
        fr: 'J’ai faim. Mais la boîte est fermée, je ne peux pas manger le poisson.',
        piste: 'Il faut ouvrir la boîte.',
        modele: '箱[はこ]を開[あ]けて',
      },
      {
        quand: toujours,
        qui: 'tanuki',
        ja: '魚[さかな]が見[み]える！食[た]べてもいい？',
        fr: 'Je vois le poisson ! Je peux le manger ?',
        piste: 'Dis au tanuki de manger le poisson.',
        modele: 'タヌキ、魚[さかな]を食[た]べて',
      },
    ],
    merci: { qui: 'tanuki', ja: 'おいしかった！もう一匹[いっぴき]食[た]べられる！', fr: 'C’était bon ! Je pourrais en manger un autre !' },
  },
  {
    id: 'onsen',
    ja: '一人[ひとり]の温泉[おんせん]',
    nom: 'Seule dans la source chaude',
    monde: monde({ la: { kitsune: 'ie-devant', kame: 'onsen', neko: 'iwa', inu: 'ki', tanuki: 'ie' }, neige: true, dort: ['tanuki'] }),
    fini: (m) => ['kitsune', 'neko', 'inu', 'tanuki'].filter((x) => la(m, x as Id) === 'onsen').length >= 2,
    situations: [
      {
        quand: (m) => !['kitsune', 'neko', 'inu', 'tanuki'].some((x) => la(m, x as Id) === 'onsen'),
        qui: 'kame',
        ja: 'あったかい。でも、一人[ひとり]で寂[さび]しいなあ。',
        fr: 'C’est bien chaud. Mais toute seule, c’est triste.',
        piste: 'Dis ce que tu attends des autres : ～に温泉に入ってほしい.',
        modele: '猫[ねこ]に温泉[おんせん]に入[はい]ってほしい',
      },
      {
        quand: toujours,
        qui: 'kame',
        ja: '二人[ふたり]だ！もう一人[ひとり]、入[はい]れるよ。',
        fr: 'On est deux ! Il y a encore de la place pour un.',
        piste: 'Fais venir quelqu’un d’autre.',
        modele: '犬[いぬ]に温泉[おんせん]に入[はい]ってほしい',
      },
    ],
    merci: { qui: 'kame', ja: 'みんなで入[はい]ると、楽[たの]しいね！', fr: 'Tous ensemble, c’est bien plus gai !' },
  },
  {
    id: 'neige',
    ja: '雪[ゆき]だるま',
    nom: 'Le premier bonhomme de neige',
    monde: monde({ la: { kitsune: 'ie-devant', usagi: 'niwa', tori: 'ki-haut', kame: 'onsen' } }),
    fini: (m) => !!la(m, 'yukidaruma'),
    situations: [
      {
        quand: (m) => !m.neige,
        qui: 'usagi',
        ja: '雪[ゆき]だるまが作[つく]りたい！でも、雪[ゆき]がないから作[つく]れない……',
        fr: 'Je veux faire un bonhomme de neige ! Mais sans neige, je ne peux pas…',
        piste: 'Qu’est-ce qui doit tomber du ciel ?',
        modele: '雪[ゆき]が降[ふ]る',
      },
      {
        quand: toujours,
        qui: 'usagi',
        ja: '雪[ゆき]だ！これなら作[つく]れる！',
        fr: 'De la neige ! Là, je peux le faire !',
        piste: 'Dis-lui de le fabriquer.',
        modele: 'ウサギ、雪[ゆき]だるまを作[つく]って',
      },
    ],
    merci: { qui: 'usagi', ja: '見[み]て！一人[ひとり]で作[つく]れたよ！', fr: 'Regarde ! J’ai réussi à le faire tout seul !' },
  },
  {
    id: 'double',
    ja: '友達[ともだち]がほしい',
    nom: 'Deux chats sous la lune',
    monde: monde({ la: { kitsune: 'ie-devant', neko: 'niwa', tanuki: 'ki', inu: 'ie' }, dort: ['inu'] }),
    fini: (m) => m.forme.tanuki === 'neko' || m.forme.kitsune === 'neko',
    situations: [
      {
        quand: toujours,
        qui: 'neko',
        ja: 'ほかの猫[ねこ]に会[あ]いたいなあ。タヌキは、何[なん]にでも化[ば]けられるよね？',
        fr: 'J’aimerais voir un autre chat. Le tanuki peut se changer en n’importe quoi, non ?',
        piste: 'Le tanuki se transforme : ～に化ける. En quoi ?',
        modele: 'タヌキに猫[ねこ]に化[ば]けてほしい',
      },
    ],
    merci: { qui: 'neko', ja: 'すごい！本物[ほんもの]の猫[ねこ]に見[み]える！', fr: 'Génial ! On dirait un vrai chat !' },
  },
  {
    id: 'hanabi',
    ja: '花火[はなび]大会[たいかい]',
    nom: 'Le grand feu d’artifice',
    monde: monde({ la: { kitsune: 'niwa', usagi: 'iwa', neko: 'ike-bord', inu: 'ie', kame: 'ki', tori: 'ki-haut' }, dort: ['inu'] }),
    fini: (m) => m.hanabi && !m.dort.includes('inu') && la(m, 'inu') !== 'ie',
    situations: [
      {
        quand: (m) => m.dort.includes('inu'),
        qui: 'usagi',
        ja: '花火[はなび]が始[はじ]まるよ！でも、犬[いぬ]がまだ寝[ね]ている。',
        fr: 'Le feu d’artifice va commencer ! Mais le chien dort encore.',
        piste: 'Réveille le chien.',
        modele: '犬[いぬ]を起[お]こして',
      },
      {
        quand: (m) => la(m, 'inu') === 'ie',
        qui: 'inu',
        ja: '起[お]きた！でも、家[いえ]の中[なか]からは花火[はなび]が見[み]えない。',
        fr: 'Je suis réveillé ! Mais de l’intérieur, je ne peux pas voir le feu d’artifice.',
        piste: 'Fais-le sortir de la maison.',
        modele: '犬[いぬ]、家[いえ]を出[で]て',
      },
      {
        quand: (m) => !m.nuit,
        qui: 'usagi',
        ja: 'まだ明[あか]るくて、花火[はなび]が見[み]えないよ。',
        fr: 'Il fait encore trop jour, on ne peut pas voir le feu d’artifice.',
        piste: 'Il faut que la nuit tombe.',
        modele: '夜[よる]になる',
      },
      {
        quand: toujours,
        qui: 'usagi',
        ja: 'みんないる！もう上[あ]げられるね！',
        fr: 'Tout le monde est là ! On peut le tirer, maintenant !',
        piste: '花火を上げる : à toi de lancer la fête.',
        modele: '花火[はなび]を上[あ]げて',
      },
    ],
    merci: {
      qui: 'usagi',
      ja: 'きれい！来年[らいねん]も一緒[いっしょ]に見[み]られるといいね。',
      fr: 'Que c’est beau ! J’espère qu’on pourra le revoir ensemble l’an prochain.',
    },
  },
];
export const HISTOIRE = new Map(HISTOIRES.map((h) => [h.id, h]));

export const situationDe = (h: Histoire, m: Monde): Situation => h.situations.find((s) => s.quand(m)) ?? h.situations[h.situations.length - 1];

export const cleHistoire = (id: string) => `histoire:${id}`;
export const histoireFinie = (cartes: Record<string, EtatCarte>, id: string) => !!cartes[cleHistoire(id)]?.nets?.length;
/** Une histoire s'ouvre quand la précédente est finie. */
export const histoireOuverte = (cartes: Record<string, EtatCarte>, i: number) => i === 0 || histoireFinie(cartes, HISTOIRES[i - 1].id);

/** Une chose réussie en dehors de la leçon : le jour où c'est arrivé, sans plus. */
export function noterLe(cartes: Record<string, EtatCarte>, cles: string[], maintenant: Date): Record<string, EtatCarte> {
  const jour = cleJour(maintenant);
  return Object.fromEntries(
    cles.map((k) => {
      const avant = cartes[k];
      return [
        k,
        {
          ...avant,
          fsrs: { ...(avant?.fsrs ?? {}), last_review: maintenant.toISOString(), reps: (avant?.fsrs?.reps ?? 0) + 1 } as EtatCarte['fsrs'],
          dernier: 'juste' as const,
          nets: [...new Set([...(avant?.nets ?? []), jour])].sort(),
        },
      ];
    }),
  );
}
