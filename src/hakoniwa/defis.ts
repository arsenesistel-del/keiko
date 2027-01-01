// 箱庭 Les défis. Le monde rêve une scène, il la dit, elle arrive. La phrase modèle suffit à tout
// définir : le rêve, ce qui compte comme réussi et les aides s'en déduisent avec le même moteur.

import { cleJour } from '../temps';
import type { EtatCarte } from '../srs';
import type { Donnees, Faute } from '../stockage';
import { ADJECTIFS, NOM, type Chose, type Etre, type FormeSi, type Id, type Lieu } from './lexique';
import { comprendre, decouper, morceaux, trancherPot, type Phrase, type Souci, type Supposition } from './phrase';
import { poussesDe } from './pousses';
import { empreinte, jouer, MONDE_VIDE, redire, saitFaire, type Ev, type Monde, type Suite } from './monde';

/** Ce qu'il doit faire entendre, en plus du sens. */
export type Exigence = 'demande' | 'souhait' | 'hazu' | 'suite' | 'interdit' | 'pot' | FormeSi;

export interface Defi {
  id: string;
  modele: string;
  /** Autres phrases qui disent la même chose sans donner la même scène (はず surtout). */
  aussi?: string[];
  monde: Monde;
  exige?: Exigence;
  /** Les particules doivent s'entendre. */
  particules?: boolean;
  /** はず : la question du monde, et ce qui se découvre à la fin. */
  question?: string;
  /** はず : ce qui met sur la voie. Ailleurs : ce qui explique la scène, dit dès le début. */
  indice?: string;
  revele?: string;
  /** Règle de base visée (kihon.ts). */
  regle?: string;
}

export interface Chapitre {
  id: string;
  ja: string;
  nom: string;
  /** La structure, montrée au-dessus de la scène. */
  forme: string;
  dit: string;
  defis: Defi[];
}

type La = Partial<Record<Id, Lieu>>;
type Plus = Omit<Partial<Defi>, 'monde' | 'id' | 'modele'> & { m?: Partial<Monde> };
const d = (id: string, modele: string, la: La, { m, ...plus }: Plus = {}): Defi => ({
  id,
  modele,
  monde: { ...MONDE_VIDE, ...m, la: { kitsune: 'niwa', ...la } },
  ...plus,
});
const tous = (plus: Plus, ds: Defi[]): Defi[] => ds.map((x) => ({ ...plus, ...x }) as Defi);

