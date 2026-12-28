// La garde-robe du familier : pelages et accessoires, chacun débloqué par un effort réel
// (jours de pratique, paliers, phrases dites, réflexes, séries, rang). Rien ne s'achète,
// rien ne se perd : tout se recalcule à partir des données, seul le choix est gardé.

import { defisReleves } from '../bilan';
import { anneau, estPratique, totaux } from '../journal';
import { AU_COU } from './accroches';
import { kizuna } from './kizuna';
import { bilanForce, rangDe } from '../rang';
import type { Donnees } from '../stockage';
import { ACCESSOIRES_GACHA } from './lots/accessoires';
import { TECHNIQUES_GACHA, type TechniqueLot } from './lots/techniques';
import { AURAS_GACHA, DECORS_GACHA, SILHOUETTES_GACHA, TRAINEES_GACHA } from './lots/divers';
import { PELAGES_GACHA } from './lots/pelages';
import type { EnMachine } from './lots/type';

export interface Stats {
  jours: number;
  anneaux: number;
  paliers: number;
  paliersOraux: number;
  dites: number;
  reflexes: number;
  serieMax: number;
  exercices: number;
  caracteres: number;
  ecoutes: number;
  riho: number;
  rang: number;
  /** Défis de la semaine relevés. */
  defis: number;
  /** Passages de vidéo compris. */
  videos: number;
  /** Kata commencés. */
  kata: number;
  /** Rounds de 組手 faits. */
  kumite: number;
  /** Structures employées d'elles-mêmes en conversation (自). */
  spontanes: number;
  /** 絆 : le lien avec le familier (points, ne redescend jamais). */
  kizuna: number;
  /** Les objets de saison gagnés (un jour de pratique dans leur période, n'importe quelle année). */
  saisons: string[];
  /** Ce que la machine à capsules lui a donné (« p:goma », « s:neko »…). */
  tires: string[];
}

export type CleStat = Exclude<keyof Stats, 'saisons' | 'tires'>;

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
function jourMois(mmjj: string) {
  const [m, j] = mmjj.split('-').map(Number);
  return `${j === 1 ? '1er' : j} ${MOIS[m - 1]}`;
}
/** Le jour (« AAAA-MM-JJ ») tombe-t-il dans la période ? */
export function dansSaison(jour: string, s: Saison): boolean {
  const mj = jour.slice(5);
  return s.du <= s.au ? mj >= s.du && mj <= s.au : mj >= s.du || mj <= s.au;
}
/** La saison est-elle en cours aujourd'hui ? */
export const saisonEnCours = (s: Saison, d = new Date()) =>
  dansSaison(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, s);

/** Passages compris dans les vidéos suivies (gardées sur l'appareil). */
function passagesCompris(): number {
  try {
    return (JSON.parse(localStorage.getItem('keiko.videos') ?? '[]') as { compris?: number[] }[]).reduce((n, v) => n + (v.compris?.length ?? 0), 0);
  } catch {
    return 0;
  }
}

const CLE_SERIE = 'keiko.serieMax';
export const serieMax = () => Number(localStorage.getItem(CLE_SERIE) ?? 0) || 0;
/** Garde la meilleure série jamais faite. */
export function noterSerie(n: number) {
  if (n > serieMax()) localStorage.setItem(CLE_SERIE, String(n));
}

export function stats(d: Pick<Donnees, 'cartes' | 'journal' | 'riho'> & Partial<Pick<Donnees, 'gacha'>>): Stats {
  const pratiques = Object.entries(d.journal)
    .filter(([, j]) => estPratique(j))
    .map(([k]) => k);
  const b = bilanForce(d.cartes);
  const js = Object.values(d.journal);
  const dites = Object.entries(d.cartes).filter(([k, e]) => k.startsWith('kata:') && k.endsWith(':oral') && e.nets?.length).length;
  return {
    jours: totaux(d.journal).jours,
    anneaux: js.filter((j) => anneau(j).complet).length,
    paliers: b.paliers,
    paliersOraux: b.paliersOraux,
    dites,
    reflexes: js.reduce((n, j) => n + (j.reactions ?? []).filter((t) => t < 3000).length, 0),
    serieMax: serieMax(),
    exercices: js.reduce((n, j) => n + (j.cartes ?? 0), 0),
    caracteres: js.reduce((n, j) => n + (j.caracteres ?? 0), 0),
    ecoutes: js.reduce((n, j) => n + (j.dicteesJustes ?? 0), 0),
    riho: d.riho.length,
    rang: rangDe(b.force).n,
    defis: defisReleves(d.journal, new Date()),
    videos: passagesCompris(),
    kata: b.commences,
    kumite: js.reduce((n, j) => n + (j.kumite ?? 0), 0),
    spontanes: Object.keys(d.cartes).filter((k) => k.startsWith('spontane:')).length,
    kizuna: kizuna(d.journal).niveau.n,
    saisons: [...SAISONNIERS, ...DECORS].filter((o) => o.saison && pratiques.some((k) => dansSaison(k, o.saison!))).map((o) => o.id),
    tires: [...new Set((d.gacha ?? []).map((t) => t.lot))],
  };
}

export type Particule =
  | 'neige'
  | 'petales'
  | 'etoiles'
  | 'eclairs'
  | 'fumee'
  | 'braises'
  | 'feuilles'
  | 'paillettes'
  | 'lucioles'
  | 'nuages'
  | 'bulles'
  | 'lune'
  | 'arcenciel'
  | 'encre'
  | 'rayons'
  | 'notes'
  | 'coeurs'
  | 'confettis'
  | 'pixels'
  | 'kana'
  | 'sushi'
  | 'plumes'
  | 'papillons'
  | 'poissons'
  | 'senko'
  | 'koban'
  | 'lanternes'
  | 'kanji'
  | 'higanbana'
  | 'onibi'
  | 'filantes'
  | 'plumesfeu'
  | 'poussieres'
  | null;

