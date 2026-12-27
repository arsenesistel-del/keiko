// La séance du jour relie tout : les kata, deux phrases à répéter à l'oreille (聞), les phrases
// clés de l'article de Riho la semaine du cours, et pour finir une seule proposition selon la
// semaine type (vidéo le lundi et le jeudi, l'article, sa journée). DESIGN.md, section 18 bis.

import { dossierDuMoment } from './dossier';
import { composerDictee, phrasesAnki, phrasesDesKata, phrasesRiho, type PhraseDictee } from './ecoute';
import type { Journee } from './journal';
import { kataParId, type Kata } from './kata/catalogue';
import { cleExercice, composer, enregistrer, etatKata, type Besoin, type Exercice, type Item } from './kata/moteur';
import { exercicesRecents, kataDeForme, SAGA_PAR_SEANCE } from './saga';
import type { Canal } from './srs';
import { cleJour } from './temps';
import { articleCourant, type SuiviArticle } from './riho';
import type { Route } from './route';
import { hache } from './srs';
import { passageDuJour, type VideoSuivie } from './video';
import type { Donnees } from './stockage';
import { EXERCICES_AISANCE, exercicesAisance, AISANCE_PAR_SEANCE, tropTot } from './aisance';
import { DUREES, dureeChoisie, type Duree } from './lecon';
import { EXERCICES_RANDORI, exercicesRandori } from './randori';
import { etapeVoie, ETAPES_VOIE } from './voie';
import { COURS_PAR_SEANCE, exercicesCours } from './cours';
import { serieFormes, type Tir } from './katsuyo';
import { regleDuJour, type ItemRegle } from './regles';
import { serieRedites } from './redites';
import { fichesLecon } from './fiches';
import { composerRafale, type PhraseRafale } from './rafale';
import { chapitreEnCours, faitsDe, CHAPITRES, serieJardin, type Defi } from './hakoniwa/defis';
import { regleDeLExercice, serieKihon, type SerieKihon } from './kihon';

// Les exercices pour rester en japonais : connus du moteur dès le départ, pour que leurs révisions reviennent.
enregistrer([...EXERCICES_AISANCE, ...EXERCICES_RANDORI]);

/** Phrases de l'article par séance, et phrases à répéter. */
export const RIHO_PAR_SEANCE = 2;
export const ECOUTE_PAR_SEANCE = 2;
/** L'article reste dans la séance une semaine (un nouveau sort chaque lundi). */
const JOURS_ARTICLE = 8;

const pseudoRiho = (titre: string, note: string): Kata => ({
  id: 'riho',
  ja: '読',
  famille: 'rapporter',
  sens: (note || 'Phrase clé de l’article de Riho').slice(0, 300),
  jointures: [],
  exemple: ['', ''],
  cherche: [],
  p1: [],
  p2: [],
  etiquette: `読 ${titre}`.slice(0, 40),
});

/** Les phrases clés de l'article en cours, à construire (palier 3), tant qu'il est récent. */
export function exercicesRiho(riho: SuiviArticle[], maintenant: Date): Exercice[] {
  const a = articleCourant(riho);
  if (!a || maintenant.getTime() - new Date(a.ajoute).getTime() > JOURS_ARTICLE * 86400_000) return [];
  const id = hache(a.cle).toString(36);
  return a.article.phrases_cles
    .filter((p) => p.ja.trim() && p.fr.trim())
    .map((p, i) => ({
      id: `riho.${id}.3.${i}`,
      kata: pseudoRiho(a.article.titre, p.note),
      palier: 3 as const,
      fr: p.fr,
      reponses: [{ ja: p.ja.trim() }],
    }));
}

/** Tous les exercices des articles gardés : pour que les révisions et le carnet de fautes les retrouvent. */
export const exercicesRihoTous = (riho: SuiviArticle[]) => riho.flatMap((s) => exercicesRiho([s], new Date(s.ajoute)));

/** Un 組手 récent compte pour choisir les structures à travailler. */
const JOURS_OCCASIONS = 10;

/**
 * Les structures dont il a besoin maintenant : celles qu'il aurait pu placer dans ses derniers
 * 組手 (les plus récentes d'abord), puis celles de l'article de Riho la semaine du cours.
 */
export function besoins(d: Pick<Donnees, 'cartes' | 'kumite' | 'riho'>, maintenant: Date): Besoin[] {
  const res = new Map<string, Besoin>();
  const ajouter = (id: string, raison: string) => {
    const k = kataParId.get(id);
    if (k && !k.kit && !res.has(id) && etatKata(k, d.cartes).acquis < 4) res.set(id, { kata: id, raison });
  };
  const limite = maintenant.getTime() - JOURS_OCCASIONS * 86400_000;
  for (const r of [...(d.kumite ?? [])].sort((a, b) => b.le.localeCompare(a.le)))
    if (new Date(r.le).getTime() >= limite) for (const id of r.occasions ?? []) ajouter(id, 'Tu aurais pu la placer dans un 組手');
  const a = articleCourant(d.riho);
  if (a && maintenant.getTime() - new Date(a.ajoute).getTime() <= JOURS_ARTICLE * 86400_000)
    for (const s of a.article.structures) {
      const k = kataDeForme(s.forme);
      if (k) ajouter(k.id, 'Elle est dans l’article de Riho');
    }
  return [...res.values()];
}