export const CHAPITRES: Chapitre[] = [
  {
    id: 'te',
    ja: '来て',
    nom: 'Le renard t’écoute',
    forme: '～て',
    dit: 'Demande, il le fait. Commence par lui, puis appelle le chat.',
    defis: tous({ exige: 'demande', regle: 'te' }, [
      d('te.1', '来て', { kitsune: 'ki' }),
      d('te.2', '家に入って', { neko: 'iwa' }),
      d('te.3', 'りんごを食べて', { ringo: 'ki', neko: 'iwa' }),
      d('te.4', '石の上に座って', { ringo: 'ki', neko: 'ie-devant' }),
      d('te.5', '猫、踊って', { neko: 'ki' }),
      d('te.6', '猫、木に登って', { kitsune: 'iwa', neko: 'niwa' }),
    ]),
  },
  {
    id: 'particules',
    ja: '誰が何を',
    nom: 'Une particule change tout',
    forme: 'が・を・に・で',
    dit: 'Raconte la scène. Attention à qui mange qui.',
    defis: tous({ particules: true, regle: 'ga' }, [
      d('particules.1', '猫が魚を食べる', { neko: 'iwa', sakana: 'ike-bord', kitsune: 'ki' }),
      d('particules.2', '池で泳いで', { neko: 'iwa', inu: 'ki' }, { regle: 'nide' }),
      d('particules.3', '犬が猫にボールをあげる', { kitsune: 'ki', inu: 'niwa', neko: 'iwa', boru: 'ie-devant' }, { regle: 'ni' }),
      d('particules.4', '橋を渡って', { neko: 'iwa', inu: 'ki', sakana: 'ike' }),
      d('particules.5', '家を出て', { kitsune: 'ie', neko: 'iwa', inu: 'ike-bord' }),
      d('particules.6', '箱に魚を入れて', { sakana: 'ike-bord', neko: 'iwa', inu: 'ki' }, { regle: 'nide' }),
    ]),
  },
  {
    id: 'pot',
    ja: '泳げる',
    nom: 'Qui peut, qui ne peut pas',
    forme: '～える・～られる',
    dit: 'Chacun essaie quelque chose. Tu n’as pas à l’aider : décris ce que tu vois, il y arrive ou non.',
    defis: tous({ exige: 'pot', regle: 'pot' }, [
      d('pot.1', '鳥は飛べる', { kitsune: 'ki', tori: 'niwa', inu: 'ike-bord' }),
      d('pot.2', '猫は泳げない', { kitsune: 'ki', neko: 'ike-bord', inu: 'iwa' }),
      d('pot.3', '犬は木に登れない', { kitsune: 'ie-devant', inu: 'niwa', neko: 'iwa' }),
      d('pot.4', '家に入れない', { kitsune: 'niwa', neko: 'iwa' }, { indice: 'La porte est fermée', m: { porte: false } }),
      d('pot.5', '本が読めない', { kitsune: 'niwa', hon: 'ie-devant', neko: 'iwa' }, { indice: 'Il fait trop sombre', m: { nuit: true } }),
      d(
        'pot.6',
        '明かりがつけば、本が読める',
        { kitsune: 'ie-devant', hon: 'ie-devant', neko: 'iwa' },
        { aussi: ['明かりをつければ、本が読める', '朝になれば、本が読める'], m: { nuit: true } },
      ),
    ]),
  },
  {
    id: 'hoshii',
    ja: '～てほしい',
    nom: 'Ce que tu attends des autres',
    forme: '～に～てほしい',
    dit: 'Dis ce que tu aimerais voir arriver, et de qui.',
    defis: tous({ exige: 'souhait', particules: true, regle: 'ni' }, [
      d('hoshii.1', '猫に来てほしい', { kitsune: 'ki', neko: 'iwa', inu: 'ike-bord' }),
      d('hoshii.2', '犬に踊ってほしい', { kitsune: 'ki', neko: 'iwa', inu: 'niwa' }),
      d('hoshii.3', 'タヌキに魚を食べてほしい', { kitsune: 'ki', tanuki: 'niwa', neko: 'iwa', sakana: 'ike-bord' }),
      d('hoshii.4', '鳥に歌ってほしい', { kitsune: 'niwa', tori: 'ki-haut', neko: 'iwa' }),
      d('hoshii.5', '雨が止んでほしい', { kitsune: 'ki', neko: 'ie', inu: 'niwa' }, { m: { pluie: true }, regle: 'te' }),
      d('hoshii.6', '犬に猫にりんごをあげてほしい', { kitsune: 'ie-devant', inu: 'niwa', neko: 'iwa', ringo: 'ki' }),
    ]),
  },
  {
    id: 'ba',
    ja: '～ば',
    nom: 'Tu écris les règles du monde',
    forme: '～ば',
    dit: 'Pose une condition. Le monde s’en souviendra, et tu verras tout de suite si elle marche.',
    defis: tous({ exige: 'ba', regle: 'ba' }, [
      d('ba.1', '雨が降れば、猫が家に入る', { kitsune: 'ki', neko: 'niwa' }),
      d('ba.2', '夜になれば、明かりがつく', { kitsune: 'niwa', neko: 'iwa' }),
      d('ba.3', '犬が来れば、猫が木に登る', { kitsune: 'ike-bord', inu: 'ie-devant', neko: 'niwa' }),
      d('ba.4', '朝になれば、花が咲く', { kitsune: 'niwa', tori: 'ki-haut' }, { m: { nuit: true } }),
      d('ba.5', '雪が降れば、犬が踊る', { kitsune: 'ie-devant', inu: 'niwa', neko: 'iwa' }),
      d('ba.6', '猫が寝れば、タヌキが魚を食べる', { kitsune: 'ki', neko: 'niwa', tanuki: 'ie-devant', sakana: 'ike-bord' }),
    ]),
  },
  {
    id: 'hazu',
    ja: '～はず',
    nom: 'Devine ce qui est caché',
    forme: '～はず',
    dit: 'Regarde les indices et dis ce qui doit être vrai.',
    defis: tous({ exige: 'hazu' }, [
      d(
        'hazu.1',
        '犬のはず',
        { kitsune: 'niwa', neko: 'iwa', tanuki: 'ki', inu: 'ie', boru: 'ie-devant' },
        {
          aussi: ['犬がいるはず', '犬が家にいるはず', '犬が入ったはず', '犬が家に入ったはず'],
          question: '家の中に誰がいる？',
          indice: 'Le chat, le tanuki et le renard sont dehors. Et cette balle, à qui est-elle ?',
          revele: '犬、家を出て',
          regle: 'no',
          m: { lampe: true },
        },
      ),
      d(
        'hazu.2',
        '魚のはず',
        { kitsune: 'ike-bord', neko: 'hako-haut', sakana: 'hako' },
        {
          aussi: ['魚があるはず', '魚が箱にあるはず', '魚が箱の中にあるはず', '魚を入れたはず'],
          question: '箱の中は何？',
          indice: 'Le chat ne quitte pas la boîte des yeux.',
          revele: '箱を開けて、魚を出して',
          regle: 'no',
          m: { boite: false },
        },
      ),
      d(
        'hazu.3',
        '静かなはず',
        { kitsune: 'niwa', inu: 'ie', neko: 'ie', tanuki: 'ie' },
        {
          question: '家の中はどう？',
          indice: 'Il fait nuit, la lumière est éteinte, tout le monde dort. Calme, ou pas ?',
          revele: 'ドアを開けて',
          regle: 'na',
          m: { nuit: true, porte: false, dort: ['inu', 'neko', 'tanuki'] },
        },
      ),
      d(
        'hazu.4',
        '寒いはず',
        { kitsune: 'ie-devant', neko: 'iwa' },
        {
          question: '猫はどう？',
          indice: 'Il neige, et le chat est resté dehors, sur la pierre.',
          revele: '猫、家に入って',
          m: { neige: true },
        },
      ),
      d(
        'hazu.5',
        '眠いはず',
        { kitsune: 'niwa', inu: 'ie-devant', neko: 'iwa', boru: 'ie-devant' },
        {
          aussi: ['犬が眠いはず', '犬が寝るはず'],
          question: '犬はどう？',
          indice: 'Il a couru après sa balle toute la journée, et la nuit est tombée.',
          revele: '犬、寝て',
          m: { nuit: true },
        },
      ),
      d(
        'hazu.6',
        '猫が食べたはず',
        { kitsune: 'niwa', neko: 'ike-bord', inu: 'ki', tori: 'ki-haut' },
        {
          aussi: ['猫のはず', '猫が魚を食べたはず', '魚を猫が食べたはず', '猫が取ったはず', '猫が魚を取ったはず'],
          question: '誰が魚を食べた？',
          indice: 'Le poisson a disparu. Au bord de l’étang, quelqu’un se lèche les moustaches.',
          revele: '猫、笑って',
          regle: 'neutre',
        },
      ),
    ]),
  },
  {
    id: 'paires',
    ja: '開ける・開く',
    nom: 'Tout seul, ou par quelqu’un ?',
    forme: 'を開ける・が開く',
    dit: 'Regarde bien : est-ce que quelqu’un agit, ou est-ce que ça arrive tout seul ?',
    defis: tous({ particules: true, regle: 'ga' }, [
      d('paires.1', 'ドアを開けて', { kitsune: 'niwa', neko: 'ie', inu: 'iwa' }, { m: { porte: false } }),
      d('paires.2', 'ドアが開く', { kitsune: 'niwa', neko: 'ie', inu: 'iwa' }, { m: { porte: false } }),
      d('paires.3', '明かりを消して', { kitsune: 'niwa', neko: 'iwa' }, { m: { nuit: true, lampe: true } }),
      d('paires.4', '明かりがつく', { kitsune: 'niwa', neko: 'iwa', inu: 'ki' }, { m: { nuit: true } }),
      d('paires.5', '猫を起こして', { kitsune: 'ie-devant', neko: 'iwa', inu: 'ki' }, { m: { dort: ['neko'] } }),
      d('paires.6', '箱が閉まる', { kitsune: 'ike-bord', neko: 'iwa', sakana: 'hako' }),
    ]),
  },
  {
    id: 'nuit',
    ja: '夜の庭',
    nom: 'La nuit, tout se mélange',
    forme: '～たら・～ないで・～てから',
    dit: 'Attendre, empêcher, enchaîner. À toi de reconnaître ce qu’il faut.',
    defis: [
      d(
        'nuit.1',
        '猫、魚を食べないで',
        { kitsune: 'ki', neko: 'ike-bord', sakana: 'ike-bord' },
        { exige: 'interdit', regle: 'nai', m: { nuit: true } },
      ),
      d(
        'nuit.2',
        '魚を取って、タヌキにあげて',
        { tanuki: 'iwa', sakana: 'ike-bord', neko: 'ki' },
        { exige: 'suite', regle: 'te', m: { nuit: true } },
      ),
      d('nuit.3', '犬が起きたら、りんごをあげて', { inu: 'iwa', ringo: 'ki', neko: 'ie' }, { exige: 'tara', m: { nuit: true, dort: ['inu'] } }),
      d(
        'nuit.4',
        '傘を取ってから、橋を渡って',
        { kasa: 'ie-devant', neko: 'ie', inu: 'ie' },
        { exige: 'suite', regle: 'te', m: { nuit: true, pluie: true } },
      ),
      d('nuit.5', '雨が止んだら、鳥に歌ってほしい', { tori: 'ki-haut', neko: 'ie' }, { exige: 'tara', regle: 'ni', m: { nuit: true, pluie: true } }),
      d('nuit.6', '寝ないで', { kitsune: 'niwa', neko: 'iwa', inu: 'ie' }, { exige: 'interdit', regle: 'nai', m: { nuit: true, dort: ['neko'] } }),
    ],
  },
  {
    id: 'finale',
    ja: '君の庭',
    nom: 'Le jardin est à toi',
    forme: 'Tout ensemble',
    dit: 'De vraies phrases longues. Prends ton temps, le monde attend.',
    defis: [
      d(
        'finale.1',
        'ドアが開けば、鳥が家に入る',
        { kitsune: 'niwa', tori: 'ki-haut', neko: 'iwa' },
        { exige: 'ba', regle: 'ba', m: { porte: false } },
      ),
      d(
        'finale.2',
        'タヌキに魚を持ってきてほしい',
        { kitsune: 'ie-devant', tanuki: 'ki', sakana: 'ike-bord', inu: 'iwa' },
        { exige: 'souhait', regle: 'ni' },
      ),
      d(
        'finale.3',
        '犬に箱を開けて、魚を出してほしい',
        { kitsune: 'ie-devant', inu: 'ki', sakana: 'hako', neko: 'iwa' },
        {
          exige: 'souhait',
          regle: 'te',
          m: { boite: false },
        },
      ),
      d('finale.4', '夜になったら、猫に明かりをつけてほしい', { kitsune: 'niwa', neko: 'iwa', tanuki: 'ki' }, { exige: 'tara', regle: 'ni' }),
      d(
        'finale.5',
        '雪が降れば、タヌキが家に入って、寝る',
        { kitsune: 'niwa', tanuki: 'ki', neko: 'iwa', inu: 'ike-bord' },
        { exige: 'ba', regle: 'ba' },
      ),
      d(
        'finale.6',
        '雨が降ったら、犬に猫に傘をあげてほしい',
        { kitsune: 'ie-devant', inu: 'ki', neko: 'iwa', kasa: 'niwa' },
        { exige: 'tara', regle: 'ni' },
      ),
    ],
  },
];
export const DEFIS = new Map(CHAPITRES.flatMap((c) => c.defis.map((x) => [x.id, x] as const)));
export const chapitreDe = (id: string) => CHAPITRES.find((c) => id.startsWith(`${c.id}.`));

