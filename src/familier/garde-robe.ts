// La garde-robe du familier : pelages et accessoires, chacun débloqué par un effort réel
// (jours de pratique, paliers, phrases dites, réflexes, séries, rang). Rien ne s'achète,
// rien ne se perd : tout se recalcule à partir des données, seul le choix est gardé.

import { defisReleves } from '../bilan';
import { anneau, totaux } from '../journal';
import { bilanForce, rangDe } from '../rang';
import type { Donnees } from '../stockage';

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
}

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

export function stats(d: Pick<Donnees, 'cartes' | 'journal' | 'riho'>): Stats {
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
  | null;

export interface Pelage {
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
  cle: keyof Stats;
  seuil: number;
}

export const PELAGES: Pelage[] = [
  {
    id: 'sumi',
    ja: '墨',
    nom: 'Sumi',
    dit: 'Encre de chine, yeux d’or. Il pâlit le soir comme l’encre sous la lanterne.',
    c: { B: '#2b2420', D: '#120e0b', W: '#fffaf0', M: '#d0452b', E: '#f3c34a', N: '#120e0b', O: '#f08a3c', Y: '#ffd36a' },
    soir: { B: '#efe2c8', D: '#b9a88f', W: '#ffffff', E: '#c8452a', N: '#2b2420' },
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

export type Accroche = 'tete' | 'cou' | 'cote';

export interface Accessoire {
  id: string;
  ja: string;
  nom: string;
  dit: string;
  condition: string;
  cle: keyof Stats;
  seuil: number;
}

export const ACCESSOIRES: Accessoire[] = [
  { id: 'aucun', ja: '無', nom: 'Rien', dit: 'Le pelage seul.', condition: 'Toujours', cle: 'jours', seuil: 0 },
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
];

ACCESSOIRES.push(
  {
    id: 'fude',
    ja: '筆',
    nom: 'Pinceau',
    dit: 'Un pinceau de calligraphe tenu dans la gueule.',
    condition: '3 000 caractères japonais tapés',
    cle: 'caracteres',
    seuil: 3000,
  },
  {
    id: 'kasa',
    ja: '和傘',
    nom: 'Ombrelle',
    dit: 'Une ombrelle rouge en papier huilé, qui tourne quand il court.',
    condition: '3 défis de la semaine relevés',
    cle: 'defis',
    seuil: 3,
  },
  {
    id: 'zukin',
    ja: '頭巾',
    nom: 'Capuche de ninja',
    dit: 'Le capuchon noir des shinobi, ses pans flottent au vent.',
    condition: '20 passages de vidéo compris',
    cle: 'videos',
    seuil: 20,
  },
);

export const estDebloque = (x: { cle: keyof Stats; seuil: number }, s: Stats) => s[x.cle] >= x.seuil;
export const avancee = (x: { cle: keyof Stats; seuil: number }, s: Stats) => (x.seuil ? Math.min(1, s[x.cle] / x.seuil) : 1);

// ——— Le choix, gardé sur l'appareil ———
const CLE = 'keiko.familier';
export interface Choix {
  pelage: string;
  accessoire: string;
  nom: string;
}
const DEFAUT: Choix = { pelage: 'sumi', accessoire: 'aucun', nom: '' };

export function choix(): Choix {
  try {
    return { ...DEFAUT, ...JSON.parse(localStorage.getItem(CLE) ?? '{}') };
  } catch {
    return DEFAUT;
  }
}
export function changerChoix(c: Partial<Choix>) {
  localStorage.setItem(CLE, JSON.stringify({ ...choix(), ...c }));
  dispatchEvent(new Event('keiko-familier-choix'));
}
export const pelageDe = (id: string) => PELAGES.find((p) => p.id === id) ?? PELAGES[0];
export const accessoireDe = (id: string) => ACCESSOIRES.find((a) => a.id === id) ?? ACCESSOIRES[0];

// ——— Les déblocages déjà annoncés (pour la cérémonie) ———
const CLE_VUS = 'keiko.familier.vus';
export const vus = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(CLE_VUS) ?? '[]');
  } catch {
    return [];
  }
};
export const marquerVus = (ids: string[]) => localStorage.setItem(CLE_VUS, JSON.stringify([...new Set([...vus(), ...ids])]));

/** Tout ce qui est débloqué, sous forme d'identifiants (« p:yuki », « a:suzu »). */
export const debloques = (s: Stats) => [
  ...PELAGES.filter((p) => estDebloque(p, s)).map((p) => `p:${p.id}`),
  ...ACCESSOIRES.filter((a) => estDebloque(a, s)).map((a) => `a:${a.id}`),
];

/** Les nouveautés pas encore annoncées (le pelage et l'accessoire de départ ne s'annoncent pas). */
export function nouveautes(s: Stats): string[] {
  const d = debloques(s);
  if (localStorage.getItem(CLE_VUS) === null) marquerVus(['p:sumi', 'a:aucun']);
  const v = new Set(vus());
  return d.filter((x) => !v.has(x));
}
