// 箱庭 Le plan d'une phrase : ses blocs, dans l'ordre, et comment chacun se fabrique. C'est ce qui
// guide quand on ne sait pas par où commencer : d'abord les mots, puis la règle avec un verbe jumeau,
// et ce qui a déjà été dit juste s'allume. Tout se déduit de la phrase modèle.

import { bases, expliquer, FORME, sansLecture, VERBES, type Verbe } from '../katsuyo';
import { ADJECTIFS, LECTURES, type Id, type Jeton, type VerbeDit } from './lexique';
import type { Defi } from './defis';
import { infinitif } from './monde';
import { decouper, morceaux, trancherPot } from './phrase';

export interface Bloc {
  genre: 'nom' | 'verbe' | 'adj' | 'hazu';
  /** Le mot tel qu'il est au dictionnaire, avec sa lecture. */
  mot: string;
  fr: string;
  /** Ce que le bloc donne à la fin : 本が, 読めない. */
  dit: string;
  /** La particule, ou rien. */
  p?: string;
  /** Du dictionnaire à la forme voulue : 読む, 読める, 読めない. */
  etapes: string[];
  /** Pourquoi cette particule, cette forme. */
  regle: string;
  /** La même chose avec un autre verbe, pour trouver sans qu'on donne la réponse. */
  jumeau?: string[];
  id: string;
  forme?: Pick<VerbeDit, 'pot' | 'neg' | 'mode' | 'si' | 'duree'>;
}

const passe = (te: string) => te.replace(/て$/, 'た').replace(/で$/, 'だ');

/** Les étapes d'un verbe vers sa forme. Un seul élément : on le dit tel quel. */
function etapes(v: Verbe, d: Bloc['forme'] & object): string[] {
  const compose = v.id === 'mottekuru' ? '持[も]って' : '';
  const b = bases(compose ? { ...v, verbe: '来[く]る' } : v.id === 'motteiku' ? { ...v, id: 'iku' } : v);
  const c = (s: string) => compose + s;
  const pas = `${c(b.a)}ない`;
  const r = [v.verbe];
  if (d.pot) {
    const pot = c(b.pot[0]);
    r.push(pot);
    if (d.neg) r.push(pot.replace(/る$/, 'ない'));
    return r;
  }
  switch (d.mode) {
    case 'te':
    case 'demande':
      return [...r, c(b.te)];
    case 'souhait':
      return [...r, c(b.te), `${c(b.te)}ほしい`];
    case 'interdit':
      return [...r, pas, `${pas}で`];
    case 'si':
      return d.si === 'tara' ? [...r, passe(c(b.te)), `${passe(c(b.te))}ら`] : [...r, c(b.ba)];
    default:
      return d.neg ? [...r, pas] : r;
  }
}

/** Un verbe courant qui se conjugue pareil. */
function jumeauDe(v: Verbe): Verbe | undefined {
  const fin = v.verbe.slice(-1);
  return VERBES.find(
    (x) => x.groupe === v.groupe && v.groupe !== 'kuru' && x.verbe !== v.verbe && x.id !== 'iku' && (v.groupe === 'ru' || x.verbe.slice(-1) === fin),
  );
}

const regleVerbe = (v: Verbe, d: Bloc['forme'] & object): string => {
  const dire = (forme: string) => expliquer({ forme: FORME.get(forme)!, verbe: v, mots: [{ ja: sansLecture(etapes(v, d)[1] ?? v.verbe) }] } as never);
  const nu = sansLecture(v.verbe);
  if (d.pot)
    return `${v.groupe === 'u' ? 'Pouvoir : le dernier son passe de ou à é, puis る.' : 'Pouvoir : る s’en va, et られる arrive.'}${d.neg ? ' Pour dire non, ce る devient ない.' : ''}`;
  switch (d.mode) {
    case 'te':
    case 'demande':
      return dire('te');
    case 'souhait':
      return `${dire('te')} Ensuite, ajoute ほしい.`;
    case 'interdit':
      return `${dire('nai')} Ensuite, ajoute で.`;
    case 'si':
      return dire(d.si === 'tara' ? 'tara' : 'ba');
    default:
      return d.neg ? dire('nai') : `${nu} reste comme au dictionnaire.`;
  }
};

