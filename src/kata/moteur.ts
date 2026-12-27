// Le moteur des kata : la liste des exercices, le palier de chaque structure et la
// composition du 稽古 du jour. DESIGN.md, section 6.

import type { Defi } from '../hakoniwa/defis';
import type { ItemRegle } from '../regles';
import type { Tir } from '../katsuyo';
import type { PhraseRafale } from '../rafale';
import type { PhraseDictee } from '../ecoute';
import { mores } from '../kana';
import { cle, estDue, hache, TAILLE_SEANCE, type Canal, type EtatCarte } from '../srs';
import { CATALOGUE, kataParId, type Kata } from './catalogue';
import { KATA_KIT } from '../japon/kit';
import { CONSTRUIRE } from './construire';
import { REPONDRE } from './repondre';
import { lireReponses, type Reponse } from './juge';

export type Palier = 1 | 2 | 3 | 4 | 5;

export const PALIERS: {
  n: Palier;
  ja: string;
  nom: string;
  seance?: number;
}[] = [
  { n: 1, ja: '写', nom: 'Remettre' },
  { n: 2, ja: '変', nom: 'Transformer' },
  { n: 3, ja: '組', nom: 'Construire' },
  { n: 4, ja: '答', nom: 'Répondre' },
  { n: 5, ja: '使', nom: 'Placer' },
];

/** Paliers qui ont des exercices. */
export type PalierEx = 1 | 2 | 3 | 4;

export interface Exercice {
  /** « bayokatta.1.0 » : kata, palier, position. */
  id: string;
  kata: Kata;
  palier: PalierEx;
  /** Palier 1 : la phrase autour du trou et le mot à conjuguer. */
  avant?: string;
  apres?: string;
  mot?: string;
  /** Palier 2 : la phrase de départ et la consigne. Palier 4 : la question entendue et ce qu'on veut répondre. */
  base?: string;
  consigne?: string;
  /** Le sens en français ; au palier 3, l'idée à construire. */
  fr: string;
  reponses: Reponse[];
}

function exercicesDe(k: Kata): Exercice[] {
  return [
    ...k.p1.map(([avant, mot, apres, fr, r], i) => ({
      id: `${k.id}.1.${i}`,
      kata: k,
      palier: 1 as const,
      avant,
      mot,
      apres,
      fr,
      reponses: lireReponses(r),
    })),
    ...k.p2.map(([base, consigne, r, fr], i) => ({
      id: `${k.id}.2.${i}`,
      kata: k,
      palier: 2 as const,
      base,
      consigne,
      fr,
      reponses: lireReponses(r),
    })),
    ...(CONSTRUIRE[k.id] ?? []).map(([fr, r], i) => ({
      id: `${k.id}.3.${i}`,
      kata: k,
      palier: 3 as const,
      fr,
      reponses: lireReponses(r),
    })),
    ...(REPONDRE[k.id] ?? []).map(([question, questionFr, consigne, r], i) => ({
      id: `${k.id}.4.${i}`,
      kata: k,
      palier: 4 as const,
      base: question,
      consigne,
      fr: questionFr,
      reponses: lireReponses(r),
    })),
  ];
}

export const EXERCICES = new Map([...CATALOGUE, ...KATA_KIT].flatMap(exercicesDe).map((e) => [e.id, e]));
/** Ajoute des exercices venus d'ailleurs (la Saga) : le carnet de fautes et les révisions les retrouvent. */
export function enregistrer(exs: Exercice[]) {
  for (const e of exs) EXERCICES.set(e.id, e);
}
/** Les exercices du catalogue, rangés une fois pour toutes : l'état des kata les relit sans cesse. */
const PAR_KATA = new Map<Kata, Exercice[]>();
for (const e of EXERCICES.values()) PAR_KATA.set(e.kata, [...(PAR_KATA.get(e.kata) ?? []), e]);
export const exercicesDuKata = (k: Kata) => PAR_KATA.get(k) ?? [...EXERCICES.values()].filter((e) => e.kata === k);