export interface Pelage extends Partial<Pick<EnMachine, 'rarete' | 'lot' | 'lu'>> {
  id: string;
  ja: string;
  nom: string;
  dit: string;
  /** Couleurs : B pelage, D ombre, W blanc, M marques, E yeux, N truffe ; O et Y les flammes. */
  c: Record<'B' | 'D' | 'W' | 'M' | 'E' | 'N' | 'O' | 'Y', string>;
  /** Couleurs du soir, si elles changent (le Sumi s'éclaircit pour se voir sur le fond sombre). */
  soir?: Partial<Pelage['c']>;
  /** Liseré autour du renard (pour les pelages clairs sur le papier). */
  contour: string;
  particule: Particule;
  /** Couleurs de l'aura. */
  aura: [string, string];
  condition: string;
  cle: CleStat;
  seuil: number;
}

export const PELAGES: Pelage[] = [
  {
    id: 'sumi',
    ja: '墨',
    nom: 'Sumi',
    dit: 'Encre de chine, yeux d’or. Il pâlit le soir comme l’encre sous la lanterne.',
    c: { B: '#2b2420', D: '#120e0b', W: '#fffaf0', M: '#d0452b', E: '#f3c34a', N: '#120e0b', O: '#f08a3c', Y: '#ffd36a' },
    soir: { B: '#efdcb9', D: '#a5875f', W: '#ffffff', E: '#2b1c14', N: '#2b1c14' },
    contour: 'rgba(18,14,11,0)',
    particule: null,
    aura: ['rgba(240,138,60,0.55)', 'rgba(255,211,106,0.5)'],
    condition: 'Dès le premier jour',
    cle: 'jours',
    seuil: 0,
  },
  {
    id: 'momiji',
    ja: '紅葉',
    nom: 'Momiji',
    dit: 'Le roux des érables, chaussettes noires. Le renard de toujours.',
    c: { B: '#d0672a', D: '#7a3210', W: '#fff6e8', M: '#8a2a12', E: '#2b2420', N: '#1a120c', O: '#f08a3c', Y: '#ffd36a' },
    contour: 'rgba(60,24,8,0.75)',
    particule: 'feuilles',
    aura: ['rgba(240,110,40,0.55)', 'rgba(255,190,90,0.5)'],
    condition: '3 paliers acquis',
    cle: 'paliers',
    seuil: 3,
  },
  {
    id: 'yuki',
    ja: '雪',
    nom: 'Yuki',
    dit: 'Blanc de neige, flammes bleues, il laisse des flocons derrière lui.',
    c: { B: '#f4f7fb', D: '#a9b8cc', W: '#ffffff', M: '#7fb0e0', E: '#3a7bd5', N: '#33435a', O: '#8fc8ff', Y: '#e4f4ff' },
    contour: 'rgba(60,80,110,0.7)',
    particule: 'neige',
    aura: ['rgba(140,200,255,0.55)', 'rgba(230,245,255,0.6)'],
    condition: '7 jours de pratique',
    cle: 'jours',
    seuil: 7,
  },
  {
    id: 'sakura',
    ja: '桜',
    nom: 'Sakura',
    dit: 'Rose pâle, marques framboise. Des pétales tombent quand il marche.',
    c: { B: '#f6c6d2', D: '#c97f95', W: '#fff4f7', M: '#c25069', E: '#6a2236', N: '#6a2236', O: '#ff9fbf', Y: '#ffe0ea' },
    contour: 'rgba(120,40,64,0.65)',
    particule: 'petales',
    aura: ['rgba(255,160,190,0.55)', 'rgba(255,225,235,0.6)'],
    condition: 'L’anneau fermé 5 jours',
    cle: 'anneaux',
    seuil: 5,
  },
  {
    id: 'yozora',
    ja: '夜空',
    nom: 'Yozora',
    dit: 'Bleu nuit semé d’étoiles qui clignent dans son pelage.',
    c: { B: '#1d2a52', D: '#0c1330', W: '#cfd9ff', M: '#ffd36a', E: '#ffe27a', N: '#0c1330', O: '#9fb4ff', Y: '#ffffff' },
    soir: { B: '#2a3b70', D: '#13204a' },
    contour: 'rgba(10,14,40,0.6)',
    particule: 'etoiles',
    aura: ['rgba(150,170,255,0.55)', 'rgba(255,240,180,0.5)'],
    condition: '50 phrases justes dites au micro',
    cle: 'dites',
    seuil: 50,
  },
  {
    id: 'raijin',
    ja: '雷',
    nom: 'Raijin',
    dit: 'Violet d’orage, des éclairs crépitent autour de lui.',
    c: { B: '#5b3a9c', D: '#2d1a55', W: '#e9e0ff', M: '#ffe14d', E: '#ffe14d', N: '#1a0f33', O: '#b48cff', Y: '#fff6a8' },
    contour: 'rgba(30,15,60,0.6)',
    particule: 'eclairs',
    aura: ['rgba(180,140,255,0.6)', 'rgba(255,240,120,0.55)'],
    condition: '20 réponses lancées en moins de 3 s (反射)',
    cle: 'reflexes',
    seuil: 20,
  },
  {
    id: 'hisui',
    ja: '翡翠',
    nom: 'Hisui',
    dit: 'Vert jade, flammes émeraude, des lucioles le suivent.',
    c: { B: '#3f8f6b', D: '#1d4d38', W: '#e6fff2', M: '#d9f99d', E: '#fff27a', N: '#10291e', O: '#5fe0a0', Y: '#d9ffe9' },
    contour: 'rgba(12,40,28,0.6)',
    particule: 'lucioles',
    aura: ['rgba(95,224,160,0.55)', 'rgba(220,255,200,0.5)'],
    condition: '30 jours de pratique',
    cle: 'jours',
    seuil: 30,
  },
  {
    id: 'kin',
    ja: '金',
    nom: 'Kin',
    dit: 'Or massif, il brille et sème des paillettes.',
    c: { B: '#e2b13c', D: '#9c6d12', W: '#fff8d8', M: '#c4391f', E: '#7a2a10', N: '#5a3a08', O: '#ffd36a', Y: '#fffbe0' },
    contour: 'rgba(90,58,8,0.7)',
    particule: 'paillettes',
    aura: ['rgba(255,215,90,0.6)', 'rgba(255,250,210,0.6)'],
    condition: 'Une série 連 de 15 justes d’affilée',
    cle: 'serieMax',
    seuil: 15,
  },
  {
    id: 'kage',
    ja: '影',
    nom: 'Kage',
    dit: 'Noir d’ombre, yeux rouges, flammes violettes et fumée.',
    c: { B: '#121014', D: '#000000', W: '#3a3340', M: '#8b2bd9', E: '#ff3b3b', N: '#000000', O: '#a44dff', Y: '#e6b3ff' },
    soir: { W: '#4a4252' },
    contour: 'rgba(160,80,255,0.55)',
    particule: 'fumee',
    aura: ['rgba(160,77,255,0.55)', 'rgba(40,0,60,0.5)'],
    condition: 'Atteindre 初段',
    cle: 'rang',
    seuil: 10,
  },
  {
    id: 'homura',
    ja: '焔',
    nom: 'Homura',
    dit: 'Un pelage de flamme vive, des braises montent de lui.',
    c: { B: '#e0461f', D: '#8f1d0a', W: '#ffd36a', M: '#ffef9a', E: '#fff6c8', N: '#4a0f05', O: '#ffb347', Y: '#fff3b0' },
    contour: 'rgba(80,10,0,0.7)',
    particule: 'braises',
    aura: ['rgba(255,120,40,0.65)', 'rgba(255,230,120,0.6)'],
    condition: '20 paliers acquis au micro',
    cle: 'paliersOraux',
    seuil: 20,
  },
];

