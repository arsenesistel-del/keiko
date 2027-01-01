// 箱庭 Comprendre sa phrase, mot pour mot. Pas d'IA : on découpe, on regarde quelle particule
// porte chaque nom, et on en tire une action. Quand il manque quelque chose, le monde le demande
// (誰に？ 何を？ どこに？) : c'est à lui de le trouver, on ne donne pas la correction.

import { normaliser } from '../kana';
import { bases, expliquer, FORME, sansLecture } from '../katsuyo';
import {
  ADJECTIFS,
  longueurMax,
  NOM,
  placeDe,
  TABLE,
  VERBE_MONDE,
  type FormeSi,
  type Id,
  type Jeton,
  type Lieu,
  type LieuNom,
  type Mode,
  type Nom,
  type Relation,
  type VerbeDit,
  type VerbeMonde,
} from './lexique';

/** Une action comprise : qui fait quoi, à qui, où. */
export interface Acte {
  v: string;
  qui?: Id;
  quoi?: Id;
  a?: Id;
  ou?: Lieu;
  neg?: boolean;
  duree?: boolean;
  /** Le potentiel : 泳げる, 泳げない. Le monde essaie pour de vrai. */
  pot?: boolean;
}

/** Ce qu'il devine : 犬がいるはず, 静かなはず. */
export type Supposition = { nom: Id } | { adj: string } | { acte: Acte };

export type TypeSouci =
  'vide' | 'inconnu' | 'forme' | 'verbe' | 'qui' | 'quoi' | 'aqui' | 'ou' | 'ga-souhait' | 'particule' | 'paire' | 'iru-aru' | 'hazu' | 'absurde';

/** Pourquoi le monde n'a pas pu obéir. */
export interface Souci {
  type: TypeSouci;
  /** Ce que le monde demande, en japonais. */
  ja: string;
  /** L'indice, en français, sans donner la phrase. */
  fr: string;
  /** La forme ratée était un potentiel. */
  pot?: boolean;
  /** La bonne forme du mot en cause, montrée au deuxième essai. */
  juste?: string;
}

export interface Phrase {
  genre: 'acte' | 'regle' | 'hazu' | 'interdit';
  actes: Acte[];
  mode: Mode;
  si?: FormeSi;
  cond?: Acte;
  hazu?: Supposition;
  /** Plusieurs actions enchaînées en て. */
  suite?: boolean;
  /** Un nom est arrivé sans sa particule. */
  avale?: string;
  /** Compris, mais un Japonais le dirait autrement. */
  note?: string;
}
export type Compris = { ok: true; phrase: Phrase } | { ok: false; souci: Souci };

// ——— Découper ———

const COUT_INCONNU = 6;
/** Ce qu'il en coûte de mettre deux morceaux côte à côte : sert à départager les homophones. */
function voisins(a: Jeton | null, b: Jeton): number {
  if (b.k === 'part')
    return !a
      ? 3
      : a.k === 'nom' || a.k === 'rel'
        ? 0
        : (a.k === 'verbe' && (b.p === 'と' || b.p === 'なら' || b.p === 'の')) || a.k === 'adj'
          ? 0.5
          : 2.5;
  if (b.k === 'rel') return a?.k === 'part' && a.p === 'の' ? 0 : 3;
  if (b.k === 'nom') return !a || a.k === 'part' || a.k === 'verbe' || a.k === 'mot' || a.k === 'fin' ? 0 : a.k === 'nom' ? 1.5 : 1;
  if (b.k === 'fin') return !a ? 4 : a.k === 'nom' ? 1.5 : 0;
  if (b.k === 'na') return a?.k === 'adj' || a?.k === 'nom' ? 0 : 3;
  if (b.k === 'faute') return 1.2;
  return 0;
}

interface Chemin {
  cout: number;
  jetons: Jeton[];
  /** Ce que chaque morceau couvre dans la phrase. */
  bouts: string[];
}

/** Le meilleur découpage de la phrase, et ce qu'il coûte. */
export function decouper(texte: string): Chemin {
  const s = normaliser(texte);
  const max = longueurMax();
  // Un meilleur chemin par position et par nature du dernier morceau.
  const pos: Map<string, Chemin>[] = Array.from({ length: s.length + 1 }, () => new Map());
  pos[0].set('', { cout: 0, jetons: [], bouts: [] });
  const garder = (i: number, c: Chemin) => {
    const d = c.jetons[c.jetons.length - 1];
    const cle = d ? d.k + (d.k === 'part' ? d.p : '') : '';
    const deja = pos[i].get(cle);
    if (!deja || c.cout < deja.cout) pos[i].set(cle, c);
  };
  for (let i = 0; i < s.length; i++) {
    for (const c of pos[i].values()) {
      const dernier = c.jetons[c.jetons.length - 1] ?? null;
      for (let l = 1; l <= Math.min(max, s.length - i); l++)
        for (const j of TABLE.get(s.slice(i, i + l)) ?? [])
          garder(i + l, { cout: c.cout + 1 + voisins(dernier, j), jetons: [...c.jetons, j], bouts: [...c.bouts, s.slice(i, i + l)] });
      if (dernier?.k === 'inconnu')
        garder(i + 1, {
          cout: c.cout + 2,
          jetons: [...c.jetons.slice(0, -1), { k: 'inconnu', texte: dernier.texte + s[i] }],
          bouts: [...c.bouts.slice(0, -1), dernier.texte + s[i]],
        });
      else garder(i + 1, { cout: c.cout + COUT_INCONNU, jetons: [...c.jetons, { k: 'inconnu', texte: s[i] }], bouts: [...c.bouts, s[i]] });
    }
  }
  return [...pos[s.length].values()].reduce((a, b) => (b.cout < a.cout ? b : a), { cout: Infinity, jetons: [], bouts: [] });
}

