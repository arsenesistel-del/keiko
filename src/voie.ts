// 道 La voie : comment Keiko évolue avec lui. 守破離 (shu ha ri), les trois âges de tout
// apprentissage au dojo : suivre la forme, s'en détacher, la quitter. Cinq étapes, chacune avec
// des critères mesurés sur ce qu'il a vraiment fait, et une leçon qui l'aide de moins en moins.
// Rien ne redescend : les critères ne s'appuient que sur des acquis ou sur la meilleure période.

import { OBJECTIF_FRANCAIS } from './aisance';
import { lundiDe, semaineDu } from './bilan';
import { CATALOGUE } from './kata/catalogue';
import { EXERCICES, estCommence, etatKata } from './kata/moteur';
import type { EtatCarte } from './srs';
import type { Donnees } from './stockage';
import { bilanForce } from './rang';
import { cleJour } from './temps';

type Vues = Pick<Donnees, 'cartes' | 'journal' | 'kumite'>;

export interface Mesures {
  commences: number;
  /** Kata dont le palier 2, 3 ou 4 est acquis. */
  p2: number;
  p3: number;
  p4: number;
  /** Phrases dites au micro, justes et sans indice. */
  dites: number;
  /** Kata sortis tout seuls en conversation. */
  spontanes: number;
  /** Meilleure semaine : temps médian avant de parler (s), s'il y a assez de réponses. */
  reaction: number | null;
  /** Meilleure suite de trois rounds : part de français (%). */
  francais: number | null;
}

/** Réponses au micro qu'il faut dans une semaine pour que sa médiane compte. */
const REACTIONS_MIN = 20;

export function mesurer(d: Vues): Mesures {
  const etats = CATALOGUE.map((k) => etatKata(k, d.cartes));
  const lundis = [...new Set(Object.keys(d.journal).map((k) => lundiDe(new Date(`${k}T12:00:00`))))];
  const reactions = lundis
    .map((l) => {
      const s = semaineDu(d.journal, l);
      const n = Object.entries(d.journal)
        .filter(([k]) => lundiDe(new Date(`${k}T12:00:00`)) === l)
        .reduce((t, [, j]) => t + (j.reactions?.length ?? 0), 0);
      return n >= REACTIONS_MIN ? s.reaction : null;
    })
    .filter((x): x is number => x != null);
  const parts = d.kumite.flatMap((r) => (r.francais == null ? [] : [r.francais]));
  const suites = parts.slice(2).map((_, i) => (parts[i] + parts[i + 1] + parts[i + 2]) / 3);
  return {
    commences: etats.filter(estCommence).length,
    p2: etats.filter((e) => e.acquis >= 2).length,
    p3: etats.filter((e) => e.acquis >= 3).length,
    p4: etats.filter((e) => e.acquis >= 4).length,
    dites: Object.entries(d.cartes).filter(([k, c]) => k.startsWith('kata:') && k.endsWith(':oral') && c.nets?.length).length,
    spontanes: CATALOGUE.filter((k) => d.cartes[`spontane:${k.id}`]?.nets?.length).length,
    reaction: reactions.length ? Math.round(Math.min(...reactions) / 100) / 10 : null,
    francais: suites.length ? Math.round(Math.min(...suites) * 100) : null,
  };
}

export interface Critere {
  mesure: keyof Mesures;
  but: number;
  dit: string;
  unite?: string;
  /** Plus bas est mieux (temps, part de français). */
  bas?: boolean;
}

export interface EtapeVoie {
  n: number;
  /** L'âge : 守, 破 ou 離. */
  age: '守' | '破' | '離';
  lu: string;
  ja: string;
  nom: string;
  dit: string;
  /** Ce que la leçon fait à cette étape. */
  lecon: string;
  /** Phrases sans structure annoncée, par leçon. */
  randori: number;
  /** Ce qu'il faut pour passer à la suivante. */
  criteres: Critere[];
}

