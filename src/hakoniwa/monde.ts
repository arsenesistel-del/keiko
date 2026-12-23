// 箱庭 Le monde lui-même : qui est où, ce qui est ouvert, allumé, ce qui tombe du ciel. On lui donne
// une phrase comprise, il rend ce qui se passe, geste après geste. L'écran ne fait que le jouer.

import { ADJECTIFS, LIEUX_FR, NOM, VERBE_MONDE, type Id, type Lieu } from './lexique';
import type { Acte, Phrase, Souci } from './phrase';

export type Place = Lieu | { tenu: Id };

export interface Regle {
  cond: Acte;
  actes: Acte[];
}
export interface Monde {
  /** Où est chaque être et chaque chose. Absent : pas dans ce monde. */
  la: Partial<Record<Id, Place>>;
  porte: boolean;
  boite: boolean;
  lampe: boolean;
  pluie: boolean;
  neige: boolean;
  vent: boolean;
  nuit: boolean;
  fleurs: boolean;
  dort: Id[];
  cache: Id[];
  /** Qui est sous le parapluie ouvert. */
  abri: Id | null;
  regles: Regle[];
}

export const MONDE_VIDE: Monde = {
  la: { kitsune: 'niwa' },
  porte: true,
  boite: true,
  lampe: false,
  pluie: false,
  neige: false,
  vent: false,
  nuit: false,
  fleurs: false,
  dort: [],
  cache: [],
  abri: null,
  regles: [],
};

export type Geste = 'danse' | 'chante' | 'rit' | 'attend' | 'joue' | 'assis' | 'dort' | 'reveille' | 'appelle' | 'cache' | 'envole' | 'non';
export type Allure = 'marche' | 'court' | 'nage' | 'vole' | 'grimpe';
export type Meteo = 'pluie' | 'neige' | 'vent' | 'nuit' | 'fleurs';

/** Ce que l'écran joue. */
export type Ev =
  | { t: 'va'; qui: Id; vers: Lieu; allure: Allure }
  | { t: 'prend'; qui: Id; quoi: Id }
  | { t: 'mange'; qui: Id; quoi: Id }
  | { t: 'donne'; qui: Id; quoi: Id; a: Id }
  | { t: 'pose'; qui: Id; quoi: Id; ou: Lieu }
  | { t: 'lance'; qui: Id; quoi: Id; ou: Lieu }
  | { t: 'geste'; qui: Id; g: Geste; sur?: Id }
  | { t: 'abri'; qui: Id }
  | { t: 'ciel'; quoi: Meteo; oui: boolean }
  | { t: 'porte'; oui: boolean; qui?: Id }
  | { t: 'boite'; oui: boolean; qui?: Id }
  | { t: 'lampe'; oui: boolean; qui?: Id }
  /** Une règle s'écrit dans l'air, puis on la met à l'épreuve. */
  | { t: 'regle' }
  | { t: 'epreuve' };

export interface Suite {
  monde: Monde;
  evs: Ev[];
  souci?: Souci;
}

const lieuDe = (m: Monde, id: Id): Lieu | null => {
  let p = m.la[id];
  for (let i = 0; i < 6 && p && typeof p === 'object'; i++) p = m.la[p.tenu];
  return typeof p === 'string' ? p : null;
};
export { lieuDe };
const tenant = (m: Monde, id: Id): Id | null => {
  const p = m.la[id];
  return typeof p === 'object' ? p.tenu : null;
};
const lui = (id: Id) => NOM.get(id)!.fr;
const maj = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

class Arret extends Error {
  constructor(readonly souci: Souci) {
    super(souci.fr);
  }
}
const arreter = (type: 'absent' | 'obstacle', ja: string, fr: string): never => {
  throw new Arret({ type: 'absurde', ja, fr: maj(fr), ...(type === 'absent' ? {} : {}) });
};

/** L'oiseau vole, les autres marchent ; dans l'eau, tout le monde nage. */
const allure = (qui: Id, vers: Lieu): Allure =>
  vers === 'ike' ? 'nage' : qui === 'tori' ? 'vole' : vers === 'ki-haut' || vers === 'toit' ? 'grimpe' : 'marche';

class Jeu {
  evs: Ev[] = [];
  private profondeur = 0;
  private tirees = new Set<Regle>();
  constructor(readonly m: Monde) {}