// ——— Le rêve ———

export interface Reve {
  phrase: Phrase;
  suite: Suite;
}
const reves = new WeakMap<Defi, Reve>();
export function rever(x: Defi): Reve {
  const deja = reves.get(x);
  if (deja) return deja;
  const c = comprendre(x.modele);
  if (!c.ok) throw new Error(`Défi ${x.id} illisible : ${c.souci.fr}`);
  const r = { phrase: c.phrase, suite: jouer(x.monde, c.phrase) };
  reves.set(x, r);
  return r;
}

/** Pour un interdit, le rêve montre la bêtise qui se prépare. */
export function betise(x: Defi): Suite | null {
  const { phrase } = rever(x);
  return phrase.genre === 'interdit' ? jouer(x.monde, { genre: 'acte', mode: 'dit', actes: phrase.actes }) : null;
}

export function devoiler(x: Defi): Ev[] {
  if (!x.revele) return [];
  const c = comprendre(x.revele);
  return c.ok ? jouer(x.monde, c.phrase).evs : [];
}

// ——— Juger ———

export type Verdict =
  /** Le monde a fait exactement ça. */
  | { issue: 'gagne'; phrase: Phrase; suite: Suite; note?: string }
  /** Le sens y est, pas encore la forme travaillée. */
  | { issue: 'presque'; phrase: Phrase; suite: Suite; ja: string; fr: string; regle?: string }
  /** Compris, mais c'est une autre scène : elle se joue. */
  | { issue: 'autre'; phrase: Phrase; suite: Suite; fr: string }
  /** `evs` : il a essayé, et on le voit ne pas y arriver. */
  | { issue: 'souci'; souci: Souci; evs?: Ev[] };