/** Clé de la carte FSRS d'un exercice. */
export const cleExercice = (id: string, canal: Canal = 'ecrit') => cle(`kata:${id}`, canal);

/** Réussites nettes pour acquérir un palier, sur au moins deux jours (le palier 1 : trois, sans attendre). */
export const NETS_POUR_ACQUERIR = 4;
/** Réussites nettes au palier 1 pour ouvrir le palier 2. */
export const NETS_POUR_OUVRIR = 3;

const PALIERS_EX: PalierEx[] = [1, 2, 3, 4];

/** Exercice déjà fait, à l'écrit ou à l'oral. */
const vu = (e: Exercice, cartes: Record<string, EtatCarte>) => !!(cartes[cleExercice(e.id, 'ecrit')] || cartes[cleExercice(e.id, 'oral')]);

export interface EtatKata {
  /** Paliers acquis (0 à 5). */
  acquis: number;
  /** Paliers ouverts aux exercices. */
  ouverts: PalierEx[];
  /** Exercices déjà vus. */
  vus: number;
  total: number;
  /** Réussites nettes par palier. */
  nets: Record<PalierEx, number>;
  /** Paliers sautés au placement (déjà sus) : ils comptent comme acquis, sans exercices neufs. */
  saut: number;
  /** Palier 5 : ouvert (conversation possible), et jours réussis. */
  placer: { ouvert: boolean; jours: number };
}

/** Clé où l'on garde le placement d'un kata, parmi les cartes (elle voyage avec la synchro). */
export const cleSaut = (kataId: string) => `saut:${kataId}`;
/** Palier 5 : les jours où la structure a été placée deux fois dans une conversation. */
export const clePlacer = (kataId: string) => `placer:${kataId}`;
/** Jours de conversation réussie pour acquérir le palier 5. */
export const PLACER_POUR_ACQUERIR = 2;

function palierAcquis(exs: Exercice[], cartes: Record<string, EtatCarte>): { nets: number; acquis: boolean } {
  const jours = new Set<string>();
  let nets = 0;
  for (const e of exs) {
    const n = [...(cartes[cleExercice(e.id, 'ecrit')]?.nets ?? []), ...(cartes[cleExercice(e.id, 'oral')]?.nets ?? [])];
    if (n.length) {
      nets++;
      n.forEach((j) => jours.add(j));
    }
  }
  return {
    nets,
    // Remettre un mot dans son trou : il le lit déjà, trois réussites suffisent, même le même jour (les formes se travaillent à part, 活用).
    acquis:
      exs[0]?.palier === 1 && !exs[0].kata.kit
        ? nets >= Math.min(NETS_POUR_OUVRIR, exs.length)
        : nets >= Math.min(NETS_POUR_ACQUERIR, exs.length) && jours.size >= 2,
  };
}