  present(id: Id) {
    if (!lieuDe(this.m, id)) {
      const x = NOM.get(id)!;
      arreter('absent', `${x.ja}が${x.genre === 'etre' ? 'いない' : 'ない'}！`, `${x.fr} n’est pas là. Regarde ce qu’il y a dans le jardin.`);
    }
  }
  eveille(id: Id) {
    if (this.m.dort.includes(id)) arreter('obstacle', 'ぐうぐう……', `${lui(id)} dort. Il faut d’abord le réveiller.`);
  }
  va(qui: Id, vers: Lieu, a?: Allure) {
    const de = lieuDe(this.m, qui);
    if (de === vers) return;
    if ((de === 'ie' || vers === 'ie') && !this.m.porte) arreter('obstacle', 'ドアが閉まってる！', 'la porte est fermée. Il faut d’abord l’ouvrir.');
    if ((de === 'hako' || vers === 'hako') && !this.m.boite)
      arreter('obstacle', '箱が閉まってる！', 'la boîte est fermée. Il faut d’abord l’ouvrir.');
    this.m.la[qui] = vers;
    this.m.cache = this.m.cache.filter((x) => x !== qui);
    this.evs.push({ t: 'va', qui, vers, allure: a ?? allure(qui, vers) });
  }
  rejoint(qui: Id, quoi: Id) {
    const l = lieuDe(this.m, quoi)!;
    this.va(qui, l);
  }
  prend(qui: Id, quoi: Id) {
    if (tenant(this.m, quoi) === qui) return;
    this.rejoint(qui, quoi);
    this.m.la[quoi] = { tenu: qui };
    if (quoi === 'kasa') this.m.abri = null;
    this.evs.push({ t: 'prend', qui, quoi });
  }
  geste(qui: Id, g: Geste, sur?: Id) {
    this.evs.push({ t: 'geste', qui, g, ...(sur ? { sur } : {}) });
  }
  ciel(quoi: Meteo, oui: boolean) {
    if (this.m[quoi] === oui) return;
    this.m[quoi] = oui;
    this.evs.push({ t: 'ciel', quoi, oui });
  }
  ouvrir(quoi: Id | undefined, oui: boolean, qui?: Id) {
    const cle = quoi === 'hakofuta' ? 'boite' : 'porte';
    if (this.m[cle] === oui)
      arreter(
        'obstacle',
        oui ? 'もう開いてるよ' : 'もう閉まってるよ',
        `${cle === 'boite' ? 'la boîte' : 'la porte'} est déjà ${oui ? 'ouverte' : 'fermée'}.`,
      );
    this.m[cle] = oui;
    this.evs.push({ t: cle, oui, ...(qui ? { qui } : {}) } as Ev);
  }