const FORME_DITE: Record<Exigence, string> = {
  demande: 'Demande-le : ～て.',
  souhait: 'Redis-le comme ce que tu attends de lui : ～てほしい.',
  hazu: 'Tu le devines, tu n’en es pas sûr : ～はず.',
  suite: 'Enchaîne les deux dans une seule phrase, avec ～て.',
  interdit: 'Empêche-le : ～ないで.',
  pot: 'C’est une affaire de capacité : pouvoir, ne pas pouvoir. 泳ぐ → 泳げる.',
  ba: 'Redis la condition avec ～ば.',
  tara: 'Redis la condition avec ～たら.',
  to: 'Redis la condition avec と.',
  nara: 'Redis la condition avec なら.',
};

const enForme = (p: Phrase, e: Exigence) =>
  e === 'demande'
    ? p.mode === 'demande' || p.mode === 'souhait'
    : e === 'suite'
      ? !!p.suite
      : e === 'hazu'
        ? p.genre === 'hazu'
        : e === 'souhait' || e === 'interdit'
          ? p.mode === e
          : e === 'pot'
            ? !!p.actes[p.actes.length - 1]?.pot
            : p.si === e;

const memeActe = (a: Phrase['actes'][number], b: Phrase['actes'][number]) =>
  a.v === b.v &&
  (!a.qui || !b.qui || a.qui === b.qui) &&
  (!a.quoi || !b.quoi || a.quoi === b.quoi) &&
  (!a.ou || !b.ou || a.ou === b.ou) &&
  !!a.neg === !!b.neg;
function memeIdee(a: Supposition, b: Supposition): boolean {
  if ('nom' in a) return 'nom' in b && a.nom === b.nom;
  if ('adj' in a) return 'adj' in b && a.adj === b.adj;
  return 'acte' in b && memeActe(a.acte, b.acte);
}

/** Ce qu'on montre quand ça n'a pas marché : la tentative, si quelqu'un a essayé. */
export const rate = (s: Suite): Ev[] => (s.evs.some((e) => e.t === 'essai') ? s.evs : []);

/** Celui qui vient de dire qu'il n'y arrive pas garde la parole ; sinon, c'est le renard qui s'étonne. */
export const quiParle = (evs: Ev[], ja: string): Id => {
  const e = evs.find((x) => x.t === 'essai' && !x.ok && x.dit === ja);
  return e?.t === 'essai' ? e.qui : 'kitsune';
};

const PAS_POT = (neg: boolean) =>
  neg ? 'Là, tu dis qu’il ne le fait pas. Il aimerait bien, mais il n’y arrive pas : quelle forme ?' : `Là, tu dis qu’il le fait. ${FORME_DITE.pot}`;

const PAS_SI = 'Tu as les deux idées, mais racontées l’une après l’autre (～て). Ici, c’est « si… alors… » : le premier verbe finit en ～ば.';