const GENRE_FR = (d: Bloc['forme'] & object, il: string): string => {
  const inf = infinitif(il.replace(/ ?\{.\}/g, ''));
  if (d.pot) return `${d.neg ? 'ne pas pouvoir' : 'pouvoir'} ${inf}`;
  if (d.mode === 'interdit') return `ne pas ${inf}`;
  if (d.mode === 'si') return `si… ${inf}`;
  return d.neg ? `ne pas ${inf}` : inf;
};

function pourquoi(p: string, nom: Jeton & { k: 'nom' }, v: VerbeDit | undefined): string {
  const etre = nom.nom.genre === 'etre';
  const lieu = nom.nom.genre === 'lieu';
  switch (p) {
    case 'が':
      return v?.pot && !etre && nom.nom.genre !== 'nature'
        ? 'が : ce qu’on arrive à faire, ou pas.'
        : 'が : celui qui fait l’action, ou la chose à qui ça arrive.';
    case 'は':
      return 'は : celui dont tu parles.';
    case 'を':
      return lieu ? 'を : l’endroit qu’on traverse ou qu’on quitte.' : 'を : ce sur quoi on agit.';
    case 'に':
      return lieu
        ? 'に : l’endroit où l’on arrive.'
        : nom.nom.genre === 'nature'
          ? 'に : ce que ça devient.'
          : v?.mode === 'souhait'
            ? 'に : la personne dont tu attends quelque chose, ou qui reçoit.'
            : 'に : celui qui reçoit.';
    case 'で':
      return 'で : l’endroit où ça se passe.';
    default:
      return '';
  }
}

const lu = (id: string, ja: string) => LECTURES[id as Id] ?? ja;

const plans = new Map<string, Bloc[]>();
export function planDe(x: Defi): Bloc[] {
  const deja = plans.get(x.modele);
  if (deja) return deja;
  const { jetons, bouts } = decouper(x.modele);
  const res: Bloc[] = [];
  const verbeApres = (i: number) => jetons.slice(i).find((j): j is VerbeDit => j.k === 'verbe');
  jetons.forEach((j, i) => {
    const d = res[res.length - 1];
    if (j.k === 'nom') res.push({ genre: 'nom', id: j.nom.id, mot: lu(j.nom.id, j.nom.ja), fr: j.nom.fr, dit: j.nom.ja, etapes: [], regle: '' });
    else if (j.k === 'rel' && d) {
      d.mot += bouts[i];
      d.dit += bouts[i];
      d.fr = `${{ sur: 'sur', dans: 'dans', sous: 'sous', pres: 'près de' }[j.rel]} ${d.fr}`;
    } else if (j.k === 'part' && d) {
      d.dit += bouts[i];
      if (j.p === 'の' && jetons[i + 1]?.k === 'rel') d.mot += 'の';
      else {
        d.p = bouts[i];
        const n = [...jetons.slice(0, i)].reverse().find((y) => y.k === 'nom');
        d.regle = j.p === 'の' ? 'の : un nom ne se colle pas tout seul à はず.' : n?.k === 'nom' ? pourquoi(j.p, n, verbeApres(i)) : '';
      }
    } else if (j.k === 'na' && d) {
      d.p = 'な';
      d.dit += 'な';
      d.regle = `${d.dit.slice(0, -1)} est un adjectif en な : il le garde devant はず.`;
    } else if (j.k === 'adj') {
      const a = ADJECTIFS.find((y) => y.id === j.id)!;
      res.push({
        genre: 'adj',
        id: a.id,
        mot: a.ja,
        fr: a.fr,
        dit: a.ja,
        etapes: [],
        regle: a.genre === 'i' ? 'Un adjectif en い se colle directement à はず.' : '',
      });
    } else if (j.k === 'hazu')
      res.push({
        genre: 'hazu',
        id: 'hazu',
        mot: 'はず',
        fr: 'ça doit être ça',
        dit: 'はず',
        etapes: [],
        regle: 'はず : tu le devines, d’après ce que tu vois.',
      });
    else if (j.k === 'verbe') {
      const v = trancherPot(jetons, j);
      const forme = { pot: v.pot, neg: v.neg, mode: v.mode, si: v.si, duree: v.duree };
      const e = etapes(v.v, forme);
      // 食べた, 取ってから : la fin exacte est celle de la phrase.
      if (sansLecture(e[e.length - 1]) !== bouts[i]) e.push(bouts[i]);
      const frere = e.length > 1 ? jumeauDe(v.v) : undefined;
      res.push({
        genre: 'verbe',
        id: v.v.id,
        mot: v.v.verbe,
        fr: GENRE_FR(forme, v.v.il),
        dit: bouts[i],
        etapes: e,
        regle: regleVerbe(v.v, forme),
        ...(frere ? { jumeau: etapes(frere, forme) } : {}),
        forme,
      });
    }
  });
  // 猫、踊って : on appelle, sans particule.
  for (const b of res) if (b.genre === 'nom' && !b.p) b.regle = 'Tu l’appelles : pas besoin de particule.';
  plans.set(x.modele, res);
  return res;
}