export function etatKata(k: Kata, cartes: Record<string, EtatCarte>): EtatKata {
  const exs = exercicesDuKata(k);
  const p = PALIERS_EX.map((n) =>
    palierAcquis(
      exs.filter((e) => e.palier === n),
      cartes,
    ),
  );
  // Acquis : les paliers dans l'ordre, tant qu'ils le sont tous.
  const saut = cartes[cleSaut(k.id)]?.saut ?? 0;
  let acquis = 0;
  while (acquis < p.length && (p[acquis].acquis || acquis < saut)) acquis++;
  // Une structure sortie toute seule en 組手 vaut une conversation où on l'a placée.
  const joursPlaces = new Set([...(cartes[clePlacer(k.id)]?.nets ?? []), ...(cartes[`spontane:${k.id}`]?.nets ?? [])]).size;
  if (acquis === p.length && joursPlaces >= PLACER_POUR_ACQUERIR) acquis = 5;
  // Ouvert : le palier 1, puis chaque palier dont le précédent a assez de réussites.
  // Le kit Japon n'a que des phrases à construire, ouvertes d'emblée.
  if (k.kit)
    return {
      acquis: 0,
      ouverts: [3],
      vus: exs.filter((e) => vu(e, cartes)).length,
      total: exs.length,
      nets: { 1: 0, 2: 0, 3: p[2].nets, 4: 0 },
      saut: 0,
      placer: { ouvert: false, jours: 0 },
    };
  const ouverts: PalierEx[] = [1];
  for (let n = 1; n < p.length; n++)
    if (p[n - 1].acquis || n <= saut || p[n - 1].nets >= NETS_POUR_OUVRIR) ouverts.push(PALIERS_EX[n]);
    else break;
  return {
    acquis,
    ouverts: ouverts.filter((n) => exs.some((e) => e.palier === n)),
    vus: exs.filter((e) => vu(e, cartes)).length,
    total: exs.length,
    nets: { 1: p[0].nets, 2: p[1].nets, 3: p[2].nets, 4: p[3].nets },
    saut,
    placer: {
      ouvert: acquis >= 4 || p[3].nets >= NETS_POUR_OUVRIR,
      jours: joursPlaces,
    },
  };
}

export const estCommence = (e: EtatKata) => e.vus > 0 || e.saut > 0;

/** Un exercice qu'on peut encore proposer comme neuf : palier ouvert et pas sauté. */
const aProposer = (x: Exercice, e: EtatKata) => e.ouverts.includes(x.palier) && x.palier > e.saut;

/**
 * Le rythme de la leçon du jour. Sans ces règles, les révisions finissaient par prendre toute la
 * leçon au bout de quelques semaines et plus aucune structure nouvelle n'entrait (simulation du
 * 22/12 sur six mois, DESIGN.md section 21).
 */
export const RYTHME = {
  /** Révisions d'une même structure par leçon : assez pour l'ancrer, sans tourner en rond. */
  duesParKata: 3,
  /** Une structure acquise jusqu'à Répondre : une phrase suffit à la garder. */
  duesParKataMur: 1,
  /** Les phrases à côté des kata (Riho, secours, 乱取り) : au plus cette part de la leçon en révision. */
  partExtras: 1 / 8,
  /** À ce palier acquis, une structure ne bloque plus l'arrivée des suivantes : elle finit à raison d'une phrase neuve par leçon. */
  presqueSue: 2,
  /** Les phrases de son dernier cours, dites en français : révisions par leçon. */
  duesCours: 2,
  /** Une phrase à côté des kata réussie autant de jours ne revient plus. */
  netsExtras: 2,
};

/** 引き継ぎ La relève : quand un palier est acquis, ceux d'en dessous ne se révisent plus (qui construit la phrase sait remettre le mot). */
export const releve = (x: Exercice, e: EtatKata) => !x.kata.kit && x.palier < Math.min(e.acquis, 4);

/** Un exercice neuf utile à la leçon : pas les restes d'un palier déjà acquis (ils attendent sur la page du kata). */
const neufUtile = (x: Exercice, e: EtatKata) => aProposer(x, e) && x.palier > e.acquis;

/** Nouveaux exercices par jour, en dehors des séances « encore ». */
export const NOUVEAUX_PAR_JOUR = 12;
/** Kata qui reçoivent de nouveaux exercices en même temps. */
export const KATA_ACTIFS = 2;

