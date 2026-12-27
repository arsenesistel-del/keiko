// 覚え書き Les fiches mémo : ce qui a coincé ces derniers jours, une règle par fiche, à relire en
// deux minutes. On cherche d'abord la phrase dans sa tête, puis on retourne la fiche. Rien n'est
// jugé, rien n'est minuté, pas de micro : c'est le moment calme, avant ou après la leçon.
// Une fiche sort de la pile quand on l'a sue deux jours différents depuis la dernière faute ;
// une nouvelle faute l'y remet. Ce n'est pas un second Anki : aucun mot, seulement des règles.
// Ne jamais renommer une fiche (les cartes « fiche:<id> » en dépendent).

import { CATALOGUE, kataParId, type Kata } from './kata/catalogue';
import { EXERCICES, estCommence, etatKata, exercicesDuKata, type Exercice } from './kata/moteur';
import { bases, cleForme, FORME, FORMES, question, sansLecture, VERBES, type Forme } from './katsuyo';
import { EXERCICES_KIHON, REGLES, regleDeLaFaute, type Regle } from './kihon';
import type { EtatCarte } from './srs';
import type { Donnees, Faute } from './stockage';
import { cleJour } from './temps';

/** Une ligne du tableau : quand on s'en sert, d'où on part (parfois), ce qu'on dit. */
export interface Ligne {
  quand: string;
  de?: string;
  a: string;
}

export interface Fiche {
  /** « regle:te », « forme:tai », « kata:hazu ». */
  id: string;
  ja: string;
  nom: string;
  /** L'idée à garder en tête, en une phrase. */
  cle: string;
  lignes: Ligne[];
  /** Faux → juste. */
  piege?: [string, string];
  /** Japonais, français. */
  exemple?: [string, string];
  note?: string;
}

const l = (quand: string, a: string, de?: string): Ligne => ({ quand, a, ...(de ? { de } : {}) });