export const ETAPES_VOIE: EtapeVoie[] = [
  {
    n: 1,
    age: '守',
    lu: 'shu',
    ja: '里',
    nom: 'Le village',
    dit: 'Tu apprends les formes. Keiko te montre tout, tu répètes juste.',
    lecon: 'Chaque structure est annoncée, et les béquilles sont là.',
    randori: 0,
    criteres: [
      { mesure: 'commences', but: 10, dit: 'structures commencées' },
      { mesure: 'p2', but: 5, dit: 'structures que tu sais transformer' },
    ],
  },
  {
    n: 2,
    age: '守',
    lu: 'shu',
    ja: '杉道',
    nom: 'Le chemin des cèdres',
    dit: 'Les formes tiennent. Tu commences à construire tes propres phrases.',
    lecon: 'Une phrase par leçon arrive sans dire quelle structure utiliser.',
    randori: 1,
    criteres: [
      { mesure: 'p3', but: 20, dit: 'structures que tu sais construire' },
      { mesure: 'dites', but: 150, dit: 'phrases dites justes, sans indice' },
    ],
  },
  {
    n: 3,
    age: '破',
    lu: 'ha',
    ja: '峠',
    nom: 'Le col',
    dit: 'Tu te détaches de la forme : tu réponds, et tu réponds vite.',
    lecon: 'Deux phrases par leçon où tu choisis la structure toi-même.',
    randori: 2,
    criteres: [
      { mesure: 'p4', but: 40, dit: 'structures qui sortent en réponse à une question' },
      { mesure: 'reaction', but: 3, dit: 'pour commencer à parler, sur ta meilleure semaine', unite: 's', bas: true },
    ],
  },
  {
    n: 4,
    age: '破',
    lu: 'ha',
    ja: '海',
    nom: 'La côte',
    dit: 'Les structures viennent sans les chercher, en pleine conversation.',
    lecon: 'Quatre phrases par leçon sans aucune structure annoncée.',
    randori: 4,
    criteres: [
      { mesure: 'spontanes', but: 25, dit: 'structures sorties toutes seules en conversation' },
      { mesure: 'francais', but: OBJECTIF_FRANCAIS * 100, dit: 'de français, sur trois rounds d’affilée', unite: '%', bas: true },
    ],
  },
  {
    n: 5,
    age: '離',
    lu: 'ri',
    ja: '都',
    nom: 'La capitale',
    dit: 'Tu parles. Keiko s’efface et ne sert plus qu’à entretenir.',
    lecon: 'Six phrases par leçon sans structure annoncée : la leçon est surtout du combat libre.',
    randori: 6,
    criteres: [],
  },
];

export const atteint = (c: Critere, m: Mesures) => {
  const v = m[c.mesure];
  return v != null && (c.bas ? v <= c.but : v >= c.but);
};
export const partCritere = (c: Critere, m: Mesures) => {
  const v = m[c.mesure];
  if (v == null) return 0;
  return c.bas ? (v <= c.but ? 1 : c.but / v) : Math.min(1, v / c.but);
};

/** L'étape où il est : la première dont les critères ne sont pas tous remplis. */
export const etapeDes = (m: Mesures) => ETAPES_VOIE.find((e) => !e.criteres.length || !e.criteres.every((c) => atteint(c, m)))!.n;

let dernier: { cartes: unknown; journal: unknown; kumite: unknown; n: number } | null = null;
/** ?etape=N force l'étape (captures). */
const forcee = () => (typeof location === 'undefined' ? 0 : Number(new URLSearchParams(location.search).get('etape')) || 0);
export function etapeVoie(d: Vues): number {
  const f = forcee();
  if (f >= 1 && f <= 5) return f;
  if (dernier && dernier.cartes === d.cartes && dernier.journal === d.journal && dernier.kumite === d.kumite) return dernier.n;
  const n = etapeDes(mesurer(d));
  dernier = { cartes: d.cartes, journal: d.journal, kumite: d.kumite, n };
  return n;
}

/** Les cartes telles qu'elles étaient un soir passé : les réussites sont datées, on oublie celles d'après. */
export function cartesAu(cartes: Record<string, EtatCarte>, jour: string): Record<string, EtatCarte> {
  const res: Record<string, EtatCarte> = {};
  for (const [k, c] of Object.entries(cartes)) {
    if (c.saut != null) {
      if (cleJour(new Date(c.fsrs?.last_review ?? 0)) <= jour) res[k] = c;
      continue;
    }
    const nets = c.nets?.filter((j) => j <= jour);
    if (nets?.length) res[k] = nets.length === c.nets!.length ? c : { ...c, nets };
  }
  return res;
}

const plus = (jour: string, n: number) => {
  const d = new Date(`${jour}T12:00:00`);
  d.setDate(d.getDate() + n);
  return cleJour(d);
};
const ecartJours = (a: string, b: string) => Math.round((+new Date(`${b}T12:00:00`) - +new Date(`${a}T12:00:00`)) / 86400_000);