/** 暗くなる, 明るくなる : même chose que la nuit et le matin qui viennent. */
const PAREIL: [RegExp, string][] = [
  [/(?:外が|庭が|空が|そとが|にわが)?(?:暗く|くらく)な/g, '夜にな'],
  [/(?:外が|庭が|空が|そとが|にわが)?(?:明るく|あかるく)な/g, '朝にな'],
  [/(?:外が|庭が|もっと)?明るければ/g, '朝になれば'],
  [/(?:外が|庭が)?暗ければ/g, '夜になれば'],
  [/(?:持|も)って(?:、|。|\s)+(?=[来行きい])/g, '持って'],
  [/の(?:後|うしろ|後ろ|あと)(?=に)/g, 'の下'],
];

// ——— Une proposition : des noms, chacun avec sa particule, puis un verbe ———

interface Groupe {
  nom: Nom;
  rel?: Relation;
  p?: string;
}
const enId = (g: Groupe): Id | null => (g.nom.genre === 'lieu' ? null : (g.nom.id as Id));
const enLieu = (g: Groupe): Lieu | null => (g.nom.genre === 'lieu' ? placeDe(g.nom.id as LieuNom, g.rel) : null);
/** La boîte et la maison s'ouvrent aussi : on parle alors de leur couvercle, de leur porte. */
const enObjet = (g: Groupe): Id | null => (g.nom.id === 'l-hako' ? 'hakofuta' : g.nom.id === 'l-ie' ? 'doa' : enId(g));

const nu = (x: VerbeMonde) => sansLecture(x.verbe);
const te = (x: VerbeMonde) => (x.id === 'mottekuru' ? '持って来て' : sansLecture(bases(x.id === 'motteiku' ? { ...x, id: 'iku' } : x).te));
const nom = (g: Groupe) => g.nom.ja;

const souci = (type: TypeSouci, ja: string, fr: string, juste?: string): Souci => ({ type, ja, fr, ...(juste ? { juste } : {}) });

const DEDANS = new Set(['yomu', 'nomu', 'tataku', 'naku', 'oyogu', 'aruku', 'odoru', 'utau', 'asobu', 'warau', 'matsu', 'hashiru', 'taberu', 'tobu']);
const ouvrant = new Set(['akeru', 'shimeru']);

interface Contexte {
  /** Sujet, objet et personne déjà nommés plus tôt dans la phrase. */
  qui?: Id;
  quoi?: Id;
  autre?: Id;
  /** Dans une supposition, ce qui manque est évident : 猫が食べたはず. */
  libre?: boolean;
}
interface Resolu {
  acte: Acte;
  avale?: string;
  note?: string;
}

/** Même écriture, deux verbes : 家に入れない (はいれない) et 箱に入れない (いれない), 降ります (ふります, おります). */
function trancher(gs: Groupe[], d: VerbeDit, ctx: Contexte): VerbeDit {
  const est = (p: string, genre: Nom['genre']) => gs.some((g) => g.p === p && g.nom.genre === genre);
  if (
    d.v.id === 'ireru' &&
    !d.pot &&
    (d.mode === 'dit' || d.mode === 'si') &&
    !d.duree &&
    !gs.some((g) => g.p === 'を' || g.nom.genre === 'chose') &&
    !ctx.quoi
  )
    return { ...d, v: VERBE_MONDE.get('hairu')!, pot: true };
  if (
    d.v.id === 'furu' &&
    !gs.some((g) => g.nom.genre === 'nature') &&
    (est('が', 'etre') || est('は', 'etre') || est('に', 'etre') || est('を', 'lieu') || est('から', 'lieu') || !gs.length)
  )
    return { ...d, v: VERBE_MONDE.get('oriru')! };
  // よんで en kana : on lit un livre, on appelle quelqu'un.
  if (d.v.id === 'yobu' && gs.some((g) => g.nom.id === 'hon')) return { ...d, v: VERBE_MONDE.get('yomu')! };
  if (d.v.id === 'yomu' && est('を', 'etre')) return { ...d, v: VERBE_MONDE.get('yobu')! };
  // 花火を上げる : la même main que pour donner, mais vers le ciel.
  if (d.v.id === 'ageru' && gs.some((g) => g.nom.id === 'hanabi')) return { ...d, v: VERBE_MONDE.get('uchiageru')! };
  // お茶を入れる : on le prépare.
  if (d.v.id === 'ireru' && gs.some((g) => g.nom.id === 'ocha') && !gs.some((g) => g.nom.genre === 'lieu'))
    return { ...d, v: VERBE_MONDE.get('tsukuru')! };
  return d;
}