PELAGES.push(
  {
    id: 'kumo',
    ja: '雲',
    nom: 'Kumo',
    dit: 'Gris perle, il traîne de petits nuages derrière lui.',
    c: { B: '#dfe4ea', D: '#8e9aab', W: '#ffffff', M: '#a9b6c8', E: '#3b4a63', N: '#3b4a63', O: '#cfe3ff', Y: '#ffffff' },
    contour: 'rgba(50,60,80,0.6)',
    particule: 'nuages',
    aura: ['rgba(200,215,235,0.6)', 'rgba(255,255,255,0.6)'],
    condition: 'Un défi de la semaine relevé',
    cle: 'defis',
    seuil: 1,
  },
  {
    id: 'umi',
    ja: '海',
    nom: 'Umi',
    dit: 'Bleu d’océan et crête d’écume, des bulles montent quand il passe.',
    c: { B: '#2368a8', D: '#123a66', W: '#e8f6ff', M: '#7fd3f0', E: '#fff6c8', N: '#0b2440', O: '#5fd0ff', Y: '#e8fbff' },
    contour: 'rgba(8,30,60,0.65)',
    particule: 'bulles',
    aura: ['rgba(95,208,255,0.55)', 'rgba(232,251,255,0.55)'],
    condition: '10 passages de vidéo compris',
    cle: 'videos',
    seuil: 10,
  },
  {
    id: 'tsuki',
    ja: '月',
    nom: 'Tsuki',
    dit: 'Argent de lune, yeux bleu glacier, une poussière de lune flotte autour.',
    c: { B: '#c9ccd6', D: '#7b8194', W: '#f7f8ff', M: '#9fb7ff', E: '#4aa8ff', N: '#2a2f40', O: '#bcd0ff', Y: '#ffffff' },
    soir: { B: '#d9dcea' },
    contour: 'rgba(30,34,50,0.6)',
    particule: 'lune',
    aura: ['rgba(188,208,255,0.6)', 'rgba(255,255,255,0.55)'],
    condition: '60 kata commencés',
    cle: 'kata',
    seuil: 60,
  },
  {
    id: 'niji',
    ja: '虹',
    nom: 'Niji',
    dit: 'Son pelage passe par toutes les couleurs, il laisse une traînée d’arc-en-ciel.',
    c: { B: '#e85d75', D: '#7a2a52', W: '#ffffff', M: '#ffd36a', E: '#2b2420', N: '#2b2420', O: '#7fe0ff', Y: '#fff6c8' },
    contour: 'rgba(40,20,40,0.6)',
    particule: 'arcenciel',
    aura: ['rgba(255,120,160,0.55)', 'rgba(120,220,255,0.55)'],
    condition: '5 défis de la semaine relevés',
    cle: 'defis',
    seuil: 5,
  },
);