export function juger(x: Defi, dit: string, lire?: (s: string) => string): Verdict {
  const c = comprendre(dit, lire);
  const but = rever(x);
  // 電気をつけて本が読める : les deux idées y sont, racontées l'une après l'autre au lieu de « si ».
  if (but.phrase.cond && !(c.ok && c.phrase.cond)) {
    const dits = morceaux(dit, lire).flatMap((j) => (j.k === 'verbe' ? [j] : []));
    const fin = but.phrase.actes[but.phrase.actes.length - 1];
    if (dits.length > 1 && dits[dits.length - 1].v.id === fin.v && !dits.some((v) => v.si))
      return { issue: 'presque', phrase: but.phrase, suite: { monde: x.monde, evs: [] }, ja: 'もし……？', fr: PAS_SI, regle: 'ba' };
  }
  // 読めない tout seul, 本が読まない : il tient déjà une moitié, on le lui dit.
  if (x.exige === 'pot' && (!c.ok || c.phrase.genre === 'acte')) {
    const vise = but.phrase.actes[but.phrase.actes.length - 1];
    const js = morceaux(dit, lire);
    const brut = js.filter((j) => j.k === 'verbe').pop();
    const v = brut?.k === 'verbe' ? trancherPot(js, brut) : undefined;
    const vide: Suite = { monde: x.monde, evs: [] };
    if (!c.ok && v?.v.id === vise.v && !!v.neg === !!vise.neg) {
      if (v.pot && (c.souci.type === 'ou' || c.souci.type === 'quoi'))
        return {
          issue: 'presque',
          phrase: but.phrase,
          suite: vide,
          ja: c.souci.ja,
          fr: `Le verbe est juste. Il manque le début : ${c.souci.type === 'ou' ? 'où' : 'quoi'} ?`,
        };
      if (!v.pot) return { issue: 'presque', phrase: but.phrase, suite: vide, ja: vise.neg ? 'できない……' : 'できる！', fr: PAS_POT(!!vise.neg) };
    }
  }
  if (!c.ok) return { issue: 'souci', souci: c.souci };
  const p = c.phrase;
  if (x.exige === 'hazu') {
    if (p.genre !== 'hazu') {
      const h = but.phrase.hazu!;
      const visee = 'nom' in h ? h.nom : 'acte' in h ? h.acte.qui : null;
      if (visee && p.actes.some((a) => a.qui === visee))
        return { issue: 'presque', phrase: p, suite: { monde: x.monde, evs: [] }, ja: '本当に？', fr: FORME_DITE.hazu };
      return { issue: 'souci', souci: { type: 'hazu', ja: x.question!, fr: `Réponds à la question, en devinant : ～はず. ${x.indice}` } };
    }
    const bonnes = [x.modele, ...(x.aussi ?? [])].map((s) => comprendre(s)).flatMap((r) => (r.ok && r.phrase.hazu ? [r.phrase.hazu] : []));
    if (bonnes.some((h) => memeIdee(h, p.hazu!))) return { issue: 'gagne', phrase: p, suite: { monde: x.monde, evs: devoiler(x) } };
    return { issue: 'souci', souci: { type: 'hazu', ja: '本当に？', fr: `La forme est bonne, mais regarde encore. ${x.indice}` } };
  }
  // 泳がない au lieu de 泳げない : la même scène, mais il refuserait au lieu de ne pas y arriver.
  const vise = but.phrase.actes[but.phrase.actes.length - 1];
  const dernier = p.actes[p.actes.length - 1];
  if (x.exige === 'pot' && dernier && !dernier.pot && p.genre === but.phrase.genre && memeActe(dernier, vise))
    return {
      issue: 'presque',
      phrase: p,
      suite: { monde: x.monde, evs: [] },
      ja: vise.neg ? 'できない……' : 'できる！',
      fr: PAS_POT(!!vise.neg),
    };
  const suite = jouer(x.monde, p);
  if (suite.souci) return { issue: 'souci', souci: suite.souci, evs: rate(suite) };
  if (empreinte(suite, p) === empreinte(but.suite, but.phrase)) {
    if (x.exige && !enForme(p, x.exige))
      return { issue: 'presque', phrase: p, suite, ja: 'もう一度！', fr: `C’est bien la scène. ${FORME_DITE[x.exige]}` };
    if (x.particules && p.avale)
      return {
        issue: 'presque',
        phrase: p,
        suite,
        ja: `${p.avale.slice(0, -1)}……？`,
        fr: `Le monde a deviné, mais ${p.avale.slice(0, -1)} est arrivé sans sa particule. Laquelle ?`,
      };
    return { issue: 'gagne', phrase: p, suite, note: p.note ?? (p.avale ? `Avec sa particule : ${p.avale}.` : undefined) };
  }
  // Une leçon gardée peut dater d'avant ces autres façons de le dire : on relit le défi d'aujourd'hui.
  const autres = (DEFIS.get(x.id)?.aussi ?? x.aussi ?? []).map((s) => comprendre(s));
  if (autres.some((a) => a.ok && empreinte(jouer(x.monde, a.phrase), a.phrase) === empreinte(suite, p))) return { issue: 'gagne', phrase: p, suite };
  return { issue: 'autre', phrase: p, suite, fr: redire(p) };
}

/** Vrai dès que la phrase en cours suffit : le monde n'attend pas qu'il ait fini de se taire. */
export const atteint = (x: Defi, dit: string, lire?: (s: string) => string) => juger(x, dit, lire).issue === 'gagne';

// ——— Les aides : d'abord les mots, puis le sens, puis la phrase ———