/** Dans une liste de morceaux, 家に入れない est bien 入る au potentiel. */
export function trancherPot(jetons: Jeton[], d: VerbeDit): VerbeDit {
  const avant = jetons.slice(0, jetons.indexOf(d));
  const chose =
    avant.some((j, i) => j.k === 'part' && j.p === 'を' && avant[i - 1]?.k === 'nom') || avant.some((j) => j.k === 'nom' && j.nom.genre === 'chose');
  if (d.v.id === 'ireru' && !d.pot && d.mode === 'dit' && !d.duree && !chose) return { ...d, v: VERBE_MONDE.get('hairu')!, pot: true };
  return d;
}

/** Ce qu'on peut faire à quoi : on ne boit pas un livre. */
const CONVIENT: Record<string, Id[]> = {
  akeru: ['doa', 'hakofuta', 'kasa'],
  shimeru: ['doa', 'hakofuta', 'kasa'],
  tsukeru: ['akari'],
  kesu: ['akari'],
  sasu: ['kasa'],
  nomu: ['ocha'],
  yomu: ['hon'],
  tataku: ['taiko'],
  tsukuru: ['yukidaruma', 'onigiri', 'ocha'],
  uchiageru: ['hanabi'],
};

function resoudre(gs: Groupe[], brut: VerbeDit, ctx: Contexte): Resolu | Souci {
  const d = trancher(gs, brut, ctx);
  const { v } = d;
  let avale: string | undefined;
  let note: string | undefined;
  let sujet: Groupe | undefined;
  let topique: Groupe | undefined;
  let objet: Groupe | undefined;
  const vers: Groupe[] = [];
  const la: Groupe[] = [];
  const nus: Groupe[] = [];
  let source: Groupe | undefined;
  for (const g of gs) {
    // 本が読める : avec le potentiel, が marque aussi ce qu'on arrive à faire.
    const visee = d.pot && g.p === 'が' && !objet && (v.id === 'miru' || sujet || topique?.nom.genre === 'etre' || g.nom.genre !== 'etre');
    if (visee && (v.o || (v.p && g.nom.genre === 'lieu'))) objet = g;
    else if (g.p === 'が' || g.p === 'も') sujet = g;
    else if (g.p === 'は') topique = g;
    else if (g.p === 'を') objet = g;
    else if (g.p === 'に' || g.p === 'へ' || g.p === 'まで') vers.push(g);
    else if (g.p === 'で') la.push(g);
    else if (g.p === 'から') source = g;
    // 夜だから… : dit quand, rien de plus.
    else if ((g.nom.id === 'yoru' || g.nom.id === 'asa') && gs.length > 1 && !v.seul) continue;
    else nus.push(g);
  }
  // 夜は本が読めない : la nuit dit quand, pas qui.
  if (topique && gs.length > 1 && (topique.nom.id === 'yoru' || topique.nom.id === 'asa') && !v.seul) topique = undefined;
  if (topique) {
    // 魚は食べないで : は peut mettre l'objet en avant.
    if (v.o && !objet && topique.nom.genre !== 'etre' && !(v.seul && enObjet(topique))) objet = topique;
    else if (!sujet) sujet = topique;
  }

  // 月が出る, 虹が出た : le ciel aussi peut sortir.
  if (v.ciel) {
    const c = [sujet, ...nus].find((g) => g && v.ciel!.includes(g.nom.id as never));
    if (c) return { acte: { v: v.id, qui: c.nom.id as Id, ...(d.neg ? { neg: true } : {}) }, avale: c.p ? undefined : `${nom(c)}が` };
  }

  // ——— Ce qui arrive tout seul : la pluie tombe, la porte s'ouvre ———
  if (v.seul) {
    if (v.id === 'naru' && !gs.some((g) => g.nom.id === 'kaminari')) {
      const quoi = vers.find((g) => g.nom.id === 'yoru' || g.nom.id === 'asa') ?? null;
      if (quoi) return { acte: { v: v.id, qui: quoi.nom.id as Id } };
      const mal = [sujet, objet, ...nus].find((g) => g && (g.nom.id === 'yoru' || g.nom.id === 'asa'));
      return mal
        ? souci('particule', `${nom(mal)}…？`, 'なる dit ce que ça devient : quelle particule marque le résultat ?', `${nom(mal)}に`)
        : souci('quoi', '何になる？', 'Il manque ce que ça devient : la nuit, le matin ?');
    }
    // 雨に止んでほしい : au souhait, la pluie aussi peut prendre に.
    const s = sujet ?? (d.mode === 'souhait' ? vers.find((g) => g.nom.genre === 'nature') : undefined) ?? nus[0];
    if (objet) {
      const agir = v.paire && VERBE_MONDE.get(v.paire);
      return souci(
        'paire',
        `${nom(objet)}を…？`,
        agir
          ? `${nu(v)}, c’est ce que la chose fait toute seule. Ici quelqu’un agit dessus (を) : quel est l’autre verbe ?`
          : `${nu(v)} se passe tout seul : ce qui tombe ou souffle prend が, pas を.`,
        agir ? `${nom(objet)}を${te(agir)}` : `${nom(objet)}が`,
      );
    }
    if (!s) return souci('qui', '何が？', `Qu’est-ce qui ${v.il} ? Il manque le sujet, avec が.`);
    const id = enObjet(s);
    if (!id || !v.seul.includes(id as never)) return souci('absurde', `${nom(s)}が？？`, `${s.nom.fr} ${v.il} ? Le monde ne voit pas comment.`);
    if (!s.p) avale = `${nom(s)}が`;
    return { acte: { v: v.id, qui: id, ...(d.neg ? { neg: true } : {}) }, avale };
  }

  // ——— Les noms sans particule : on devine, mais on le retient ———
  for (const g of nus) {
    if (g.nom.genre === 'etre' && !sujet && !(v.id === 'okosu' || v.id === 'yobu')) {
      sujet = g;
      // 猫、来て : on l'appelle, c'est normal sans particule.
      if (d.mode !== 'demande' && d.mode !== 'te' && d.mode !== 'interdit') avale = `${nom(g)}${d.mode === 'souhait' ? 'に' : 'が'}`;
    } else if (g.nom.genre === 'lieu' && (v.d || v.p) && !vers.length && !objet) {
      (v.id === 'wataru' ? (objet = g) : vers.push(g), (avale = `${nom(g)}${v.id === 'wataru' ? 'を' : 'に'}`));
    } else if (v.o && !objet) {
      objet = g;
      avale = `${nom(g)}を`;
    } else if (!sujet && g.nom.genre !== 'lieu') {
      sujet = g;
      avale = `${nom(g)}が`;
    }
  }

  // ——— ～てほしい : la personne prend に ———
  const souhait = d.mode === 'souhait' || d.mode === 'interdit';
  if (d.mode === 'souhait' && sujet && sujet.p === 'が' && sujet.nom.genre !== 'nature')
    return souci(
      'ga-souhait',
      '誰に？',
      `Avec ～てほしい, celui dont tu attends quelque chose ne prend pas が. Quelle particule ?`,
      `${nom(sujet)}に`,
    );
  if (souhait && !sujet) {
    const i = vers.findIndex((g) => g.nom.genre === 'etre');
    const animes = vers.filter((g) => g.nom.genre === 'etre').length;
    if (i >= 0 && (!v.a || animes > 1)) [sujet] = vers.splice(i, 1);
  }

  const acte: Acte = { v: v.id };
  if (d.neg) acte.neg = true;
  if (d.duree) acte.duree = true;
  if (d.pot) acte.pot = true;
  if (d.court) note = 'Compris : à l’oral, tout le monde le dit. À l’écrit, le ら revient : ～られる.';

  // ——— Le sujet ———
  if (sujet) {
    const id = enId(sujet);
    if (!id)
      return souci('absurde', `${nom(sujet)}が？？`, `Tu dis que ${sujet.nom.fr} ${v.il.replace(/ ?\{.\}/g, '')}. Un lieu ne fait rien tout seul.`);
    if (sujet.nom.genre === 'nature') {
      const seul = v.paire && VERBE_MONDE.get(v.paire);
      if (seul && seul.seul?.includes(id as never))
        return souci(
          'paire',
          `${nom(sujet)}が、何を？`,
          `${nu(v)}, c’est ce que fait quelqu’un. ${nom(sujet)}が, tout seul : quel est l’autre verbe ?`,
          `${nom(sujet)}が${nu(seul)}`,
        );
      return souci('absurde', `${nom(sujet)}が？？`, `Tu dis que ${sujet.nom.fr} ${v.il.replace(/ ?\{.\}/g, '')}. Le monde ne voit pas comment.`);
    }
    acte.qui = id;
  } else if (ctx.qui) acte.qui = ctx.qui;
  else if (!ctx.libre) acte.qui = 'kitsune';

  if ((v.id === 'iru' || v.id === 'aru') && acte.qui) {
    const vivant = NOM.get(acte.qui)?.genre === 'etre';
    if (vivant !== (v.id === 'iru'))
      return souci(
        'iru-aru',
        `${NOM.get(acte.qui)?.ja}が…？`,
        vivant ? 'ある, c’est pour les choses. Et pour un être vivant ?' : 'いる, c’est pour les êtres vivants. Et pour une chose ?',
        vivant ? 'いる' : 'ある',
      );
  }

  // ——— L'objet ———
  if (v.o) {
    if (!objet) {
      const mal = vers.find((g) => g.nom.genre === 'chose');
      if (mal && !v.a)
        return souci(
          'particule',
          `${nom(mal)}に？`,
          `Ce que l’on ${v.il.replace(/ ?\{.\}/g, '')} ne prend pas に. Quelle particule ?`,
          `${nom(mal)}を`,
        );
      if (ctx.quoi && ctx.quoi !== acte.qui) acte.quoi = ctx.quoi;
      else if (!ctx.libre)
        return souci(
          'quoi',
          '何を？',
          `${NOM.get(acte.qui!)?.fr} attend : quoi ? L’objet se marque avec を.`.replace(/^./, (c) => c.toUpperCase()),
        );
    } else {
      const id = ouvrant.has(v.id) || objet.nom.genre !== 'lieu' ? enObjet(objet) : null;
      const convient = CONVIENT[v.id];
      const sorte = id && NOM.get(id)?.genre;
      const bon = !id
        ? false
        : convient
          ? convient.includes(id)
          : v.id === 'miru'
            ? true
            : v.id === 'okosu' || v.id === 'yobu'
              ? sorte === 'etre'
              : (sorte !== 'nature' || (id === 'hana' && v.id !== 'taberu')) && !(v.id === 'taberu' && id === 'ocha');
      if (!bon)
        return souci(
          'absurde',
          `${nom(objet)}を？？`,
          v.id === 'taberu' && id === 'ocha'
            ? 'Le thé ne se mange pas : quel est le verbe pour boire ?'
            : `${v.il.replace('{o}', objet.nom.fr).replace(/ ?\{.\}/g, '')} : le monde ne voit pas comment.`.replace(/^./, (c) => c.toUpperCase()),
        );
      acte.quoi = id!;
      if (id === 'kasa' && v.id === 'akeru') {
        acte.v = 'sasu';
        note = 'Un parapluie, on le 差す : 傘を差す.';
      }
    }
  } else if (objet) {
    const l = enLieu(objet);
    if (v.p && l) {
      vers.push(objet);
    } else if (v.s && l) source = objet;
    else if (v.id === 'matsu' || ((v.id === 'hashiru' || v.id === 'tobu') && l)) {
      if (l) la.push(objet);
    } else {
      const agir = v.paire && VERBE_MONDE.get(v.paire);
      if (agir && !l)
        return souci(
          'paire',
          `${nom(objet)}を…？`,
          `${nu(v)}, on le fait soi-même. Le faire à quelqu’un ou à quelque chose (を), c’est l’autre verbe : lequel ?`,
          `${nom(objet)}を${te(agir)}`,
        );
      return souci(
        'particule',
        `${nom(objet)}を？`,
        v.d ? `Avec ${nu(v)}, on dit où l’on arrive. Quelle particule ?` : `${nu(v)} ne se fait pas « à » quelque chose : を n’a rien à marquer.`,
        v.d ? `${nom(objet)}に` : undefined,
      );
    }
  }

  // ——— À qui ———
  if (v.id === 'bakeru') {
    const g = vers.find((x) => x.nom.genre !== 'lieu');
    if (g) acte.a = enId(g)!;
    else if (!ctx.libre) return souci('aqui', '何に？', 'En quoi ? Ce qu’on devient se marque avec に.');
    if (acte.a === acte.qui) return souci('absurde', '？？', 'Se changer en soi-même, c’est déjà fait.');
  } else if (v.a) {
    const i = vers.findIndex((g) => g.nom.genre !== 'lieu');
    if (i >= 0) acte.a = enId(vers.splice(i, 1)[0])!;
    else if (ctx.autre && ctx.autre !== acte.qui) acte.a = ctx.autre;
    else if (!ctx.libre)
      return souci(
        'aqui',
        '誰に？',
        `${NOM.get(acte.qui!)?.fr} tient ${NOM.get(acte.quoi!)?.fr} et te regarde : à qui le donner ?`.replace(/^./, (c) => c.toUpperCase()),
      );
    if (acte.a && acte.a === acte.quoi) return souci('absurde', '？？', 'On ne donne pas une chose à elle-même.');
  }

  // ——— Où ———
  const but = vers.find((g) => enLieu(g));
  if (v.id === 'wataru') {
    const g = but ?? la[0];
    if (!g) acte.ou = 'hashi';
    else if (g !== objet && g.p && g.p !== 'を')
      return souci('particule', `${nom(g)}${g.p}？`, 'On traverse le pont de bout en bout : la particule du chemin, c’est laquelle ?', `${nom(g)}を`);
    else acte.ou = 'hashi';
  } else if (v.id === 'deru' || v.id === 'dasu' || v.id === 'oriru') {
    if (!source && but && (enLieu(but) === 'ie' || enLieu(but) === 'hako') && v.id === 'deru')
      return souci(
        'particule',
        `${nom(but)}に？`,
        `Avec に, on arrive ${but.nom.fr === 'la maison' ? 'à la maison' : 'dans la boîte'}. Pour en sortir, quelle particule ?`,
        `${nom(but)}を`,
      );
    // 木から降りる dit d'où ; 木に降りる n'arriverait nulle part.
    if (but && !(v.id === 'oriru' && ['ki-haut', 'toit'].includes(enLieu(but)!))) acte.ou = enLieu(but)!;
  } else if (v.id === 'kaeru') acte.ou = 'ie';
  else if (v.id === 'oyogu') {
    if (but && !la.length)
      return souci('particule', `${nom(but)}に？`, 'L’endroit où l’on nage, où l’action se passe : quelle particule ?', `${nom(but)}で`);
    acte.ou = 'ike';
  } else if (DEDANS.has(v.id)) {
    if (but && !la.length && v.id !== 'tobu')
      return souci('particule', `${nom(but)}に？`, `L’endroit où l’action se passe ne prend pas に. Quelle particule ?`, `${nom(but)}で`);
    const g = la.find((x) => enLieu(x)) ?? but;
    if (g) acte.ou = enLieu(g)!;
  } else if (v.d) {
    const mauvais = la.find((x) => enLieu(x));
    if (!but && mauvais && v.id !== 'neru')
      return souci(
        'particule',
        `${nom(mauvais)}で？`,
        `で dit où l’action se passe. Avec ${nu(v)}, on arrive quelque part et on y reste : quelle particule ?`,
        `${nom(mauvais)}に`,
      );
    const g = but ?? mauvais;
    if (g) {
      acte.ou = enLieu(g)!;
      // Monter sur la boîte, grimper à l'arbre : « dessus », même sans 上.
      if ((v.id === 'noru' || v.id === 'suwaru') && acte.ou === 'hako' && !g.rel) acte.ou = 'hako-haut';
      if ((v.id === 'noboru' || v.id === 'noru') && acte.ou === 'ki') acte.ou = 'ki-haut';
      if ((v.id === 'noboru' || v.id === 'noru') && acte.ou === 'ie') acte.ou = 'toit';
    } else if (v.id === 'mottekuru' || v.id === 'motteiku' || v.id === 'nageru') {
      const etre = vers.find((x) => x.nom.genre === 'etre');
      if (etre) acte.a = enId(etre)!;
    } else if (v.d === 'requis' && !ctx.libre) {
      const etre = vers.find((x) => x.nom.genre !== 'lieu');
      if (etre) return souci('ou', 'どこに？', `Pas à quelqu’un : à un endroit. Où ?`);
      return souci(
        'ou',
        'どこに？',
        `${NOM.get(acte.qui!)?.fr} attend : à quel endroit ?`.replace(/^./, (c) => c.toUpperCase()),
      );
    }
  }
  if (acte.quoi && acte.quoi === acte.qui) return souci('absurde', '？？', 'Le même des deux côtés ? Le monde s’y perd.');
  return { acte, avale, note };
}