const PAREILS: [string, string][] = [
  ['が', 'は'],
  ['に', 'へ'],
];
const memeP = (a: string | undefined, b: string | undefined, pot: boolean) =>
  a === b ||
  PAREILS.some(([x, y]) => (a === x && b === y) || (a === y && b === x)) ||
  (pot && ['が', 'を', 'は'].includes(a ?? '') && ['が', 'を', 'は'].includes(b ?? ''));
const famille = (m?: string) => (m === 'te' ? 'demande' : m);

/** Pour chaque bloc, ce qui est déjà juste dans ce qu'il a dit : 0 rien, 1 le mot, 2 tout. */
export function acquis(blocs: Bloc[], dit: string, lire?: (s: string) => string): (0 | 1 | 2)[] {
  if (!dit.trim()) return blocs.map(() => 0);
  const js = morceaux(dit, lire);
  const pot = blocs.some((b) => b.forme?.pot);
  return blocs.map((b) => {
    let n: 0 | 1 | 2 = 0;
    js.forEach((j, i) => {
      if (b.genre === 'hazu' && j.k === 'hazu') n = 2;
      if (b.genre === 'adj' && j.k === 'adj' && j.id === b.id) n = (js[i + 1]?.k === 'na' ? 'な' : undefined) === b.p ? 2 : 1;
      if (b.genre === 'nom' && j.k === 'nom' && j.nom.id === b.id) {
        const p = js.slice(i + 1).find((y) => y.k !== 'rel' && !(y.k === 'part' && y.p === 'の' && b.p !== 'の'));
        n = !b.p || memeP(p?.k === 'part' ? p.p : undefined, b.p, pot) ? 2 : n || 1;
      }
      if (b.genre === 'verbe' && (j.k === 'verbe' || j.k === 'faute')) {
        const v = j.k === 'verbe' ? trancherPot(js, j) : j;
        if (v.v.id !== b.id) return;
        const f = b.forme!;
        const tout = v.k === 'verbe' && !!v.pot === !!f.pot && !!v.neg === !!f.neg && famille(v.mode) === famille(f.mode) && v.si === f.si;
        n = tout ? 2 : n || 1;
      }
    });
    return n;
  });
}

/** Il raconte plus que la scène : キツネは本を取って電気をつけて家に入る. */
export const tropLong = (x: Defi, dit: string, lire?: (s: string) => string) =>
  morceaux(dit, lire).filter((j) => j.k === 'verbe').length > planDe(x).filter((b) => b.genre === 'verbe').length;