  /** Une action, geste après geste ; puis les règles qu'elle réveille. */
  faire(a: Acte) {
    const { m } = this;
    const qui = a.qui ?? 'kitsune';
    const vivant = NOM.get(qui)!.genre !== 'nature';
    if (vivant) this.present(qui);
    if (a.quoi && NOM.get(a.quoi)!.genre !== 'nature') this.present(a.quoi);
    if (a.a) this.present(a.a);
    if (a.neg) {
      if (vivant) this.geste(qui, 'non');
      return this.reveiller(a);
    }
    if (vivant && a.v !== 'okiru' && a.v !== 'neru') this.eveille(qui);
    const quoi = a.quoi!;
    const ici = lieuDe(m, qui) ?? 'niwa';
    const dehors: Lieu = ici === 'ie' ? 'ie-devant' : 'niwa';
    switch (a.v) {
      case 'kuru':
      case 'aruku':
        this.va(qui, a.ou ?? (ici === 'niwa' ? 'ike-bord' : 'niwa'));
        if (a.v === 'kuru' && !a.ou && ici === 'niwa') this.va(qui, 'niwa');
        break;
      case 'iku':
      case 'hairu':
      case 'noru':
      case 'noboru':
      case 'kaeru':
        this.va(qui, a.ou!);
        break;
      case 'iru':
      case 'aru':
        if (a.ou) {
          if (vivant && a.v === 'iru') this.va(qui, a.ou);
          else m.la[qui] = a.ou;
        }
        break;
      case 'deru':
        this.va(qui, a.ou ?? dehors);
        break;
      case 'wataru':
        // De l'autre côté : l'arbre est sur la rive d'en face.
        this.va(qui, 'hashi');
        this.va(qui, ici === 'ki' || ici === 'ki-haut' ? 'niwa' : 'ki');
        break;
      case 'hashiru':
        this.va(qui, a.ou ?? (ici === 'niwa' ? 'ike-bord' : 'niwa'), 'court');
        break;
      case 'tobu':
        if (qui === 'tori') this.va(qui, a.ou && a.ou !== ici ? a.ou : ici === 'ki-haut' ? 'toit' : 'ki-haut', 'vole');
        else this.geste(qui, 'envole');
        break;
      case 'oyogu':
        this.va(qui, 'ike');
        this.geste(qui, 'joue');
        break;
      case 'suwaru':
        if (a.ou) this.va(qui, a.ou);
        this.geste(qui, 'assis');
        break;
      case 'kakureru':
        this.va(qui, a.ou ?? 'hako');
        m.cache.push(qui);
        this.geste(qui, 'cache');
        break;
      case 'neru':
        if (m.dort.includes(qui)) break;
        if (a.ou) this.va(qui, a.ou);
        m.dort.push(qui);
        this.geste(qui, 'dort');
        break;
      case 'okiru':
        m.dort = m.dort.filter((x) => x !== qui);
        this.geste(qui, 'reveille');
        break;
      case 'okosu':
        this.rejoint(qui, quoi);
        m.dort = m.dort.filter((x) => x !== quoi);
        this.geste(quoi, 'reveille', qui);
        break;
      case 'odoru':
      case 'utau':
      case 'warau':
      case 'matsu':
      case 'asobu':
        if (a.ou) this.va(qui, a.ou);
        this.geste(qui, ({ odoru: 'danse', utau: 'chante', warau: 'rit', matsu: 'attend', asobu: 'joue' } as const)[a.v]);
        break;
      case 'yobu':
        this.geste(qui, 'appelle', quoi);
        this.eveille(quoi);
        this.va(quoi, ici);
        break;
      case 'taberu':
        this.prend(qui, quoi);
        if (a.ou) this.va(qui, a.ou);
        delete m.la[quoi];
        this.evs.push({ t: 'mange', qui, quoi });
        break;
      case 'toru':
      case 'motsu':
        this.prend(qui, quoi);
        break;
      case 'mottekuru':
        this.prend(qui, quoi);
        this.va(qui, a.ou ?? 'niwa');
        if (a.a) this.donne(qui, quoi, a.a);
        break;
      case 'motteiku':
        this.prend(qui, quoi);
        if (a.a) this.donne(qui, quoi, a.a);
        else this.va(qui, a.ou ?? 'ie');
        break;
      case 'ageru':
      case 'watasu':
        this.donne(qui, quoi, a.a!);
        break;
      case 'oku':
      case 'ireru':
        this.prend(qui, quoi);
        if (a.ou === 'hako' && !m.boite) arreter('obstacle', '箱が閉まってる！', 'la boîte est fermée. Il faut d’abord l’ouvrir.');
        // On s'approche : on ne saute pas soi-même dans la boîte.
        this.va(qui, a.ou === 'hako' || a.ou === 'hako-haut' ? 'niwa' : a.ou === 'ike' ? 'ike-bord' : a.ou!);
        m.la[quoi] = a.ou!;
        this.evs.push({ t: 'pose', qui, quoi, ou: a.ou! });
        break;
      case 'nageru': {
        this.prend(qui, quoi);
        const ou = a.ou ?? (a.a ? lieuDe(m, a.a)! : 'ike-bord');
        m.la[quoi] = a.a ? { tenu: a.a } : ou;
        this.evs.push({ t: 'lance', qui, quoi, ou });
        break;
      }
      case 'dasu': {
        const de = lieuDe(m, quoi);
        if (de === 'hako' && !m.boite) arreter('obstacle', '箱が閉まってる！', 'la boîte est fermée. Il faut d’abord l’ouvrir.');
        const ou = a.ou ?? (de === 'ie' ? 'ie-devant' : 'niwa');
        this.prend(qui, quoi);
        this.va(qui, ou);
        m.la[quoi] = ou;
        this.evs.push({ t: 'pose', qui, quoi, ou });
        break;
      }
      case 'sasu':
        this.prend(qui, 'kasa');
        m.abri = qui;
        this.evs.push({ t: 'abri', qui });
        break;
      case 'akeru':
      case 'shimeru':
        if (quoi === 'doa' && ici !== 'ie') this.va(qui, 'ie-devant');
        else if (quoi === 'hakofuta') this.va(qui, 'niwa');
        this.ouvrir(quoi, a.v === 'akeru', qui);
        break;
      case 'aku':
      case 'shimaru':
        this.ouvrir(qui, a.v === 'aku');
        break;
      case 'tsukeru':
      case 'kesu':
      case 'tsuku':
      case 'kieru': {
        const oui = a.v === 'tsukeru' || a.v === 'tsuku';
        if (m.lampe === oui) arreter('obstacle', oui ? 'もうついてるよ' : 'もう消えてるよ', `la lumière est déjà ${oui ? 'allumée' : 'éteinte'}.`);
        const seul = a.v === 'tsuku' || a.v === 'kieru';
        if (!seul && ici !== 'ie') this.va(qui, 'ie-devant');
        m.lampe = oui;
        this.evs.push({ t: 'lampe', oui, ...(seul ? {} : { qui }) });
        break;
      }
      case 'furu':
        this.ciel(qui === 'yuki' ? 'neige' : 'pluie', true);
        break;
      case 'yamu':
        this.ciel(qui === 'yuki' ? 'neige' : qui === 'kaze' ? 'vent' : 'pluie', false);
        break;
      case 'fuku':
        this.ciel('vent', true);
        break;
      case 'saku':
        this.ciel('fleurs', true);
        break;
      case 'naru':
        this.ciel('nuit', qui === 'yoru');
        break;
    }
    this.reveiller(a);
  }
  private donne(qui: Id, quoi: Id, a: Id) {
    this.prend(qui, quoi);
    this.rejoint(qui, a);
    this.m.la[quoi] = { tenu: a };
    this.evs.push({ t: 'donne', qui, quoi, a });
  }