export type Item =
  | { type: 'intro'; kata: Kata; raison?: string }
  | { type: 'ex'; ex: Exercice; essai: 1 | 2 }
  /** 聞 Une phrase connue, entendue puis répétée (séance du jour). */
  | { type: 'ecoute'; phrase: PhraseDictee }
  /** 観 Un passage de sa dernière vidéo YouTube, à répéter ou à écrire (séance du jour). */
  | { type: 'video'; id: string; n: number }
  /** 瞬間作文 Une rafale : des idées déjà sues, à dire en japonais en moins de 3 s chacune (séance du jour). */
  | { type: 'rafale'; phrases: PhraseRafale[]; kihon?: { cible?: string } }
  /** 活用 L'échauffement : des formes à dire sans réfléchir (début de la leçon). */
  | { type: 'formes'; tirs: Tir[] }
  /** 箱庭 Des scènes à faire arriver en les disant (un jour sur deux, à la place de la rafale). */
  | { type: 'jardin'; defis: Defi[] }
  /** 決まり La règle de base du jour, et le rappel de celles d'avant (début de la leçon). */
  | { type: 'regle'; regle: ItemRegle }
  /** 先生の言葉 Les phrases données par Riho, à redire jusqu'à ce qu'elles viennent seules. */
  | { type: 'redites'; ids: string[] }
  /** 覚え書き Deux fiches mémo, choisies en y arrivant (milieu de la leçon). */
  | { type: 'fiches' };

/** Une structure dont il a besoin maintenant : elle passe devant l'ordre du catalogue. */
export interface Besoin {
  kata: string;
  /** Dit à la présentation : « Manquée dans ton dernier 組手 ». */
  raison: string;
}

export interface Options {
  maintenant: Date;
  /** Nouveaux exercices encore permis aujourd'hui. */
  nouveaux: number;
  /** Un seul kata (depuis sa page). */
  focus?: string;
  /** Au clavier ou au micro : chaque canal a ses cartes. */
  canal?: Canal;
  taille?: number;
  /** Exercices neufs venus de la Saga : proposés d'abord, en plus des kata (au plus `extraMax`). */
  extra?: Exercice[];
  extraMax?: number;
  /** Combien de ces extras prennent la place d'exercices de la leçon, au lieu de s'y ajouter. */
  extraDedans?: number;
  /**
   * La leçon du jour a une taille : s'il n'y a pas assez de dû ni de neuf, on la complète avec
   * des exercices déjà vus des kata commencés, ceux qui reviendraient le plus tôt.
   */
  remplir?: boolean;
  /** Places gardées au neuf, même quand les révisions débordent (s'il y a du neuf à proposer). */
  neufsMin?: number;
  /** Exercices à laisser dormir pour l'instant (trop durs à ce stade), même s'ils sont dus. */
  sans?: (e: Exercice) => boolean;
  /** Kata à servir d'abord, et pourquoi (occasions manquées en 組手, structures de l'article de Riho). */
  besoins?: Besoin[];
}

/** Les kata qui reçoivent de nouveaux exercices : déjà commencés (sauf les presque sus, voir RYTHME), puis les suivants ; dans chaque groupe, ceux dont il a besoin d'abord. */
export function katasActifs(
  cartes: Record<string, EtatCarte>,
  focus?: string,
  canal: Canal = 'ecrit',
  n = KATA_ACTIFS,
  priorites: string[] = [],
  etat: (k: Kata) => EtatKata = (k) => etatKata(k, cartes),
): Kata[] {
  if (focus) return [kataParId.get(focus)!].filter(Boolean);
  const rang = (k: Kata) => (priorites.includes(k.id) ? priorites.indexOf(k.id) : priorites.length);
  const parBesoin = (t: Kata[]) => [...t].sort((a, b) => rang(a) - rang(b));
  const avecDuNeuf = (k: Kata) => exercicesDuKata(k).some((x) => neufUtile(x, etat(k)) && !cartes[cleExercice(x.id, canal)]);
  const commences = CATALOGUE.filter((k) => estCommence(etat(k)) && etat(k).acquis < RYTHME.presqueSue && avecDuNeuf(k));
  const neufs = CATALOGUE.filter((k) => !estCommence(etat(k)));
  return [...parBesoin(commences), ...parBesoin(neufs)].slice(0, n);
}

