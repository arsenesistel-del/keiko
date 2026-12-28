// 振り返り Le retour de Keiko : ce qui tient, ce qui revient, ce qu'on en fait. Il arrive tout seul
// sur l'accueil, en mots simples, parce que personne n'ouvre une page de statistiques. À 2, 4 et
// 6 semaines, un point complet compare avec la période d'avant.

import { aTravailler, etatRegles, JOURS_POUR_TENIR, regleDeLaFaute, type EtatRegle } from './kihon';
import type { Journee } from './journal';
import { CATALOGUE, kataParId } from './kata/catalogue';
import { EXERCICES, estCommence, etatKata } from './kata/moteur';
import { bilanForce } from './rang';
import type { Donnees } from './stockage';
import { cleJour } from './temps';
import { cartesAu, preuves, type Preuve } from './voie';

type Vues = Pick<Donnees, 'cartes' | 'journal' | 'fautes'>;

const midi = (jour: string) => new Date(`${jour}T12:00:00`);
export function jourPlus(jour: string, n: number): string {
  const d = midi(jour);
  d.setDate(d.getDate() + n);
  return cleJour(d);
}
export const joursEntre = (a: string, b: string) => Math.round((+midi(b) - +midi(a)) / 86400_000);

/** Le premier jour où il a vraiment travaillé dans Keiko. */
export const premierJour = (journal: Record<string, Journee>): string | null =>
  Object.keys(journal)
    .filter((k) => journal[k].cartes > 0)
    .sort()[0] ?? null;

export interface Photo {
  jour: string;
  /** Structures commencées. */
  structures: number;
  /** Phrases dites au micro, justes et sans indice. */
  dites: number;
  force: number;
  /** Sur la période : temps médian avant de parler (s), réponses justes (%), jours travaillés. */
  reaction: number | null;
  justesse: number | null;
  jours: number;
  /** Règles de base qui tiennent. */
  bases: number;
}

/** En dessous, une médiane ou un pourcentage ne veut rien dire. */
const REPONSES_MIN = 20;

/** Où il en était un soir donné ; vitesse et justesse sont celles des `n` jours qui finissent là. */
export function photo(d: Vues, jour: string, n = 7): Photo {
  const cartes = cartesAu(d.cartes, jour);
  const debut = jourPlus(jour, -(n - 1));
  const js = Object.entries(d.journal).flatMap(([k, j]) => (k >= debut && k <= jour ? [j] : []));
  const reactions = js.flatMap((j) => j.reactions ?? []).sort((a, b) => a - b);
  const faites = js.reduce((t, j) => t + j.cartes, 0);
  return {
    jour,
    structures: CATALOGUE.filter((k) => estCommence(etatKata(k, cartes))).length,
    dites: Object.entries(cartes).filter(([k, c]) => k.startsWith('kata:') && k.endsWith(':oral') && c.nets?.length).length,
    force: bilanForce(cartes).force,
    reaction: reactions.length >= REPONSES_MIN ? Math.round(reactions[Math.floor(reactions.length / 2)] / 100) / 10 : null,
    justesse: faites >= REPONSES_MIN ? Math.round((js.reduce((t, j) => t + j.justes, 0) / faites) * 100) : null,
    jours: js.filter((j) => j.cartes > 0).length,
    bases: Object.entries(cartes).filter(([k, c]) => k.startsWith('kihon:') && (c.nets?.length ?? 0) >= JOURS_POUR_TENIR).length,
  };
}

/** Les écarts qui comptent : en dessous, c'est du bruit. */
const plusVite = (a: Photo, b: Photo) => a.reaction != null && b.reaction != null && b.reaction <= a.reaction * 0.9;
const plusLent = (a: Photo, b: Photo) => a.reaction != null && b.reaction != null && b.reaction >= a.reaction * 1.15;
const plusJuste = (a: Photo, b: Photo) => a.justesse != null && b.justesse != null && b.justesse >= a.justesse + 4;
const moinsJuste = (a: Photo, b: Photo) => a.justesse != null && b.justesse != null && b.justesse <= a.justesse - 6;

