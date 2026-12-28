// 箱庭 発見帳 : tout ce qui peut arriver quand on parle librement au jardin. Rien n'est expliqué
// d'avance, juste une piste ; la page se remplit quand il l'a fait arriver.

import type { EtatCarte } from '../srs';
import type { Id } from './lexique';
import { lieuDe, type Ev, type Monde } from './monde';
import type { Phrase } from './phrase';

export interface Decouverte {
  id: string;
  /** Le nom de la page, une fois trouvée. */
  ja: string;
  fr: string;
  /** Ce qu'on lit avant de l'avoir trouvée. */
  piste: string;
  quand: (x: { avant: Monde; apres: Monde; evs: Ev[]; p: Phrase }) => boolean;
}

const ici = (m: Monde, id: Id) => lieuDe(m, id);
const geste = (evs: Ev[], g: string, qui?: Id) => evs.some((e) => e.t === 'geste' && e.g === g && (!qui || e.qui === qui));
const BETES: Id[] = ['kitsune', 'neko', 'inu', 'tanuki', 'tori', 'usagi', 'kame'];
const combien = (m: Monde, l: string) => BETES.filter((x) => ici(m, x) === l).length;
const d = (id: string, ja: string, fr: string, piste: string, quand: Decouverte['quand']): Decouverte => ({ id, ja, fr, piste, quand });