// ——— La phrase entière ———

function deviner(jetons: Jeton[]): Compris {
  const i = jetons.findIndex((j) => j.k === 'hazu');
  const avant = jetons.slice(0, i).filter((j) => j.k !== 'mot');
  const lien = avant[avant.length - 1];
  const mot = lien?.k === 'part' || lien?.k === 'na' ? avant[avant.length - 2] : lien;
  const no = lien?.k === 'part' && lien.p === 'の';
  const na = lien?.k === 'na';
  const ko = (fr: string, ja: string, juste: string): Compris => ({ ok: false, souci: souci('hazu', ja, fr, juste) });
  const oui = (hazu: Supposition): Compris => ({ ok: true, phrase: { genre: 'hazu', mode: 'dit', actes: [], hazu } });
  if (mot?.k === 'nom') {
    if (na) return ko(`${mot.nom.ja} est un nom. Devant はず, un nom ne prend pas な.`, `${mot.nom.ja}…はず？`, `${mot.nom.ja}のはず`);
    if (!no) return ko(`${mot.nom.ja} est un nom : il manque quelque chose entre lui et はず.`, `${mot.nom.ja}…はず？`, `${mot.nom.ja}のはず`);
    const id = enId({ nom: mot.nom });
    return id ? oui({ nom: id }) : { ok: false, souci: souci('absurde', '？？', 'Devine plutôt qui ou quoi.') };
  }
  if (mot?.k === 'adj') {
    const a = ADJECTIFS.find((x) => x.id === mot.id)!;
    if (a.genre === 'na' && no) return ko(`${a.ja} est un adjectif en な. Devant はず, garde son な.`, `${a.ja}…はず？`, `${a.ja}なはず`);
    if (a.genre === 'na' && !na) return ko(`${a.ja} est un adjectif en な : il manque son petit mot devant はず.`, `${a.ja}…はず？`, `${a.ja}なはず`);
    if (a.genre === 'i' && (no || na)) return ko(`${a.ja} finit en い : il se colle directement à はず.`, `${a.ja}…はず？`, `${a.ja}はず`);
    return oui({ adj: a.id });
  }
  if (mot?.k === 'verbe') {
    if (no || na) return ko('Un verbe se colle directement à はず, sans rien entre les deux.', '…はず？', 'はず');
    if (!mot.neutre) return ko('Devant はず, le verbe reste à la forme simple (いる, 食べた), pas en ます.', '…はず？', `${nu(mot.v)}はず`);
    const r = propositions(jetons.slice(0, i), true);
    if (!r.ok) return r;
    return oui({ acte: r.phrase.actes[r.phrase.actes.length - 1] });
  }
  return { ok: false, souci: souci('hazu', '…はず？', 'Qu’est-ce que tu devines ? Dis-le juste avant はず.') };
}