export const s = (n: number, mot: string) => `${n.toLocaleString('fr-FR')} ${mot}${n > 1 ? 's' : ''}`;
const sec = (x: number) => `${x.toLocaleString('fr-FR')} s`;

/** Une phrase honnête sur l'évolution entre deux photos : pas de félicitations si rien ne bouge. */
export function verdict(a: Photo, b: Photo): { titre: string; dit: string } {
  const neuves = b.structures - a.structures;
  const dites = b.dites - a.dites;
  if (plusVite(a, b) && !moinsJuste(a, b))
    return {
      titre: 'Tu parles plus vite',
      dit: `Tu commences ta phrase en ${sec(b.reaction!)}, contre ${sec(a.reaction!)} avant. C’est le signe que ça devient automatique.`,
    };
  if (plusJuste(a, b))
    return { titre: 'Tu te trompes moins', dit: `${b.justesse} % de réponses justes du premier coup, contre ${a.justesse} % avant.` };
  if (moinsJuste(a, b))
    return {
      titre: 'C’est devenu plus dur',
      dit: `${b.justesse} % de réponses justes, contre ${a.justesse} % avant.${neuves > 0 ? ` Tu as ouvert ${s(neuves, 'structure')} entre-temps : c’est le prix normal du neuf.` : ''}`,
    };
  if (plusLent(a, b))
    return {
      titre: 'Tu cherches plus longtemps',
      dit: `${sec(b.reaction!)} avant de parler, contre ${sec(a.reaction!)}. Les phrases sont plus longues qu’avant ; les bases doivent maintenant sortir sans réfléchir.`,
    };
  if (neuves > 0 || dites > 0)
    return {
      titre: 'Tu avances en largeur',
      dit: `${neuves > 0 ? `${s(neuves, 'structure')} de plus` : `${s(dites, 'phrase')} de plus dites sans aide`}, mais ta vitesse n’a pas encore bougé. C’est pour ça que tu as l’impression d’aller lentement.`,
    };
  return { titre: 'Rien n’a bougé', dit: 'Pas de nouveauté acquise sur cette période. Une leçon par jour suffit pour que ça reparte.' };
}

// ——— Les points à 2, 4 et 6 semaines ———

export interface Jalon {
  semaines: 2 | 4 | 6;
  /** 二週, 四週, 六週. */
  ja: string;
  jour: string;
  /** Le jour auquel on compare : la fin du point d'avant (la première semaine pour le premier). */
  depuis: string;
  passe: boolean;
}

export function jalons(d: Pick<Donnees, 'journal'>, maintenant: Date): Jalon[] {
  const debut = premierJour(d.journal);
  if (!debut) return [];
  const fin = cleJour(maintenant);
  return ([2, 4, 6] as const).map((semaines, i) => {
    const jour = jourPlus(debut, semaines * 7);
    return { semaines, ja: ['二週', '四週', '六週'][i], jour, depuis: jourPlus(debut, i ? (semaines - 2) * 7 : 6), passe: jour <= fin };
  });
}

/** Un point reste annoncé sur l'accueil une semaine, ou jusqu'à ce qu'il soit lu. */
const JOURS_ANNONCE = 7;
const CLE_LU = 'keiko.retour.lu';
export const jalonLu = () => Number(typeof localStorage === 'undefined' ? 0 : localStorage.getItem(CLE_LU)) || 0;
export const lireJalon = (n: number) => localStorage.setItem(CLE_LU, String(Math.max(n, jalonLu())));

export function jalonAAnnoncer(d: Pick<Donnees, 'journal'>, maintenant: Date, lu = jalonLu()): Jalon | null {
  const fin = cleJour(maintenant);
  return (
    jalons(d, maintenant)
      .filter((j) => j.passe && j.semaines > lu && joursEntre(j.jour, fin) < JOURS_ANNONCE)
      .pop() ?? null
  );
}

// ——— Le retour du jour ———

export interface Retour {
  /** La semaine en cours depuis le premier jour (1, 2, 3…). */
  semaine: number;
  verdict: { titre: string; dit: string };
  /** Ce qui tient : une règle, ou une phrase ratée puis réussie. */
  tient: { regle: EtatRegle } | { preuve: Preuve } | null;
  /** Ce qui revient : la règle la plus gênante, et sa dernière faute avec des mots dedans. */
  revient: { regle: EtatRegle; donne?: string; correction?: string } | null;
  regles: EtatRegle[];
  prochain: Jalon | null;
}