export interface Mot {
  ja: string;
  fr: string;
}
const nu = (s: string) => s.replace(/\[[^\]]*\]/g, '');
export function motsUtiles(x: Defi): Mot[] {
  const r: Mot[] = [];
  const { jetons } = decouper(x.modele);
  for (const j of jetons) {
    if (j.k === 'nom') r.push({ ja: j.nom.ja, fr: j.nom.fr });
    if (j.k === 'verbe') r.push({ ja: nu(j.v.verbe), fr: j.v.il.replace(/ ?\{.\}/g, '') });
    if (j.k === 'adj') {
      const a = ADJECTIFS.find((y) => y.id === j.id)!;
      r.push({ ja: a.ja, fr: a.fr });
    }
  }
  return r.filter((m, i) => r.findIndex((n) => n.ja === m.ja) === i);
}
/** Ce qu'on attend de lui, sans détour : décrire, demander, souhaiter… Le même geste selon la phrase. */
export function consigne(x: Defi): { fais: string; vers: string } {
  const { genre, mode } = rever(x).phrase;
  if (genre === 'hazu') return { fais: 'Devine', vers: 'Ici, tu devines : dis ce qui doit être vrai.' };
  if (genre === 'interdit') return { fais: 'Empêche-le', vers: 'Ici, tu l’empêches de le faire.' };
  if (genre === 'regle') return { fais: 'Pose la règle : si… alors…', vers: 'Ici, tu poses une règle : si ceci arrive, alors cela.' };
  if (mode === 'souhait') return { fais: 'Dis ce que tu aimerais', vers: 'Ici, tu dis ce que tu aimerais qu’il arrive.' };
  if (mode === 'demande') return { fais: 'Demande-le', vers: 'Ici, tu demandes à quelqu’un de le faire.' };
  return { fais: 'Décris ce que tu as vu', vers: 'Ici, tu décris la scène, tu n’as pas à l’aider.' };
}
export const sens = (x: Defi) => redire(rever(x).phrase);

// ——— Les défis sans fin ———

const LU = (id: Id) => NOM.get(id)!.ja;
type Tirage = <T>(xs: readonly T[]) => T;
/** Hasard reproductible : la même graine donne la même série. */
export function tirage(graine: number): Tirage {
  let s = (graine ^ 0x9e3779b9) >>> 0;
  return (xs) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return xs[((t ^ (t >>> 14)) >>> 0) % xs.length];
  };
}

const ETRES: Etre[] = ['neko', 'inu', 'tanuki', 'tori', 'usagi', 'kame'];
const CHOSES: Chose[] = ['sakana', 'ringo', 'onigiri', 'boru', 'kasa'];
const MANGER: Chose[] = ['sakana', 'ringo', 'onigiri'];
const COINS: Lieu[] = ['iwa', 'ki', 'ike-bord', 'ie-devant', 'niwa', 'torii'];

/** Ce que quelqu'un peut faire : forme en て et forme simple. */
interface Fait {
  te: string;
  dit: string;
}
const FAITS: ((t: Tirage) => Fait)[] = [
  () => ({ te: '踊って', dit: '踊る' }),
  () => ({ te: '歌って', dit: '歌う' }),
  () => ({ te: '笑って', dit: '笑う' }),
  () => ({ te: '家に入って', dit: '家に入る' }),
  () => ({ te: '木に登って', dit: '木に登る' }),
  () => ({ te: '池で泳いで', dit: '池で泳ぐ' }),
  () => ({ te: '橋を渡って', dit: '橋を渡る' }),
  () => ({ te: '石の上に座って', dit: '石の上に座る' }),
  () => ({ te: '箱に隠れて', dit: '箱に隠れる' }),
  () => ({ te: '温泉に入って', dit: '温泉に入る' }),
  () => ({ te: '太鼓を叩いて', dit: '太鼓を叩く' }),
  () => ({ te: '本を読んで', dit: '本を読む' }),
  () => ({ te: 'お茶を飲んで', dit: 'お茶を飲む' }),
  (t) => {
    const o = LU(t(MANGER));
    return { te: `${o}を食べて`, dit: `${o}を食べる` };
  },
  (t) => {
    const o = LU(t(CHOSES));
    return { te: `${o}を持ってきて`, dit: `${o}を持ってくる` };
  },
  (t) => {
    const o = LU(t(CHOSES));
    return { te: `箱に${o}を入れて`, dit: `箱に${o}を入れる` };
  },
];
const CIELS = [
  { ba: '雨が降れば', tara: '雨が降ったら' },
  { ba: '雪が降れば', tara: '雪が降ったら' },
  { ba: '夜になれば', tara: '夜になったら' },
  { ba: '朝になれば', tara: '朝になったら' },
  { ba: '風が吹けば', tara: '風が吹いたら' },
  { ba: '雨が止めば', tara: '雨が止んだら' },
  { ba: '花が咲けば', tara: '花が咲いたら' },
  { ba: 'ドアが閉まれば', tara: 'ドアが閉まったら' },
  { ba: '明かりがつけば', tara: '明かりがついたら' },
];

/** Ce que chacun essaie ; le moteur dit s'il y arrive, et la phrase suit. */
const ESSAIS = [
  { v: 'tobu', oui: '飛べる', non: '飛べない' },
  { v: 'oyogu', oui: '泳げる', non: '泳げない' },
  { v: 'noboru', oui: '木に登れる', non: '木に登れない' },
  { v: 'hashiru', oui: '走れる', non: '走れない' },
];