/** Où se porte un accessoire : on peut en combiner un par place. */
PELAGES.push(
  {
    id: 'inari',
    ja: '稲荷',
    nom: 'Inari',
    dit: 'Le blanc des renards messagers du sanctuaire, marques vermillon, une poussière d’or.',
    c: { B: '#fbf6ec', D: '#d8cbb4', W: '#ffffff', M: '#d0452b', E: '#d0452b', N: '#d0452b', O: '#ff7a4a', Y: '#ffe08a' },
    contour: 'rgba(110,40,20,0.7)',
    particule: 'paillettes',
    aura: ['rgba(255,122,74,0.55)', 'rgba(255,224,138,0.55)'],
    condition: '10 structures employées d’elles-mêmes en 組手 (自)',
    cle: 'spontanes',
    seuil: 10,
  },
  {
    id: 'ai',
    ja: '藍',
    nom: 'Ai',
    dit: 'Teint à l’indigo comme un vieux kimono, il laisse des gouttes d’encre bleue.',
    c: { B: '#2f4a7a', D: '#18284a', W: '#e9eef8', M: '#f3f6ff', E: '#ffd36a', N: '#0e1830', O: '#6f9be0', Y: '#dfe9ff' },
    contour: 'rgba(10,20,40,0.6)',
    particule: 'encre',
    aura: ['rgba(111,155,224,0.55)', 'rgba(223,233,255,0.5)'],
    condition: '10 rounds de 組手',
    cle: 'kumite',
    seuil: 10,
  },
  {
    id: 'kohaku',
    ja: '琥珀',
    nom: 'Kohaku',
    dit: 'Ambre translucide : la lumière passe à travers lui.',
    c: { B: '#e8a33c', D: '#a8601a', W: '#fff3d6', M: '#ffd98a', E: '#5a2a08', N: '#5a2a08', O: '#ffc860', Y: '#fff2c0' },
    contour: 'rgba(90,42,8,0.7)',
    particule: 'lucioles',
    aura: ['rgba(255,200,96,0.6)', 'rgba(255,242,192,0.55)'],
    condition: '100 jours de pratique',
    cle: 'jours',
    seuil: 100,
  },
  {
    id: 'ukiyo',
    ja: '浮世',
    nom: 'Ukiyo',
    dit: 'Une estampe vivante : la grande vague déferle sur son dos.',
    c: { B: '#e9dfc4', D: '#1f3c66', W: '#fffaf0', M: '#1f3c66', E: '#1f3c66', N: '#1f3c66', O: '#4f86c6', Y: '#fffaf0' },
    contour: 'rgba(31,60,102,0.8)',
    particule: 'bulles',
    aura: ['rgba(79,134,198,0.5)', 'rgba(255,250,240,0.6)'],
    condition: '5 articles de Riho préparés',
    cle: 'riho',
    seuil: 5,
  },
  {
    id: 'ume',
    ja: '梅',
    nom: 'Ume',
    dit: 'Le rouge prune des fleurs qui ouvrent sous la neige : la constance.',
    c: { B: '#b8325a', D: '#6e1734', W: '#fff0f4', M: '#ffd36a', E: '#fff0f4', N: '#3a0a1a', O: '#ff7aa0', Y: '#fff0f4' },
    contour: 'rgba(60,10,26,0.7)',
    particule: 'petales',
    aura: ['rgba(255,122,160,0.55)', 'rgba(255,240,244,0.55)'],
    condition: 'L’anneau fermé 30 jours',
    cle: 'anneaux',
    seuil: 30,
  },
  {
    id: 'tenko',
    ja: '天狐',
    nom: 'Tenko',
    dit: 'Le renard céleste, mille ans d’âge : blanc, or, et une lumière qui monte de lui.',
    c: { B: '#fffdf4', D: '#e8d49a', W: '#ffffff', M: '#f0b93a', E: '#3aa0ff', N: '#c48a1a', O: '#ffe27a', Y: '#ffffff' },
    contour: 'rgba(196,138,26,0.75)',
    particule: 'rayons',
    aura: ['rgba(255,226,122,0.7)', 'rgba(255,255,255,0.7)'],
    condition: 'Atteindre 三段',
    cle: 'rang',
    seuil: 12,
  },
);

export type Place = 'tete' | 'visage' | 'cou' | 'objet' | 'dos' | 'pattes' | 'queue';
export const PLACES: { id: Place; ja: string; nom: string }[] = [
  { id: 'tete', ja: '頭', nom: 'Tête' },
  { id: 'visage', ja: '顔', nom: 'Visage' },
  { id: 'cou', ja: '首', nom: 'Cou' },
  { id: 'objet', ja: '物', nom: 'Objet' },
  { id: 'dos', ja: '背', nom: 'Dos' },
  { id: 'pattes', ja: '足', nom: 'Pattes' },
  { id: 'queue', ja: '尾', nom: 'Queue' },
];

/** Une période de l'année (« MM-JJ »), qui peut passer le Nouvel An. */
export interface Saison {
  du: string;
  au: string;
  fete: string;
}

export interface Accessoire extends Partial<Pick<EnMachine, 'rarete' | 'lot' | 'lu'>> {
  id: string;
  ja: string;
  nom: string;
  dit: string;
  condition: string;
  cle: CleStat;
  seuil: number;
  place: Place;
  /** Objet de saison : gagné en pratiquant un jour dans la période, de n'importe quelle année. */
  saison?: Saison;
}

const PLACE_DE: Record<string, Place> = {
  hachimaki: 'tete',
  suzu: 'cou',
  hana: 'tete',
  megane: 'visage',
  kitsunemen: 'visage',
  eri: 'cou',
  chochin: 'objet',
  kabuto: 'tete',
  fude: 'objet',
  kasa: 'tete',
  zukin: 'tete',
};