const exemple = (e: EtatRegle) => {
  const f = [...e.fautes].reverse().find((x) => x.donne.trim() && x.correction.trim());
  return f ? { donne: f.donne, correction: f.correction } : {};
};

/** Le retour du jour, ou null tant qu'il n'y a pas trois jours de travail à regarder. */
export function faireRetour(d: Vues, maintenant: Date): Retour | null {
  const debut = premierJour(d.journal);
  const fin = cleJour(maintenant);
  if (!debut || joursEntre(debut, fin) < 3) return null;
  const regles = etatRegles(d, maintenant);
  const pire = aTravailler(regles)[0];
  const tenues = regles.filter((r) => r.etat === 'tenue');
  const preuve = preuves(d)[0];
  const n = joursEntre(debut, fin);
  // La semaine face à celle d'avant ; au tout début, face aux premiers jours.
  const avant = photo(d, n >= 14 ? jourPlus(fin, -7) : jourPlus(debut, Math.max(1, Math.floor(n / 2) - 1)));
  return {
    semaine: Math.floor(n / 7) + 1,
    verdict: verdict(avant, photo(d, fin)),
    tient: tenues.length ? { regle: tenues[tenues.length - 1] } : preuve ? { preuve } : null,
    revient: pire ? { regle: pire, ...exemple(pire) } : null,
    regles,
    prochain: jalons(d, maintenant).find((j) => !j.passe) ?? null,
  };
}

// ——— L'export : ses résultats, sans rien de personnel ———

/** Une phrase d'exercice de Keiko (catalogue, kit, bases) : le texte ne dit rien de lui. */
const guidee = (ex: string) => {
  const e = EXERCICES.get(ex);
  return !!e && e.palier !== 4 && (kataParId.has(e.kata.id) || !!e.kata.kit || ['kihon', 'secours', 'randori'].includes(e.kata.id));
};

/** D'où vient une phrase libre, sans son texte ni le titre de l'article : riho, journal, aisance.iikae.3.1… */
const source = (ex: string) => (/^aisance\.[a-z]+\.3\.\d+$/.test(ex) ? ex : (/^[a-z-]+/.exec(ex)?.[0] ?? ''));

/**
 * Ses résultats, à confier à Claude dans le projet : états des cartes, journal en chiffres, fautes.
 * Ce qu'il a dit librement (journal, 組手, récits, cours, réponses à une question), ses cartes
 * Anki et les articles restent sur l'appareil : seules leur date et leur règle partent.
 */
export function exporter(d: Pick<Donnees, 'cartes' | 'journal' | 'fautes' | 'kumite'>, maintenant: Date) {
  return {
    keiko: 1,
    le: maintenant.toISOString(),
    cartes: Object.fromEntries(
      Object.entries(d.cartes)
        .filter(([k]) => /^(?:kata|kihon|forme|spontane|placer|saut|jardin|histoire|decouverte|fiche|regle|redite):/.test(k) && !/^kata:(?:riho|saga|cours)/.test(k))
        .map(([k, c]) => [
          k,
          {
            nets: c.nets,
            dernier: c.dernier,
            saut: c.saut,
            reps: c.fsrs?.reps,
            lapses: c.fsrs?.lapses,
            stab: c.fsrs?.stability,
            due: c.fsrs?.due,
            vu: c.fsrs?.last_review,
          },
        ]),
    ),
    journal: d.journal,
    fautes: d.fautes.map((f) => ({
      le: f.le,
      categorie: f.categorie,
      regle: regleDeLaFaute(f) ?? undefined,
      ...(guidee(f.ex) ? { ex: f.ex, donne: f.donne, correction: f.correction, explication: f.explication } : { ex: 'libre', source: source(f.ex) }),
    })),
    kumite: d.kumite.map((r) => ({ le: r.le, francais: r.francais, occasions: r.occasions })),
  };
}