/** Les règles de base en tableau : la phrase à retenir, puis les cas, un exemple chacun. */
export const TABLEAUX: Record<string, { cle: string; lignes: Ligne[] }> = {
  te: {
    cle: 'La dernière syllabe du verbe décide de tout. Le passé suit pareil, avec た.',
    lignes: [
      l('う・つ・る', '買って', '買う'),
      l('む・ぶ・ぬ', '飲んで', '飲む'),
      l('く', '書いて', '書く'),
      l('ぐ', '泳いで', '泳ぐ'),
      l('す', '話して', '話す'),
      l('Type 食べる', '食べて', '食べる'),
      l('À part', '行って', '行く'),
      l('À part', 'して', 'する'),
      l('À part', '来て', '来る'),
    ],
  },
  nai: {
    cle: 'Le « u » de la fin devient « a », puis ない.',
    lignes: [
      l('u → a', '書かない', '書く'),
      l('う → わ', '買わない', '買う'),
      l('Type 食べる', '食べない', '食べる'),
      l('Au passé', '書かなかった', '書かない'),
      l('À part', 'しない', 'する'),
      l('À part', '来[こ]ない', '来[く]る'),
      l('À part', 'ない', 'ある'),
    ],
  },
  neutre: {
    cle: 'Au milieu de la phrase, verbe neutre. La politesse attend la fin.',
    lignes: [
      l('Je pense que', '行くと思います'),
      l('J’ai l’intention', '行くつもりです'),
      l('Avant de', '寝る前に'),
      l('Quand', '行ったとき'),
      l('Il a dit que', '行かないと言いました'),
    ],
  },
  na: {
    cle: '静か, 好き, 大切, 便利 : il leur faut な pour toucher le mot suivant.',
    lignes: [
      l('Devant un nom', '静かな町', '静か'),
      l('Devant はず', '便利なはず', '便利'),
      l('Devant ので, のに', '好きなので', '好き'),
      l('Adjectif en い', '高い町', '高い'),
    ],
  },
  no: {
    cle: 'Le mot qui précise vient en premier, puis の. L’ordre inverse du français.',
    lignes: [
      l('La voiture d’un ami', '友達の車'),
      l('Un prof de japonais', '日本語の先生'),
      l('Devant la gare', '駅の前'),
      l('Après le travail', '仕事の後'),
    ],
  },
  da: {
    cle: 'Nom ou 静か : だ avant と, から, けど. Adjectif en い : rien.',
    lignes: [
      l('Nom', '学生だと思う', '学生'),
      l('Type 静か', '便利だから', '便利'),
      l('Adjectif en い', '高いと思う', '高い'),
      l('Verbe', '行くと思う', '行く'),
    ],
  },
  iadj: {
    cle: 'C’est l’adjectif qui change, pas です.',
    lignes: [
      l('Pas', '高くない', '高い'),
      l('C’était', '高かった', '高い'),
      l('Ce n’était pas', '高くなかった', '高い'),
      l('Et (pour enchaîner)', '高くて', '高い'),
      l('À part', 'よかった・よくない', 'いい'),
    ],
  },
  nomadj: {
    cle: 'Nom ou 静か : c’est だ qui change, le mot ne bouge pas.',
    lignes: [
      l('Pas', '学生じゃない', '学生だ'),
      l('C’était', '静かだった', '静かだ'),
      l('Ce n’était pas', '静かじゃなかった', '静かだ'),
      l('Et (pour enchaîner)', '静かで', '静かだ'),
    ],
  },
  ga: {
    cle: 'Aimer, comprendre, savoir faire, vouloir, avoir : が, jamais を.',
    lignes: [
      l('Aimer', '猫が好き'),
      l('Comprendre', '日本語がわかる'),
      l('Savoir faire', '運転ができる'),
      l('Vouloir', '車がほしい'),
      l('Avoir', '時間がある'),
      l('Avoir besoin', 'お金が必要'),
    ],
  },
  nide: {
    cle: 'On y fait quelque chose : で. On y est ou on y va : に.',
    lignes: [
      l('J’y fais', '家で食べる'),
      l('J’y suis', '家にいる'),
      l('J’y vais', '家に帰る'),
      l('J’y habite', '東京に住んでいる'),
      l('J’y travaille', '会社で働く'),
    ],
  },
  ni: {
    cle: 'Ces verbes veulent に, même quand le français ne met rien.',
    lignes: [
      l('Voir quelqu’un', '友達に会う'),
      l('Prendre (le train)', '電車に乗る'),
      l('Entrer', '店に入る'),
      l('Demander', '先生に聞く'),
      l('Répondre', '質問に答える'),
      l('Devenir', '先生になる'),
    ],
  },
  relative: {
    cle: 'Le verbe se colle devant le nom. Rien entre les deux.',
    lignes: [
      l('Le livre que j’ai acheté', '買った本'),
      l('L’ami qui habite à Tokyo', '東京に住んでいる友達'),
      l('Le film que je n’ai pas vu', '見なかった映画'),
      l('La ville où je suis né', '生まれた町'),
    ],
  },
  pot: {
    cle: 'Le « u » de la fin devient « eru ».',
    lignes: [
      l('u → eru', '話せる', '話す'),
      l('u → eru', '飲める', '飲む'),
      l('Type 食べる', '食べられる', '食べる'),
      l('À part', 'できる', 'する'),
      l('À part', '来[こ]られる', '来[く]る'),
      l('Je ne peux pas', '話せない', '話せる'),
    ],
  },
  ba: {
    cle: 'Le « u » de la fin devient « eba ». Avec ない et les adjectifs : ければ.',
    lignes: [
      l('u → eba', '行けば', '行く'),
      l('u → eba', '飲めば', '飲む'),
      l('Type 食べる', '食べれば', '食べる'),
      l('À part', 'すれば', 'する'),
      l('Adjectif en い', '安ければ', '安い'),
      l('Si je ne… pas', '行かなければ', '行かない'),
      l('À part', 'よければ', 'いい'),
    ],
  },
  naru: {
    cle: 'い devient く. Nom ou 静か : に.',
    lignes: [
      l('Adjectif en い', '寒くなる', '寒い'),
      l('Type 静か', '静かになる', '静か'),
      l('Nom', '先生になる', '先生'),
      l('Avec un autre verbe', '早く起きる', '早い'),
      l('Avec un autre verbe', '静かに話す', '静か'),
    ],
  },
  teiru: {
    cle: 'Ça dure, ou c’est encore vrai maintenant : ている.',
    lignes: [
      l('J’habite', '住んでいる', '住む'),
      l('Je connais', '知っている', '知る'),
      l('Je suis marié', '結婚している', '結婚する'),
      l('Je suis en train de', '食べている', '食べる'),
      l('Je ne connais pas', '知らない'),
    ],
  },
  donner: {
    cle: 'Regarde qui reçoit : si c’est moi, くれる ou もらう.',
    lignes: [
      l('Je donne', '友達にあげる'),
      l('On me donne', '友達がくれる'),
      l('Je reçois', '友達にもらう'),
      l('On fait ça pour moi', '友達が教えてくれる'),
      l('Je fais ça pour lui', '友達に教えてあげる'),
    ],
  },
  temps: {
    cle: 'Heure, date, jour précis : に. Compté depuis aujourd’hui : rien.',
    lignes: [
      l('Une heure', '三時に'),
      l('Un jour', '土曜日に'),
      l('Une date', '五月三日に'),
      l('Depuis aujourd’hui', '明日・今週・去年'),
      l('Chaque', '毎日・毎週'),
    ],
  },
  niqui: {
    cle: 'Celui qui va le faire prend に.',
    lignes: [
      l('Je voudrais qu’il vienne', '友達に来てほしい'),
      l('Il l’a fait pour moi', '友達に手伝ってもらう'),
      l('Je lui demande', '友達に頼む'),
      l('Mais avec くれる', '友達が来てくれる'),
    ],
  },
};