export const ACCESSOIRES: Accessoire[] = (
  [
    {
      id: 'hachimaki',
      ja: '鉢巻',
      nom: 'Hachimaki',
      dit: 'Le bandeau de l’effort, ses rubans flottent quand il court.',
      condition: 'Un premier palier acquis',
      cle: 'paliers',
      seuil: 1,
    },
    {
      id: 'suzu',
      ja: '鈴',
      nom: 'Grelot',
      dit: 'Un collier rouge et un grelot d’or qui tinte quand il saute.',
      condition: '5 jours de pratique',
      cle: 'jours',
      seuil: 5,
    },
    {
      id: 'hana',
      ja: '花',
      nom: 'Fleur',
      dit: 'Une fleur glissée derrière l’oreille.',
      condition: 'Un article de Riho préparé',
      cle: 'riho',
      seuil: 1,
    },
    {
      id: 'megane',
      ja: '眼鏡',
      nom: 'Lunettes',
      dit: 'Des lunettes rondes de lettré.',
      condition: '1 000 caractères japonais tapés',
      cle: 'caracteres',
      seuil: 1000,
    },
    {
      id: 'kitsunemen',
      ja: '狐面',
      nom: 'Masque',
      dit: 'Un masque de renard des fêtes, porté sur le côté.',
      condition: 'Atteindre 七級',
      cle: 'rang',
      seuil: 3,
    },
    {
      id: 'eri',
      ja: '襟巻',
      nom: 'Écharpe',
      dit: 'Une longue écharpe rouge qui vole derrière lui.',
      condition: '200 exercices faits',
      cle: 'exercices',
      seuil: 200,
    },
    {
      id: 'chochin',
      ja: '提灯',
      nom: 'Lanterne',
      dit: 'Une lanterne qui flotte devant lui et éclaire le chemin.',
      condition: '30 phrases bien entendues (聞)',
      cle: 'ecoutes',
      seuil: 30,
    },
    {
      id: 'kabuto',
      ja: '兜',
      nom: 'Kabuto',
      dit: 'Le casque du guerrier, croissant d’or au front.',
      condition: '50 paliers acquis',
      cle: 'paliers',
      seuil: 50,
    },
  ] as Omit<Accessoire, 'place'>[]
).map((a) => ({ ...a, place: PLACE_DE[a.id] }));

ACCESSOIRES.push(
  {
    id: 'fude',
    ja: '筆',
    nom: 'Pinceau',
    dit: 'Un pinceau de calligraphe glissé derrière l’oreille.',
    condition: '3 000 caractères japonais tapés',
    cle: 'caracteres',
    seuil: 3000,
    place: 'objet',
  },
  {
    id: 'kasa',
    ja: '和傘',
    nom: 'Ombrelle',
    dit: 'Une ombrelle rouge en papier huilé, qui tourne quand il court.',
    condition: '3 défis de la semaine relevés',
    cle: 'defis',
    seuil: 3,
    place: 'tete',
  },
  {
    id: 'zukin',
    ja: '頭巾',
    nom: 'Capuche de ninja',
    dit: 'Le capuchon noir des shinobi, ses pans flottent au vent.',
    condition: '20 passages de vidéo compris',
    cle: 'videos',
    seuil: 20,
    place: 'tete',
  },
  {
    id: 'omamori',
    ja: 'お守り',
    nom: 'Omamori',
    dit: 'Un porte-bonheur de sanctuaire pendu au cou, brodé d’or.',
    condition: '5 rounds de 組手',
    cle: 'kumite',
    seuil: 5,
    place: 'cou',
  },
  {
    id: 'tengu',
    ja: '天狗',
    nom: 'Masque de tengu',
    dit: 'Le masque rouge au long nez des esprits de la montagne.',
    condition: '10 structures employées d’elles-mêmes en 組手 (自)',
    cle: 'spontanes',
    seuil: 10,
    place: 'visage',
  },
  {
    id: 'katana',
    ja: '刀',
    nom: 'Katana',
    dit: 'Un sabre dans son fourreau laqué, porté en travers du dos.',
    condition: '100 paliers acquis',
    cle: 'paliers',
    seuil: 100,
    place: 'objet',
  },
  {
    id: 'kanzashi',
    ja: '簪',
    nom: 'Kanzashi',
    dit: 'Une épingle à cheveux à pampilles d’or qui se balancent.',
    condition: '絆 au niveau 4',
    cle: 'kizuna',
    seuil: 4,
    place: 'tete',
  },
);