/** Deux phrases connues (kata, Anki, Riho), à répéter après les avoir entendues. */
export const phrasesEcoute = (d: Pick<Donnees, 'cartes' | 'phrases' | 'riho'>, n = ECOUTE_PAR_SEANCE, hasard: () => number = Math.random) =>
  composerDictee(
    {
      kata: phrasesDesKata(d.cartes),
      anki: phrasesAnki(d.phrases),
      riho: phrasesRiho(d.riho),
    },
    n,
    hasard,
  );

/** Glisse les phrases à répéter dans la séance, au tiers et aux deux tiers. */
export function avecEcoute(items: Item[], phrases: PhraseDictee[]): Item[] {
  if (items.length < 4 || !phrases.length) return items;
  const res = [...items];
  phrases.forEach((phrase, k) => {
    const pos = Math.min(res.length, Math.round(((k + 1) * res.length) / (phrases.length + 1)));
    res.splice(pos, 0, { type: 'ecoute', phrase });
  });
  return res;
}

/** Glisse la rafale aux deux tiers de la leçon, quand il y a de quoi la remplir. */
export function avecRafale(items: Item[], phrases: PhraseRafale[], kihon?: { cible?: string }): Item[] {
  if (items.length < 6 || phrases.length < 4) return items;
  const res = [...items];
  res.splice(Math.round((items.length * 2) / 3), 0, { type: 'rafale', phrases, ...(kihon ? { kihon } : {}) });
  return res;
}

/** 箱庭 Un jour sur deux, le jardin prend la place de la rafale : même moment, même durée. */
export function jardinDu(journal: Donnees['journal'], maintenant: Date): boolean {
  const veille = new Date(`${cleJour(maintenant)}T12:00:00`);
  veille.setDate(veille.getDate() - 1);
  return !journal[cleJour(maintenant)]?.scenes && !journal[cleJour(veille)]?.scenes;
}
export function avecJardin(items: Item[], defis: Defi[]): Item[] {
  if (items.length < 6 || !defis.length) return items;
  const res = [...items];
  res.splice(Math.round((items.length * 2) / 3), 0, { type: 'jardin', defis });
  return res;
}

/**
 * Une leçon gardée en route peut dater d'avant une mise à jour, ou d'avant la 3D : le jardin dû y entre
 * quand même, à la place de la rafale si elle est encore à venir, sinon juste avant la fin.
 */
export function rattraperJardin(file: Item[], i: number, d: Donnees, maintenant: Date): Item[] {
  if (file.length < 6 || file.some((x) => x.type === 'jardin') || !jardinDu(d.journal, maintenant)) return file;
  const defis = serieJardin(d, maintenant, 0);
  // Celui de l'écran en cours ne bouge pas.
  const debut = i + 1;
  if (!defis.length || debut >= file.length) return file;
  const rafale = file.findIndex((x, n) => n >= debut && x.type === 'rafale');
  const res = [...file];
  if (rafale > 0) res.splice(rafale, 1, { type: 'jardin', defis });
  else res.splice(Math.max(debut, file.length - 2), 0, { type: 'jardin', defis });
  return res;
}

/** Ouvre la leçon sur l'échauffement. */
export const avecFormes = (items: Item[], tirs: Tir[]): Item[] => (items.length < 6 || !tirs.length ? items : [{ type: 'formes', tirs }, ...items]);

/** 決まり Ouvre la leçon sur la règle du jour. */
export const avecRegle = (items: Item[], regle: ItemRegle | null): Item[] => (items.length < 6 || !regle ? items : [{ type: 'regle', regle }, ...items]);

/** 先生の言葉 Glisse les phrases de Riho au tiers de la leçon. */
export function avecRedites(items: Item[], ids: string[]): Item[] {
  if (items.length < 6 || !ids.length) return items;
  const res = [...items];
  // Jamais entre la présentation d'une structure et son premier exercice.
  let pos = Math.round(items.length / 3);
  while (pos > 0 && items[pos - 1].type === 'intro') pos--;
  res.splice(pos, 0, { type: 'redites', ids });
  return res;
}