  /** Les règles posées avant : 雨が降れば… se déclenche quand la pluie tombe. */
  private reveiller(a: Acte) {
    if (this.profondeur > 5) return;
    for (const r of this.m.regles) {
      if (this.tirees.has(r) || !faits(a).some((f) => couvre(r.cond, f))) continue;
      this.tirees.add(r);
      this.profondeur++;
      for (const x of r.actes) this.faire(x);
      this.profondeur--;
    }
  }
}

/** 開ける fait aussi que la porte s'ouvre : un geste peut en réaliser un autre. */
function faits(a: Acte): Acte[] {
  const seul: Record<string, string> = { akeru: 'aku', shimeru: 'shimaru', tsukeru: 'tsuku', kesu: 'kieru', okosu: 'okiru' };
  const r = [a];
  if (seul[a.v] && a.quoi) r.push({ v: seul[a.v], qui: a.quoi });
  if (a.v === 'hairu' || a.v === 'iku' || a.v === 'kaeru' || a.v === 'kuru')
    for (const v of ['hairu', 'iku', 'kuru', 'kaeru']) if (v !== a.v) r.push({ ...a, v });
  return r;
}
const couvre = (cond: Acte, fait: Acte) =>
  cond.v === fait.v &&
  !!cond.neg === !!fait.neg &&
  (['qui', 'quoi', 'a', 'ou'] as const).every((k) => cond[k] === undefined || fait[k] === undefined || cond[k] === fait[k]);

const copie = (m: Monde): Monde => structuredClone(m);

/** Pour que la règle se voie : un monde où la condition n'est pas encore remplie. */
function avant(m: Monde, c: Acte) {
  if (c.neg) return;
  if (c.v === 'furu') m[c.qui === 'yuki' ? 'neige' : 'pluie'] = false;
  if (c.v === 'yamu') m[c.qui === 'yuki' ? 'neige' : c.qui === 'kaze' ? 'vent' : 'pluie'] = true;
  if (c.v === 'fuku') m.vent = false;
  if (c.v === 'saku') m.fleurs = false;
  if (c.v === 'naru') m.nuit = c.qui === 'asa';
  if (c.v === 'aku' || c.v === 'akeru') m[(c.quoi ?? c.qui) === 'hakofuta' ? 'boite' : 'porte'] = false;
  if (c.v === 'shimaru' || c.v === 'shimeru') m[(c.quoi ?? c.qui) === 'hakofuta' ? 'boite' : 'porte'] = true;
  if (c.v === 'tsuku' || c.v === 'tsukeru') m.lampe = false;
  if (c.v === 'kieru' || c.v === 'kesu') m.lampe = true;
}