const ficheRegle = (r: Regle): Fiche => ({ id: `regle:${r.id}`, ja: r.ja, nom: r.nom, ...TABLEAUX[r.id], piege: r.piege });

// ——— Les formes de l'échauffement ———

/** Ces formes ont déjà leur règle de base : une seule fiche pour les deux. */
const FORME_REGLE: Record<string, string> = { ba: 'ba', te: 'te', ta: 'te', nai: 'nai', pot: 'pot', teiru: 'teiru' };
const CLES_FORMES: Record<string, string> = {
  must: 'La forme en ない, où ない devient なきゃ.',
  tara: 'Le passé en た, plus ら.',
  nakatta: 'La forme en ない, où ない devient なかった.',
  tai: 'La forme de ます, où ます devient たい.',
  you: 'Le « u » de la fin s’allonge en « ō ».',
  naide: 'La forme en ない, plus で.',
};
/** Un verbe par façon de conjuguer. */
const MODELES: [string, string][] = [
  ['kau', 'う'],
  ['nomu', 'む'],
  ['kaku', 'く'],
  ['hanasu', 'す'],
  ['taberu', 'Type 食べる'],
  ['suru', 'À part'],
  ['kuru', 'À part'],
];

function ficheForme(f: Forme): Fiche {
  return {
    id: `forme:${f.id}`,
    ja: f.ja,
    nom: f.nom,
    cle: CLES_FORMES[f.id],
    lignes: MODELES.map(([id, quand]) => {
      const v = VERBES.find((x) => x.id === id)!;
      // Seul 来る change de lecture en se conjuguant : elle reste écrite.
      const net = (x: string) => (id === 'kuru' ? x : sansLecture(x));
      return { quand, de: net(v.verbe), a: net(f.faire(bases(v), v.verbe)[0]) };
    }),
  };
}

// ——— Les structures ———

/** « V-た + つもりだ (je croyais avoir…) » : la précision passe à gauche, la formule reste seule. */
function ligneJointure(j: string): Ligne {
  const m = /^(.*\S)\s*[(（]([^()（）]*[a-zà-ÿ][^()（）]*)[)）]$/i.exec(j);
  return m ? { quand: m[2], a: m[1] } : { quand: '', a: j };
}

const ficheKata = (k: Kata): Fiche => ({
  id: `kata:${k.id}`,
  ja: k.ja,
  nom: 'Structure',
  cle: k.sens,
  lignes: k.jointures.map(ligneJointure),
  exemple: k.exemple,
  ...(k.note ? { note: k.note } : {}),
});

export const FICHES_REGLES = REGLES.map(ficheRegle);
export const FICHES_FORMES = FORMES.filter((f) => !FORME_REGLE[f.id]).map(ficheForme);
const FIXES = new Map([...FICHES_REGLES, ...FICHES_FORMES].map((f) => [f.id, f]));

export function ficheParId(id: string): Fiche | null {
  const fixe = FIXES.get(id);
  if (fixe) return fixe;
  const k = id.startsWith('kata:') ? kataParId.get(id.slice(5)) : undefined;
  return k && !k.kit ? ficheKata(k) : null;
}

/** Les fiches des structures déjà commencées, dans l'ordre du catalogue. */
export const fichesStructures = (cartes: Record<string, EtatCarte>): Fiche[] =>
  CATALOGUE.filter((k) => estCommence(etatKata(k, cartes))).map(ficheKata);

// ——— La pile du jour ———