/** 覚え書き Glisse les fiches mémo au milieu de la leçon : une pause sans micro, avant la rafale. */
export function avecFiches(items: Item[], ilYEnA: boolean): Item[] {
  if (items.length < 6 || !ilYEnA) return items;
  const res = [...items];
  // Jamais entre la présentation d'une structure et son premier exercice.
  let pos = Math.round(items.length / 2);
  while (pos > 0 && items[pos - 1].type === 'intro') pos--;
  res.splice(pos, 0, { type: 'fiches' });
  return res;
}

/** 基本 La série sur les bases, dite comme une rafale. */
export const phrasesKihon = (s: SerieKihon): PhraseRafale[] =>
  s.exercices.map((e) => ({ id: e.id, fr: e.fr, reponses: e.reponses, kata: e.kata.etiquette!, regle: regleDeLExercice(e.id)! }));

/** Glisse le passage vidéo du jour vers la fin, avant les deux derniers exercices. */
export function avecVideo(items: Item[], choix: { video: VideoSuivie; n: number } | null): Item[] {
  if (!choix || items.length < 4) return items;
  const res = [...items];
  res.splice(Math.max(1, res.length - 2), 0, { type: 'video', id: choix.video.id, n: choix.n });
  return res;
}

export interface Suggestion {
  route: Route;
  ja: string;
  nom: string;
  dit: string;
  couleur: string;
}

/** Une seule proposition à côté du 稽古, selon la semaine type : jamais un mur de cases. */
export function suggestionDuJour(
  m: Date,
  d: Pick<Donnees, 'riho'> & { cartes?: Donnees['cartes']; journal?: Donnees['journal'] },
  j: Journee | undefined,
  kumite = false,
  /** Le jardin peut s'afficher ici (3D). */
  jardin = false,
): Suggestion | null {
  // 箱庭 : tant que le premier chapitre n'est pas fini, c'est lui qu'on propose ; ensuite, les jours où la leçon n'en a pas.
  const scene: Suggestion | null =
    jardin && !j?.scenes
      ? { route: { nom: 'jardin' }, ja: '箱庭', nom: 'Le jardin', dit: CHAPITRES[chapitreEnCours(d.cartes ?? {})].nom, couleur: 'matcha' }
      : null;
  if (scene && faitsDe(d.cartes ?? {}, CHAPITRES[0]) < CHAPITRES[0].defis.length) return scene;
  const jourSemaine = new Date(m.getTime() - 4 * 3600_000).getDay(); // la journée commence à 4 h
  const riho = articleCourant(d.riho);
  // Quand un dossier est prêt pour le cours, sa carte est déjà sur l'accueil : ne pas la doubler.
  const dossier = !!dossierDuMoment(m);
  const recent = !!riho && m.getTime() - new Date(riho.ajoute).getTime() < 6 * 86400_000;
  if ((jourSemaine === 1 || jourSemaine === 4) && !j?.video)
    return {
      route: { nom: 'video' },
      ja: '観',
      nom: 'Jour vidéo',
      dit: 'Ta youtubeuse, passage par passage',
      couleur: 'fuji',
    };
  if (jourSemaine === 1 && !recent && !dossier)
    return {
      route: { nom: 'article' },
      ja: '読',
      nom: 'Le nouvel article de Riho',
      dit: 'Il sort le lundi : prépare-le',
      couleur: 'ai',
    };
  // 4・3・2 : mardi (jour creux), vendredi (la veille du cours de Riho) et dimanche. Il faut l'IA pour le bilan.
  if (kumite && !j?.recits && (jourSemaine === 2 || jourSemaine === 5 || jourSemaine === 0))
    return {
      route: { nom: 'recit' },
      ja: '四三二',
      nom: 'Raconter trois fois',
      dit: 'Une histoire en 90, 60 puis 45 secondes',
      couleur: 'sakura',
    };
  if (recent && !dossier && jourSemaine >= 2 && jourSemaine <= 5)
    return {
      route: { nom: 'article' },
      ja: '読',
      nom: 'Le cours de Riho',
      dit: `Lire et raconter ${riho!.article.titre}`,
      couleur: 'ai',
    };
  if (scene && (j?.lecon || !jardinDu(d.journal ?? {}, m))) return scene;
  // 組手 : l'oral libre, là où mènent les kata (il faut l'IA). Une fois par jour suffit.
  if (kumite && !j?.kumite)
    return {
      route: { nom: 'kumite' },
      ja: '組手',
      nom: 'Un round d’oral libre',
      dit: 'Six phrases avec Haruto, corrigées à la fin',
      couleur: 'ai',
    };
  return {
    route: { nom: 'journal' },
    ja: '日記',
    nom: 'Ta journée',
    dit: 'Deux ou trois phrases dites, corrigées',
    couleur: 'yamabuki',
  };
}

/**
 * Le 稽古 complet : kata dus et nouveaux, phrases de l'article la semaine du cours, et deux
 * phrases à répéter à l'oreille. Depuis une page (focus), seulement ce qui est demandé.
 */
