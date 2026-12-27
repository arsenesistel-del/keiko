// Les huit formes du renard, de l'étincelle (狐火) aux neuf queues (九尾) : la forme suit le rang.

import { choix, changerChoix } from './garde-robe';
import { ETAPES, etapeDe, RANGS, type Rang } from '../rang';

const CLE = 'keiko.compagnon';
export const compagnonActif = () => localStorage.getItem(CLE) !== 'non';
export function reglerCompagnon(oui: boolean) {
  localStorage.setItem(CLE, oui ? 'oui' : 'non');
  dispatchEvent(new Event('keiko-familier-choix'));
}

/** ?forme=N force une forme (captures, essais). */
export function etapeForcee(): number | null {
  const v = new URLSearchParams(location.search).get('forme');
  if (v === null) return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n < ETAPES.length ? n : null;
}

export const FORMES: { ja: string; nom: string; dit: string }[] = [
  { ja: '狐火', nom: 'Kitsunebi', dit: 'Une étincelle. Elle attend de prendre forme.' },
  { ja: '子狐', nom: 'Kogitsune', dit: 'Le renardeau : une queue, des yeux d’or.' },
  { ja: '二尾', nom: 'Nibi', dit: 'Deux queues, les marques apparaissent.' },
  { ja: '三尾', nom: 'Sanbi', dit: 'Trois queues, et leurs pointes brûlent.' },
  { ja: '四尾', nom: 'Yonbi', dit: 'Quatre queues : un premier feu follet tourne autour de lui.' },
  { ja: '五尾', nom: 'Gobi', dit: 'Cinq queues, marques d’or.' },
  { ja: '七尾', nom: 'Nanabi', dit: 'Sept queues, l’aura ne s’éteint plus.' },
  { ja: '九尾', nom: 'Kyūbi', dit: 'Neuf queues. La forme ultime.' },
];

/** La forme suivante et le rang qui l'apporte. */
export function formeSuivante(r: Rang): { forme: (typeof FORMES)[number]; rang: Rang } | null {
  const e = etapeDe(r);
  if (e + 1 >= ETAPES.length) return null;
  return { forme: FORMES[e + 1], rang: RANGS[ETAPES[e + 1]] };
}

/** La forme qu'on voit : celle du rang, ou une plus ancienne qu'on a choisie. L'évolution, elle, ne change pas. */
export function formeVue(reelle: number): number {
  const f = etapeForcee();
  if (f !== null) return f;
  const c = choix().forme;
  return c == null ? reelle : Math.min(c, reelle);
}
/** Reprendre une forme déjà débloquée ; la forme du rang redevient « celle qui suit ». */
export const choisirForme = (n: number, reelle: number) => changerChoix({ forme: n >= reelle ? null : n });

/** Il part se promener dans le paysage de l'accueil. */
const CLE_SORTIES = 'keiko.monde.sorties';
export const sortiesActives = () => localStorage.getItem(CLE_SORTIES) !== 'non';
export const reglerSorties = (oui: boolean) => localStorage.setItem(CLE_SORTIES, oui ? 'oui' : 'non');

/** Une ancienne forme vit au loin dans le paysage. */
const CLE_ANCIEN = 'keiko.monde.ancien';
export const ancienVisible = () => localStorage.getItem(CLE_ANCIEN) !== 'non';
export function reglerAncien(oui: boolean) {
  localStorage.setItem(CLE_ANCIEN, oui ? 'oui' : 'non');
  dispatchEvent(new Event('keiko-familier-choix'));
}