export const cleFiche = (id: string) => `fiche:${id}`;
/** Sue deux jours différents, elle sort de la pile. */
export const JOURS_FICHE = 2;
export const TAILLE_PILE = 5;
/** Une faute plus vieille ne ramène plus sa fiche. */
const FENETRE = 14 * 86400_000;

export interface Tirage {
  fiche: Fiche;
  /** Ce qu'on cherche dans sa tête avant de retourner la fiche. */
  demande: { contexte?: string; fr: string };
  reponse: string;
  /** Ce qu'il avait dit, et la correction. */
  faute?: { donne: string; correction: string };
}

interface Source {
  fautes: Faute[];
  /** L'exercice raté le plus récent, quand on le connaît. */
  ex?: string;
  n: number;
  le: string;
}

/** Ces fautes-là ne viennent pas de la structure : sa fiche n'aiderait pas. */
const AILLEURS = ['vocabulaire', 'prononciation', 'registre'];

function sources(d: Pick<Donnees, 'cartes' | 'fautes'>, maintenant: Date): Map<string, Source> {
  const t = maintenant.getTime();
  const recent = (le: string) => t - new Date(le).getTime() <= FENETRE && new Date(le).getTime() <= t;
  const res = new Map<string, Source>();
  const ajouter = (id: string, le: string, ex?: string, faute?: Faute) => {
    const s = res.get(id) ?? { fautes: [], n: 0, le: '' };
    s.n++;
    if (faute) s.fautes.push(faute);
    if (le >= s.le) {
      s.le = le;
      if (ex) s.ex = ex;
    }
    res.set(id, s);
  };
  /** Les exercices dont une faute écrite dit déjà tout. */
  const expliques = new Set<string>();
  for (const f of d.fautes) {
    if (!recent(f.le)) continue;
    const regle = regleDeLaFaute(f);
    const k = EXERCICES.get(f.ex)?.kata;
    if (regle) ajouter(`regle:${regle}`, f.le, f.ex, f);
    else if (k && !AILLEURS.includes(f.categorie ?? '') && ficheParId(`kata:${k.id}`)) ajouter(`kata:${k.id}`, f.le, f.ex, f);
    expliques.add(f.ex);
  }
  for (const [cle, c] of Object.entries(d.cartes)) {
    // « Je sèche » ne laisse rien au carnet de fautes, seulement un raté sur la carte.
    const ex = /^kata:(.+):(?:oral|ecrit)$/.exec(cle)?.[1];
    if (ex && c.rateLe && !expliques.has(ex)) {
      const k = EXERCICES.get(ex)?.kata;
      const le = c.dernier === 'faux' && c.fsrs?.last_review ? c.fsrs.last_review : new Date(`${c.rateLe}T12:00:00`).toISOString();
      const rattrape = (c.nets ?? []).some((j) => j > c.rateLe!);
      if (k && !rattrape && recent(le) && ficheParId(`kata:${k.id}`)) ajouter(`kata:${k.id}`, le, ex);
    }
  }
  for (const f of FORMES) {
    const c = d.cartes[cleForme(f.id)];
    const le = c?.fsrs?.last_review;
    if (c?.dernier === 'faux' && le && recent(le)) ajouter(FORME_REGLE[f.id] ? `regle:${FORME_REGLE[f.id]}` : `forme:${f.id}`, le);
  }
  return res;
}

const vuLe = (c?: EtatCarte) => c?.fsrs?.last_review ?? '';

/** Les jours où la fiche a été sue depuis la dernière faute. */
export function joursSus(c: EtatCarte | undefined, faute: string): number {
  const jour = cleJour(new Date(faute));
  return (c?.nets ?? []).filter((j) => j > jour || (j === jour && vuLe(c) > faute)).length;
}

/** L'exercice à chercher de tête : celui qu'il a raté, sinon un autre de la même règle, à tour de rôle. */
function demander(e: Exercice): Pick<Tirage, 'demande' | 'reponse'> {
  const r = e.reponses[0].ja;
  if (e.palier === 1) return { demande: { fr: e.fr }, reponse: `${e.avant ?? ''}${r}${e.apres ?? ''}` };
  if (e.palier === 4) return { demande: { contexte: e.base, fr: e.consigne ?? e.fr }, reponse: r };
  return { demande: { fr: e.fr }, reponse: r };
}