const estSouci = (x: Resolu | Souci): x is Souci => 'type' in x;

function propositions(jetons: Jeton[], libre = false): Compris {
  const props: { gs: Groupe[]; d: VerbeDit; si?: FormeSi }[] = [];
  let gs: Groupe[] = [];
  let no = false;
  for (let i = 0; i < jetons.length; i++) {
    const j = jetons[i];
    const dernier = gs[gs.length - 1];
    if (j.k === 'nom') {
      if (no && dernier && j.nom.id === 'l-dedans') dernier.rel = 'dans';
      else if (no && dernier) gs[gs.length - 1] = { nom: j.nom };
      else gs.push({ nom: j.nom });
      no = false;
    } else if (j.k === 'rel') {
      if (no && dernier) dernier.rel = j.rel;
      no = false;
    } else if (j.k === 'part') {
      const d = props[props.length - 1];
      // ドアが閉まってるから、… 本が読めるように、… : la raison est comprise, c'est la suite qui arrive.
      if (j.p === 'から' && !gs.length && d && jetons[i - 1]?.k === 'verbe' && d.d.mode === 'dit') props.pop();
      else if (j.p === 'の') no = !!dernier;
      else if ((j.p === 'と' || j.p === 'なら') && !gs.length && d && jetons[i - 1]?.k === 'verbe') d.si = j.p === 'と' ? 'to' : 'nara';
      else if (j.p === 'なら' && dernier && (dernier.nom.id === 'yoru' || dernier.nom.id === 'asa')) {
        props.push({ gs: [{ ...dernier, p: 'に' }], d: { k: 'verbe', v: VERBE_MONDE.get('naru')!, mode: 'dit' }, si: 'nara' });
        gs = [];
      } else if (dernier && !dernier.p) dernier.p = j.p;
      no = no && j.p === 'の';
    } else if (j.k === 'verbe') {
      props.push({ gs, d: j, si: j.si });
      gs = [];
      no = false;
    }
  }
  if (!props.length) {
    const g = gs[gs.length - 1];
    return {
      ok: false,
      souci: g
        ? souci('verbe', `${gs.map((x) => x.nom.ja + (x.p ?? '')).join('')}……？`, 'Le monde attend le verbe : que doit-il se passer ?')
        : souci('vide', 'え？', 'Le monde n’a rien reconnu. Redis-le, calmement.'),
    };
  }
  // 食べて、魚を : ce qui vient après le dernier verbe lui appartient.
  const fin = props[props.length - 1];
  if (gs.length && !fin.si) fin.gs = [...fin.gs, ...gs];

  const ctx: Contexte = { libre };
  const phrase: Phrase = { genre: 'acte', actes: [], mode: 'dit' };
  const conds = props.filter((p) => p.si);
  const reste = props.filter((p) => !p.si);
  const voulu = reste[reste.length - 1]?.d.mode;
  for (const p of props) {
    // Dans une suite en て, l'intention est portée par le dernier verbe.
    const mode = p.si ? 'si' : p === reste[reste.length - 1] ? p.d.mode : p.d.mode === 'te' && voulu ? voulu : p.d.mode;
    const r = resoudre(p.gs, { ...p.d, mode: mode as Mode }, ctx);
    if (estSouci(r)) return { ok: false, souci: r };
    if (r.avale) phrase.avale ??= r.avale;
    if (r.note) phrase.note ??= r.note;
    if (p.si) {
      phrase.cond = r.acte;
      phrase.si = p.si;
      if (NOM.get(r.acte.qui!)?.genre === 'etre') ctx.autre = r.acte.qui;
    } else {
      phrase.actes.push(r.acte);
      if (NOM.get(r.acte.qui!)?.genre !== 'nature') ctx.qui = r.acte.qui;
      if (r.acte.quoi && NOM.get(r.acte.quoi)?.genre !== 'nature') ctx.quoi = r.acte.quoi;
    }
  }
  if (conds.length && !reste.length)
    return { ok: false, souci: souci('verbe', 'そうしたら……？', 'Et alors ? La condition est posée, dis ce qui se passe ensuite.') };
  phrase.mode = voulu === 'te' ? 'demande' : voulu;
  phrase.suite = reste.length > 1;
  if (phrase.cond) phrase.genre = 'regle';
  else if (phrase.mode === 'interdit') phrase.genre = 'interdit';
  if (phrase.si === 'ba' && (phrase.mode === 'demande' || phrase.mode === 'interdit') && !phrase.note)
    phrase.note = 'Compris. Devant une demande, たら sonne plus naturel que ば.';
  if (phrase.si === 'to' && phrase.mode !== 'dit' && !phrase.note)
    phrase.note = 'Compris. と dit ce qui arrive toujours ; devant une demande, prends たら.';
  return { ok: true, phrase };
}