/** Le monde fait ce que dit la phrase. Le monde de départ n'est jamais modifié. */
export function jouer(depart: Monde, p: Phrase): Suite {
  const m = copie(depart);
  const j = new Jeu(m);
  try {
    if (p.genre === 'hazu') return { monde: m, evs: [] };
    if (p.genre === 'interdit') {
      for (const a of p.actes) {
        j.present(a.qui!);
        j.geste(a.qui!, 'non');
      }
      return { monde: m, evs: j.evs };
    }
    if (p.genre === 'regle') {
      m.regles.push({ cond: p.cond!, actes: p.actes });
      avant(m, p.cond!);
      j.evs.push({ t: 'regle' }, { t: 'epreuve' });
      j.faire(p.cond!);
      return { monde: m, evs: j.evs };
    }
    for (const a of p.actes) j.faire(a);
    return { monde: m, evs: j.evs };
  } catch (e) {
    if (e instanceof Arret) return { monde: m, evs: j.evs, souci: e.souci };
    throw e;
  }
}

/** Ce qui compte dans ce qui vient de se passer : l'état final et les gestes, pas les trajets. */
export function empreinte(s: Suite, p: Phrase): string {
  const { regles, ...etat } = s.monde;
  const la = Object.entries(etat.la).sort(([a], [b]) => (a < b ? -1 : 1));
  const gestes = s.evs.filter((e) => e.t !== 'va' && e.t !== 'prend' && e.t !== 'pose').map((e) => JSON.stringify(e));
  const cond = p.cond
    ? faits(p.cond)
        .map((f) => JSON.stringify([f.v, f.qui, f.quoi, f.a, f.ou, !!f.neg]))
        .sort()
    : [];
  const non = p.genre === 'interdit' ? p.actes.map((a) => [a.v, a.qui, a.quoi]) : [];
  void regles;
  return JSON.stringify([la, { ...etat, la: 0, dort: [...etat.dort].sort(), cache: [...etat.cache].sort() }, gestes, cond, non]);
}

// ——— Redire en français ce qui a été compris ———

export function decrire(a: Acte): string {
  const v = VERBE_MONDE.get(a.v)!;
  const s = a.qui ? NOM.get(a.qui)! : { fr: 'il' };
  const ou = a.ou ? LIEUX_FR[a.ou] : '';
  const nature = a.qui === 'yoru' ? 'la nuit tombe' : a.qui === 'asa' ? 'le matin arrive' : null;
  if (nature) return nature;
  const il = v.il
    .replace('{o}', a.quoi ? lui(a.quoi) : '')
    .replace('{a}', a.a ? `à ${lui(a.a)}`.replace('à le ', 'au ') : '')
    .replace('{l}', ou)
    .trim();
  const dit = v.il.includes('{l}') || !ou || ['kaeru', 'wataru', 'oyogu'].includes(a.v) ? il : `${il} ${ou}`;
  if (!a.neg) return `${s.fr} ${dit}`;
  const [mot, ...suite] = dit.split(' ');
  // « se cache » → « ne se cache pas »
  const pronom = /^(se|s’.*)$/.test(mot);
  return /^s’/.test(mot)
    ? `${s.fr} ne ${dit} pas`
    : pronom
      ? `${s.fr} ne ${mot} ${suite[0]} pas ${suite.slice(1).join(' ')}`.trim()
      : `${s.fr} ne ${mot} pas ${suite.join(' ')}`.trim().replace(/ne ([aeiouéh])/, 'n’$1');
}

/** « Tu as dit : le poisson mange le chat. » */
export function redire(p: Phrase): string {
  const actes = p.actes
    .map((a, i) => {
      const s = decrire(a);
      const avant = p.actes[i - 1];
      // Le même qui enchaîne : « prend le poisson, puis le donne » se redit avec « il ».
      return avant && avant.qui === a.qui && a.qui ? s.replace(NOM.get(a.qui)!.fr, a.qui === 'ame' || a.qui === 'yuki' ? 'elle' : 'il') : s;
    })
    .join(', puis ');
  if (p.genre === 'regle') return `si ${decrire(p.cond!)}, ${actes}`.replace(/^si il/, 's’il');
  if (p.genre === 'interdit') return `tu empêches ça : ${actes}`;
  if (p.genre === 'hazu') {
    const h = p.hazu!;
    if ('nom' in h) return `ça doit être ${lui(h.nom)}`;
    if ('acte' in h) return `normalement, ${decrire(h.acte)}`;
    return `ça doit être ${ADJECTIFS.find((x) => x.id === h.adj)!.fr}`;
  }
  return actes;
}