/** Les familles de défis tirés au hasard, et la règle que chacune fait travailler. */
const MOULES: { id: string; regle: string; exige?: Exigence; faire: (t: Tirage) => string }[] = [
  { id: 'hoshii', regle: 'ni', exige: 'souhait', faire: (t) => `${LU(t(ETRES))}に${t(FAITS)(t).te}ほしい` },
  { id: 'ba', regle: 'ba', exige: 'ba', faire: (t) => `${t(CIELS).ba}、${LU(t(ETRES))}が${t(FAITS)(t).dit}` },
  { id: 'tara', regle: 'ni', exige: 'tara', faire: (t) => `${t(CIELS).tara}、${LU(t(ETRES))}に${t(FAITS)(t).te}ほしい` },
  {
    id: 'donner',
    regle: 'ni',
    faire: (t) => {
      const a = t(ETRES);
      return `${LU(a)}が${LU(t(ETRES.filter((e) => e !== a)))}に${LU(t(CHOSES))}をあげる`;
    },
  },
  { id: 'nai', regle: 'nai', exige: 'interdit', faire: (t) => `${LU(t(ETRES))}、${LU(t(MANGER))}を食べないで` },
  {
    id: 'pot',
    regle: 'pot',
    exige: 'pot',
    faire: (t) => {
      const qui = t(ETRES);
      const e = t(ESSAIS);
      return `${LU(qui)}は${saitFaire(qui, e.v) ? e.oui : e.non}`;
    },
  },
  { id: 'suite', regle: 'te', exige: 'suite', faire: (t) => `${LU(t(CHOSES))}を取って、${LU(t(ETRES))}にあげて` },
];
export const MOULE_DE: Record<string, string> = Object.fromEntries(MOULES.map((m) => [m.id, m.regle]));

/** Un monde où la phrase peut se jouer : chacun à un bout du jardin, et tout ce qu'elle nomme présent. */
function planter(modele: string, t: Tirage): Monde {
  const ids = new Set<Id>(['kitsune', t(ETRES)]);
  for (const j of decouper(modele).jetons) if (j.k === 'nom' && (j.nom.genre === 'etre' || j.nom.genre === 'chose')) ids.add(j.nom.id as Id);
  const la: Monde['la'] = {};
  const pris: Lieu[] = [];
  for (const id of ids) {
    const libres = COINS.filter((c) => !pris.includes(c));
    const l = t(libres.length ? libres : COINS);
    pris.push(l);
    la[id] = id === 'tori' ? 'ki-haut' : l;
  }
  return { ...MONDE_VIDE, la };
}

/** Un défi neuf, vérifié par le moteur : la scène se joue vraiment et montre quelque chose. */
export function inventer(graine: number, moule?: string): Defi {
  const t = tirage(graine);
  for (let essai = 0; essai < 60; essai++) {
    const m = MOULES.find((x) => x.id === moule) ?? t(MOULES);
    const modele = m.faire(t);
    const x: Defi = { id: `libre.${m.id}`, modele, monde: planter(modele, t), exige: m.exige, particules: true, regle: m.regle };
    const c = comprendre(modele);
    if (!c.ok || c.phrase.avale) continue;
    const s = jouer(x.monde, c.phrase);
    if (s.souci || s.evs.length < (c.phrase.genre === 'regle' ? 4 : 1)) continue;
    if (c.phrase.genre === 'interdit' && betise(x)?.souci) continue;
    if (juger(x, modele).issue !== 'gagne') continue;
    return x;
  }
  return DEFIS.get('hoshii.1')!;
}

/** La règle de base (kihon.ts) que ce souci désigne à coup sûr. */
export function regleDuSouci(s: Souci): string | undefined {
  if (s.type === 'forme') return /ば$/.test(s.juste ?? '') ? 'ba' : s.pot ? 'pot' : /ない|ないで$/.test(s.juste ?? '') ? 'nai' : 'te';
  if (s.type === 'ga-souhait') return 'ni';
  if (s.type === 'particule') return 'nide';
  if (s.type === 'hazu' && s.juste) return /のはず$/.test(s.juste) ? 'no' : /なはず$/.test(s.juste) ? 'na' : 'neutre';
  return undefined;
}
/** Un mot mal entendu ou une phrase coupée n'est pas une faute de japonais. */
export const vraieFaute = (s: Souci) => ['forme', 'ga-souhait', 'particule', 'paire', 'iru-aru'].includes(s.type) || (s.type === 'hazu' && !!s.juste);

// ——— Où il en est ———

export const cleJardin = (id: string) => `jardin:${id}`;
export const defiReussi = (cartes: Record<string, EtatCarte>, id: string) => !!cartes[cleJardin(id)]?.nets?.length;
export const faitsDe = (cartes: Record<string, EtatCarte>, c: Chapitre) => c.defis.filter((x) => defiReussi(cartes, x.id)).length;
/** Un chapitre s'ouvre quand le précédent est presque fini : une scène qui résiste ne bloque pas la suite. */
export const chapitreOuvert = (cartes: Record<string, EtatCarte>, i: number) =>
  i === 0 || faitsDe(cartes, CHAPITRES[i - 1]) >= CHAPITRES[i - 1].defis.length - 2;
export const chapitreEnCours = (cartes: Record<string, EtatCarte>): number => {
  const i = CHAPITRES.findIndex((c, n) => chapitreOuvert(cartes, n) && faitsDe(cartes, c) < c.defis.length);
  return i < 0 ? CHAPITRES.length - 1 : i;
};
export const chapitreFini = (cartes: Record<string, EtatCarte>, id: string) => {
  const c = CHAPITRES.find((x) => x.id === id);
  return !!c && faitsDe(cartes, c) === c.defis.length;
};
/** Son jardin tel qu'il a poussé. */
export const jardinPousse = (cartes: Record<string, EtatCarte>) => poussesDe((id) => chapitreFini(cartes, id));
export const jardinFini = (cartes: Record<string, EtatCarte>) => CHAPITRES.every((c) => faitsDe(cartes, c) === c.defis.length);