/** Le 稽古 : d'abord ce qui est dû, puis du neuf sur les kata actifs, en alternant. */
export function composer(cartes: Record<string, EtatCarte>, o: Options): Item[] {
  const taille = o.taille ?? TAILLE_SEANCE;
  const canal = o.canal ?? 'ecrit';
  const c = (e: Exercice) => cartes[cleExercice(e.id, canal)];
  const dans = (e: Exercice) => !o.focus || e.kata.id === o.focus;
  const memo = new Map<Kata, EtatKata>();
  const etat = (k: Kata) => {
    if (!memo.has(k)) memo.set(k, etatKata(k, cartes));
    return memo.get(k)!;
  };
  const place = taille - (o.extraDedans ?? 0);

  // Le neuf : deux kata à la fois ; si la leçon est plus longue que ce qu'ils offrent, un troisième s'y ajoute.
  const bon = o.focus ? aProposer : neufUtile;
  const filesDe = (n: number) =>
    katasActifs(
      cartes,
      o.focus,
      canal,
      n,
      (o.besoins ?? []).map((b) => b.kata),
      etat,
    ).map((k) => exercicesDuKata(k).filter((x) => bon(x, etat(k)) && !c(x)));
  /** Une phrase neuve pour chaque structure presque sue, deux au plus : elles finissent sans barrer la route aux suivantes. */
  const presque = o.focus
    ? []
    : CATALOGUE.filter((k) => etat(k).acquis >= RYTHME.presqueSue)
        .flatMap((k) =>
          exercicesDuKata(k)
            .filter((x) => bon(x, etat(k)) && !c(x))
            .slice(0, 1),
        )
        .slice(0, 2);
  const compter = (f: Exercice[][]) => f.reduce((n, x) => n + x.length, 0);
  let files = filesDe(KATA_ACTIFS);

  /** Ce qui est dû, sans la relève, étalé : quelques phrases par structure, une part limitée d'à-côtés. */
  const etaler = (t: Exercice[], taille: number) => {
    const parKata = new Map<string, number>();
    let extras = 0;
    let duCours = 0;
    return t.filter((e) => {
      const extra = !!e.kata.etiquette;
      if (extra ? (c(e).nets?.length ?? 0) >= RYTHME.netsExtras : releve(e, etat(e.kata))) return false;
      // Ce qu'il a dit en français à Riho passe avant les autres à-côtés, et à part.
      if (e.kata.id === 'cours') return ++duCours <= RYTHME.duesCours;
      if (extra) return ++extras <= Math.floor(taille * RYTHME.partExtras);
      const n = (parKata.get(e.kata.id) ?? 0) + 1;
      parKata.set(e.kata.id, n);
      return n <= (etat(e.kata).acquis >= 4 ? RYTHME.duesParKataMur : RYTHME.duesParKata);
    });
  };
  const candidates = [...EXERCICES.values()]
    .filter((e) => dans(e) && c(e) && estDue(c(e), o.maintenant) && !o.sans?.(e))
    .sort((a, b) => c(a).fsrs.due.localeCompare(c(b).fsrs.due));
  const aRevoir = o.focus ? candidates : etaler(candidates, taille);
  // Les places gardées au neuf : moitié moins quand le retard dépasse trois leçons, le temps de le résorber.
  const voulu = aRevoir.length > 3 * taille ? Math.ceil((o.neufsMin ?? 0) / 2) : (o.neufsMin ?? 0);
  const garde = voulu ? Math.min(voulu, Math.max(0, o.nouveaux), place, presque.length + compter(filesDe(KATA_ACTIFS + 1))) : 0;
  const dues = aRevoir.slice(0, place - garde);

  const libres = Math.min(place - dues.length, Math.max(0, o.nouveaux));
  if (!o.focus && presque.length + compter(files) < libres) files = filesDe(KATA_ACTIFS + 1);
  // Les presque sues passent après les nouvelles quand la place manque.
  const neufs: Exercice[] = [];
  const pourPresque = Math.min(presque.length, Math.floor(libres / 3) || (compter(files) ? 0 : libres));
  for (; neufs.length < libres - pourPresque && files.some((f) => f.length); )
    for (const f of files) if (f.length && neufs.length < libres - pourPresque) neufs.push(f.shift()!);
  neufs.push(...presque.slice(0, pourPresque));

  const enPlus = (o.extra ?? []).filter((e) => dans(e) && !c(e)).slice(0, o.focus ? taille : (o.extraMax ?? Infinity));

  const pris = new Set([...dues, ...neufs, ...enPlus].map((e) => e.id));
  const manque = o.remplir && !o.focus ? taille - pris.size : 0;
  const renforts =
    manque > 0
      ? [...EXERCICES.values()]
          .filter((e) => !pris.has(e.id) && !e.kata.etiquette && c(e) && etat(e.kata).ouverts.includes(e.palier) && !releve(e, etat(e.kata)))
          .sort((a, b) => c(a).fsrs.due.localeCompare(c(b).fsrs.due))
          .slice(0, manque)
      : [];

  // Depuis la page d'un kata (ou la Saga), s'il n'y a plus rien de dû ni de neuf : on revoit quand même.
  if (o.focus && !dues.length && !neufs.length && !enPlus.length) {
    if (o.focus === 'saga') return (o.extra ?? []).slice(0, taille).map((ex) => ({ type: 'ex', ex, essai: 1 }));
    const k = kataParId.get(o.focus);
    if (k)
      return exercicesDuKata(k)
        .filter((x) => etatKata(k, cartes).ouverts.includes(x.palier))
        .sort((a, b) => hache(a.id + o.maintenant.toDateString()) - hache(b.id + o.maintenant.toDateString()))
        .slice(0, taille)
        .map((ex) => ({ type: 'ex', ex, essai: 1 }));
  }

  const items: Item[] = [];
  const presentes = new Set<string>();
  // Les extras (Riho, phrases de secours) au milieu du neuf : la leçon ouvre sur ses kata.
  const moitie = Math.ceil(neufs.length / 2);
  for (const ex of [...dues, ...neufs.slice(0, moitie), ...enPlus, ...neufs.slice(moitie), ...renforts]) {
    const k = ex.kata;
    if (!k.etiquette && !presentes.has(k.id) && !estCommence(etat(k)))
      items.push({ type: 'intro', kata: k, raison: o.besoins?.find((b) => b.kata === k.id)?.raison });
    presentes.add(k.id);
    items.push({ type: 'ex', ex, essai: 1 });
  }
  return items;
}