function analyser(jetons: Jeton[]): Compris {
  const faute = jetons.find((j) => j.k === 'faute');
  if (faute) {
    const x = faute.v;
    const forme = FORME.get(faute.forme)!;
    const fr =
      x.id === 'mottekuru' || x.id === 'motteiku'
        ? `C’est 持って, puis ${x.id === 'mottekuru' ? '来る' : '行く'} conjugué.`
        : x.id === 'aru' && faute.forme === 'nai'
          ? 'ある, à la négation, c’est simplement ない.'
          : expliquer({ forme, verbe: x, mots: [{ ja: faute.juste }] } as never);
    if (faute.forme === 'pot')
      return {
        ok: false,
        souci: {
          ...souci(
            'forme',
            'ん？',
            `Le potentiel : ${x.groupe === 'u' ? `le son en « u » passe en « e », puis る. ${sansLecture(x.verbe)} → ${sansLecture(bases(x).pot[0])}.` : `${sansLecture(x.verbe)} perd son る, puis on ajoute られる.`}`,
            faute.juste,
          ),
          pot: true,
        },
      };
    return { ok: false, souci: souci('forme', 'ん？', `La forme en ${forme.ja.replace('～', '')} : ${fr}`, faute.juste) };
  }
  const perdu = jetons.find((j) => j.k === 'inconnu' && (j.texte.length > 1 || /[一-鿿]/.test(j.texte)));
  const res = jetons.some((j) => j.k === 'hazu') ? deviner(jetons) : propositions(jetons);
  if (perdu?.k === 'inconnu' && (!res.ok || perdu.texte.length > 2 || /[一-鿿]/.test(perdu.texte)))
    return {
      ok: false,
      souci: souci('inconnu', `「${perdu.texte}」？`, `Le jardin a entendu « ${perdu.texte} » et ne connaît pas ce mot. Le micro a pu se tromper.`),
    };
  return res;
}