export const TAILLE_JARDIN = 5;
/** Les règles qui lui échappent en ce moment, d'après ses fautes, pour choisir quoi inventer. */
const moulesVises = (d: Pick<Donnees, 'fautes'>, maintenant: Date): string[] => {
  const recentes = d.fautes.filter((f) => maintenant.getTime() - new Date(f.le).getTime() < 21 * 86400_000 && f.ex.startsWith('jardin:'));
  const parRegle = new Map<string, number>();
  for (const f of recentes) if (f.categorie) parRegle.set(f.categorie, (parRegle.get(f.categorie) ?? 0) + 1);
  const forts = [...parRegle].sort((a, b) => b[1] - a[1]).map(([r]) => r);
  return ['ba', 'hoshii', 'pot', ...MOULES.map((m) => m.id)].sort((a, b) => rang(forts, a) - rang(forts, b));
};
const rang = (forts: string[], m: string) => {
  const i = forts.indexOf(MOULE_DE[m]);
  return i < 0 ? 99 : i;
};

/**
 * La série du jour : la suite de l'histoire d'abord, puis une scène ratée récemment, puis des
 * scènes neuves sur ce qui lui résiste. `tour` change la série quand il en redemande.
 */
export function serieJardin(d: Pick<Donnees, 'cartes' | 'fautes'>, maintenant: Date, tour = 0, taille = TAILLE_JARDIN): Defi[] {
  const { cartes } = d;
  const serie: Defi[] = [];
  const mettre = (x: Defi) => serie.length < taille && !serie.some((y) => y.modele === x.modele) && serie.push(x);
  if (!jardinFini(cartes)) {
    const i = chapitreEnCours(cartes);
    for (const x of CHAPITRES[i].defis) if (!defiReussi(cartes, x.id)) mettre(x);
    if (chapitreOuvert(cartes, i + 1) && CHAPITRES[i + 1]) for (const x of CHAPITRES[i + 1].defis) if (!defiReussi(cartes, x.id)) mettre(x);
  }
  const rates = [...DEFIS.values()].filter((x) => cartes[cleJardin(x.id)]?.dernier === 'faux');
  for (const x of rates.slice(0, 2)) mettre(x);
  const graine = Math.round(new Date(`${cleJour(maintenant)}T12:00:00Z`).getTime() / 86400_000) * 31 + tour * 7919;
  const vises = moulesVises(d, maintenant);
  for (let k = 0; serie.length < taille && k < 40; k++) mettre(inventer(graine + k * 101, vises[k % vises.length]));
  return serie;
}

export interface ResultatDefi {
  id: string;
  /** Réussi sans voir la phrase. */
  juste: boolean;
  essais: number;
  /** Ce qu'il a dit quand ça n'a pas marché, la première fois. */
  dit?: string;
  modele: string;
  regle?: string;
  pourquoi?: string;
  /** Son premier essai, même quand ce n'est pas une faute de langue : pour le bilan seulement. */
  essai?: { dit: string; fr: string };
}

export function noterJardin(cartes: Record<string, EtatCarte>, rs: ResultatDefi[], maintenant: Date): Record<string, EtatCarte> {
  const res: Record<string, EtatCarte> = {};
  const jour = cleJour(maintenant);
  for (const r of rs) {
    const k = cleJardin(r.id);
    const avant = res[k] ?? cartes[k];
    const nets = r.juste ? [...new Set([...(avant?.nets ?? []), jour])].sort() : avant?.nets;
    res[k] = {
      ...avant,
      fsrs: { ...(avant?.fsrs ?? {}), last_review: maintenant.toISOString(), reps: (avant?.fsrs?.reps ?? 0) + 1 } as EtatCarte['fsrs'],
      dernier: r.juste ? 'juste' : 'faux',
      ...(nets?.length ? { nets } : {}),
    };
  }
  return res;
}

/** Les phrases de travers, rangées avec ses autres fautes. */
export const fautesJardin = (rs: ResultatDefi[], maintenant: Date): Faute[] =>
  rs
    .filter((r) => r.dit)
    .map((r) => ({
      ex: cleJardin(r.id),
      le: maintenant.toISOString(),
      donne: r.dit!,
      correction: r.modele,
      ...(r.pourquoi ? { explication: r.pourquoi } : {}),
      ...(r.regle ? { categorie: r.regle } : {}),
    }));

/** Le jardin libre : tout le monde est là, tout ce qu'il dit arrive. */
export const MONDE_LIBRE: Monde = {
  ...MONDE_VIDE,
  la: {
    kitsune: 'niwa',
    neko: 'iwa',
    inu: 'ie-devant',
    tanuki: 'ki',
    tori: 'ki-haut',
    sakana: 'ike-bord',
    ringo: 'ki',
    boru: 'niwa',
    kasa: 'ie-devant',
    onigiri: 'hashi',
    taiko: 'torii',
    hon: 'ie-devant',
  },
  // Eux attendent derrière le portique : il suffit de les appeler.
  loin: ['usagi', 'kame'],
};