export function composerSeance(
  d: Donnees,
  o: {
    maintenant?: Date;
    focus?: string;
    encore?: boolean;
    canal: Canal;
    ecoute?: boolean;
    /** Les vidéos suivies (localStorage) : un passage de la dernière entre dans la séance. */
    videos?: VideoSuivie[];
    /** Durée de la leçon (réglage) : sa taille et ses nouveaux du jour. */
    duree?: Duree;
    /** L'appareil sait afficher le jardin en 3D. */
    jardin?: boolean;
  },
): Item[] {
  const maintenant = o.maintenant ?? new Date();
  const j = d.journal[cleJour(maintenant)];
  const cal = DUREES[o.duree ?? dureeChoisie()];
  const saga = exercicesRecents(d.saga);
  const riho = exercicesRiho(d.riho, maintenant);
  const cours = exercicesCours(d.cours ?? [], maintenant);
  enregistrer([...saga, ...riho, ...cours]);
  // Deux phrases du cours pas encore vues à la fois : le reste attend les leçons suivantes.
  const duCours = o.focus ? [] : cours.filter((e) => !d.cartes[cleExercice(e.id, o.canal)]).slice(0, COURS_PAR_SEANCE);
  // 乱取り : plus il avance sur la voie, plus la leçon lui laisse trouver la structure tout seul.
  const etape = etapeVoie(d);
  const randori = o.focus ? [] : exercicesRandori(d.cartes, ETAPES_VOIE[etape - 1].randori, o.canal, maintenant);
  const items = composer(d.cartes, {
    maintenant,
    focus: o.focus,
    canal: o.canal,
    // La Saga n'entre plus d'elle-même dans le 稽古 : seulement depuis son écran (#/keiko/saga).
    // La leçon : les phrases de Riho la semaine du cours, puis de quoi rester en japonais (逃げ道, 言い換え).
    extra:
      o.focus === 'saga' ? saga : o.focus ? [] : [...duCours, ...riho.slice(0, RIHO_PAR_SEANCE), ...randori, ...exercicesAisance(d.cartes, etape)],
    extraMax: o.focus ? SAGA_PAR_SEANCE : duCours.length + Math.min(RIHO_PAR_SEANCE, riho.length) + randori.length + AISANCE_PAR_SEANCE,
    // Le 乱取り prend la place d'exercices guidés : la leçon ne s'allonge pas.
    taille: o.focus ? undefined : cal.taille,
    extraDedans: randori.length,
    remplir: !o.focus,
    sans: (e) => tropTot(e, etape),
    besoins: o.focus ? [] : besoins(d, maintenant),
    neufsMin: o.focus ? 0 : cal.neufsMin,
    nouveaux: o.encore || o.focus ? Infinity : cal.nouveaux - (j?.nouvelles ?? 0),
  });
  // 聞 Répète retiré de la leçon le 16/12 (Arsène : phrases sans contexte, ça passe à l'oreille, peu utile).
  // avecEcoute reste pour un futur exercice d'écoute mieux pensé.
  if (o.focus || o.ecoute === false) return items;
  // 活用 : la leçon s'ouvre sur une minute de formes, pour se délier la langue.
  const tour = o.encore ? (j?.bonus ?? 0) + 1 : 0;
  // 決まり, 先生の言葉 : une fois par jour, jamais en bonus. Le jour où une règle s'apprend, elle prend la place de l'échauffement.
  const regle = o.encore || j?.lecon ? null : regleDuJour(d, maintenant);
  const redites = o.encore || j?.lecon ? [] : serieRedites(d, maintenant).map((r) => r.id);
  const fiches = !o.encore && !j?.lecon && fichesLecon(d, maintenant).length > 0;
  const complete = (t: Item[]) => {
    const corps = avecRedites(avecVideo(avecFiches(t, fiches), passageDuJour(o.videos ?? [])), redites);
    return avecRegle(regle?.id ? corps : avecFormes(corps, serieFormes(d, maintenant, tour)), regle);
  };
  // 箱庭 : un jour sur deux (et un bonus sur deux), des scènes à faire arriver.
  if (o.jardin && (o.encore ? tour % 2 === 1 : jardinDu(d.journal, maintenant))) return complete(avecJardin(items, serieJardin(d, maintenant, tour)));
  // 基本 : quand une règle de base lui échappe encore, la rafale du jour la travaille (même place, même durée).
  const kihon = o.encore ? null : serieKihon(d, maintenant);
  if (kihon) return complete(avecRafale(items, phrasesKihon(kihon), { cible: kihon.cible }));
  // 瞬間作文 : une rafale par leçon (et par bonus), au micro comme au clavier.
  const rafale = composerRafale(d.cartes, `${cleJour(maintenant)}${o.encore ? '+' : ''}${j?.bonus ?? 0}`);
  return complete(avecRafale(items, rafale));
}