/** Les objets de saison : ils reviennent chaque année, gagnés pour toujours dès un jour de pratique dans la période. */
export const SAISONNIERS: Accessoire[] = (
  [
    {
      id: 'yuzu',
      ja: '柚子',
      nom: 'Yuzu',
      dit: 'Un yuzu posé sur la tête, comme dans le bain du solstice d’hiver.',
      saison: { du: '12-15', au: '12-25', fete: '冬至' },
      place: 'tete',
    },
    {
      id: 'noel',
      ja: 'サンタ帽',
      nom: 'Bonnet de Noël',
      dit: 'Le bonnet rouge à pompon blanc. Au Japon, Noël se fête au poulet frit et au gâteau aux fraises.',
      saison: { du: '12-20', au: '12-26', fete: 'クリスマス' },
      place: 'tete',
    },
    {
      id: 'shishi',
      ja: '獅子頭',
      nom: 'Tête de lion',
      dit: 'La tête du lion du Nouvel An : elle claque des mâchoires pour chasser le malheur.',
      saison: { du: '12-31', au: '01-07', fete: 'お正月' },
      place: 'tete',
    },
    {
      id: 'oni',
      ja: '鬼の面',
      nom: 'Masque d’oni',
      dit: '鬼は外！福は内！ Le masque du démon qu’on chasse à coups de haricots.',
      saison: { du: '01-30', au: '02-04', fete: '節分' },
      place: 'visage',
    },
    {
      id: 'dango',
      ja: '花見団子',
      nom: 'Dango de hanami',
      dit: 'La brochette rose, blanche et verte qu’on mange sous les cerisiers.',
      saison: { du: '03-25', au: '04-15', fete: 'お花見' },
      place: 'objet',
    },
    {
      id: 'koinobori',
      ja: '鯉のぼり',
      nom: 'Koinobori',
      dit: 'Une carpe de tissu qui ondule au bout de sa perche.',
      saison: { du: '04-29', au: '05-06', fete: 'こどもの日' },
      place: 'objet',
    },
    {
      id: 'tanzaku',
      ja: '短冊',
      nom: 'Tanzaku',
      dit: 'Une branche de bambou couverte de vœux en papier de couleur.',
      saison: { du: '07-01', au: '07-10', fete: '七夕' },
      place: 'objet',
    },
    {
      id: 'furin',
      ja: '風鈴',
      nom: 'Fūrin',
      dit: 'Une clochette de verre au cou : elle tinte et on a moins chaud.',
      saison: { du: '07-20', au: '08-20', fete: '夏' },
      place: 'cou',
    },
    {
      id: 'usagi',
      ja: '月の兎',
      nom: 'Oreilles de lapin',
      dit: 'Au Japon, on voit un lapin qui pile le mochi dans la lune.',
      saison: { du: '09-10', au: '09-30', fete: 'お月見' },
      place: 'tete',
    },
    {
      id: 'kabocha',
      ja: 'かぼちゃ',
      nom: 'Citrouille',
      dit: 'Un chapeau citrouille, avec une petite tige verte.',
      saison: { du: '10-24', au: '10-31', fete: 'ハロウィン' },
      place: 'tete',
    },
  ] as { id: string; ja: string; nom: string; dit: string; saison: Saison; place: Place }[]
).map((o) => ({
  ...o,
  cle: 'jours' as const,
  seuil: 0,
  condition: `${o.saison.fete} : un jour de pratique entre le ${jourMois(o.saison.du)} et le ${jourMois(o.saison.au)}`,
}));
ACCESSOIRES.push(...SAISONNIERS);

// ——— Les traînées (気) : ce qui flotte derrière lui, choisi à part du pelage ———
export interface Trainee extends Partial<Pick<EnMachine, 'rarete' | 'lot' | 'lu'>> {
  id: string;
  ja: string;
  nom: string;
  dit: string;
  condition: string;
  cle: CleStat;
  seuil: number;
  particule: Particule | 'auto';
  /** Gagnée avec ce pelage. */
  pelage?: string;
}
const NOM_PARTICULE: Partial<Record<NonNullable<Particule>, string>> = {
  neige: 'Flocons',
  petales: 'Pétales',
  feuilles: 'Feuilles d’érable',
  etoiles: 'Étoiles',
  eclairs: 'Éclairs',
  fumee: 'Fumée',
  braises: 'Braises',
  paillettes: 'Paillettes',
  lucioles: 'Lucioles',
  nuages: 'Nuages',
  bulles: 'Bulles',
  lune: 'Poussière de lune',
  arcenciel: 'Arc-en-ciel',
  encre: 'Gouttes d’encre',
  rayons: 'Lumière céleste',
};
export const TRAINEES: Trainee[] = [
  {
    id: 'auto',
    ja: '自然',
    nom: 'Celle du pelage',
    dit: 'Chaque pelage a la sienne.',
    condition: 'Toujours',
    cle: 'jours',
    seuil: 0,
    particule: 'auto',
  },
  { id: 'aucune', ja: '無', nom: 'Aucune', dit: 'Rien ne le suit.', condition: 'Toujours', cle: 'jours', seuil: 0, particule: null },
  {
    id: 'notes',
    ja: '音符',
    nom: 'Notes',
    dit: 'Des notes de musique s’envolent : il chantonne.',
    condition: '100 phrases justes dites au micro',
    cle: 'dites',
    seuil: 100,
    particule: 'notes',
  },
  {
    id: 'coeurs',
    ja: '愛',
    nom: 'Cœurs',
    dit: 'De petits cœurs : il t’aime bien.',
    condition: '絆 au niveau 3',
    cle: 'kizuna',
    seuil: 3,
    particule: 'coeurs',
  },
];

// Chaque pelage gagné donne aussi sa traînée, à porter avec un autre pelage.
const DEJA = new Set<Particule>();
for (const p of PELAGES) {
  if (!p.particule || DEJA.has(p.particule)) continue;
  DEJA.add(p.particule);
  TRAINEES.push({
    id: p.particule,
    ja: p.ja,
    nom: NOM_PARTICULE[p.particule] ?? p.nom,
    dit: `Celle du pelage ${p.nom}.`,
    condition: `Gagner le pelage ${p.nom}`,
    cle: p.cle,
    seuil: p.seuil,
    particule: p.particule,
    pelage: p.id,
  });
}