/** 鍵がないから家に入れない : la raison peut contenir n'importe quoi, seule la suite compte. */
const RAISON = /^.*(?:[いだるたんう](?:から|ので)|[くし]て)[、,\s]*/;

/** Les morceaux les mieux reconnus, tels qu'écrits ou tels que lus. */
export function morceaux(texte: string, lire?: (s: string) => string): Jeton[] {
  const pareil = (s: string) => PAREIL.reduce((t, [r, x]) => t.replace(r, x), s);
  const inconnus = (c: Chemin) => c.jetons.filter((j) => j.k === 'inconnu').length;
  const brut = decouper(pareil(texte));
  if (!lire || !inconnus(brut)) return brut.jetons;
  const lu = decouper(pareil(lire(texte)));
  return inconnus(lu) < inconnus(brut) ? lu.jetons : brut.jetons;
}

/** Comprendre ce qu'il a dit. `lire` donne la lecture en kana quand le micro a choisi d'autres kanji. */
export function comprendre(texte: string, lire?: (s: string) => string): Compris {
  const r = entendre(texte, lire);
  if (r.ok || r.souci.type !== 'inconnu') return r;
  const suite = texte.replace(RAISON, '');
  if (!suite || suite === texte) return r;
  const s = entendre(suite, lire);
  return s.ok ? s : r;
}
function entendre(texte: string, lire?: (s: string) => string): Compris {
  const pareil = (s: string) => PAREIL.reduce((t, [r, x]) => t.replace(r, x), s);
  if (!normaliser(texte)) return { ok: false, souci: souci('vide', 'え？', 'Le monde n’a rien entendu.') };
  const brut = decouper(pareil(texte));
  const a = analyser(brut.jetons);
  if (a.ok && brut.cout < COUT_INCONNU * 2 && !brut.jetons.some((j) => j.k === 'inconnu')) return a;
  if (!lire) return a;
  const lu = decouper(pareil(lire(texte)));
  const inconnus = (c: Chemin) => c.jetons.filter((j) => j.k === 'inconnu').length;
  if (inconnus(lu) >= inconnus(brut)) return a;
  const b = analyser(lu.jetons);
  return b.ok || !a.ok ? b : a;
}