/** Ce qu'on tape : le trou (palier 1) ou la phrase entière (paliers 2 et 3). */
export const reponsePrincipale = (e: Exercice) => e.reponses[0];

/**
 * Indices progressifs, demandés un à un : chacun en dit plus que le précédent et que les
 * béquilles déjà affichées (nb), jamais une ligne vide. La jointure d'abord quand le kata en a
 * une (sauf au palier 1, où le début du mot aide plus vite), puis le début de la réponse,
 * de plus en plus long. Les pseudo-kata (Riho, Saga…) n'ont pas toujours de jointure.
 */
export function indices(e: Exercice, nb = 0): string[] {
  const r = reponsePrincipale(e);
  const morceaux = e.palier === 1 ? mores(r.kana ?? r.ja) : [...r.ja];
  const n = morceaux.length;
  // Ce que les béquilles montrent déjà : la jointure, et au palier 1-2 le début de la réponse.
  const deja = aidesBequilles(e).slice(0, nb);
  const debutMontre = e.palier <= 2 && nb >= 2 ? longueurDebut(e) : 0;
  const longueurs =
    e.palier === 1
      ? [1, Math.ceil(n / 2), n - 1]
      : [Math.max(2, Math.ceil(n / 4)), Math.ceil(n / 2), n - Math.max(1, Math.min(3, Math.floor(n / 5)))];
  const debuts = [...new Set(longueurs)]
    .filter((k) => k > debutMontre && k > 0 && k < n)
    .sort((a, b) => a - b)
    .map((k) => morceaux.slice(0, k).join('') + '…');
  const jointure = e.kata.jointures.join('　·　');
  const tous = e.palier === 1 ? [...debuts.slice(0, 2), jointure, ...debuts.slice(2)] : [jointure, ...debuts];
  const res = tous.filter((t, i) => t.replace(/[…○　·\s]/g, '') && !deja.includes(t) && tous.indexOf(t) === i).slice(0, 3);
  // Réponse très courte (きた, さえ) : les béquilles ont déjà tout dit sauf la longueur.
  if (!res.length && n > 1) res.push(`${morceaux[0]}${'○'.repeat(n - 1)}（${n} ${e.palier === 1 ? 'kana' : 'caractères'}）`);
  return res;
}