export const DECOUVERTES: Decouverte[] = [
  // Le ciel
  d('hanabi', '花火[はなび]', 'Un feu d’artifice', 'Une fleur qui ne pousse que dans le ciel', ({ evs }) => evs.some((e) => e.t === 'feux')),
  d('niji', '虹[にじ]', 'Un arc-en-ciel', 'Sept couleurs d’un coup', ({ apres }) => apres.niji),
  d('tsuki', '月[つき]', 'La pleine lune', 'Elle sort quand le soleil est couché', ({ apres }) => apres.tsuki),
  d('hoshi', '星[ほし]', 'Le ciel étoilé', 'Certaines filent', ({ apres }) => apres.hoshi),
  d('kaminari', '雷[かみなり]', 'La foudre', 'On la voit, puis on l’entend', ({ evs }) => evs.some((e) => e.t === 'foudre')),
  d('yuki', '雪[ゆき]', 'Le jardin sous la neige', 'Le jardin peut devenir tout blanc', ({ apres }) => apres.neige),
  d('kaze', '風[かぜ]', 'Le grand vent', 'Les pétales partent en voyage', ({ apres }) => apres.vent),
  d('hana', '花[はな]', 'Les fleurs s’ouvrent', 'Elles attendent un mot de toi', ({ apres }) => apres.fleurs),
  // Les habitants
  d('usagi', 'ウサギ', 'Le lapin arrive', 'Quelqu’un aux longues oreilles attend derrière le portique', ({ apres }) => !!ici(apres, 'usagi')),
  d('kame', '亀[かめ]', 'La tortue arrive', 'Quelqu’un de très lent attend derrière le portique', ({ apres }) => !!ici(apres, 'kame')),
  d('danse', '踊[おど]り', 'Quelqu’un danse', 'Demande‑leur de bouger', ({ evs }) => geste(evs, 'danse')),
  d('chant', '歌[うた]', 'L’oiseau chante', 'La plus belle voix du jardin', ({ evs }) => geste(evs, 'chante', 'tori')),
  d('tambour', '太鼓[たいこ]', 'Le tambour résonne', 'Boum, boum, boum', ({ evs }) => geste(evs, 'tape')),
  d(
    'silence',
    'うるさい！',
    'Personne ne dort avec ce bruit',
    'Le tambour, et quelqu’un qui a sommeil',
    ({ evs, avant }) => !!avant.tambour && evs.some((e) => e.t === 'essai' && e.v === 'neru' && !e.ok),
  ),
  d('the', 'お茶[ちゃ]', 'L’heure du thé', 'Il faut d’abord le préparer', ({ evs }) => geste(evs, 'boit')),
  d('livre', '本[ほん]', 'Un peu de lecture', 'Des pages, et assez de lumière', ({ evs }) => geste(evs, 'lit')),
  d('peintre', '見[み]る', 'Contempler le ciel', 'Fais-leur regarder quelque chose là-haut', ({ evs }) =>
    evs.some((e) => e.t === 'geste' && e.g === 'regarde' && !!e.sur && ['tsuki', 'hoshi', 'niji', 'hanabi'].includes(e.sur)),
  ),
  d('larmes', '泣[な]く', 'Une petite larme', 'Tout le monde a le droit d’être triste', ({ evs }) => geste(evs, 'pleure')),
  d('cachette', 'かくれんぼ', 'Cache-cache', 'Où est-il passé ?', ({ evs }) => geste(evs, 'cache')),
  d('ronflement', 'お昼寝[ひるね]', 'La sieste sur le toit', 'Dormir, mais pas par terre', ({ apres }) =>
    apres.dort.some((x) => ici(apres, x) === 'toit'),
  ),
  // Ce qu'on fabrique
  d('yukidaruma', '雪[ゆき]だるま', 'Un bonhomme de neige', 'Il faut le bon temps pour en fabriquer un', ({ evs }) =>
    evs.some((e) => e.t === 'cree' && e.quoi === 'yukidaruma'),
  ),
  d('onigiri', 'おにぎり', 'Un onigiri tout frais', 'Mange le premier, puis refais-en un', ({ evs }) =>
    evs.some((e) => e.t === 'cree' && e.quoi === 'onigiri'),
  ),
  // Les transformations
  d('bakeru', '化[ば]ける', 'Une transformation', 'Deux d’entre eux savent changer d’apparence', ({ evs }) =>
    evs.some((e) => e.t === 'forme' && !!e.en),
  ),
  d('chose', '茶釜[ちゃがま]', 'Changé en objet', 'On peut devenir autre chose qu’un animal', ({ evs }) =>
    evs.some((e) => e.t === 'forme' && !!e.en && !BETES.includes(e.en)),
  ),
  d('retour', '元[もと]に戻[もど]る', 'Redevenir soi-même', 'Après une transformation, il faut bien revenir', ({ evs }) =>
    evs.some((e) => e.t === 'forme' && e.en === null),
  ),
  // Les rencontres
  d('bain', '温泉[おんせん]', 'Trois dans le bain', 'Plus on est, plus c’est chaud', ({ apres }) => combien(apres, 'onsen') >= 3),
  d('maison', 'みんなの家[いえ]', 'Toute la bande à la maison', 'Quatre sous le même toit', ({ apres }) => combien(apres, 'ie') >= 4),
  d('singe', '木[き]の上[うえ]', 'Deux dans l’arbre', 'Ils ne savent pas tous grimper', ({ apres }) => combien(apres, 'ki-haut') >= 2),
  d('envers', '逆[さか]さま', 'Le monde à l’envers', 'Et si c’était le poisson qui mangeait ?', ({ evs }) =>
    evs.some((e) => e.t === 'mange' && BETES.includes(e.quoi)),
  ),
  d('objet', 'りんごの踊[おど]り', 'Un objet prend vie', 'Les choses aussi peuvent danser ou chanter', ({ evs }) =>
    evs.some((e) => e.t === 'geste' && ['danse', 'chante', 'rit', 'joue'].includes(e.g) && !BETES.includes(e.qui)),
  ),
  d('parapluie', '相合傘[あいあいがさ]', 'À l’abri', 'Il pleut, et quelqu’un reste au sec', ({ apres }) => apres.pluie && !!apres.abri),
  // Le potentiel
  d('peut', 'できる！', 'Il sait le faire !', 'Dis ce que quelqu’un est capable de faire', ({ evs }) => evs.some((e) => e.t === 'essai' && e.ok)),
  d(
    'peutpas',
    'できない……',
    'Il n’y arrive pas',
    'Dis ce que quelqu’un ne peut pas faire',
    ({ evs, p }) => p.actes.some((a) => a.pot && a.neg) && evs.some((e) => e.t === 'essai' && !e.ok),
  ),
  // Les règles
  d('regle', '決[き]まり', 'Une règle du monde', 'Pose une condition avec ～ば', ({ p }) => p.genre === 'regle'),
  d('dominos', 'ドミノ', 'Une règle en réveille une autre', 'Deux règles qui s’enchaînent', ({ avant, apres, evs }) => {
    void apres;
    return avant.regles.length >= 2 && evs.filter((e) => e.t === 'geste' || e.t === 'ciel' || e.t === 'va').length >= 3;
  }),
  d('suite', '～て、～て', 'Trois choses d’un coup', 'Une seule phrase, trois actions', ({ p }) => p.actes.length >= 3),
];

export const cleDecouverte = (id: string) => `decouverte:${id}`;
export const decouverte = (cartes: Record<string, EtatCarte>, id: string) => !!cartes[cleDecouverte(id)]?.nets?.length;
export const trouvees = (cartes: Record<string, EtatCarte>) => DECOUVERTES.filter((x) => decouverte(cartes, x.id));
/** Ce que cette phrase vient de faire découvrir. */
export const decouvrir = (cartes: Record<string, EtatCarte>, x: Parameters<Decouverte['quand']>[0]) =>
  DECOUVERTES.filter((y) => !decouverte(cartes, y.id) && y.quand(x));