/** La montée du 力 depuis le premier jour : un point par jour au début, puis par semaine. */
export function montee(d: Vues, maintenant: Date): { jour: string; force: number }[] {
  const fin = cleJour(maintenant);
  const debut = Object.keys(d.journal).sort()[0];
  if (!debut || debut >= fin) return [];
  const total = ecartJours(debut, fin);
  const pas = Math.max(1, Math.ceil(total / 24));
  const pts: { jour: string; force: number }[] = [];
  for (let i = total; i >= 0; i -= pas) {
    const jour = plus(debut, i);
    pts.unshift({ jour, force: bilanForce(i === total ? d.cartes : cartesAu(d.cartes, jour)).force });
  }
  return pts;
}

/**
 * Quand la prochaine étape pourrait venir, au rythme des deux dernières semaines. Rien tant
 * qu'il n'y a pas une semaine de recul, ou si un critère n'avance pas ou se mesure autrement.
 */
export function projection(d: Vues, maintenant: Date): { jours: number; date: Date; partielle: boolean } | null {
  const m = mesurer(d);
  const e = ETAPES_VOIE[etapeDes(m) - 1];
  const debut = Object.keys(d.journal).sort()[0];
  const fin = cleJour(maintenant);
  if (!debut || !e.criteres.length) return null;
  const recul = Math.min(14, ecartJours(debut, fin));
  if (recul < 7) return null;
  const avant = mesurer({ ...d, cartes: cartesAu(d.cartes, plus(fin, -recul)) });
  let jours = 0;
  let partielle = false;
  for (const c of e.criteres) {
    if (atteint(c, m)) continue;
    if (c.bas) {
      partielle = true;
      continue;
    }
    const rythme = ((m[c.mesure] ?? 0) - (avant[c.mesure] ?? 0)) / recul;
    if (rythme <= 0) return null;
    jours = Math.max(jours, Math.ceil((c.but - (m[c.mesure] ?? 0)) / rythme));
  }
  if (!jours || jours > 400) return null;
  return { jours, date: new Date(maintenant.getTime() + jours * 86400_000), partielle };
}

export interface Preuve {
  id: string;
  /** L'idée, en français. */
  fr: string;
  /** Le jour où il a bloqué, et ce qu'il avait dit. */
  rate: string;
  donne: string;
  /** La bonne phrase, et le jour où elle est sortie, juste et sans indice. */
  ja: string;
  reussi: string;
}

/** 証 Les preuves : ce qu'il a raté un jour, puis réussi plus tard sans indice. La plus récente d'abord. */
export function preuves(d: Pick<Donnees, 'cartes' | 'fautes'>): Preuve[] {
  const res = new Map<string, Preuve>();
  for (const f of d.fautes) {
    if (res.has(f.ex)) continue; // la première faute : c'est de là qu'il est parti
    const ex = EXERCICES.get(f.ex);
    if (!ex) continue;
    const rate = cleJour(new Date(f.le));
    const reussi = [...(d.cartes[`kata:${f.ex}:oral`]?.nets ?? []), ...(d.cartes[`kata:${f.ex}:ecrit`]?.nets ?? [])]
      .filter((j) => j > rate)
      .sort()[0];
    if (!reussi) continue;
    const r = ex.reponses[0].ja;
    const ja = ex.palier === 1 ? `${ex.avant ?? ''}${r}${ex.apres ?? ''}` : r;
    res.set(f.ex, { id: f.ex, fr: ex.palier === 4 ? (ex.consigne ?? ex.fr) : ex.fr, rate, donne: f.donne.trim(), ja, reussi });
  }
  return [...res.values()].sort((a, b) => b.reussi.localeCompare(a.reussi) || a.id.localeCompare(b.id));
}

/** Le temps avant de parler : ses 40 premières réponses au micro face aux 40 dernières (secondes). */
export function vitesse(d: Pick<Donnees, 'journal'>): { avant: number; maintenant: number } | null {
  const r = Object.keys(d.journal)
    .sort()
    .flatMap((k) => d.journal[k].reactions ?? []);
  if (r.length < 80) return null;
  const med = (t: number[]) => Math.round([...t].sort((a, b) => a - b)[Math.floor(t.length / 2)] / 100) / 10;
  return { avant: med(r.slice(0, 40)), maintenant: med(r.slice(-40)) };
}

/** 四三二 : le débit de la dernière version de ses récits, le premier jour face au plus récent (kana par minute). */
export function debit(d: Pick<Donnees, 'journal'>): { avant: number; maintenant: number } | null {
  const r = Object.keys(d.journal)
    .sort()
    .flatMap((k) => (d.journal[k].recitDebit ? [Math.round(d.journal[k].recitDebit!)] : []));
  return r.length < 3 ? null : { avant: r[0], maintenant: r[r.length - 1] };
}