/** Longueur du début de réponse montré par la béquille « Commence par » (paliers 1 et 2). */
function longueurDebut(e: Exercice): number {
  const r = reponsePrincipale(e);
  return e.palier === 1 ? 1 : Math.max(2, Math.ceil([...r.ja].length / 4));
}

/**
 * Les béquilles : l'aide montrée d'office au début d'un palier (la jointure, puis le début de
 * la réponse), qui tombe à mesure des réussites nettes. Une réussite avec béquilles compte
 * comme nette : c'est ce qui les fait tomber. Seuls les indices demandés en plus comptent comme aide.
 */
export const BEQUILLES_MAX = 2;
/**
 * Construire et Répondre (paliers 3 et 4), là où il bloque le plus, ont une béquille de plus :
 * la jointure, la phrase modèle du kata, puis les morceaux de la réponse en vrac à remettre en ordre.
 */
export const bequillesMax = (e: Exercice) => (e.palier >= 3 ? 3 : BEQUILLES_MAX);
export function bequilles(e: Exercice, cartes: Record<string, EtatCarte>): number {
  if (e.kata.kit || e.kata.etiquette || !e.kata.jointures.length) return 0;
  const n = etatKata(e.kata, cartes).nets[e.palier];
  if (n >= NETS_POUR_OUVRIR) return 0;
  return bequillesMax(e) - Math.min(n, bequillesMax(e) - 1);
}
export function aidesBequilles(e: Exercice): string[] {
  const r = reponsePrincipale(e);
  if (e.palier >= 3) return [e.kata.jointures.join('　·　'), e.kata.exemple[0]];
  const debut = e.palier === 1 ? mores(r.kana ?? r.ja)[0] : [...r.ja].slice(0, longueurDebut(e)).join('');
  return [e.kata.jointures.join('　·　'), `${debut}…`];
}

/** Mélange stable (même ordre à chaque affichage d'un même exercice), jamais l'ordre de la réponse. */
export function enVrac<T>(t: T[], graine: string): T[] {
  let h = 2166136261;
  for (const c of graine) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const r = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)), (h >>> 0) / 4294967296);
  const out = t.map((v, i) => ({ v, i, k: r() })).sort((a, b) => a.k - b.k);
  if (out.length > 1 && out.every((o, i) => o.i === i)) out.push(out.shift()!);
  return out.map((o) => o.v);
}

/** Avancement dans le palier en cours, de 0 à 1 (pour le trait entamé). */
export const avancement = (e: EtatKata) =>
  e.acquis >= 5
    ? 0
    : e.acquis === PALIERS_EX.length
      ? Math.min(1, e.placer.jours / PLACER_POUR_ACQUERIR)
      : Math.min(1, e.nets[(e.acquis + 1) as PalierEx] / NETS_POUR_ACQUERIR);

/** Le palier le plus haut qui a des exercices. */
export const PALIER_MAX = 5;