// ——— Les décors (景) de son coin, derrière lui dans le 狐の間 et sur les photos ———
export interface Decor extends Partial<Pick<EnMachine, 'rarete' | 'lot' | 'lu'>> {
  id: string;
  ja: string;
  nom: string;
  dit: string;
  condition: string;
  cle: CleStat;
  seuil: number;
  saison?: Saison;
}
export const DECORS: Decor[] = [
  { id: 'yoru', ja: '夜', nom: 'La nuit', dit: 'Le fond sombre et chaud du 狐の間.', condition: 'Toujours', cle: 'jours', seuil: 0 },
  {
    id: 'dojo',
    ja: '道場',
    nom: 'Le dojo',
    dit: 'Parquet ciré, tatamis, le rouleau 稽古 au mur.',
    condition: '3 jours de pratique',
    cle: 'jours',
    seuil: 3,
  },
  {
    id: 'chikurin',
    ja: '竹林',
    nom: 'La bambouseraie',
    dit: 'Les bambous d’Arashiyama, la lumière qui passe entre.',
    condition: '20 kata commencés',
    cle: 'kata',
    seuil: 20,
  },
  {
    id: 'torii',
    ja: '千本鳥居',
    nom: 'Les mille torii',
    dit: 'Le chemin de torii vermillon de Fushimi Inari, le sanctuaire des renards.',
    condition: '5 structures employées d’elles-mêmes (自)',
    cle: 'spontanes',
    seuil: 5,
  },
  {
    id: 'yozakura',
    ja: '夜桜',
    nom: 'Cerisiers de nuit',
    dit: 'Des lanternes sous les cerisiers en fleur.',
    condition: '3 défis de la semaine relevés',
    cle: 'defis',
    seuil: 3,
  },
  {
    id: 'fuji',
    ja: '富士',
    nom: 'Le Fuji à l’aube',
    dit: 'Le mont Fuji, le soleil qui se lève derrière.',
    condition: 'Atteindre 初段',
    cle: 'rang',
    seuil: 10,
  },
  {
    id: 'yukimi',
    ja: '雪見',
    nom: 'Neige au sanctuaire',
    dit: 'Un petit sanctuaire sous la neige, une lanterne de pierre allumée.',
    condition: '',
    cle: 'jours',
    seuil: 0,
    saison: { du: '12-01', au: '02-28', fete: '冬' },
  },
];
for (const d of DECORS)
  if (d.saison) d.condition = `${d.saison.fete} : un jour de pratique entre le ${jourMois(d.saison.du)} et le ${jourMois(d.saison.au)}`;

// ——— 姿 et 後光 : la silhouette et l'aura, seulement dans la machine à capsules ———
export type SilhouetteLot = EnMachine & { id: string; ja: string; nom: string; dit: string };
export type Aura = SilhouetteLot;
export const SILHOUETTES_LOTS: SilhouetteLot[] = SILHOUETTES_GACHA;
/** 技 Ce qu'il sait faire : seule la machine en donne. */
export const TECHNIQUES_LOTS: TechniqueLot[] = TECHNIQUES_GACHA;
export const AURAS: Aura[] = AURAS_GACHA;

// Ce qui sort de la machine rejoint les mêmes listes, après ce qui se gagne par l'effort.
PELAGES.push(...PELAGES_GACHA);
ACCESSOIRES.push(...ACCESSOIRES_GACHA);
for (const a of ACCESSOIRES) if (a.place === 'cou') AU_COU.add(a.id);
TRAINEES.push(...TRAINEES_GACHA);
DECORS.push(...DECORS_GACHA);

type Gagnable = { id: string; cle: CleStat; seuil: number; saison?: Saison; pelage?: string; lot?: string };
export const estDebloque = (x: Gagnable, s: Stats): boolean =>
  x.lot ? s.tires.includes(x.lot) : x.saison ? s.saisons.includes(x.id) : x.pelage ? estDebloque(pelageDe(x.pelage), s) : s[x.cle] >= x.seuil;
export const avancee = (x: Gagnable, s: Stats) =>
  x.lot || x.saison || x.pelage ? (estDebloque(x, s) ? 1 : 0) : x.seuil ? Math.min(1, s[x.cle] / x.seuil) : 1;

// ——— Le choix, gardé sur l'appareil ———
const CLE = 'keiko.familier';
export interface Choix {
  pelage: string;
  /** Ancien choix (un seul accessoire) : repris dans la tenue. */
  accessoire?: string;
  nom: string;
  /** Un accessoire par place. */
  tenue: Partial<Record<Place, string>>;
  trainee: string;
  decor: string;
  /** Une ancienne forme reprise par choix ; null : celle du rang. */
  forme: number | null;
  /** 姿 : une autre silhouette que le renard ; null : le renard. */
  silhouette: string | null;
  /** 後光 : ce qui tourne ou brille derrière lui ; null : rien. */
  aura: string | null;
  /** 技 : la technique qu'il fait quand on la lui demande ; null : aucune. */
  technique: string | null;
}
const DEFAUT: Choix = {
  pelage: 'sumi',
  nom: '',
  tenue: {},
  trainee: 'auto',
  decor: 'yoru',
  forme: null,
  silhouette: null,
  aura: null,
  technique: null,
};

export function choix(): Choix {
  try {
    const c = { ...DEFAUT, ...JSON.parse(localStorage.getItem(CLE) ?? '{}') } as Choix;
    if (!c.tenue || typeof c.tenue !== 'object') c.tenue = {};
    if (c.accessoire && c.accessoire !== 'aucun' && !Object.keys(c.tenue).length) {
      const a = ACCESSOIRES.find((x) => x.id === c.accessoire);
      if (a) c.tenue = { [a.place]: a.id };
    }
    delete c.accessoire;
    return c;
  } catch {
    return { ...DEFAUT };
  }
}
/**
 * Ce qu'il porte, dans l'ordre où on le dessine (l'objet derrière, la tête par-dessus). La silhouette
 * (« s:neko ») et l'aura (« o:nichirin ») en font partie : tout ce qui le dessine les suit.
 */