export function tirage(fiche: Fiche, tour: number, s?: Pick<Source, 'ex' | 'fautes'>): Tirage {
  const [genre, id] = fiche.id.split(':');
  const derniere = [...(s?.fautes ?? [])].reverse().find((f) => f.donne.trim() && f.correction.trim());
  const faute = derniere ? { donne: derniere.donne, correction: derniere.correction } : undefined;
  const rate = s?.ex ? EXERCICES.get(s.ex) : undefined;
  if (rate?.reponses.length) {
    const d = demander(rate);
    // Une phrase construite se corrige à partir de la sienne, pas du modèle.
    return { fiche, ...d, reponse: rate.palier === 3 && derniere?.ex === rate.id ? derniere.correction : d.reponse, faute };
  }
  if (genre === 'forme') {
    const q = question({ forme: id, verbe: VERBES[(tour * 7 + 3) % VERBES.length].id })!;
    return { fiche, demande: { contexte: FORME.get(id)!.dis, fr: q.verbe.fr }, reponse: q.modele.ja, faute };
  }
  const exs = genre === 'regle' ? EXERCICES_KIHON.filter((e) => e.id.startsWith(`kihon.${id}.`)) : exercicesDuKata(kataParId.get(id)!);
  return { fiche, ...demander(exs[tour % exs.length]), faute };
}

/** Ce qui reste à relire aujourd'hui : cinq fiches au plus, ce qui revient le plus souvent d'abord. */
export function pileDuJour(d: Pick<Donnees, 'cartes' | 'fautes'>, maintenant: Date, taille = TAILLE_PILE): Tirage[] {
  const jour = cleJour(maintenant);
  const relues = Object.entries(d.cartes).filter(
    ([k, c]) => k.startsWith('fiche:') && c.dernier === 'juste' && vuLe(c) && cleJour(new Date(vuLe(c))) === jour,
  ).length;
  return [...sources(d, maintenant)]
    .filter(([id, s]) => {
      const c = d.cartes[cleFiche(id)];
      const faite = c?.dernier === 'juste' && vuLe(c) > s.le && cleJour(new Date(vuLe(c))) === jour;
      return !faite && joursSus(c, s.le) < JOURS_FICHE;
    })
    .sort(([a, x], [b, y]) => y.n - x.n || y.le.localeCompare(x.le) || a.localeCompare(b))
    .slice(0, Math.max(0, taille - relues))
    .map(([id, s]) => tirage(ficheParId(id)!, d.cartes[cleFiche(id)]?.fsrs?.reps ?? 0, s));
}

/** Au milieu de la leçon : deux fiches, moins d'une minute. */
export const FICHES_PAR_LECON = 2;

/** Celles de la leçon, prises au moment où on y arrive : ce qui vient de coincer peut déjà y être. */
export function fichesLecon(d: Pick<Donnees, 'cartes' | 'fautes'>, maintenant: Date): Tirage[] {
  // La règle du jour (regles.ts) vient d'être expliquée en tête de leçon : sa fiche attendra.
  const vueCeJour = (id: string) => {
    const le = id.startsWith('regle:') ? vuLe(d.cartes[id]) : '';
    return !!le && cleJour(new Date(le)) === cleJour(maintenant);
  };
  return pileDuJour(d, maintenant)
    .filter((t) => !vueCeJour(t.fiche.id))
    .slice(0, FICHES_PAR_LECON);
}

/** « Je l'ai » ou « À revoir ». Sue seulement au deuxième passage du jour, elle ne compte pas comme un jour réussi. */
export function noterFiche(avant: EtatCarte | undefined, sue: boolean, maintenant: Date): EtatCarte {
  const jour = cleJour(maintenant);
  const nets = sue && avant?.rateLe !== jour ? [...new Set([...(avant?.nets ?? []), jour])].sort() : avant?.nets;
  const { nets: _, ...reste } = avant ?? {};
  return {
    ...reste,
    // Même forme que les règles de base : une date pour la synchro, un compteur pour faire tourner les phrases.
    fsrs: { ...(avant?.fsrs ?? {}), last_review: maintenant.toISOString(), reps: (avant?.fsrs?.reps ?? 0) + (sue ? 1 : 0) } as EtatCarte['fsrs'],
    dernier: sue ? 'juste' : 'faux',
    ...(sue ? {} : { rateLe: jour }),
    ...(nets?.length ? { nets } : {}),
  };
}

/** Une vingtaine de secondes par fiche. */
export const minutesPile = (n: number) => Math.max(1, Math.round((n * 25) / 60));