export const tenueDe = (c: Pick<Choix, 'tenue'> & Partial<Pick<Choix, 'silhouette' | 'aura'>>): string[] => [
  ...(c.silhouette && SILHOUETTES_LOTS.some((x) => x.id === c.silhouette) ? [`s:${c.silhouette}`] : []),
  ...(c.aura && AURAS.some((x) => x.id === c.aura) ? [`o:${c.aura}`] : []),
  ...PLACES.map((p) => c.tenue[p.id])
    .filter((x): x is string => !!x && !!ACCESSOIRES.find((a) => a.id === x))
    .sort((a, b) => ORDRE.indexOf(accessoireDe(a)!.place) - ORDRE.indexOf(accessoireDe(b)!.place)),
];
const ORDRE: Place[] = ['objet', 'dos', 'queue', 'pattes', 'cou', 'visage', 'tete'];
/** Porte ou retire un accessoire (un seul par place). */
export function basculer(id: string) {
  const a = accessoireDe(id);
  if (!a) return;
  const t = { ...choix().tenue };
  if (t[a.place] === id) delete t[a.place];
  else t[a.place] = id;
  changerChoix({ tenue: t });
}
/** La particule qui le suit : sa traînée choisie, sinon celle du pelage. */
export function particuleDe(c: Pick<Choix, 'trainee' | 'pelage'>): Particule {
  const t = TRAINEES.find((x) => x.id === c.trainee);
  if (!t || t.particule === 'auto') return pelageDe(c.pelage).particule;
  return t.particule;
}
export function changerChoix(c: Partial<Choix>) {
  localStorage.setItem(CLE, JSON.stringify({ ...choix(), ...c }));
  dispatchEvent(new Event('keiko-familier-choix'));
}
export const pelageDe = (id: string) => PELAGES.find((p) => p.id === id) ?? PELAGES[0];
export const accessoireDe = (id: string): Accessoire | undefined => ACCESSOIRES.find((a) => a.id === id);
export const traineeDe = (id: string) => TRAINEES.find((t) => t.id === id) ?? TRAINEES[0];
export const decorDe = (id: string) => DECORS.find((d) => d.id === id) ?? DECORS[0];

// ——— Les déblocages déjà annoncés (pour la cérémonie) ———
const CLE_VUS = 'keiko.familier.vus';
export const vus = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(CLE_VUS) ?? '[]');
  } catch {
    return [];
  }
};
const marquerVusSilencieux = (ids: string[]) => {
  const v = vus();
  if (ids.some((x) => !v.includes(x))) marquerVus(ids);
};
export const marquerVus = (ids: string[]) => localStorage.setItem(CLE_VUS, JSON.stringify([...new Set([...vus(), ...ids])]));

/**
 * Tout ce qui est débloqué par l'effort, sous forme d'identifiants (« p:yuki », « a:suzu », « t:notes », « d:dojo »).
 * Ce qui sort de la machine a déjà eu sa scène.
 */
export const debloques = (s: Stats) => [
  ...PELAGES.filter((p) => !p.lot && estDebloque(p, s)).map((p) => `p:${p.id}`),
  ...ACCESSOIRES.filter((a) => !a.lot && estDebloque(a, s)).map((a) => `a:${a.id}`),
  // Les traînées venues d'un pelage s'annoncent avec lui.
  ...TRAINEES.filter((t) => !t.lot && !t.pelage && estDebloque(t, s)).map((t) => `t:${t.id}`),
  ...DECORS.filter((d) => !d.lot && estDebloque(d, s)).map((d) => `d:${d.id}`),
];

/** Les nouveautés pas encore annoncées (le pelage et l'accessoire de départ ne s'annoncent pas). */
export function nouveautes(s: Stats): string[] {
  const d = debloques(s);
  if (localStorage.getItem(CLE_VUS) === null) marquerVus(['p:sumi']);
  // Ce qui est là d'office ne s'annonce pas.
  marquerVusSilencieux(['t:auto', 't:aucune', 'd:yoru']);
  const v = new Set(vus());
  return d.filter((x) => !v.has(x));
}

/** Ce que le renard annonce à l'accueil : une saison en cours pas encore gagnée, sinon une tenue presque gagnée. */
export function annonceDuJour(s: Stats, d = new Date()): [string, string] | null {
  const saison = [...SAISONNIERS, ...DECORS].find((o) => o.saison && saisonEnCours(o.saison, d) && !estDebloque(o, s));
  if (saison) {
    const fin = saison.condition.split(' et le ')[1];
    return [
      `${saison.saison!.fete}だ！${saison.ja}がほしいな`,
      `C’est ${saison.saison!.fete} ! Une séance d’ici le ${fin} et j’aurai : ${saison.nom}.`,
    ];
  }
  const proche = [...PELAGES, ...ACCESSOIRES, ...DECORS]
    .filter((o) => !o.lot && !('saison' in o && o.saison) && !estDebloque(o, s) && avancee(o, s) >= 0.8)
    .sort((a, b) => avancee(b, s) - avancee(a, s))[0];
  if (proche)
    return ['もうすぐ新しい姿！', `Bientôt ${proche.nom} : ${proche.condition.toLowerCase()} (${Math.floor(s[proche.cle])}/${proche.seuil}).`];
  return null;
}
